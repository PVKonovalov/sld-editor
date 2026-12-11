package api

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"net"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/PVKonovalov/slddoc"
	"sld-editor/internal/binding"
	"sld-editor/internal/config"
	"sld-editor/internal/elements"
	"sld-editor/internal/presence"
	"sld-editor/internal/storage"
	"xsde2svg/pkg/xsde2svg"
)

func newTestServer(t *testing.T) *Server {
	t.Helper()
	return newTestServerWithBindings(t, nil, config.Bindings{})
}

// newTestServerWithBindings is newTestServer with a binding provider (nil = off) and its configuration.
func newTestServerWithBindings(t *testing.T, provider binding.Provider, bindings config.Bindings) *Server {
	t.Helper()
	gin.SetMode(gin.TestMode)

	lib := &elements.Library{Symbols: []elements.Symbol{
		{Shape: "41", Class: "Breaker", Name: "Breaker", Template: `<path style="stroke:{color}"/>`,
			Terminals: []slddoc.Point{{X: 0, Y: -10}, {X: 0, Y: 10}}},
	}}
	store, err := storage.New(t.TempDir(), lib.SymbolLibrary(), "", nil)
	if err != nil {
		t.Fatal(err)
	}

	cfg := &config.Config{}
	cfg.Editor.GridSpacing = 20
	cfg.Editor.JumpSameVoltage = true
	cfg.Editor.VoltageOrder = config.VoltageDescending
	cfg.Editor.Snap = true
	cfg.Editor.Background = "#12161d"
	cfg.VoltageColors = []config.VoltageColor{{Name: "10 kV", Color: "#962896"}}
	cfg.Bindings = bindings

	custom, err := storage.New(t.TempDir(), lib.SymbolLibrary(), "", nil)
	if err != nil {
		t.Fatal(err)
	}

	return NewServer(store, custom, lib, cfg, provider)
}

func doJSON(t *testing.T, s *Server, method, path string, body any) *httptest.ResponseRecorder {
	t.Helper()
	var reader *bytes.Reader
	if body != nil {
		b, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		reader = bytes.NewReader(b)
	} else {
		reader = bytes.NewReader(nil)
	}
	req := httptest.NewRequest(method, path, reader)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	return rec
}

func TestDiagramLifecycle(t *testing.T) {
	s := newTestServer(t)

	rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "sub-1"})
	if rec.Code != http.StatusCreated {
		t.Fatalf("create: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	rec = doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "sub-1"})
	if rec.Code != http.StatusConflict {
		t.Fatalf("re-create: status = %d, want 409, body = %s", rec.Code, rec.Body.String())
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("list: status = %d", rec.Code)
	}
	var entries []storage.Entry
	if err := json.Unmarshal(rec.Body.Bytes(), &entries); err != nil {
		t.Fatal(err)
	}
	if len(entries) != 1 || entries[0].Name != "sub-1" || entries[0].IsDir {
		t.Fatalf("list = %+v, want one diagram named sub-1", entries)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=sub-1", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("get: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var opened openResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &opened); err != nil {
		t.Fatal(err)
	}
	d := opened.Diagram
	if d.Editor == nil || d.Editor.JumpSameVoltage == nil || !*d.Editor.JumpSameVoltage {
		t.Errorf("new diagram's editor = %+v, want a copy of editor.jump_same_voltage", d.Editor)
	}
	d.Elements = append(d.Elements, slddoc.Element{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Layer: slddoc.BaseLayer, X: 5, Y: 5})

	rec = doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=sub-1", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("save: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams/svg?name=sub-1", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("svg: status = %d", rec.Code)
	}
	if !strings.Contains(rec.Body.String(), `id="1"`) {
		t.Errorf("rendered svg missing saved element: %s", rec.Body.String())
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=missing", nil)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("get missing: status = %d, want 404", rec.Code)
	}
}

type openResponse struct {
	Diagram  slddoc.Diagram `json:"diagram"`
	SVG      string         `json:"svg"`
	Repaired bool           `json:"repaired"`
}

func TestOpenDiagram_RendersWithoutRepair(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 100, Height: 100,
		VoltageClasses: []slddoc.VoltageClass{{ID: 2, Name: "#962896", Color: "#962896"}},
		Elements:       []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Voltage: 2, X: 50, Y: 50}},
		LastID:         2,
	}
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=sub-1", d); rec.Code != http.StatusOK {
		t.Fatalf("save: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	rec := doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=sub-1", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("open: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var r openResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &r); err != nil {
		t.Fatal(err)
	}
	if r.Repaired || len(r.Diagram.Elements[0].Ports) != 0 || r.Diagram.VoltageClasses[0].Name != "#962896" {
		t.Errorf("open must not repair: repaired = %v, diagram = %+v", r.Repaired, r.Diagram)
	}
	if !strings.Contains(r.SVG, `id="1"`) || !strings.Contains(r.SVG, `data-editor-kind="element"`) {
		t.Errorf("open should return the interactive render: %s", r.SVG)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/repair", r.Diagram)
	if rec.Code != http.StatusOK {
		t.Fatalf("repair: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var fixed struct {
		Diagram  slddoc.Diagram `json:"diagram"`
		Repaired bool           `json:"repaired"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &fixed); err != nil {
		t.Fatal(err)
	}
	if !fixed.Repaired || len(fixed.Diagram.Elements[0].Ports) != 2 || len(fixed.Diagram.Nodes) != 2 {
		t.Errorf("repair: repaired = %v, diagram = %+v, want two fixed ports on two nodes", fixed.Repaired, fixed.Diagram)
	}
	if fixed.Diagram.VoltageClasses[0].Name != "10 kV" {
		t.Errorf("voltage class = %q, want the preset name", fixed.Diagram.VoltageClasses[0].Name)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/repair", fixed.Diagram)
	if err := json.Unmarshal(rec.Body.Bytes(), &fixed); err != nil {
		t.Fatal(err)
	}
	if fixed.Repaired {
		t.Error("repairing a repaired diagram should change nothing")
	}
}

func TestSaveHistoryAndPresence(t *testing.T) {
	s := newTestServer(t)
	if rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "sub-1"}); rec.Code != http.StatusCreated {
		t.Fatalf("create: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	rec := doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "a", Diagram: "sub-1"})
	var st presence.Status
	if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("presence: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if len(st.Others) != 0 || st.LastSave != nil {
		t.Errorf("first tab: %+v", st)
	}
	doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "b", Diagram: "sub-1"})

	rec = doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=sub-1", slddoc.Diagram{Width: 10, Height: 10})
	var resp struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("save: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if h := resp.Diagram.History; len(h) != 2 || h[1].IP != "192.0.2.1" {
		t.Errorf("history after create + save = %+v", h)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "a", Diagram: "sub-1"})
	if err := json.Unmarshal(rec.Body.Bytes(), &st); err != nil {
		t.Fatal(err)
	}
	if len(st.Others) != 1 || st.Others[0].IP != "192.0.2.1" || st.Others[0].Since.IsZero() || st.LastSave == nil || !reflect.DeepEqual(*st.LastSave, resp.Diagram.History[1]) {
		t.Errorf("presence after save: %+v", st)
	}
}

func TestSaveBindings(t *testing.T) {
	s := newTestServer(t)
	if rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "sub-1"}); rec.Code != http.StatusCreated {
		t.Fatalf("create: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	d := slddoc.Diagram{Width: 10, Height: 10, Elements: []slddoc.Element{{
		ID: 1, Class: slddoc.ClassBreaker, Shape: "41", Precision: 2,
		Bindings: []slddoc.Binding{{Source: "rsdu", Kind: slddoc.BindingMeas1, Ref: "2011:9", Option: "GLT_BOOL_OPT_INSTANT"}},
	}}}

	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=sub-1", d); rec.Code != http.StatusOK {
		t.Fatalf("save: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	rec := doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=sub-1", nil)
	var resp struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil || rec.Code != http.StatusOK {
		t.Fatalf("get: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if got := resp.Diagram.Elements; len(got) != 1 || len(got[0].Bindings) != 1 || got[0].Bindings[0] != d.Elements[0].Bindings[0] || got[0].Precision != 2 {
		t.Errorf("bindings after reload = %+v", got)
	}

	d.Elements[0].Bindings = append(d.Elements[0].Bindings, d.Elements[0].Bindings[0])
	if rec := doJSON(t, s, http.MethodPut, "/api/diagrams/save?name=sub-1", d); rec.Code != http.StatusBadRequest {
		t.Errorf("duplicate binding kind: status = %d, want 400", rec.Code)
	}
}

// TestDiagramLifecycle_Subdirectory covers a name with a folder segment
// (e.g. "region1/sub-2") end to end through the HTTP layer — the one thing
// the old :name-path-segment routes could never do at all (Gin never
// matches a literal "/" inside a single :name segment), and the whole
// point of moving name to a query parameter.
func TestDiagramLifecycle_Subdirectory(t *testing.T) {
	s := newTestServer(t)

	rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "region1/sub-2"})
	if rec.Code != http.StatusCreated {
		t.Fatalf("create: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams", nil)
	var root []storage.Entry
	if err := json.Unmarshal(rec.Body.Bytes(), &root); err != nil {
		t.Fatal(err)
	}
	if len(root) != 1 || root[0].Name != "region1" || !root[0].IsDir {
		t.Fatalf("root list = %+v, want one subdirectory named region1", root)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams?dir=region1", nil)
	var sub []storage.Entry
	if err := json.Unmarshal(rec.Body.Bytes(), &sub); err != nil {
		t.Fatal(err)
	}
	if len(sub) != 1 || sub[0].Name != "sub-2" || sub[0].IsDir {
		t.Fatalf("region1 list = %+v, want one diagram named sub-2", sub)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=region1/sub-2", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("get: status = %d, body = %s", rec.Code, rec.Body.String())
	}
}

func TestRenderPreview_DoesNotPersist(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 10, Height: 10,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", X: 1, Y: 1}},
	}

	rec := doJSON(t, s, http.MethodPost, "/api/render", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("render: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		SVG string `json:"svg"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(resp.SVG, `id="1"`) {
		t.Errorf("preview svg missing element: %s", resp.SVG)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams", nil)
	var entries []storage.Entry
	_ = json.Unmarshal(rec.Body.Bytes(), &entries)
	if len(entries) != 0 {
		t.Errorf("render preview should not persist a diagram: %+v", entries)
	}
}

func TestRenderPreview_GzipRequestBody(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 10, Height: 10,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", X: 1, Y: 1}},
	}
	raw, err := json.Marshal(d)
	if err != nil {
		t.Fatal(err)
	}
	var body bytes.Buffer
	gz := gzip.NewWriter(&body)
	_, _ = gz.Write(raw)
	_ = gz.Close()

	req := httptest.NewRequest(http.MethodPost, "/api/render", &body)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Content-Encoding", "gzip")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `id=\"1\"`) {
		t.Fatalf("gzip render: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodPost, "/api/render", strings.NewReader("not gzip"))
	req.Header.Set("Content-Encoding", "gzip")
	rec = httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("broken gzip body: status = %d, want 400", rec.Code)
	}
}

// TestRenderPreviewFragments covers /api/render/fragments end to end: only
// the requested ids come back, an id no longer in the posted diagram is
// silently skipped (not an error), and nothing is persisted — the same
// "preview, never touches storage" contract /api/render itself has.
func TestRenderPreviewFragments(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 10, Height: 10,
		Elements: []slddoc.Element{
			{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", X: 1, Y: 1},
			{ID: 2, Class: slddoc.ClassBreaker, Shape: "41", X: 2, Y: 2},
		},
	}

	rec := doJSON(t, s, http.MethodPost, "/api/render/fragments", gin.H{
		"diagram": d,
		"ids":     []int{1, 999},
	})
	if rec.Code != http.StatusOK {
		t.Fatalf("render fragments: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Fragments map[string]string `json:"fragments"`
		Warning   string            `json:"warning"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if resp.Warning != "" {
		t.Errorf("unexpected warning: %s", resp.Warning)
	}
	if len(resp.Fragments) != 1 {
		t.Fatalf("fragments = %+v, want exactly one entry (id 999 names nothing in the diagram)", resp.Fragments)
	}
	if !strings.Contains(resp.Fragments["1"], `id="1"`) {
		t.Errorf("fragment for id 1 missing its own id: %q", resp.Fragments["1"])
	}
	if _, ok := resp.Fragments["2"]; ok {
		t.Errorf("element 2 wasn't requested, should not be in the response: %+v", resp.Fragments)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/diagrams", nil)
	var entries []storage.Entry
	_ = json.Unmarshal(rec.Body.Bytes(), &entries)
	if len(entries) != 0 {
		t.Errorf("render fragments should not persist a diagram: %+v", entries)
	}
}

func TestExportImportXML(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 10, Height: 10,
		Elements: []slddoc.Element{{ID: 1, Class: slddoc.ClassBreaker, Shape: "41", X: 1, Y: 1}},
	}

	rec := doJSON(t, s, http.MethodPost, "/api/export/xml", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("export xml: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/xml" {
		t.Errorf("export xml: content-type = %q", ct)
	}
	xmlBody := rec.Body.Bytes()
	if !strings.Contains(string(xmlBody), `id="1"`) {
		t.Errorf("exported xml missing element: %s", xmlBody)
	}

	rec = doJSON(t, s, http.MethodPost, "/api/export/svg", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("export svg: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); ct != "image/svg+xml" {
		t.Errorf("export svg: content-type = %q", ct)
	}
	if !strings.Contains(rec.Body.String(), `id="1"`) {
		t.Errorf("exported svg missing element: %s", rec.Body.String())
	}

	req := httptest.NewRequest(http.MethodPost, "/api/import/xml", bytes.NewReader(xmlBody))
	req.Header.Set("Content-Type", "application/xml")
	rec = httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("import xml: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var importedResp struct {
		Diagram slddoc.Diagram `json:"diagram"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &importedResp); err != nil {
		t.Fatal(err)
	}
	imported := importedResp.Diagram
	if len(imported.Elements) != 1 || imported.Elements[0].ID != 1 {
		t.Errorf("imported diagram = %+v, want one element with id 1", imported)
	}

	req = httptest.NewRequest(http.MethodPost, "/api/import/xml", strings.NewReader("not xml"))
	req.Header.Set("Content-Type", "application/xml")
	rec = httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("import malformed xml: status = %d, want 400, body = %s", rec.Code, rec.Body.String())
	}
}

func TestImportDiagramSVG(t *testing.T) {
	s := newTestServer(t)

	svgBody := `<?xml version="1.0"?>
<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
<polyline points="10,40 300,40" style="fill:none;stroke:#962896;stroke-width:2" data-voltage="#962896" data-name="Bus" data-type="24" id="1" />
<g id="2" data-type="320"><rect x="0" y="0" width="10" height="10"/></g>
</svg>`
	req := httptest.NewRequest(http.MethodPost, "/api/import/svg", strings.NewReader(svgBody))
	req.Header.Set("Content-Type", "image/svg+xml")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("import svg: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Diagram slddoc.Diagram `json:"diagram"`
		Report  importReport   `json:"report"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Diagram.Elements) != 1 || resp.Diagram.Elements[0].ID != 1 {
		t.Errorf("imported elements = %+v, want the one busbar with id 1", resp.Diagram.Elements)
	}
	// The server's own "10 kV" preset (#962896) names the extracted class.
	if len(resp.Diagram.VoltageClasses) != 1 || resp.Diagram.VoltageClasses[0].Name != "10 kV" {
		t.Errorf("voltage classes = %+v, want one named from the 10 kV preset", resp.Diagram.VoltageClasses)
	}
	// An extracted diagram goes through prepareDiagram: default voltage, preset names, repair.
	if resp.Diagram.Editor == nil || resp.Diagram.Editor.DefaultVoltage != resp.Diagram.VoltageClasses[0].ID {
		t.Errorf("editor = %+v, want the extracted class as default voltage", resp.Diagram.Editor)
	}
	if len(resp.Report.Skipped) != 1 || resp.Report.Skipped[0] != (importSkippedEntry{Code: "320", Name: "Custom element", Count: 1}) {
		t.Errorf("report.skipped = %+v, want one 320 Custom element", resp.Report.Skipped)
	}

	req = httptest.NewRequest(http.MethodPost, "/api/import/svg", strings.NewReader("<html/>"))
	rec = httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("import non-svg: status = %d, want 400, body = %s", rec.Code, rec.Body.String())
	}
}

func TestImportDiagramSVGDuplicateIDs(t *testing.T) {
	s := newTestServer(t)
	svgBody := `<?xml version="1.0"?>
<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
<polyline points="10,40 300,40" style="fill:none;stroke:#962896;stroke-width:2" data-voltage="#962896" data-name="Bus A" data-type="24" id="1" />
<polyline points="10,90 300,90" style="fill:none;stroke:#962896;stroke-width:2" data-voltage="#962896" data-name="Bus B" data-type="24" id="1" />
</svg>`
	req := httptest.NewRequest(http.MethodPost, "/api/import/svg", strings.NewReader(svgBody))
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("import svg: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Diagram slddoc.Diagram `json:"diagram"`
		Report  importReport   `json:"report"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}

	groups := resp.Report.DuplicateIDs
	if len(groups) != 1 || groups[0].ID != 1 || len(groups[0].Items) != 2 {
		t.Fatalf("duplicateIds = %+v, want one group of id 1 with two holders", groups)
	}
	first, second := groups[0].Items[0], groups[0].Items[1]
	if first.Name != "Bus A" || second.Name != "Bus B" || first.NewID != 1 || second.NewID == 1 || second.NewID == 0 {
		t.Errorf("items = %+v, want the first holder to keep 1 and the second to get a new id", groups[0].Items)
	}
	if resp.Diagram.Elements[second.Index].ID != second.NewID {
		t.Errorf("the reported new id %d is not the diagram's: %+v", second.NewID, resp.Diagram.Elements)
	}
}

// testXsde is a two-page .xsde: page 1 holds a busbar, page 2 a busbar and an object type xsde2svg doesn't draw.
const testXsde = `<?xml version="1.0" encoding="Windows-1251"?>
<SDEDocument Version="520">
  <Counters lastSTag="20"/>
  <DetailLevels><Level value="0" name="0" comment="main"/></DetailLevels>
  <Custom/>
  <Pages>
    <Page title="First" color="white">
      <SDEObjects count="1">
        <Type ObjectType="bus" typ="24">
          <SDE tag="1" sTag="11" nodes="0" points="16.750 9.250,25.750 9.250" width="6">
            <Tech DispName="Bus A" className="BusBarSection" RTID="1" voltage="10kV"/>
            <LineStyle type="on" width="6"/>
          </SDE>
        </Type>
      </SDEObjects>
    </Page>
    <Page title="Second" color="white">
      <SDEObjects count="2">
        <Type ObjectType="bus" typ="24">
          <SDE tag="2" sTag="12" nodes="0" points="16.750 19.250,25.750 19.250" width="6">
            <Tech DispName="Bus B" className="BusBarSection" RTID="2" voltage="10kV"/>
            <LineStyle type="on" width="6"/>
          </SDE>
        </Type>
        <Type ObjectType="gauge" typ="135">
          <SDE tag="3" sTag="13" origin="5.000 5.000"/>
        </Type>
      </SDEObjects>
    </Page>
  </Pages>
  <Styles>
    <Colors>
      <Color name="10kV" IsUsed="1" value="$962896"/>
    </Colors>
  </Styles>
</SDEDocument>`

func TestImportDiagramXSDE(t *testing.T) {
	s := newTestServer(t)

	req := httptest.NewRequest(http.MethodPost, "/api/import/xsde", strings.NewReader(testXsde))
	req.Header.Set("Content-Type", "application/octet-stream")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("import xsde: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var resp struct {
		Pages []struct {
			Page    int            `json:"page"`
			Title   string         `json:"title"`
			Diagram slddoc.Diagram `json:"diagram"`
		} `json:"pages"`
		Messages []xsde2svg.Message `json:"messages"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatal(err)
	}
	if len(resp.Pages) != 2 || resp.Pages[0].Title != "First" || resp.Pages[1].Page != 2 {
		t.Fatalf("pages = %+v, want First and page 2", resp.Pages)
	}
	for i, p := range resp.Pages {
		if len(p.Diagram.Elements) != 1 || p.Diagram.Elements[0].Shape != "24" {
			t.Errorf("page %d elements = %+v, want one busbar", i+1, p.Diagram.Elements)
		}
	}
	found := false
	for _, m := range resp.Messages {
		if m.Page == 2 && m.Level == "INFO" && strings.Contains(m.Text, "135") {
			found = true
		}
	}
	if !found {
		t.Errorf("messages = %+v, want the converter's INFO about type 135 on page 2", resp.Messages)
	}

	req = httptest.NewRequest(http.MethodPost, "/api/import/xsde", strings.NewReader("not xml"))
	rec = httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("import non-xsde: status = %d, want 400, body = %s", rec.Code, rec.Body.String())
	}
}

func TestRun_GracefulShutdown(t *testing.T) {
	s := newTestServer(t)

	// Reserve a free port, then release it immediately for Run's own
	// http.Server to bind — a small, accepted race in this pattern, but
	// the alternative (a fixed hardcoded port) risks colliding with a
	// concurrently running test or the developer's own dev server.
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	addr := ln.Addr().String()
	if err := ln.Close(); err != nil {
		t.Fatal(err)
	}

	ctx, cancel := context.WithCancel(context.Background())
	runErr := make(chan error, 1)
	go func() { runErr <- s.Run(ctx, addr) }()

	deadline := time.Now().Add(2 * time.Second)
	for {
		conn, dialErr := net.Dial("tcp", addr)
		if dialErr == nil {
			conn.Close()
			break
		}
		if time.Now().After(deadline) {
			t.Fatalf("server never started listening on %s: %v", addr, dialErr)
		}
		time.Sleep(10 * time.Millisecond)
	}

	resp, err := http.Get("http://" + addr + "/api/config")
	if err != nil {
		t.Fatalf("request before shutdown: %v", err)
	}
	_ = resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		t.Fatalf("status = %d, want 200", resp.StatusCode)
	}

	cancel()

	select {
	case err := <-runErr:
		if err != nil {
			t.Fatalf("Run returned error after graceful shutdown: %v", err)
		}
	case <-time.After(shutdownTimeout + 2*time.Second):
		t.Fatal("Run did not return after its context was cancelled")
	}

	if conn, dialErr := net.Dial("tcp", addr); dialErr == nil {
		conn.Close()
		t.Error("server still accepting connections after Run returned")
	}
}

func TestListElementsAndConfig(t *testing.T) {
	s := newTestServer(t)

	rec := doJSON(t, s, http.MethodGet, "/api/elements", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("elements: status = %d", rec.Code)
	}
	var syms []elements.Symbol
	if err := json.Unmarshal(rec.Body.Bytes(), &syms); err != nil {
		t.Fatal(err)
	}
	if len(syms) != 1 || syms[0].Shape != "41" {
		t.Errorf("elements = %+v, want the one configured Breaker symbol", syms)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/config", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("config: status = %d", rec.Code)
	}
	var cfgResp struct {
		Editor                editorDefaults        `json:"editor"`
		VoltageColors         []config.VoltageColor `json:"voltageColors"`
		VoltageColorTolerance float64               `json:"voltageColorTolerance"`
		HotKeys               map[string]string     `json:"hotKeys"`
		LetterCodes           map[string]string     `json:"letterCodes"`
		BarInstrument         *config.BarInstrument `json:"barInstrument"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &cfgResp); err != nil {
		t.Fatal(err)
	}
	if cfgResp.Editor.GridSpacing != 20 || !cfgResp.Editor.Snap || !cfgResp.Editor.JumpSameVoltage || cfgResp.Editor.VoltageOrder != config.VoltageDescending {
		t.Errorf("editor defaults = %+v", cfgResp.Editor)
	}
	if len(cfgResp.VoltageColors) != 1 || cfgResp.VoltageColors[0].Color != "#962896" {
		t.Errorf("voltage colors = %+v", cfgResp.VoltageColors)
	}
	if cfgResp.BarInstrument == nil {
		t.Error("config has no barInstrument")
	}
	if len(cfgResp.LetterCodes) != 0 {
		t.Errorf("letter codes with none configured = %v, want none", cfgResp.LetterCodes)
	}
	if len(cfgResp.HotKeys) != 0 {
		t.Errorf("hot keys with none configured = %v, want none", cfgResp.HotKeys)
	}
	if cfgResp.VoltageColorTolerance != config.DefaultVoltageColorTolerance {
		t.Errorf("unset voltage color tolerance = %v, want the default %v", cfgResp.VoltageColorTolerance, config.DefaultVoltageColorTolerance)
	}
}

func TestListCustomElements(t *testing.T) {
	s := newTestServer(t)

	rec := doJSON(t, s, http.MethodGet, "/api/custom-elements", nil)
	if rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != "[]" {
		t.Fatalf("empty dir: status = %d, body = %s, want 200 []", rec.Code, rec.Body.String())
	}

	d := &slddoc.Diagram{
		Width: 100, Height: 100,
		Elements: []slddoc.Element{{ID: 1, Class: "Breaker", Shape: "41", Name: "Breaker-1", X: 50, Y: 50}},
	}
	if _, err := s.custom.Save("CB", d); err != nil {
		t.Fatal(err)
	}

	rec = doJSON(t, s, http.MethodGet, "/api/custom-elements", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d", rec.Code)
	}
	var got []customElement
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if len(got) != 1 || got[0].Name != "CB" || len(got[0].Diagram.Elements) != 1 {
		t.Fatalf("custom elements = %+v, want the one saved CB", got)
	}
	if !strings.Contains(got[0].SVG, "<svg") || strings.Contains(got[0].SVG, "data-editor-kind") {
		t.Errorf("svg should be a Static render, got %q", got[0].SVG)
	}
}

func TestSaveCustomElement(t *testing.T) {
	s := newTestServer(t)
	d := slddoc.Diagram{
		Width: 40, Height: 40,
		Elements: []slddoc.Element{{ID: 1, Class: "Breaker", Shape: "41", Name: "Breaker-1", X: 20, Y: 20}},
	}

	rec := doJSON(t, s, http.MethodPut, "/api/custom-elements?name=Bay", d)
	if rec.Code != http.StatusOK {
		t.Fatalf("create: status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var got customElement
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if got.Name != "Bay" || len(got.Diagram.Elements) != 1 || !strings.Contains(got.SVG, "<svg") {
		t.Errorf("created entry = %+v", got)
	}

	if rec := doJSON(t, s, http.MethodPut, "/api/custom-elements?name=Bay", d); rec.Code != http.StatusConflict {
		t.Errorf("duplicate: status = %d, want 409", rec.Code)
	}
	d.Elements[0].Name = "Renamed"
	if rec := doJSON(t, s, http.MethodPut, "/api/custom-elements?name=Bay&overwrite=1", d); rec.Code != http.StatusOK {
		t.Errorf("overwrite: status = %d, want 200", rec.Code)
	}
	loaded, err := s.custom.Load("Bay")
	if err != nil || loaded.Elements[0].Name != "Renamed" {
		t.Errorf("after overwrite: %+v, %v", loaded, err)
	}

	for _, bad := range []string{"", "a/b", "..", " x"} {
		if rec := doJSON(t, s, http.MethodPut, "/api/custom-elements?name="+url.QueryEscape(bad), d); rec.Code != http.StatusBadRequest {
			t.Errorf("name %q: status = %d, want 400", bad, rec.Code)
		}
	}
}

func TestGetUserGuide(t *testing.T) {
	s := newTestServer(t)

	if rec := doJSON(t, s, http.MethodGet, "/api/user-guide", nil); rec.Code != http.StatusNotFound {
		t.Errorf("not configured: status = %d, want 404", rec.Code)
	}

	s.cfg.UserGuide = filepath.Join(t.TempDir(), "missing.md")
	if rec := doJSON(t, s, http.MethodGet, "/api/user-guide", nil); rec.Code != http.StatusNotFound {
		t.Errorf("missing file: status = %d, want 404", rec.Code)
	}

	s.cfg.UserGuide = filepath.Join(t.TempDir(), "guide.md")
	md := "# Guide\n\n## Wiring {#wiring}\n\n| Keys | Action |\n| --- | --- |\n| **Esc** | Cancel |\n\n<script>alert(1)</script>\n"
	if err := os.WriteFile(s.cfg.UserGuide, []byte(md), 0o644); err != nil {
		t.Fatal(err)
	}
	rec := doJSON(t, s, http.MethodGet, "/api/user-guide", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d", rec.Code)
	}
	body := rec.Body.String()
	for _, want := range []string{`<h1 id="guide">Guide</h1>`, `<h2 id="wiring">Wiring</h2>`, "<table>", "<strong>Esc</strong>"} {
		if !strings.Contains(body, want) {
			t.Errorf("rendered guide lacks %q: %s", want, body)
		}
	}
	if strings.Contains(body, "<script>") {
		t.Errorf("raw HTML passed through: %s", body)
	}

	ru := strings.TrimSuffix(s.cfg.UserGuide, ".md") + ".ru.md"
	if err := os.WriteFile(ru, []byte("# Руководство\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	for _, c := range []struct{ lang, want string }{
		{"ru", ">Руководство</h1>"},
		{"de", ">Guide</h1>"},   // no translation: falls back
		{"../x", ">Guide</h1>"}, // not a locale code: ignored
		{"", ">Guide</h1>"},
	} {
		rec := doJSON(t, s, http.MethodGet, "/api/user-guide?lang="+url.QueryEscape(c.lang), nil)
		if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), c.want) {
			t.Errorf("lang %q: status %d, body %s, want %s", c.lang, rec.Code, rec.Body.String(), c.want)
		}
	}
}

// TestUserGuideImages: relative image paths point at the image endpoint
// (absolute URLs are left alone), and the endpoint serves only plain picture
// file names from the images folder next to the guide. A translated guide
// links its pictures with ?lang, which picks x.ru.png over x.png when it exists.
func TestUserGuideImages(t *testing.T) {
	s := newTestServer(t)
	dir := t.TempDir()
	if err := os.MkdirAll(filepath.Join(dir, "images"), 0o755); err != nil {
		t.Fatal(err)
	}
	s.cfg.UserGuide = filepath.Join(dir, "guide.md")
	md := "![Canvas](images/canvas.png \"The canvas\") ![Plain](plain.PNG) ![Ext](https://example.com/x.png) ![Up](../guide.md)\n"
	files := map[string]string{
		"guide.md": md, "guide.ru.md": "![Холст](images/canvas.png)\n",
		"images/canvas.png": "PNG", "images/canvas.ru.png": "PNG-RU", "images/notes.txt": "x",
	}
	for name, body := range files {
		if err := os.WriteFile(filepath.Join(dir, name), []byte(body), 0o644); err != nil {
			t.Fatal(err)
		}
	}

	body := doJSON(t, s, http.MethodGet, "/api/user-guide", nil).Body.String()
	for _, want := range []string{
		`src="/api/user-guide/images/canvas.png"`, `title="The canvas"`, `src="/api/user-guide/images/plain.PNG"`,
		`src="https://example.com/x.png"`, `src="../guide.md"`,
	} {
		if !strings.Contains(body, want) {
			t.Errorf("guide HTML lacks %s: %s", want, body)
		}
	}

	if body := doJSON(t, s, http.MethodGet, "/api/user-guide?lang=ru", nil).Body.String(); !strings.Contains(body, `src="/api/user-guide/images/canvas.png?lang=ru"`) {
		t.Errorf("translated guide lacks ?lang=ru: %s", body)
	}
	if body := doJSON(t, s, http.MethodGet, "/api/user-guide?lang=de", nil).Body.String(); strings.Contains(body, "?lang=") {
		t.Errorf("fallback guide links a translated picture: %s", body)
	}

	for _, c := range []struct{ query, want string }{
		{"", "PNG"}, {"?lang=ru", "PNG-RU"}, {"?lang=de", "PNG"}, {"?lang=..", "PNG"},
	} {
		rec := doJSON(t, s, http.MethodGet, "/api/user-guide/images/canvas.png"+c.query, nil)
		if rec.Code != http.StatusOK || rec.Header().Get("Content-Type") != "image/png" || rec.Body.String() != c.want {
			t.Errorf("canvas.png%s = %d %q %q, want %q", c.query, rec.Code, rec.Header().Get("Content-Type"), rec.Body.String(), c.want)
		}
	}
	for _, name := range []string{"missing.png", "notes.txt", "..%2Fguide.md", "..png", ".hidden.png"} {
		if rec := doJSON(t, s, http.MethodGet, "/api/user-guide/images/"+name, nil); rec.Code != http.StatusNotFound {
			t.Errorf("%q = %d, want 404", name, rec.Code)
		}
	}
}

func TestClientIP(t *testing.T) {
	for remote, want := range map[string]string{
		"[::1]:5000":              "127.0.0.1",
		"[::ffff:10.0.3.41]:5000": "10.0.3.41",
		"10.0.3.41:5000":          "10.0.3.41",
		"[2001:db8::7]:5000":      "2001:db8::7",
	} {
		c, _ := gin.CreateTestContext(httptest.NewRecorder())
		c.Request = httptest.NewRequest(http.MethodGet, "/", nil)
		c.Request.RemoteAddr = remote
		if got := clientIP(c); got != want {
			t.Errorf("clientIP(%s) = %s, want %s", remote, got, want)
		}
	}
}

func TestClientIP_TrustsLoopbackProxyOnly(t *testing.T) {
	s := newTestServer(t)
	for remote, want := range map[string]string{
		"127.0.0.1:40000": "10.0.3.41",
		"[::1]:40000":     "10.0.3.41",
		"10.0.3.57:40000": "10.0.3.57",
	} {
		req := httptest.NewRequest(http.MethodPost, "/api/presence", strings.NewReader(`{"session":"`+remote+`","diagram":"sub-1"}`))
		req.RemoteAddr = remote
		req.Header.Set("X-Forwarded-For", "10.0.3.41")
		req.Header.Set("X-Real-IP", "10.0.3.41")
		s.Handler().ServeHTTP(httptest.NewRecorder(), req)
		others := s.presence.Touch("probe", "sub-1", "", time.Now()).Others
		s.presence.Touch(remote, "", "", time.Now())
		if len(others) != 1 || others[0].IP != want {
			t.Errorf("from %s: others = %+v, want IP %q", remote, others, want)
		}
	}
}

func TestFolderAndDiagramActions(t *testing.T) {
	s := newTestServer(t)
	status := func(method, path string) int {
		t.Helper()
		return doJSON(t, s, method, path, nil).Code
	}
	if rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: "a/one"}); rec.Code != http.StatusCreated {
		t.Fatalf("create: %d %s", rec.Code, rec.Body.String())
	}
	steps := []struct {
		method, path string
		want         int
	}{
		{http.MethodPost, "/api/folders?dir=b", http.StatusCreated},
		{http.MethodPost, "/api/folders?dir=b", http.StatusConflict},
		{http.MethodPost, "/api/folders?dir=../x", http.StatusBadRequest},
		{http.MethodPost, "/api/diagrams/rename?from=a/one&to=b/two", http.StatusOK},
		{http.MethodPost, "/api/diagrams/rename?from=a/one&to=b/two", http.StatusNotFound},
		{http.MethodDelete, "/api/folders?dir=b", http.StatusConflict},
		{http.MethodPost, "/api/folders/rename?from=b&to=a", http.StatusConflict},
		{http.MethodPost, "/api/folders/rename?from=b&to=c/d", http.StatusOK},
		{http.MethodGet, "/api/diagrams/open?name=c/d/two", http.StatusOK},
		{http.MethodDelete, "/api/diagrams?name=c/d/two", http.StatusOK},
		{http.MethodDelete, "/api/diagrams?name=c/d/two", http.StatusNotFound},
		{http.MethodDelete, "/api/folders?dir=c/d", http.StatusOK},
		{http.MethodDelete, "/api/folders?dir=", http.StatusBadRequest},
	}
	for _, st := range steps {
		if got := status(st.method, st.path); got != st.want {
			t.Errorf("%s %s: status = %d, want %d", st.method, st.path, got, st.want)
		}
	}
}

func TestOpenTabs(t *testing.T) {
	s := newTestServer(t)
	doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "a", Diagram: "sub/A"})
	doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "b", Diagram: "sub/B"})
	rec := doJSON(t, s, http.MethodGet, "/api/presence/open?path=sub&session=a", nil)
	var got struct {
		Others []presence.OpenTab `json:"others"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if len(got.Others) != 1 || got.Others[0].Diagram != "sub/B" {
		t.Errorf("others = %+v, want only sub/B", got.Others)
	}
}

// A diagram, or a folder holding one, open in another tab can't be deleted; the deleting tab's own one can.
func TestDeleteRefusedWhileOpenElsewhere(t *testing.T) {
	s := newTestServer(t)
	for _, name := range []string{"f/one", "two"} {
		if rec := doJSON(t, s, http.MethodPost, "/api/diagrams", createDiagramRequest{Name: name}); rec.Code != http.StatusCreated && rec.Code != http.StatusOK {
			t.Fatalf("create %s: %d %s", name, rec.Code, rec.Body.String())
		}
	}
	doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "other", Diagram: "f/one"})
	doJSON(t, s, http.MethodPost, "/api/presence", presenceRequest{Session: "me", Diagram: "two"})

	for _, path := range []string{"/api/diagrams?name=f/one&session=me", "/api/folders?dir=f&session=me"} {
		if rec := doJSON(t, s, http.MethodDelete, path, nil); rec.Code != http.StatusConflict {
			t.Errorf("DELETE %s: status %d, want 409 (open in another tab)", path, rec.Code)
		}
	}
	if rec := doJSON(t, s, http.MethodDelete, "/api/diagrams?name=two&session=me", nil); rec.Code != http.StatusOK {
		t.Errorf("deleting my own open diagram: status %d, body %s", rec.Code, rec.Body.String())
	}
}
