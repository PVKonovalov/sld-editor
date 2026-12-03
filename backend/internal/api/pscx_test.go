package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/PVKonovalov/slddoc"

	"sld-editor/internal/pscximport"
)

func TestImportPSCAD(t *testing.T) {
	s, lib := newCIMTestServer(t)
	table, err := pscximport.LoadPorts("../../assets/pscx_ports.yaml")
	if err != nil {
		t.Fatal(err)
	}
	if err := pscximport.ValidateMapping(s.cfg.Pscx.Import, table, lib.Classes()); err != nil {
		t.Fatal(err)
	}
	if len(s.cfg.Pscx.Import) == 0 {
		t.Fatal("the shipped config maps nothing")
	}
	s.SetPSCADPorts(table)
	for _, name := range []string{"ieee_09_bus", "ieee_30_bus", "ieee_39_bus", "ieee_118_bus"} {
		body, err := os.ReadFile("../../../../slddoc/internal/pscx/testdata/" + name + ".pscx")
		if err != nil {
			t.Fatal(err)
		}
		w := httptest.NewRecorder()
		s.router.ServeHTTP(w, httptest.NewRequest(http.MethodPost, "/api/import/pscx", bytes.NewReader(body)))
		if w.Code != http.StatusOK {
			t.Fatalf("%s: %d %s", name, w.Code, w.Body)
		}
		var out struct {
			Pages        []importedPage   `json:"pages"`
			Completeness []map[string]any `json:"completeness"`
		}
		if err := json.Unmarshal(w.Body.Bytes(), &out); err != nil {
			t.Fatal(err)
		}
		if len(out.Pages) != 1 || len(out.Pages[0].Diagram.Elements) == 0 || len(out.Completeness) == 0 {
			t.Fatalf("%s: empty answer", name)
		}
		for _, vc := range out.Pages[0].Diagram.VoltageClasses {
			if vc.Color == "" {
				t.Errorf("%s: voltage class %s has no color", name, vc.Name)
			}
		}
	}
	bad := map[string]slddoc.PSCADMapping{"master:ground": {Kind: slddoc.PSCADLoad, Shape: "330001"}}
	if pscximport.ValidateMapping(bad, table, lib.Classes()) == nil {
		t.Error("a load without port P is accepted")
	}
}

func TestPSCADAnswers(t *testing.T) {
	s, _ := newCIMTestServer(t)
	table, err := pscximport.LoadPorts("../../assets/pscx_ports.yaml")
	if err != nil {
		t.Fatal(err)
	}
	s.SetPSCADPorts(table)
	file := filepath.Join(t.TempDir(), "c.yaml")
	if err := os.WriteFile(file, []byte("pscx:\n  ports: \"p.yaml\"\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	s.SetConfigFile(file)
	body, err := os.ReadFile("../../../../slddoc/internal/pscx/testdata/ieee_09_bus.pscx")
	if err != nil {
		t.Fatal(err)
	}
	post := func(path string) *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		s.router.ServeHTTP(w, httptest.NewRequest(http.MethodPost, path, bytes.NewReader(body)))
		return w
	}
	w := post("/api/import/pscx/analyse")
	var a slddoc.PSCADAnalysis
	if err := json.Unmarshal(w.Body.Bytes(), &a); err != nil || w.Code != http.StatusOK || len(a.Sources) != 3 || len(a.Buses) != 9 {
		t.Fatalf("analyse: %d %v %s", w.Code, err, w.Body)
	}
	var shapes struct{ Shapes []string }
	if err := json.Unmarshal(w.Body.Bytes(), &shapes); err != nil {
		t.Fatal(err)
	}
	for shape, want := range map[string]bool{"41": true, "388": true, "38": true, "3": false, "7": false, "24": false, "47": false, "106": false} {
		if slices.Contains(shapes.Shapes, shape) != want {
			t.Errorf("shape %s offered = %v", shape, !want)
		}
	}
	build := func(answers string) *httptest.ResponseRecorder {
		return post("/api/import/pscx?answers=" + url.QueryEscape(answers))
	}
	w = build(`{"sourceShape":"330002","scale":2}`)
	if w.Code != http.StatusOK || !strings.Contains(w.Body.String(), `"330002"`) {
		t.Errorf("answers not applied: %d", w.Code)
	}
	for answers, want := range map[string]int{
		`{"scale":4}`:          http.StatusBadRequest,
		`{"nonsense":1}`:       http.StatusBadRequest,
		`{"sourceShape":"24"}`: http.StatusBadRequest,
		// A drawing shape is not equipment.
		`{"unknown":{"master:breaker1":"3"}}`:                             http.StatusBadRequest,
		`{"followName":["` + strings.Repeat("x", maxPSCADAnswers) + `"]}`: http.StatusRequestURITooLong,
	} {
		if w := build(answers); w.Code != want || !strings.Contains(w.Body.String(), "error") {
			t.Errorf("%.30s: %d, want %d: %.200s", answers, w.Code, want, w.Body)
		}
	}
	if w := build(`{"unknown":{"master:breaker1":"388"},"remember":["master:breaker1"]}`); w.Code != http.StatusOK {
		t.Fatalf("remember: %d %s", w.Code, w.Body)
	}
	data, _ := os.ReadFile(file)
	if !strings.Contains(string(data), `"master:breaker1": { kind: placed, shape: "388" }`) {
		t.Errorf("not remembered:\n%s", data)
	}
}
