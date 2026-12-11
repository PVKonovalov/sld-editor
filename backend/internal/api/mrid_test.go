package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/PVKonovalov/slddoc"
)

func openDiagram(t *testing.T, s *Server, name string) openResponse {
	t.Helper()
	rec := doJSON(t, s, http.MethodGet, "/api/diagrams/open?name="+name, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("open %s: status = %d, body = %s", name, rec.Code, rec.Body.String())
	}
	var r openResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatal(err)
	}
	return r
}

// TestSaveAsRenewsMRIDs: Save As is a copy, so its equipment gets new mRIDs; saving under the same name, or moving
// the diagram, keeps them.
func TestSaveAsRenewsMRIDs(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 2,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41",
			Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}, MRID: "0198a3c0-0000-7000-8000-000000000001"}}}
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=a", d); rec.Code != http.StatusOK {
		t.Fatalf("save: %d %s", rec.Code, rec.Body.String())
	}
	if got := openDiagram(t, s, "a").Diagram.Elements[0].MRID; got != d.Elements[0].MRID {
		t.Errorf("a plain save changed the mRID: %q", got)
	}

	orig := openDiagram(t, s, "a").Diagram
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=b&from=a", orig); rec.Code != http.StatusOK {
		t.Fatalf("save as: %d %s", rec.Code, rec.Body.String())
	}
	copied := openDiagram(t, s, "b").Diagram
	if copied.Elements[0].MRID == "" || copied.Elements[0].MRID == orig.Elements[0].MRID {
		t.Errorf("the copy's mRID = %q, want a new one (original %q)", copied.Elements[0].MRID, orig.Elements[0].MRID)
	}
	if got := openDiagram(t, s, "a").Diagram.Elements[0].MRID; got != orig.Elements[0].MRID {
		t.Errorf("Save As changed the original's mRID: %q", got)
	}

	if rec := doJSON(t, s, http.MethodPost, "/api/diagrams/rename?from=b&to=c", nil); rec.Code != http.StatusOK && rec.Code != http.StatusNoContent {
		t.Fatalf("rename: %d %s", rec.Code, rec.Body.String())
	}
	if got := openDiagram(t, s, "c").Diagram.Elements[0].MRID; got != copied.Elements[0].MRID {
		t.Errorf("renaming changed the mRID: %q", got)
	}
}

func TestImportXMLAssignsMRIDs(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 3,
		Elements: []slddoc.Element{
			{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", MRID: "x", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
			{ID: 2, Class: slddoc.ClassBreaker, Shape: "41", MRID: "x", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}},
		}}
	rec := doJSON(t, s, http.MethodPost, "/api/export/xml", d)
	var b struct {
		Diagram       slddoc.Diagram     `json:"diagram"`
		MRIDDuplicate []slddoc.MRIDGroup `json:"mridDuplicates"`
	}
	req := httptest.NewRequest(http.MethodPost, "/api/import/xml", bytes.NewReader(rec.Body.Bytes()))
	imp := httptest.NewRecorder()
	s.Handler().ServeHTTP(imp, req)
	if err := json.Unmarshal(imp.Body.Bytes(), &b); err != nil {
		t.Fatal(err)
	}
	if len(b.MRIDDuplicate) != 1 || b.Diagram.Elements[1].MRID == "x" || b.Diagram.Elements[1].MRID == "" {
		t.Errorf("import: duplicates %+v, mRIDs %q %q", b.MRIDDuplicate, b.Diagram.Elements[0].MRID, b.Diagram.Elements[1].MRID)
	}
}
