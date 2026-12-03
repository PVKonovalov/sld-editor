package api

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"maps"
	"net/http"
	"slices"
	"strings"

	"github.com/PVKonovalov/slddoc"
	"github.com/gin-gonic/gin"

	"sld-editor/internal/config"
	"sld-editor/internal/pscximport"
)

const (
	// maxPSCADCase bounds an uploaded case, maxPSCADAnswers its answers query parameter.
	maxPSCADCase    = 64 << 20
	maxPSCADAnswers = 64 << 10
)

// SetPSCADPorts gives the .pscx import its component port table.
func (s *Server) SetPSCADPorts(table slddoc.PSCADPortTable) { s.pscadPorts = table }

// pscadUpload is a request's case: parsed, and where in an uploaded zip it was.
type pscadUpload struct {
	parsed *slddoc.PSCADCase
	// entry is the case's path in the zip and leftOut the zip's other files; both empty for a plain case.
	entry   string
	leftOut []string
}

// readPSCAD reads the request body — a case, or a zip holding it, picked by the entry query parameter — answering the
// error itself when it can't. With list set, a zip of several cases and no entry answers {"cases": […]} instead.
func readPSCAD(c *gin.Context, list bool) (*pscadUpload, bool) {
	fail := func(err error) (*pscadUpload, bool) {
		status := http.StatusBadRequest
		if _, large := errors.AsType[*http.MaxBytesError](err); large || errors.Is(err, errPSCADTooLarge) {
			status, err = http.StatusRequestEntityTooLarge, errPSCADTooLarge
		}
		errJSON(c, status, err)
		return nil, false
	}
	body, err := io.ReadAll(http.MaxBytesReader(c.Writer, c.Request.Body, maxPSCADCase))
	if err != nil {
		return fail(err)
	}
	up := &pscadUpload{}
	entry := c.Query("entry")
	switch {
	case bytes.HasPrefix(body, []byte("PK")):
		z, err := openPSCADZip(body)
		if err != nil {
			return fail(err)
		}
		if list && entry == "" && len(z.cases) > 1 {
			c.JSON(http.StatusOK, gin.H{"cases": z.cases})
			return nil, false
		}
		if up.entry, err = z.pick(entry); err != nil {
			return fail(err)
		}
		up.leftOut = z.leftOut(up.entry)
		if body, err = z.read(up.entry); err != nil {
			return fail(err)
		}
	case entry != "":
		return fail(errors.New("entry is given, but the upload is not a zip"))
	}
	if up.parsed, err = slddoc.ParsePSCAD(bytes.NewReader(body)); err != nil {
		return fail(err)
	}
	return up, true
}

func (s *Server) pscadOptions() slddoc.PSCADOptions {
	s.cfgMu.RLock()
	defer s.cfgMu.RUnlock()
	return slddoc.PSCADOptions{Terminals: s.lib.Terminals(), Classes: s.lib.Classes(), Grid: s.cfg.Editor.GridSpacing,
		Mapping: maps.Clone(s.cfg.Pscx.Import)}
}

// equipmentGroups are the palette groups of the shipped configuration that hold equipment.
var equipmentGroups = []string{"Switching devices", "Grounding", "Transformers", "Generation", "Measurement",
	"Other equipment", "Protection"}

// pscadShapes are the symbols an unknown component or a source can be drawn as: the equipment, being the shapes of
// cim.classes and of the palette's equipment groups, that can be placed by itself.
func (s *Server) pscadShapes() []string {
	equipment := slices.Collect(maps.Keys(s.cfg.CIM.Classes))
	for _, group := range s.cfg.Palette {
		if slices.Contains(equipmentGroups, group.Name) {
			equipment = append(equipment, group.Items...)
		}
	}
	classes := s.lib.Classes()
	equipment = slices.DeleteFunc(equipment, func(shape string) bool {
		class, ok := classes[shape]
		return !ok || !pscximport.Placeable(class)
	})
	slices.Sort(equipment)
	return slices.Compact(equipment)
}

// pscadAnswers reads and checks the answers query parameter.
func (s *Server) pscadAnswers(c *gin.Context) (slddoc.PSCADAnswers, int, error) {
	var a slddoc.PSCADAnswers
	raw := c.Query("answers")
	if raw == "" {
		return a, 0, nil
	}
	if len(raw) > maxPSCADAnswers {
		return a, http.StatusRequestURITooLong, fmt.Errorf(
			"the import answers are %d KB, more than the %d KB accepted: change fewer defaults and correct the rest in the diagram",
			len(raw)>>10, maxPSCADAnswers>>10)
	}
	d := json.NewDecoder(bytes.NewReader([]byte(raw)))
	d.DisallowUnknownFields()
	if err := d.Decode(&a); err != nil {
		return a, http.StatusBadRequest, fmt.Errorf("answers: %w", err)
	}
	if a.Scale < 0 || a.Scale > 3 {
		return a, http.StatusBadRequest, fmt.Errorf("answers: scale %d is not 1, 2 or 3", a.Scale)
	}
	equipment := s.pscadShapes()
	shapes := slices.Collect(maps.Values(a.Sources))
	shapes = append(shapes, a.SourceShape)
	shapes = slices.AppendSeq(shapes, maps.Values(a.Unknown))
	for _, shape := range shapes {
		if shape != "" && !slices.Contains(equipment, shape) {
			return a, http.StatusBadRequest, fmt.Errorf("answers: symbol %q is not equipment that can be placed", shape)
		}
	}
	return a, 0, nil
}

// rememberPSCAD keeps the unknown components the answers ask to remember in pscx.import.
func (s *Server) rememberPSCAD(a slddoc.PSCADAnswers) error {
	add := map[string]slddoc.PSCADMapping{}
	for _, defn := range a.Remember {
		if shape := a.Unknown[defn]; shape != "" {
			add[defn] = slddoc.PSCADMapping{Kind: slddoc.PSCADPlaced, Shape: shape}
		}
	}
	s.cfgMu.Lock()
	defer s.cfgMu.Unlock()
	maps.DeleteFunc(add, func(defn string, _ slddoc.PSCADMapping) bool { _, ok := s.cfg.Pscx.Import[defn]; return ok })
	if len(add) == 0 {
		return nil
	}
	if s.configFile == "" {
		return errors.New("the configuration file is unknown")
	}
	if err := config.AppendPSCADImport(s.configFile, add); err != nil {
		return err
	}
	merged := maps.Clone(s.cfg.Pscx.Import)
	if merged == nil {
		merged = map[string]slddoc.PSCADMapping{}
	}
	maps.Copy(merged, add)
	s.cfg.Pscx.Import = merged
	return nil
}

// analyseDiagramPSCAD reads a PSCAD case (the request body, a case or a zip) and answers what its import can ask
// about, or the cases of a zip holding several.
func (s *Server) analyseDiagramPSCAD(c *gin.Context) {
	up, ok := readPSCAD(c, true)
	if !ok {
		return
	}
	analysis, err := slddoc.AnalysePSCAD(up.parsed, s.pscadPorts, s.pscadOptions())
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	c.JSON(http.StatusOK, struct {
		*slddoc.PSCADAnalysis
		// Shapes are the symbols that can be chosen for an unknown component.
		Shapes []string `json:"shapes"`
		// Entry is the case's path in the zip, "" for a plain case.
		Entry string `json:"entry,omitempty"`
	}{analysis, s.pscadShapes(), up.entry})
}

// importDiagramPSCAD draws a PSCAD case (the request body, a .pscx or a zip with the entry query parameter) as a diagram, as the answers query parameter (JSON)
// says where it differs from the defaults, answering the diagram, its import
// report, messages, the voltage classes no server preset names, and per item which source parameters went where.
func (s *Server) importDiagramPSCAD(c *gin.Context) {
	answers, status, err := s.pscadAnswers(c)
	if err != nil {
		errJSON(c, status, err)
		return
	}
	up, ok := readPSCAD(c, false)
	if !ok {
		return
	}
	opt := s.pscadOptions()
	opt.Answers = answers
	res, err := slddoc.BuildPSCAD(up.parsed, s.pscadPorts, opt)
	if err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	d := res.Diagram
	unmatched := s.applyPresetVoltageColors(d)
	for i := range unmatched {
		unmatched[i].Pages = 1
	}
	s.prepareCIM(d)
	report := newImportReport(slddoc.Report{Elements: res.Imported.Elements, Connectors: res.Imported.Connectors,
		Labels: res.Imported.Labels})
	report.Nodes = len(d.Nodes)
	for _, defn := range slices.Sorted(maps.Keys(res.Skipped)) {
		report.Skipped = append(report.Skipped, importSkippedEntry{Code: "PSCAD", Name: defn, Count: res.Skipped[defn]})
	}
	messages := []cimMessage{}
	for _, m := range res.Report.Log {
		messages = append(messages, cimMessage{Level: m.Level, Page: 1, Text: m.Text})
	}
	if len(up.leftOut) > 0 {
		messages = append(messages, cimMessage{Level: "INFO", Page: 1,
			Text: "not imported from the zip: " + strings.Join(up.leftOut, ", ")})
	}
	if err := s.rememberPSCAD(answers); err != nil {
		messages = append(messages, cimMessage{Level: "WARN", Page: 1, Text: "the component mappings were not remembered: " + err.Error()})
	}
	if unmatched == nil {
		unmatched = []unmatchedVoltage{}
	}
	c.JSON(http.StatusOK, gin.H{"pages": []importedPage{{Page: 1, Title: up.parsed.Name, Diagram: d, Report: report}},
		"messages": messages, "unmatchedVoltages": unmatched, "completeness": res.Report.Items, "openEnds": append([]slddoc.PSCADOpenEnd{}, res.Report.OpenEnds...)})
}
