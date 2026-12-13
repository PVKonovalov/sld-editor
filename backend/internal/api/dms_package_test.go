package api

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net/http"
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
	if codes["missingMrid"] != 2 || codes["nonUniqueNames"] != 1 || codes["noHierarchy"] != 1 {
		t.Errorf("warnings = %+v", out.Warnings)
	}
	if !slices.Equal(m.Warnings, out.Warnings) {
		t.Errorf("manifest warnings = %+v, response = %+v", m.Warnings, out.Warnings)
	}
}
