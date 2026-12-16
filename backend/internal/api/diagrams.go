package api

import (
	"bytes"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"

	"github.com/gin-gonic/gin"

	"github.com/PVKonovalov/slddoc"
	"sld-editor/internal/storage"
	"sld-editor/pkg/llog"
	"xsde2svg/pkg/xsde2svg"
)

// listDiagrams implements the File panel's folder browser: dir (query
// param, "" for the store's own root) names the one directory to list —
// List itself never recurses, so navigating into a subdirectory is a
// separate request with a deeper dir, not a client-side filter over one big
// recursive listing.
func (s *Server) listDiagrams(c *gin.Context) {
	entries, err := s.store.List(c.Query("dir"))
	if errors.Is(err, storage.ErrInvalidName) {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	if err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, entries)
}

type createDiagramRequest struct {
	Name   string  `json:"name" binding:"required"`
	Width  float64 `json:"width"`
	Height float64 `json:"height"`
	// Scheme, when set, links the new diagram to that scheme (RSDU schemes view).
	Scheme *slddoc.SchemeRef `json:"scheme"`
}

// createDiagram implements File > New: it seeds a blank diagram (this
// editor's own settings defaults, one Base layer, nothing else) and fails
// if the name is already taken rather than silently overwriting it.
func (s *Server) createDiagram(c *gin.Context) {
	var req createDiagramRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	if req.Width <= 0 {
		req.Width = 2000
	}
	if req.Height <= 0 {
		req.Height = 1200
	}

	d := &slddoc.Diagram{
		Width:  req.Width,
		Height: req.Height,
		Editor: &slddoc.EditorSettings{
			GridSpacing: s.cfg.Editor.GridSpacing,
			Snap:        s.cfg.Editor.Snap,
			Background:  s.cfg.Editor.Background,
			// Copied, so a later configuration change doesn't change this diagram's crossings.
			JumpSameVoltage: new(s.cfg.Editor.JumpSameVoltage),
		},
		Layers:  []slddoc.Layer{{ID: slddoc.BaseLayer, Name: "Base"}},
		History: []slddoc.Revision{newRevision(c)},
	}
	if req.Scheme != nil {
		d.Scheme = &slddoc.SchemeRef{Source: req.Scheme.Source, Ref: req.Scheme.Ref}
		if err := slddoc.ValidateBindings(d); err != nil {
			errJSON(c, http.StatusBadRequest, err)
			return
		}
	}

	warn, err := s.store.Create(req.Name, d)
	if err != nil {
		storageError(c, err)
		return
	}
	c.JSON(http.StatusCreated, diagramResponse(d, warn))
}

// getDiagram, saveDiagram, and renderDiagramSVG all take name as a query
// parameter (?name=region1/substation-5) rather than a Gin :name path
// segment — a Gin route param never matches a literal "/", so a
// subdirectory-qualified name couldn't reach these handlers at all under
// the old /diagrams/:name pattern; a *name catch-all would work for these
// two alone, but conflicts with /diagrams/:name/svg's own extra path
// segment in Gin's router, so all three were moved to query params instead
// for one consistent scheme.
//
// The diagram's ids are checked (slddoc.EnsureIDs, no topology repair: see prepareDiagram) and it is rendered for
// the live canvas here, so opening one is a single request: responds {diagram, svg, repaired, mridsAssigned,
// mridDuplicates, warning?}, repaired telling whether the id check changed anything (the editor then marks it
// unsaved). A diagram lacking mRIDs gets them and is written at once (Store.LoadAssigningMRIDs): mridsAssigned says
// so, mridDuplicates lists the mRIDs several items held, each holder with its new one.
func (s *Server) getDiagram(c *gin.Context) {
	name := c.Query("name")
	rev := newRevision(c)
	d, duplicates, assigned, err := s.store.LoadAssigningMRIDs(name, rev)
	if errors.Is(err, storage.ErrNotFound) {
		errJSON(c, http.StatusNotFound, err)
		return
	}
	if errors.Is(err, storage.ErrInvalidName) {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	if err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	if assigned {
		rev.Note = slddoc.NoteMRIDs
		s.presence.Saved(name, rev)
	}
	repaired := slddoc.EnsureIDs(d)
	normalized := slddoc.NormalizeConverterSides(d)
	repaired = repaired || len(normalized) > 0
	var buf bytes.Buffer
	renderErr := s.store.Render(d, &buf, slddoc.Interactive)
	if duplicates == nil {
		duplicates = []slddoc.MRIDGroup{}
	}
	resp := gin.H{"diagram": d, "svg": buf.String(), "repaired": repaired, "mridsAssigned": assigned, "mridDuplicates": duplicates}
	warnings := append(normalized, slddoc.ValidateBarInstruments(d)...)
	for _, w := range warnings {
		llog.Logger.Warnf("diagram %q: %s", name, w)
	}
	if renderErr != nil {
		warnings = append([]string{renderErr.Error()}, warnings...)
	}
	if len(warnings) > 0 {
		resp["warning"] = strings.Join(warnings, "\n")
	}
	c.JSON(http.StatusOK, resp)
}

// saveDiagram implements both File > Save (name unchanged) and File > Save
// As (client sends the new name, and from, the diagram's old one, whose tracing image is copied along and whose
// equipment gets new mRIDs, being a copy): it always upserts, since a distinct "don't clobber an existing name" check
// belongs to the Save As UI flow (checking the diagram list before submitting), not this endpoint. A save never
// generates an mRID, the client would not know it: items without one, or holding one another item holds, are only
// reported in the warning.
func (s *Server) saveDiagram(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	if err := slddoc.ValidateBindings(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}

	// The history is kept server-side: SaveRevision replaces d's own with
	// the one on disk, plus this save.
	name := c.Query("name")
	from := c.Query("from")
	if from != "" && from != name {
		// A copy of another diagram: its equipment is not the original's, so it gets identities of its own.
		slddoc.RenewMRIDs(&d)
		if d.TracingImage != nil {
			if err := s.store.CopyTracingImage(from, name); err != nil {
				storageError(c, err)
				return
			}
		}
	}
	// The export hash is the server's: a client's copy of the link may predate the last export.
	if stored := s.store.SchemeOf(name); stored != nil && d.Scheme != nil && stored.Source == d.Scheme.Source &&
		stored.Ref == d.Scheme.Ref && stored.Exported != nil && d.Scheme.Exported != nil && stored.Exported.Equal(*d.Scheme.Exported) {
		d.Scheme.Hash = stored.Hash
	}
	rev := newRevision(c)
	// The deliberate mRID changes of the edits being saved go into this save's revision, and not back to the client.
	rev.MRIDChanges, d.MRIDChanges = d.MRIDChanges, nil
	warn, err := s.store.SaveRevision(name, &d, rev)
	if err != nil {
		storageError(c, err)
		return
	}
	rev.MRIDChanges = nil
	s.presence.Saved(name, rev)
	if missing := slddoc.MissingMRIDs(&d); len(missing) > 0 {
		warn = errors.Join(warn, fmt.Errorf("%d items have no mRID (opening the diagram assigns them)", len(missing)))
	}
	if rep := slddoc.CheckNames(&d, slddoc.NameOptions{Skip: s.nameCheckSkip()}); len(rep.Conflicts) > 0 {
		warn = errors.Join(warn, fmt.Errorf("%d names are not unique in their bay, diagram or lines (Check names in the file panel)", len(rep.Conflicts)))
	}
	if shared := s.sharedMRIDs(&d, name); len(shared) > 0 {
		warn = errors.Join(warn, fmt.Errorf("mRIDs of this diagram are held by other diagrams too (%s): the DMS would join that equipment", strings.Join(shared, ", ")))
	}
	if dups := slddoc.DuplicateMRIDs(&d); len(dups) > 0 {
		warn = errors.Join(warn, fmt.Errorf("%d mRIDs are held by several items (opening the diagram gives the later ones new mRIDs)", len(dups)))
	}
	if _, err := s.deliverSVG(c.Request.Context(), name, d.Scheme); err != nil {
		warn = errors.Join(warn, fmt.Errorf("the diagram is saved, but its SVG was not delivered to the viewer: %w", err))
	}
	c.JSON(http.StatusOK, diagramResponse(&d, warn))
}

func (s *Server) renderDiagramSVG(c *gin.Context) {
	d, err := s.store.Load(c.Query("name"))
	if errors.Is(err, storage.ErrNotFound) {
		errJSON(c, http.StatusNotFound, err)
		return
	}
	if errors.Is(err, storage.ErrInvalidName) {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	if err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}

	// Static: this is a direct download/view of the artifact, same as the
	// companion .svg Save writes to disk — never carries this editor's own
	// interactivity-only markup.
	c.Header("Content-Type", "image/svg+xml")
	if err := s.store.Render(d, c.Writer, slddoc.Static); err != nil {
		c.Header("X-Render-Warning", err.Error())
	}
}

// renderPreview renders a not-yet-saved (or not-yet-saved-under-this-name)
// diagram, for the canvas to preview edits before the user saves.
// Interactive: this is what the live canvas actually clicks on.
func (s *Server) renderPreview(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}

	var buf bytes.Buffer
	renderErr := s.store.Render(&d, &buf, slddoc.Interactive)
	resp := gin.H{"svg": buf.String()}
	if renderErr != nil {
		resp["warning"] = renderErr.Error()
	}
	c.JSON(http.StatusOK, resp)
}

type renderFragmentsRequest struct {
	Diagram slddoc.Diagram `json:"diagram"`
	Ids     []int          `json:"ids"`
}

// renderPreviewFragments is renderPreview's incremental counterpart (see
// slddoc.RenderFragments' own doc comment) — given a diagram and the ids
// (elements/connectors/labels/digital devices — this schema's ids are one
// shared space across all four, so a plain int works regardless of kind)
// that actually changed since the canvas's own last successful render, it
// returns only those ids' own fresh markup, not a whole document, so the
// canvas can patch its existing DOM nodes in place instead of replacing the
// entire injected SVG on every small edit. fragments is keyed by id
// (JSON-marshaled as a string key, same as any Go map[int]... would be); an
// id the caller asked for but that no longer exists in diagram at all
// (something it just deleted locally) simply has no entry — not an error,
// same as slddoc.RenderFragments' own doc comment describes. Otherwise
// mirrors renderPreview exactly: Interactive mode, no persistence.
func (s *Server) renderPreviewFragments(c *gin.Context) {
	var req renderFragmentsRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}

	fragments, renderErr := s.store.RenderFragments(&req.Diagram, req.Ids, slddoc.Interactive)
	resp := gin.H{"fragments": fragments}
	if renderErr != nil {
		resp["warning"] = renderErr.Error()
	}
	c.JSON(http.StatusOK, resp)
}

// exportDiagramXML renders a not-yet-saved (or already-modified-in-editor)
// diagram to XML for the browser to download directly to the user's own
// machine — the same slddoc.Diagram.Save format Save/Save As write to
// disk, just handed back over HTTP instead of persisted server-side.
func (s *Server) exportDiagramXML(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}

	var buf bytes.Buffer
	if err := d.Save(&buf); err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	c.Data(http.StatusOK, "application/xml", buf.Bytes())
}

// exportDiagramSVG mirrors exportDiagramXML for a Static-mode SVG (the same
// xsde2svg-faithful rendering the companion .svg Save writes to disk, not
// the live canvas's own Interactive markup) — a direct download of the
// current, possibly-unsaved diagram.
func (s *Server) exportDiagramSVG(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}

	var buf bytes.Buffer
	renderErr := s.store.Render(&d, &buf, slddoc.Static)
	if renderErr != nil {
		c.Header("X-Render-Warning", renderErr.Error())
	}
	c.Data(http.StatusOK, "image/svg+xml", buf.Bytes())
}

// importDiagramXML parses a raw .xsld file dropped/picked on the client
// (see Load's own doc comment): responds {diagram, mridDuplicates?, mridConflicts?}, the diagram with its ids checked and its
// missing mRIDs assigned (they reach disk when the client saves it); mridConflicts lists the items whose mRID a stored
// diagram holds too.
func (s *Server) importDiagramXML(c *gin.Context) {
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	d, err := slddoc.Load(bytes.NewReader(body))
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	slddoc.EnsureIDs(d)
	normalized := slddoc.NormalizeConverterSides(d)
	duplicates := slddoc.DuplicateMRIDs(d)
	slddoc.EnsureMRIDs(d)
	slddoc.FillNewMRIDs(d, duplicates)
	resp := gin.H{"diagram": d}
	if len(normalized) > 0 {
		resp["warning"] = strings.Join(normalized, "\n")
	}
	if len(duplicates) > 0 {
		resp["mridDuplicates"] = duplicates
	}
	if conflicts := s.mridConflicts(d); len(conflicts) > 0 {
		resp["mridConflicts"] = conflicts
	}
	c.JSON(http.StatusOK, resp)
}

// sharedMRIDs names the stored diagrams other than name that hold an mRID d's equipment holds.
func (s *Server) sharedMRIDs(d *slddoc.Diagram, name string) []string {
	want := map[string]bool{}
	for _, h := range slddoc.HeldMRIDs(d) {
		want[h.MRID] = true
	}
	var names []string
	for _, diagrams := range s.store.DiagramsHolding(want, name) {
		for _, n := range diagrams {
			if !slices.Contains(names, n) {
				names = append(names, n)
			}
		}
	}
	slices.Sort(names)
	return names
}

// mridConflict is an equipment item of an imported diagram whose mRID a stored diagram holds too.
type mridConflict struct {
	slddoc.HeldMRID
	// Diagrams are the stored diagrams holding the mRID.
	Diagrams []string `json:"diagrams"`
}

// mridConflicts lists the items of d whose mRID equipment of a stored diagram holds: d may be a copy of it made
// outside the editor, or the same equipment on another diagram.
func (s *Server) mridConflicts(d *slddoc.Diagram) []mridConflict {
	held := slddoc.HeldMRIDs(d)
	want := map[string]bool{}
	for _, h := range held {
		want[h.MRID] = true
	}
	elsewhere := s.store.DiagramsHolding(want, "")
	var out []mridConflict
	for _, h := range held {
		if names := elsewhere[h.MRID]; len(names) > 0 {
			out = append(out, mridConflict{h, names})
		}
	}
	return out
}

// mridHolders: POST /mrids/holders?except= with a JSON list of mRIDs answers {holders}: for each that equipment of a
// stored diagram other than except holds, the names of those diagrams. The client asks it before pasting what was cut
// from another diagram.
func (s *Server) mridHolders(c *gin.Context) {
	var mrids []string
	if err := c.ShouldBindJSON(&mrids); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	want := map[string]bool{}
	for _, m := range mrids {
		want[m] = true
	}
	c.JSON(http.StatusOK, gin.H{"holders": s.store.DiagramsHolding(want, c.Query("except"))})
}

// renewMRIDs: POST /renew-mrids gives every item of the posted diagram a new mRID (slddoc.RenewMRIDs), the
// client's explicit "Assign new mRIDs" for an imported copy; responds {diagram}. Nothing is written to disk.
func (s *Server) renewMRIDs(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	slddoc.RenewMRIDs(&d)
	c.JSON(http.StatusOK, gin.H{"diagram": &d})
}

// repairDiagram: POST /repair repairs the posted diagram (prepareDiagram), the client's "Repair diagram" for one
// that was never repaired; responds {diagram, repaired}. Nothing is written to disk.
func (s *Server) repairDiagram(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	repaired := s.prepareDiagram(&d, false)
	c.JSON(http.StatusOK, gin.H{"diagram": &d, "repaired": repaired})
}

// importReport is slddoc.Report's own JSON form (that struct carries no
// json tags of its own, being shared with the sld-svg CLI) — what the
// frontend's import log dialog shows, rather than silently dropping what
// Extract couldn't understand. Skipped is flattened from Report.Skipped's
// code -> count map into a code-sorted list, each entry carrying its own
// human-readable name (slddoc.ObjectTypeName) alongside.
type importReport struct {
	Elements       int                  `json:"elements"`
	Connectors     int                  `json:"connectors"`
	Labels         int                  `json:"labels"`
	DigitalDevices int                  `json:"digitalDevices"`
	BarInstruments int                  `json:"barInstruments"`
	Nodes          int                  `json:"nodes"`
	Skipped        []importSkippedEntry `json:"skipped"`
	Failed         []string             `json:"failed"`
	// DuplicateIDs are the ids several imported items shared, each holder with the id it was given (empty when none).
	DuplicateIDs []slddoc.DuplicateGroup `json:"duplicateIds"`
	// VoltageChoices are the extracted voltage classes whose color several voltage_colors presets share.
	VoltageChoices []voltageChoice `json:"voltageChoices"`
}

// voltageChoice is a voltage class whose color is shared by several presets: Candidates are their names in
// voltage_colors order, Taken the one the class was given (the first).
type voltageChoice struct {
	ID         int      `json:"id"`
	Color      string   `json:"color"`
	Candidates []string `json:"candidates"`
	Taken      string   `json:"taken"`
}

type importSkippedEntry struct {
	Code  string `json:"code"`
	Name  string `json:"name"`
	Count int    `json:"count"`
}

func newImportReport(r slddoc.Report) importReport {
	duplicateIDs := r.DuplicateIDs
	if duplicateIDs == nil {
		duplicateIDs = []slddoc.DuplicateGroup{}
	}
	skipped := make([]importSkippedEntry, 0, len(r.Skipped))
	for code, n := range r.Skipped {
		skipped = append(skipped, importSkippedEntry{Code: code, Name: slddoc.ObjectTypeName(code), Count: n})
	}
	// Numeric order for real (all-digit) codes, falling back to plain
	// string order for anything else.
	sort.Slice(skipped, func(i, j int) bool {
		a, errA := strconv.Atoi(skipped[i].Code)
		b, errB := strconv.Atoi(skipped[j].Code)
		if errA == nil && errB == nil {
			return a < b
		}
		return skipped[i].Code < skipped[j].Code
	})
	failed := r.Failed
	if failed == nil {
		failed = []string{}
	}
	return importReport{
		Elements:       r.Elements,
		Connectors:     r.Connectors,
		Labels:         r.Labels,
		DigitalDevices: r.DigitalDevices,
		BarInstruments: r.BarInstruments,
		Nodes:          r.Nodes,
		Skipped:        skipped,
		Failed:         failed,
		DuplicateIDs:   duplicateIDs,
		VoltageChoices: []voltageChoice{},
	}
}

// importDiagramSVG is importDiagramXML's counterpart for a dropped/picked
// xsde2svg-generated .svg: slddoc.Extract reconstructs a Diagram from the
// rendered markup itself. The server's own voltage_colors presets double
// as Extract's voltage hints (color -> class name), so a color matching a
// preset comes back as a properly named voltage class (e.g. "110 kV")
// instead of the raw color placeholder Extract falls back to.
func (s *Server) importDiagramSVG(c *gin.Context) {
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	d, report, err := slddoc.Extract(body, "", s.voltageHints())
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	rewriteImportedShapes(d)
	s.prepareDiagram(d, true)
	c.JSON(http.StatusOK, gin.H{
		"diagram": d,
		"report":  s.importReportFor(report, d),
	})
}

// voltageHints maps each configured voltage color (lowercase) to its class name, for slddoc.Extract. A color several
// presets share gets the first of them in voltage_colors order.
func (s *Server) voltageHints() map[string]string {
	presets := s.voltageColors()
	hints := make(map[string]string, len(presets))
	for _, vc := range presets {
		color := strings.ToLower(strings.TrimSpace(vc.Color))
		if _, ok := hints[color]; !ok {
			hints[color] = vc.Name
		}
	}
	return hints
}

// voltageChoices lists the voltage classes of d whose color is shared by several presets.
func (s *Server) voltageChoices(d *slddoc.Diagram) []voltageChoice {
	presets := s.voltageColors()
	out := []voltageChoice{}
	for _, vc := range d.VoltageClasses {
		color := strings.ToLower(strings.TrimSpace(vc.Color))
		var names []string
		for _, p := range presets {
			if strings.ToLower(strings.TrimSpace(p.Color)) == color {
				names = append(names, p.Name)
			}
		}
		if len(names) > 1 {
			out = append(out, voltageChoice{ID: vc.ID, Color: vc.Color, Candidates: names, Taken: vc.Name})
		}
	}
	return out
}

// importReportFor is newImportReport with the voltage choices of the extracted diagram d.
func (s *Server) importReportFor(r slddoc.Report, d *slddoc.Diagram) importReport {
	rep := newImportReport(r)
	rep.VoltageChoices = s.voltageChoices(d)
	return rep
}

type importedPage struct {
	Page    int             `json:"page"`
	Title   string          `json:"title"`
	Diagram *slddoc.Diagram `json:"diagram"`
	Report  importReport    `json:"report"`
}

// importDiagramXSDE converts a raw .xsde (Modus) body with xsde2svg and extracts a diagram from every page.
// Responds {pages, messages}: messages are the converter's diagnostics plus pages that failed to extract.
func (s *Server) importDiagramXSDE(c *gin.Context) {
	body, err := io.ReadAll(c.Request.Body)
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	opt, err := s.xsdeOptions()
	if err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	pages, messages, err := xsde2svg.Convert(body, opt)
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	hints := s.voltageHints()
	out := make([]importedPage, 0, len(pages))
	for i, p := range pages {
		d, report, err := slddoc.Extract(p.SVG, "", hints)
		if err != nil {
			messages = append(messages, xsde2svg.Message{Level: "ERROR", Page: i + 1, Text: err.Error()})
			continue
		}
		rewriteImportedShapes(d)
		s.prepareDiagram(d, true)
		out = append(out, importedPage{Page: i + 1, Title: p.Title, Diagram: d, Report: s.importReportFor(report, d)})
	}
	if messages == nil {
		messages = []xsde2svg.Message{}
	}
	if len(out) == 0 {
		reasons := []string{"no page of the .xsde could be imported"}
		for _, m := range messages {
			if m.Level == "ERROR" {
				reasons = append(reasons, fmt.Sprintf("page %d: %s", m.Page, m.Text))
			}
		}
		c.JSON(http.StatusBadRequest, gin.H{"error": strings.Join(reasons, "; "), "messages": messages})
		return
	}
	c.JSON(http.StatusOK, gin.H{"pages": out, "messages": messages})
}

// xsdeOptions reads the converter files named in the xsde config section.
func (s *Server) xsdeOptions() (xsde2svg.Options, error) {
	var opt xsde2svg.Options
	var err error
	if s.cfg.Xsde.Config != "" {
		if opt.Config, err = os.ReadFile(s.cfg.Xsde.Config); err != nil {
			return opt, err
		}
	}
	if s.cfg.Xsde.Workplace != "" {
		if opt.Workplace, err = os.ReadFile(s.cfg.Xsde.Workplace); err != nil {
			return opt, err
		}
	}
	return opt, nil
}

func diagramResponse(d *slddoc.Diagram, renderWarning error) gin.H {
	resp := gin.H{"diagram": d}
	if renderWarning != nil {
		resp["warning"] = renderWarning.Error()
	}
	return resp
}
