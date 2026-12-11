package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"sld-editor/internal/config"
	"strings"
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

// TestImportXMLReportsMRIDsOfOtherDiagrams: a file whose equipment mRIDs a stored diagram holds too (a copy made
// outside the editor) is reported with the diagrams' names; renewing gives every item a new mRID.
func TestImportXMLReportsMRIDsOfOtherDiagrams(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 1,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Name: "QF1",
			Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}, MRID: "0198a3c0-0000-7000-8000-000000000001"}}}
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=folder/original", d); rec.Code != http.StatusOK {
		t.Fatalf("save: %d %s", rec.Code, rec.Body.String())
	}
	exported := doJSON(t, s, http.MethodPost, "/api/export/xml", d)
	req := httptest.NewRequest(http.MethodPost, "/api/import/xml", bytes.NewReader(exported.Body.Bytes()))
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	var r struct {
		Diagram   slddoc.Diagram `json:"diagram"`
		Conflicts []struct {
			MRID     string   `json:"mrid"`
			Name     string   `json:"name"`
			Diagrams []string `json:"diagrams"`
		} `json:"mridConflicts"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatal(err)
	}
	if len(r.Conflicts) != 1 || r.Conflicts[0].Name != "QF1" || len(r.Conflicts[0].Diagrams) != 1 || r.Conflicts[0].Diagrams[0] != "folder/original" {
		t.Fatalf("conflicts = %+v", r.Conflicts)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/renew-mrids", r.Diagram)
	var renewed struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &renewed); err != nil {
		t.Fatal(err)
	}
	if got := renewed.Diagram.Elements[0].MRID; got == "" || got == d.Elements[0].MRID {
		t.Errorf("renewed mRID = %q, want a new one", got)
	}
}

// TestSaveWarnsOfMissingMRIDs: a save generates no mRID (the client would not know it) and says what is missing.
func TestSaveWarnsOfMissingMRIDs(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 1,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}}}}
	rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=a", d)
	var r struct {
		Diagram slddoc.Diagram `json:"diagram"`
		Warning string         `json:"warning"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatal(err)
	}
	if r.Diagram.Elements[0].MRID != "" || !strings.Contains(r.Warning, "no mRID") {
		t.Errorf("mRID %q, warning %q; want none generated and a warning", r.Diagram.Elements[0].MRID, r.Warning)
	}
}

// TestSharedMRIDsWarnedOnSave: a diagram holding an mRID another stored diagram holds (a cut whose source was never
// saved) is saved with a warning naming it, and /mrids/holders tells which diagrams hold given mRIDs.
func TestSharedMRIDsWarnedOnSave(t *testing.T) {
	s := newTestServer(t)
	const m = "0198a3c0-0000-7000-8000-000000000009"
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 1,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}, MRID: m}}}
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=source", d); rec.Code != http.StatusOK {
		t.Fatalf("save: %d %s", rec.Code, rec.Body.String())
	}
	rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=target", d)
	var r struct {
		Warning string `json:"warning"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(r.Warning, "source") || strings.Contains(r.Warning, "target") {
		t.Errorf("warning = %q, want it to name the other diagram only", r.Warning)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/mrids/holders?except=target", []string{m, "unused"})
	var h struct {
		Holders map[string][]string `json:"holders"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &h); err != nil {
		t.Fatal(err)
	}
	if got := h.Holders[m]; len(got) != 1 || got[0] != "source" || len(h.Holders) != 1 {
		t.Errorf("holders = %+v", h.Holders)
	}
	// An overwritten diagram is read again.
	d.Elements[0].MRID = "0198a3c0-0000-7000-8000-00000000000a"
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=source", d); rec.Code != http.StatusOK {
		t.Fatal(rec.Body.String())
	}
	rec = doJSON(t, s, http.MethodPost, "/api/mrids/holders?except=target", []string{m})
	var after struct {
		Holders map[string][]string `json:"holders"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &after); err != nil || len(after.Holders) != 0 {
		t.Errorf("after the source changed: holders = %+v, err %v", after.Holders, err)
	}
}

// TestSaveRecordsMRIDChanges: the changes a client sends with its diagram are written as the children of that
// save's revision, come back cleared, and stay in the history of later saves.
func TestSaveRecordsMRIDChanges(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 1,
		Elements:    []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Ports: []slddoc.Port{{Name: "1"}, {Name: "2"}}, MRID: "owner-given"}},
		MRIDChanges: []slddoc.MRIDChange{{Item: 1, From: "0198a3c0-0000-7000-8000-000000000001", To: "owner-given"}}}
	rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=a", d)
	var saved struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &saved); err != nil {
		t.Fatal(err)
	}
	if len(saved.Diagram.MRIDChanges) != 0 {
		t.Errorf("the response still carries the pending changes: %+v", saved.Diagram.MRIDChanges)
	}
	h := saved.Diagram.History
	if len(h) != 1 || len(h[0].MRIDChanges) != 1 || h[0].MRIDChanges[0].To != "owner-given" {
		t.Fatalf("history = %+v", h)
	}

	// A later save without changes keeps the record, and adds a revision with none.
	saved.Diagram.Elements[0].Name = "QF1"
	rec = doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=a", saved.Diagram)
	var again struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &again); err != nil {
		t.Fatal(err)
	}
	h = openDiagram(t, s, "a").Diagram.History
	if len(h) != 2 || len(h[0].MRIDChanges) != 1 || len(h[1].MRIDChanges) != 0 {
		t.Errorf("history after a second save = %+v", h)
	}

	// Save As is a copy: nothing of the original's changes is carried over.
	orig := openDiagram(t, s, "a").Diagram
	doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=b&from=a", orig)
	for _, r := range openDiagram(t, s, "b").Diagram.History {
		if len(r.MRIDChanges) != 0 {
			t.Errorf("the copy kept the original's mRID changes: %+v", r)
		}
	}
}

func TestCheckNamesEndpointAndSaveWarning(t *testing.T) {
	s := newTestServer(t)
	ports := []slddoc.Port{{Name: "1"}, {Name: "2"}}
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 2, Elements: []slddoc.Element{
		{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Name: "QF1", Ports: ports},
		{ID: 2, Class: slddoc.ClassBreaker, Shape: "41", Name: "qf1", Ports: ports},
	}}
	rec := doJSON(t, s, http.MethodPost, "/api/names/check", d)
	var rep struct {
		Conflicts  []slddoc.NameConflict `json:"conflicts"`
		Lookalikes map[string]string     `json:"lookalikes"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &rep); err != nil {
		t.Fatal(err)
	}
	if len(rep.Conflicts) != 1 || len(rep.Conflicts[0].Items) != 2 || rep.Lookalikes["В"] != "B" {
		t.Errorf("report = %+v", rep)
	}
	rec = doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=n", d)
	var saved struct {
		Warning string `json:"warning"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &saved); err != nil {
		t.Fatal(err)
	}
	if rec.Code != http.StatusOK || !strings.Contains(saved.Warning, "names are not unique") {
		t.Errorf("save: %d warning %q (saving must not be refused)", rec.Code, saved.Warning)
	}
}

func TestWindingOrderEndpoints(t *testing.T) {
	s := newTestServer(t)
	kv := func(v float64) *float64 { return &v }
	d := slddoc.Diagram{Width: 100, Height: 100, LastID: 5, Nodes: []slddoc.Node{{ID: 2}, {ID: 3}},
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassPowerTransformer, Shape: "47", Name: "T1",
			Ports:    []slddoc.Port{{Name: "1", Node: 2}, {Name: "2", Node: 3}},
			Windings: []slddoc.TransformerWinding{{RatedU: kv(10)}, {RatedU: kv(110)}}}}}
	rec := doJSON(t, s, http.MethodPost, "/api/windings/check", d)
	var rep slddoc.WindingOrderReport
	if err := json.Unmarshal(rec.Body.Bytes(), &rep); err != nil || len(rep.Misordered) != 1 || rep.Misordered[0].Element != 1 {
		t.Fatalf("check: %v %+v", err, rep)
	}
	rec = doJSON(t, s, http.MethodPost, "/api/windings/reorder", reorderWindingsRequest{Diagram: d})
	var out struct {
		Diagram slddoc.Diagram `json:"diagram"`
		Changed int            `json:"changed"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatal(err)
	}
	w := out.Diagram.Elements[0].Windings
	if out.Changed != 1 || *w[0].RatedU != 110 || w[0].Slot != 2 || out.Diagram.Elements[0].Ports[0].Node != 3 {
		t.Errorf("reorder: changed %d, windings %+v, ports %+v", out.Changed, w, out.Diagram.Elements[0].Ports)
	}
}

// TestDesignationsAfterMove: the contract the Connections panel relies on: an element moved to another connection (its
// function changed, name kept) is renamed by a designation request scoped to it with renumbering, and until then Check
// names lists it as not matching its connection.
func TestDesignationsAfterMove(t *testing.T) {
	s := newTestServer(t)
	s.cfg.LetterCodes = map[string]string{"41": "QA"}
	s.cfg.Designations = config.Designations{FallbackVoltageCode: "V", Units: map[string]config.UnitCode{}}
	for k := range config.DesignationUnitKinds {
		s.cfg.Designations.Units[k] = config.UnitCode{Code: "H", Digits: 2}
	}
	ports := []slddoc.Port{{Name: "1", Node: 1}, {Name: "2", Node: 2}}
	d := slddoc.Diagram{Width: 400, Height: 400, LastID: 20,
		Nodes: []slddoc.Node{{ID: 1, X: 100, Y: 100}, {ID: 2, X: 100, Y: 140}},
		Functions: []slddoc.Function{
			{ID: 5, Kind: slddoc.FunctionVoltageLevel, Code: "E", Number: 1},
			{ID: 6, Parent: 5, Kind: slddoc.FunctionOutgoingFeeder, Code: "H", Number: 1, Digits: 2},
			{ID: 7, Parent: 5, Kind: slddoc.FunctionOutgoingFeeder, Code: "H", Number: 2, Digits: 2}},
		Elements: []slddoc.Element{{ID: 10, Class: slddoc.ClassBreaker, Shape: "41", Name: "=E1=H01-QA1", Function: 7, X: 100, Y: 120, Ports: ports}}}
	rec := doJSON(t, s, http.MethodPost, "/api/names/check", d)
	var rep struct {
		Mismatched []slddoc.NameMismatch `json:"mismatched"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &rep); err != nil || len(rep.Mismatched) != 1 || rep.Mismatched[0].Expected != "=E1=H02" {
		t.Fatalf("mismatched: %v %+v", err, rep)
	}
	rec = doJSON(t, s, http.MethodPost, "/api/designations", designationRequest{Diagram: d, Scope: []int{10}, Renumber: true})
	var plan slddoc.DesignationPlan
	if err := json.Unmarshal(rec.Body.Bytes(), &plan); err != nil {
		t.Fatal(err)
	}
	if len(plan.Rows) != 1 || plan.Rows[0].Function != 7 || !strings.HasPrefix(plan.Rows[0].Name, "=E1=H02-") {
		t.Errorf("rows = %+v", plan.Rows)
	}
}
