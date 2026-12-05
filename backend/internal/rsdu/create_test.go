package rsdu

import (
	"context"
	"errors"
	"slices"
	"strings"
	"testing"

	"sld-editor/internal/binding"
	"sld-editor/internal/config"
)

func createDB(forms int64) *txDB {
	f := newTxDB()
	rows := f.fakeDB.rows
	f.fakeDB.rows = func(q string, args []any) [][]any {
		switch {
		case strings.Contains(q, "COUNT(*)"):
			return [][]any{{forms}}
		case strings.Contains(q, "VS_GROUP"):
			return [][]any{{int64(2), nil, "Root"}, {int64(3), int64(2), "Child"}}
		}
		return rows(q, args)
	}
	return f
}

func TestSchemeFolders(t *testing.T) {
	ctx := context.Background()
	for _, driver := range []string{config.DriverPostgres, config.DriverOracle} {
		f := createDB(0)
		p := exportProvider(t, f, driver)
		g, err := p.CreateSchemeGroup(ctx, "2", " New ")
		if err != nil || g.ID != "1001" || g.Name != "New" || g.Parent != "2" || !f.committed {
			t.Fatalf("%s create: %+v %v", driver, g, err)
		}
		if !slices.Contains(statements(f), "INSERT VS_GROUP") {
			t.Errorf("%s statements %v", driver, statements(f))
		}
		if _, err := p.CreateSchemeGroup(ctx, "2", "CHILD"); !errors.Is(err, binding.ErrConflict) {
			t.Errorf("duplicate: %v", err)
		}
		if _, err := p.CreateSchemeGroup(ctx, "9", "x"); !errors.Is(err, binding.ErrNotFound) {
			t.Errorf("unknown parent: %v", err)
		}
		if _, err := p.CreateSchemeGroup(ctx, "", strings.Repeat("я", 256)); !errors.Is(err, binding.ErrInvalid) {
			t.Errorf("long: %v", err)
		}
		if g, err := p.RenameSchemeGroup(ctx, "3", "Renamed"); err != nil || g.Name != "Renamed" || g.Parent != "2" {
			t.Errorf("rename: %+v %v", g, err)
		}
		if err := p.DeleteSchemeGroup(ctx, "2"); !errors.Is(err, binding.ErrConflict) {
			t.Errorf("delete with a subfolder: %v", err)
		}
		if err := p.DeleteSchemeGroup(ctx, "3"); err != nil {
			t.Errorf("delete: %v", err)
		}
		if err := exportProvider(t, createDB(1), driver).DeleteSchemeGroup(ctx, "3"); !errors.Is(err, binding.ErrConflict) {
			t.Errorf("delete with a scheme: %v", err)
		}
	}
}

func TestCreateScheme(t *testing.T) {
	ctx := context.Background()
	for _, driver := range []string{config.DriverPostgres, config.DriverOracle} {
		f := createDB(0)
		p := exportProvider(t, f, driver)
		s, err := p.CreateScheme(ctx, binding.NewScheme{Name: "N", Group: "3", FileName: "a/fresh.svg"})
		if err != nil || s.Ref != "1001" || s.Alias != "N" || !f.committed {
			t.Fatalf("%s: %+v %v", driver, s, err)
		}
		if _, err := p.CreateScheme(ctx, binding.NewScheme{Name: "N", Group: "3", FileName: "region/sub.svg"}); !errors.Is(err, binding.ErrConflict) {
			t.Errorf("picture in use: %v", err)
		}
		if _, err := p.CreateScheme(ctx, binding.NewScheme{Name: "N", Group: "9", FileName: "a/fresh.svg"}); !errors.Is(err, binding.ErrNotFound) {
			t.Errorf("unknown folder: %v", err)
		}
	}
}
