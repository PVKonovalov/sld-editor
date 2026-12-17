package api

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
	"reflect"
	"slices"
	"testing"

	"github.com/PVKonovalov/slddoc"
)

func zipFiles(t *testing.T, b []byte) map[string][]byte {
	t.Helper()
	zr, err := zip.NewReader(bytes.NewReader(b), int64(len(b)))
	if err != nil {
		t.Fatal(err)
	}
	out := map[string][]byte{}
	for _, f := range zr.File {
		r, err := f.Open()
		if err != nil {
			t.Fatal(err)
		}
		if out[f.Name], err = io.ReadAll(r); err != nil {
			t.Fatal(err)
		}
		r.Close()
	}
	return out
}

func TestExportDiagramDMS(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 100, Height: 100, Title: "Title",
		Elements: []slddoc.Element{
			{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Name: "QF1", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
			{ID: 2, Class: slddoc.ClassBreaker, Shape: "41", Name: "QF1", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
		},
	}
	rec := doJSON(t, s, http.MethodPost, "/api/export/dms?name=folder/Sub", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var out dmsExport
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	if out.Filename != "Sub_DMS.zip" {
		t.Errorf("filename = %q", out.Filename)
	}
	files := zipFiles(t, out.File)
	names := make([]string, 0, len(files))
	for n := range files {
		names = append(names, n)
	}
	slices.Sort(names)
	if !slices.Equal(names, []string{"Sub.svg", "Sub.xsld", "manifest.json"}) {
		t.Fatalf("zip entries = %v", names)
	}

	loaded, err := slddoc.Load(bytes.NewReader(files["Sub.xsld"]))
	if err != nil {
		t.Fatal(err)
	}
	var again bytes.Buffer
	if err := loaded.Save(&again); err != nil || !bytes.Equal(again.Bytes(), files["Sub.xsld"]) {
		t.Errorf(".xsld does not round-trip (err %v)", err)
	}
	var svg bytes.Buffer
	_ = s.store.Render(loaded, &svg, slddoc.Static)
	if !bytes.Equal(svg.Bytes(), files["Sub.svg"]) {
		t.Error(".svg is not Render(Static) of the .xsld")
	}

	var m dmsManifest
	if err := json.Unmarshal(files["manifest.json"], &m); err != nil {
		t.Fatal(err)
	}
	hash := func(b []byte) string { h := sha256.Sum256(b); return hex.EncodeToString(h[:]) }
	if m.Format != DMSPackageFormat || m.FormatVersion != 1 || m.Diagram != "folder/Sub" || m.Title != "Title" || m.ExportedAt == "" {
		t.Errorf("manifest = %+v", m)
	}
	if m.SHA256["xsld"] != hash(files["Sub.xsld"]) || m.SHA256["svg"] != hash(files["Sub.svg"]) {
		t.Errorf("hashes = %v", m.SHA256)
	}
	codes := map[string]int{}
	for _, w := range out.Warnings {
		codes[w.Code] = w.Count
	}
	for _, w := range out.Warnings {
		if w.Code == "missingMrid" && !slices.Equal(w.Items, []DMSItem{{Kind: "element", ID: 1}, {Kind: "element", ID: 2}}) {
			t.Errorf("missingMrid items = %+v", w.Items)
		}
	}
	if codes["missingMrid"] != 2 || codes["nonUniqueNames"] != 1 || codes["noHierarchy"] != 1 {
		t.Errorf("warnings = %+v", out.Warnings)
	}
	if !reflect.DeepEqual(m.Warnings, out.Warnings) {
		t.Errorf("manifest warnings = %+v, response = %+v", m.Warnings, out.Warnings)
	}
}

// converterDiagram holds one AC/DC converter (shape 330005) of the given sides between two wires of two voltages.
func converterDiagram(sides slddoc.ConverterSides) slddoc.Diagram {
	return slddoc.Diagram{
		Width: 200, Height: 200,
		VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "400 kV", Color: "#ff0000"}, {ID: 2, Name: "220 kV", Color: "#0000ff"}},
		Nodes:          []slddoc.Node{{ID: 1, X: 100, Y: 80}, {ID: 2, X: 100, Y: 120}, {ID: 6, X: 100, Y: 20}, {ID: 7, X: 100, Y: 180}},
		Elements: []slddoc.Element{{
			ID: 3, Class: slddoc.ClassAcDcConverter, Shape: "330005", Name: "POLE-1", X: 100, Y: 100, Sides: sides,
			Ports: []slddoc.Port{{Name: "1", Node: 1}, {Name: "2", Node: 2}},
		}},
		Connectors: []slddoc.Connector{
			{ID: 4, Kind: slddoc.KindBusWork, Voltage: 1, From: 1, To: 6},
			{ID: 5, Kind: slddoc.KindBusWork, Voltage: 2, From: 2, To: 7},
		},
	}
}

// TestExportDiagramDMS_Converter checks the four combinations of a converter's sides: each reaches the .xsld as the
// stored attribute, the manifest with its kinds and CIM class, and the .svg as the halves it draws. DC/DC reads as
// AC/AC.
func TestExportDiagramDMS_Converter(t *testing.T) {
	s := newTestServer(t)
	s.cimClasses, _, _ = slddoc.NewCIMClassTable(map[string]slddoc.Class{"330005": slddoc.ClassAcDcConverter}, map[string][]string{"330005": {"CsConverter"}}, nil)
	cases := []struct {
		sides    slddoc.ConverterSides
		manifest [2]string
		halves   []string
	}{
		{"", [2]string{"AC", "AC"}, []string{`data-terminal="1" data-voltage="#ff0000"`, `data-terminal="2" data-voltage="#0000ff"`}},
		{slddoc.SidesAcAc, [2]string{"AC", "AC"}, []string{`data-terminal="1" data-voltage="#ff0000"`, `data-terminal="2" data-voltage="#0000ff"`}},
		{slddoc.SidesDcAc, [2]string{"DC", "AC"}, []string{`data-terminal="1" data-voltage="#ff0000"`, `data-terminal="2" data-voltage="#0000ff"`}},
		{slddoc.SidesAcDc, [2]string{"AC", "DC"}, []string{`data-terminal="1" data-voltage="#ff0000"`, `data-terminal="2" data-voltage="#0000ff"`}},
		{"DC/DC", [2]string{"AC", "AC"}, []string{`data-terminal="1" data-voltage="#ff0000"`, `data-terminal="2" data-voltage="#0000ff"`}},
	}
	for _, c := range cases {
		rec := doJSON(t, s, http.MethodPost, "/api/export/dms?name=Pole", converterDiagram(c.sides))
		if rec.Code != http.StatusOK {
			t.Fatalf("sides %q: status = %d, body = %s", c.sides, rec.Code, rec.Body.String())
		}
		var out dmsExport
		if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
			t.Fatal(err)
		}
		files := zipFiles(t, out.File)

		var m dmsManifest
		if err := json.Unmarshal(files["manifest.json"], &m); err != nil {
			t.Fatal(err)
		}
		if len(m.Converters) != 1 || m.Converters[0].Sides != c.manifest || m.Converters[0].Shape != "330005" ||
			!slices.Equal(m.Converters[0].CIMClasses, []string{"CsConverter"}) {
			t.Errorf("sides %q: manifest converters = %+v", c.sides, m.Converters)
		}
		loaded, err := slddoc.Load(bytes.NewReader(files["Pole.xsld"]))
		if err != nil || loaded.Elements[0].Sides != c.sides {
			t.Errorf("sides %q: .xsld sides = %q (err %v)", c.sides, loaded.Elements[0].Sides, err)
		}
		svg := string(files["Pole.svg"])
		for _, want := range c.halves {
			if !bytes.Contains([]byte(svg), []byte(want)) {
				t.Errorf("sides %q: .svg lacks %q", c.sides, want)
			}
		}
		if bytes.Contains([]byte(svg), []byte("<rect")) || bytes.Contains([]byte(svg), []byte("h 7 M")) {
			t.Errorf("sides %q: a middle \"=\" is drawn", c.sides)
		}
	}
}

// TestOpenDiagram_ConverterDCDCNormalized checks that a stored DC/DC converter opens as AC/AC with a warning, marked
// as changed so the editor saves it normalized.
func TestOpenDiagram_ConverterDCDCNormalized(t *testing.T) {
	s := newTestServer(t)
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=s/pole", converterDiagram("DC/DC")); rec.Code != http.StatusOK {
		t.Fatalf("save: %d %s", rec.Code, rec.Body.String())
	}
	opened := decode[struct {
		Diagram  slddoc.Diagram
		Repaired bool
		Warning  string
	}](t, doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=s/pole", nil).Body.String())
	if opened.Diagram.Elements[0].Sides != "" || !opened.Repaired || opened.Warning == "" {
		t.Errorf("sides %q, repaired %v, warning %q", opened.Diagram.Elements[0].Sides, opened.Repaired, opened.Warning)
	}
}

// TestDMSWarnings_GroundIsNotLoose checks that a ground, a drawing helper, is never reported as in no connection.
func TestDMSWarnings_GroundIsNotLoose(t *testing.T) {
	s := newTestServer(t)
	d := &slddoc.Diagram{
		Functions: []slddoc.Function{{ID: 10, Kind: slddoc.FunctionOther}},
		Elements: []slddoc.Element{
			{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Function: 10, Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
			{ID: 2, Class: slddoc.ClassGround, Shape: "31", Ports: []slddoc.Port{{Name: "1"}}},
			{ID: 3, Class: slddoc.ClassBreaker, Shape: "41", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
		},
	}
	for _, w := range s.dmsWarnings(d) {
		if w.Code == "noConnection" && !slices.Equal(w.Items, []DMSItem{{Kind: "element", ID: 3}}) {
			t.Errorf("noConnection items = %+v, want only element 3", w.Items)
		}
	}
}
