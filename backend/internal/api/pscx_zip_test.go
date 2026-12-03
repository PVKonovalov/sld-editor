package api

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"

	"sld-editor/internal/pscximport"
)

func zipOf(t *testing.T, files map[string][]byte) []byte {
	t.Helper()
	var buf bytes.Buffer
	w := zip.NewWriter(&buf)
	for name, data := range files {
		f, err := w.Create(name)
		if err != nil {
			t.Fatal(err)
		}
		f.Write(data)
	}
	if err := w.Close(); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestPSCADZip(t *testing.T) {
	s, _ := newCIMTestServer(t)
	table, err := pscximport.LoadPorts("../../assets/pscx_ports.yaml")
	if err != nil {
		t.Fatal(err)
	}
	s.SetPSCADPorts(table)
	sample, err := os.ReadFile("../../../../slddoc/internal/pscx/testdata/ieee_09_bus.pscx")
	if err != nil {
		t.Fatal(err)
	}
	post := func(path string, body []byte) (int, string) {
		w := httptest.NewRecorder()
		s.router.ServeHTTP(w, httptest.NewRequest(http.MethodPost, path, bytes.NewReader(body)))
		return w.Code, w.Body.String()
	}
	const analyse, build = "/api/import/pscx/analyse", "/api/import/pscx"

	one := zipOf(t, map[string][]byte{"a/case.pscx": sample, "a/case.pswx": []byte("w"), "lib.pslx": []byte("l"),
		"inner.zip": zipOf(t, map[string][]byte{"hidden.pscx": sample}), "eq.xml": []byte("<x/>"),
		"__MACOSX/a/case.pscx": []byte("junk"), ".DS_Store": []byte("junk")})
	if code, body := post(analyse, one); code != http.StatusOK || !strings.Contains(body, `"entry":"a/case.pscx"`) {
		t.Errorf("one case, analyse: %d %.200s", code, body)
	}
	code, body := post(build, one)
	if code != http.StatusOK || !strings.Contains(body, "not imported from the zip: a/case.pswx, eq.xml, inner.zip, lib.pslx") {
		t.Errorf("one case, build: %d %.300s", code, body)
	}

	several := zipOf(t, map[string][]byte{"x.pscx": sample, "dir/y.pscx": sample})
	code, body = post(analyse, several)
	var list struct{ Cases []pscadCaseEntry }
	if err := json.Unmarshal([]byte(body), &list); err != nil || code != http.StatusOK || len(list.Cases) != 2 ||
		list.Cases[0].Size != uint64(len(sample)) {
		t.Errorf("several, list: %d %v %.200s", code, err, body)
	}
	pick := "?entry=" + url.QueryEscape("dir/y.pscx")
	if code, body := post(analyse+pick, several); code != http.StatusOK || !strings.Contains(body, `"entry":"dir/y.pscx"`) {
		t.Errorf("several, analyse the pick: %d %.200s", code, body)
	}
	if code, body := post(build+pick, several); code != http.StatusOK || !strings.Contains(body, "not imported from the zip: x.pscx") {
		t.Errorf("several, build the pick: %d %.200s", code, body)
	}

	for name, tc := range map[string]struct {
		path string
		body []byte
		code int
		text string
	}{
		"several, no pick":  {build, several, http.StatusBadRequest, "name one"},
		"bad entry":         {build + "?entry=z.pscx", several, http.StatusBadRequest, "no case"},
		"bad entry, single": {analyse + "?entry=z.pscx", one, http.StatusBadRequest, "no case"},
		"no case":           {analyse, zipOf(t, map[string][]byte{"eq.xml": []byte("<x/>")}), http.StatusBadRequest, "no .pscx"},
		"nested only":       {build, zipOf(t, map[string][]byte{"inner.zip": one}), http.StatusBadRequest, "no .pscx"},
		"entry, plain case": {build + "?entry=x.pscx", sample, http.StatusBadRequest, "not a zip"},
		"oversized": {analyse, zipOf(t, map[string][]byte{"big.pscx": make([]byte, maxPSCADCase+1)}),
			http.StatusRequestEntityTooLarge, "larger than"},
	} {
		if code, body := post(tc.path, tc.body); code != tc.code || !strings.Contains(body, tc.text) {
			t.Errorf("%s: %d %.200s", name, code, body)
		}
	}

	// A zip of CIM files only still imports as CIM.
	cim := zipOf(t, map[string][]byte{"eq.xml": []byte(`<?xml version="1.0"?><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/>`)})
	if docs, err := cimDocuments(cim); err != nil || len(docs) != 1 {
		t.Errorf("cim zip: %v", err)
	}
}
