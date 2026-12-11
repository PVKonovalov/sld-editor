package api

import (
	"encoding/json"
	"net/http"
	"testing"

	"github.com/PVKonovalov/slddoc"

	"sld-editor/internal/config"
)

func TestPlanDesignations(t *testing.T) {
	s := newTestServer(t)
	s.cfg.LetterCodes = map[string]string{"41": "QA", "24": "WC"}
	s.cfg.Designations = config.Designations{
		VoltageLevels:       []config.VoltageLevelCode{{MaxKV: 10, Code: "K"}},
		FallbackVoltageCode: "V",
		Units:               map[string]config.UnitCode{},
	}
	for k := range config.DesignationUnitKinds {
		s.cfg.Designations.Units[k] = config.UnitCode{Code: "H", Digits: 2}
	}
	s.cfg.Designations.Units["busbar"] = config.UnitCode{Code: "W"}
	d := slddoc.Diagram{
		VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "10 kV", Color: "#962896"}},
		Nodes:          []slddoc.Node{{ID: 2, X: 100, Y: 100}, {ID: 3, X: 100, Y: 140}},
		Elements: []slddoc.Element{
			{ID: 4, Class: slddoc.ClassBusBarSection, Shape: "24", Voltage: 1, Ports: []slddoc.Port{{Name: "1", Node: 2}},
				Points: []slddoc.Point{{X: 0, Y: 100}, {X: 200, Y: 100}}},
			{ID: 5, Class: slddoc.ClassBreaker, Shape: "41", Voltage: 1, X: 100, Y: 120,
				Ports: []slddoc.Port{{Name: "1", Node: 2}, {Name: "2", Node: 3}}},
		},
		LastID: 5,
	}
	rec := doJSON(t, s, http.MethodPost, "/api/designations", designationRequest{Diagram: d})
	if rec.Code != http.StatusOK {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	var plan slddoc.DesignationPlan
	if err := json.Unmarshal(rec.Body.Bytes(), &plan); err != nil {
		t.Fatal(err)
	}
	got := map[int]string{}
	for _, r := range plan.Rows {
		got[r.Element] = r.Name
	}
	if got[4] != "=K1=W1-WC1" || got[5] != "=K1=H01-QA1" || len(plan.Functions) != 3 {
		t.Errorf("plan = %+v", plan)
	}
}

func TestPlanDesignations_LevelMembers(t *testing.T) {
	s := newTestServer(t)
	s.cfg.LetterCodes = map[string]string{"41": "QA"}
	s.cfg.Designations = config.Designations{
		VoltageLevels:       []config.VoltageLevelCode{{MaxKV: 10, Code: "K"}},
		FallbackVoltageCode: "V",
		Units:               map[string]config.UnitCode{},
	}
	for k := range config.DesignationUnitKinds {
		s.cfg.Designations.Units[k] = config.UnitCode{Code: "H", Digits: 2}
	}
	d := slddoc.Diagram{
		VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "10 kV", Color: "#962896"}},
		Nodes:          []slddoc.Node{{ID: 2, X: 100, Y: 100}, {ID: 3, X: 100, Y: 140}},
		Elements: []slddoc.Element{
			{ID: 4, Class: slddoc.ClassBusBarSection, Shape: "24", Voltage: 1, Ports: []slddoc.Port{{Name: "1", Node: 2}},
				Points: []slddoc.Point{{X: 0, Y: 100}, {X: 200, Y: 100}}},
			{ID: 5, Class: slddoc.ClassBreaker, Shape: "41", Voltage: 1, X: 100, Y: 120,
				Ports: []slddoc.Port{{Name: "1", Node: 2}, {Name: "2", Node: 3}}},
		},
		LastID: 5,
	}
	rec := doJSON(t, s, http.MethodPost, "/api/designations", designationRequest{Diagram: d})
	if rec.Code != http.StatusOK {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	var plan slddoc.DesignationPlan
	if err := json.Unmarshal(rec.Body.Bytes(), &plan); err != nil {
		t.Fatal(err)
	}
	if len(plan.Levels) != 1 || plan.Levels[0].Element != 4 || slddoc.FunctionDesignation(plan.Functions, plan.Levels[0].Function) != "=K1" {
		t.Errorf("the busbar should lie in =K1: %+v", plan)
	}
}

func TestDesignateOptions_EndClasses(t *testing.T) {
	s := newTestServer(t)
	s.cfg.Designations.EndClasses = []string{"Load"}
	if got := s.designateOptions(10).EndClasses; len(got) != 1 || got[0] != slddoc.ClassLoad {
		t.Errorf("end classes = %v", got)
	}
}

func TestBuildHierarchy_Pool(t *testing.T) {
	s := newTestServer(t)
	s.cfg.LetterCodes = map[string]string{"41": "QA", "24": "WC"}
	s.cfg.Designations = config.Designations{
		VoltageLevels:       []config.VoltageLevelCode{{MaxKV: 10, Code: "K"}},
		FallbackVoltageCode: "V",
		Units:               map[string]config.UnitCode{},
	}
	for k := range config.DesignationUnitKinds {
		s.cfg.Designations.Units[k] = config.UnitCode{Code: "H", Digits: 2}
	}
	port := func(name string, node int) slddoc.Port { return slddoc.Port{Name: name, Node: node} }
	bus := func(id int, y float64, nodes ...int) slddoc.Element {
		e := slddoc.Element{ID: id, Class: slddoc.ClassBusBarSection, Shape: "24", Voltage: 1, Points: []slddoc.Point{{X: 0, Y: y}, {X: 400, Y: y}}}
		for i, n := range nodes {
			e.Ports = append(e.Ports, port(string(rune('1'+i)), n))
		}
		return e
	}
	breaker := func(id int, x, y float64, a, b int) slddoc.Element {
		return slddoc.Element{ID: id, Class: slddoc.ClassBreaker, Shape: "41", Voltage: 1, X: x, Y: y, Ports: []slddoc.Port{port("1", a), port("2", b)}}
	}
	// a breaker-and-a-half diameter between two busbars, a line at each end of the middle breaker (ids 10, 11, 12)
	d := slddoc.Diagram{
		VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "10 kV", Color: "#962896"}},
		Nodes:          []slddoc.Node{{ID: 2, X: 100, Y: 100}, {ID: 3, X: 100, Y: 300}, {ID: 4, X: 100, Y: 160}, {ID: 5, X: 200, Y: 160}, {ID: 6, X: 300, Y: 160}, {ID: 7, X: 300, Y: 260}},
		Elements: []slddoc.Element{
			bus(4, 100, 2), bus(5, 300, 3),
			breaker(10, 100, 130, 2, 4), breaker(11, 150, 160, 4, 5), breaker(12, 200, 230, 5, 3),
		},
		Connectors: []slddoc.Connector{
			{ID: 20, Kind: slddoc.KindOverheadLine, From: 4, To: 6, Voltage: 1},
			{ID: 21, Kind: slddoc.KindOverheadLine, From: 5, To: 7, Voltage: 1},
		},
		LastID: 30,
	}
	rec := doJSON(t, s, http.MethodPost, "/api/hierarchy/build", d)
	var h slddoc.Hierarchy
	if err := json.Unmarshal(rec.Body.Bytes(), &h); err != nil {
		t.Fatal(err)
	}
	fn := map[int]int{}
	for _, a := range h.Assign {
		fn[a.Element] = a.Function
	}
	if fn[10] == 0 || fn[12] == 0 || fn[10] == fn[12] {
		t.Errorf("each outer breaker belongs to its own line: %+v", h.Assign)
	}
	if len(h.Pool) != 1 || h.Pool[0].Element != 11 || fn[11] != 0 {
		t.Errorf("the middle breaker is the pool: %+v", h.Pool)
	}
	for i := range d.Elements {
		if d.Elements[i].ID == 11 {
			d.Elements[i].Pinned = true
		}
	}
	rec = doJSON(t, s, http.MethodPost, "/api/hierarchy/build", d)
	h = slddoc.Hierarchy{}
	if err := json.Unmarshal(rec.Body.Bytes(), &h); err != nil {
		t.Fatal(err)
	}
	if len(h.Pool) != 1 || h.Pool[0].Element != 11 {
		t.Errorf("a pinned element without a function stays in the pool: %+v", h.Pool)
	}
}

func TestBuildHierarchyEndpoint(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		VoltageClasses: []slddoc.VoltageClass{{ID: 1, Name: "10 kV", Color: "#962896"}},
		Nodes:          []slddoc.Node{{ID: 2, X: 100, Y: 100}, {ID: 3, X: 100, Y: 140}},
		Elements: []slddoc.Element{
			{ID: 4, Class: slddoc.ClassBusBarSection, Shape: "24", Name: "BUS1", Voltage: 1, Ports: []slddoc.Port{{Name: "1", Node: 2}}, Points: []slddoc.Point{{X: 0, Y: 100}, {X: 200, Y: 100}}},
			{ID: 5, Class: slddoc.ClassBreaker, Shape: "41", Name: "QF1", Voltage: 1, X: 100, Y: 120, Ports: []slddoc.Port{{Name: "1", Node: 2}, {Name: "2", Node: 3}}},
		},
		Connectors: []slddoc.Connector{{ID: 6, Kind: slddoc.KindOverheadLine, From: 3, To: 7, Name: "Line 1", Voltage: 1}},
		LastID:     7,
	}
	rec := doJSON(t, s, http.MethodPost, "/api/hierarchy/build", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	var h slddoc.Hierarchy
	if err := json.Unmarshal(rec.Body.Bytes(), &h); err != nil {
		t.Fatal(err)
	}
	names := map[string]bool{}
	for _, f := range h.Functions {
		names[f.Name] = true
	}
	if !names["10 kV"] || !names["BUS1"] || !names["Line 1"] || len(h.Assign) < 2 {
		t.Errorf("hierarchy = %+v", h)
	}
	if d.Elements[1].Name != "QF1" || len(d.Functions) != 0 {
		t.Error("nothing is renamed")
	}
}
