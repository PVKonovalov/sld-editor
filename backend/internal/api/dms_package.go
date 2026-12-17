package api

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"path"
	"runtime/debug"
	"slices"
	"strings"
	"time"

	"github.com/PVKonovalov/slddoc"
	"github.com/gin-gonic/gin"
)

// DMSPackageFormat is the manifest's format; DMSPackageVersion its formatVersion.
const (
	DMSPackageFormat  = "sld-editor-dms-package"
	DMSPackageVersion = 1
)

// DMSItem points at an element or a connector of the diagram (Kind "element" or "connector") by its id.
type DMSItem struct {
	Kind string `json:"kind"`
	ID   int    `json:"id"`
}

// DMSWarning is a check the package failed, shown to the user and listed in the manifest. Code names the check, Count
// how many findings it made and Items the elements and connectors they are on, when the check can name them.
type DMSWarning struct {
	Code  string    `json:"code"`
	Count int       `json:"count"`
	Items []DMSItem `json:"items,omitempty"`
}

// dmsManifest is manifest.json of the package.
type dmsManifest struct {
	Format        string            `json:"format"`
	FormatVersion int               `json:"formatVersion"`
	Diagram       string            `json:"diagram"`
	Title         string            `json:"title,omitempty"`
	ExportedAt    string            `json:"exportedAt"`
	EditorVersion string            `json:"editorVersion"`
	SlddocVersion string            `json:"slddocVersion,omitempty"`
	SHA256        map[string]string `json:"sha256"`
	RenderWarning string            `json:"renderWarning,omitempty"`
	Warnings      []DMSWarning      `json:"warnings"`
	Converters    []dmsConverter    `json:"converters,omitempty"`
}

// dmsConverter is one AC/DC converter of the diagram: Sides the kind of its terminal 1 and terminal 2 ("AC" or "DC"),
// CIMClasses what the shape exports as.
type dmsConverter struct {
	ID         int       `json:"id"`
	MRID       string    `json:"mrid,omitempty"`
	Name       string    `json:"name,omitempty"`
	Shape      string    `json:"shape"`
	CIMClasses []string  `json:"cimClasses,omitempty"`
	Sides      [2]string `json:"sides"`
}

// dmsConverters lists the AC/DC converters of d for the manifest.
func (s *Server) dmsConverters(d *slddoc.Diagram) []dmsConverter {
	var out []dmsConverter
	for i := range d.Elements {
		e := &d.Elements[i]
		if e.Class != slddoc.ClassAcDcConverter {
			continue
		}
		c := dmsConverter{ID: e.ID, MRID: e.MRID, Name: e.Name, Shape: e.Shape, CIMClasses: s.cimClasses.Of(e.Shape), Sides: [2]string{"AC", "AC"}}
		switch e.Sides {
		case slddoc.SidesDcAc:
			c.Sides[0] = "DC"
		case slddoc.SidesAcDc:
			c.Sides[1] = "DC"
		}
		out = append(out, c)
	}
	return out
}

// dmsExport answers POST /export/dms: the zip, its file name and the warnings.
type dmsExport struct {
	Filename string       `json:"filename"`
	File     []byte       `json:"file"`
	Warnings []DMSWarning `json:"warnings"`
}

// exportDiagramDMS is POST /export/dms?name=: the posted diagram as one zip for the DMS, holding <base>.xsld (as Save
// writes it), <base>.svg (Render in Static mode, as the saved .svg) and manifest.json with their SHA-256 hashes.
// Failed checks (dmsWarnings) don't stop the package. The client sends only a saved diagram.
func (s *Server) exportDiagramDMS(c *gin.Context) {
	var d slddoc.Diagram
	if err := c.ShouldBindJSON(&d); err != nil {
		errJSON(c, http.StatusBadRequest, err)
		return
	}
	name := c.Query("name")
	base := path.Base(name)
	if name == "" {
		base = "diagram"
	}

	var xsld bytes.Buffer
	if err := d.Save(&xsld); err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	var svg bytes.Buffer
	renderErr := s.store.Render(&d, &svg, slddoc.Static)

	sum := func(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }
	exported := time.Now().UTC()
	warnings := s.dmsWarnings(&d)
	manifest := dmsManifest{
		Format:        DMSPackageFormat,
		FormatVersion: DMSPackageVersion,
		Diagram:       name,
		Title:         d.Title,
		ExportedAt:    exported.Format(time.RFC3339),
		EditorVersion: strings.TrimPrefix(s.store.Generator(), "sld-editor "),
		SlddocVersion: slddocVersion(),
		SHA256:        map[string]string{"xsld": sum(xsld.Bytes()), "svg": sum(svg.Bytes())},
		Warnings:      warnings,
		Converters:    s.dmsConverters(&d),
	}
	if renderErr != nil {
		manifest.RenderWarning = renderErr.Error()
	}
	manifestJSON, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}

	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, f := range []struct {
		name string
		data []byte
	}{{base + ".xsld", xsld.Bytes()}, {base + ".svg", svg.Bytes()}, {"manifest.json", manifestJSON}} {
		w, err := zw.CreateHeader(&zip.FileHeader{Name: f.name, Method: zip.Deflate, Modified: exported})
		if err == nil {
			_, err = w.Write(f.data)
		}
		if err != nil {
			errJSON(c, http.StatusInternalServerError, err)
			return
		}
	}
	if err := zw.Close(); err != nil {
		errJSON(c, http.StatusInternalServerError, err)
		return
	}
	c.JSON(http.StatusOK, dmsExport{Filename: base + "_DMS.zip", File: buf.Bytes(), Warnings: warnings})
}

// dmsWarnings runs the checks a package for the DMS is warned about: items without an mRID, mRIDs held by several
// items, names that are not unique, windings out of order, no saved hierarchy and equipment (not drawing helpers) in no connection. Only
// failed checks are listed.
func (s *Server) dmsWarnings(d *slddoc.Diagram) []DMSWarning {
	skip := s.nameCheckSkip()
	out := []DMSWarning{}
	add := func(code string, n int, items []DMSItem) {
		if n > 0 {
			out = append(out, DMSWarning{Code: code, Count: n, Items: items})
		}
	}
	missing := slddoc.MissingMRIDs(d)
	add("missingMrid", len(missing), mridWarningItems(d, missing))
	duplicates := slddoc.DuplicateMRIDs(d)
	var held []slddoc.MRIDItem
	for _, g := range duplicates {
		held = append(held, g.Items...)
	}
	add("duplicateMrid", len(duplicates), mridWarningItems(d, held))
	add("nonUniqueNames", len(slddoc.CheckNames(d, slddoc.NameOptions{Skip: skip}).Conflicts), nil)
	wo := slddoc.CheckWindingOrder(d)
	add("windingOrder", len(wo.Misordered)+len(wo.Unknown), nil)
	if len(d.Functions) == 0 {
		add("noHierarchy", 1, nil)
		return out
	}
	known := map[int]bool{}
	for _, f := range d.Functions {
		known[f.ID] = true
	}
	var loose []DMSItem
	for _, e := range d.Elements {
		if (len(e.Ports) > 0 || len(e.Windings) > 0) && !known[e.Function] && !slices.Contains(skip, e.Shape) && !drawingHelpers[e.Class] {
			loose = append(loose, DMSItem{Kind: "element", ID: e.ID})
		}
	}
	add("noConnection", len(loose), loose)
	return out
}

// drawingHelpers are the classes of drawing helpers (the frontend's helperClasses.ts, those with ports): they follow
// the connection they lie in but never belong to one, so they are never in no connection.
var drawingHelpers = map[slddoc.Class]bool{
	slddoc.ClassJunctionPoint: true, slddoc.ClassNonIntersection: true, slddoc.ClassFork: true, slddoc.ClassGround: true,
	slddoc.ClassChassis: true, slddoc.ClassHalfChassis: true, slddoc.ClassCableConnector: true, slddoc.ClassCableJoint: true,
	slddoc.ClassConnectorPoint: true, slddoc.ClassConnectorArrow: true, slddoc.ClassTwoTerminalBox: true,
}

// mridWarningItems maps mRID holders of d to the elements and connectors they sit on, each once (a winding to its
// transformer).
func mridWarningItems(d *slddoc.Diagram, held []slddoc.MRIDItem) []DMSItem {
	var out []DMSItem
	seen := map[DMSItem]bool{}
	for _, h := range held {
		it := DMSItem{Kind: "element"}
		if h.Kind == "connector" {
			it = DMSItem{Kind: "connector", ID: d.Connectors[h.Index].ID}
		} else {
			it.ID = d.Elements[h.Index].ID
		}
		if !seen[it] {
			seen[it] = true
			out = append(out, it)
		}
	}
	return out
}

// slddocVersion is the slddoc module version of this build, "" when the build doesn't record it.
func slddocVersion() string {
	info, ok := debug.ReadBuildInfo()
	if !ok {
		return ""
	}
	for _, m := range info.Deps {
		if m.Path == "github.com/PVKonovalov/slddoc" {
			if m.Replace != nil && m.Replace.Version != "" {
				return m.Replace.Version
			}
			return m.Version
		}
	}
	return ""
}
