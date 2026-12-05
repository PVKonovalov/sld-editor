package api

import (
	"context"
	"net/http"
	"strings"
	"testing"

	"sld-editor/internal/binding"
)

type creatingProvider struct{ exportingProvider }

func (creatingProvider) CreateSchemeGroup(_ context.Context, parent, name string) (*binding.SchemeGroup, error) {
	return &binding.SchemeGroup{ID: "5", Parent: parent, Name: name}, nil
}

func (creatingProvider) RenameSchemeGroup(_ context.Context, id, name string) (*binding.SchemeGroup, error) {
	return &binding.SchemeGroup{ID: id, Name: name}, nil
}

func (creatingProvider) DeleteSchemeGroup(context.Context, string) error { return binding.ErrConflict }

func (creatingProvider) CreateScheme(_ context.Context, s binding.NewScheme) (*binding.Scheme, error) {
	return &binding.Scheme{Ref: "88", Name: s.Name, FileName: s.FileName, Group: s.Group}, nil
}

func TestSchemeCreate(t *testing.T) {
	off := newTestServerWithBindings(t, creatingProvider{}, rsduBindings(false))
	if rec := doJSON(t, off, http.MethodPost, "/api/bindings/scheme-groups", map[string]any{"name": "x"}); rec.Code != http.StatusForbidden {
		t.Errorf("export off: %d", rec.Code)
	}
	s := newTestServerWithBindings(t, creatingProvider{}, rsduBindings(true))
	if rec := doJSON(t, s, http.MethodDelete, "/api/bindings/scheme-groups?id=5", nil); rec.Code != http.StatusConflict {
		t.Errorf("delete: %d %s", rec.Code, rec.Body.String())
	}
	doJSON(t, s, http.MethodPost, "/api/diagrams", map[string]any{"name": "a/one"})
	rec := doJSON(t, s, http.MethodPost, "/api/bindings/schemes?name=a/one", map[string]any{"name": "One", "group": "5"})
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), `"fileName":"a/one.svg"`) {
		t.Fatalf("create: %d %s", rec.Code, rec.Body.String())
	}
	opened := doJSON(t, s, http.MethodGet, "/api/diagrams/open?name=a/one", nil).Body.String()
	if !strings.Contains(opened, `"ref":"88"`) || !strings.Contains(opened, `"registered":true`) || strings.Contains(opened, `"exported"`) {
		t.Errorf("saved diagram: %.400s", opened)
	}
}
