package pscximport

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/PVKonovalov/slddoc"
)

func TestShippedPortTable(t *testing.T) {
	table, err := LoadPorts("../../assets/pscx_ports.yaml")
	if err != nil {
		t.Fatal(err)
	}
	for file, lines := range map[string]int{"ieee_09_bus": 6, "ieee_30_bus": 37, "ieee_39_bus": 34, "ieee_118_bus": 172} {
		f, err := os.Open("../../../../slddoc/internal/pscx/testdata/" + file + ".pscx")
		if err != nil {
			t.Skip(err)
		}
		c, err := slddoc.ParsePSCAD(f)
		f.Close()
		if err != nil {
			t.Fatal(err)
		}
		top, err := slddoc.ConnectPSCAD(c, table)
		if err != nil {
			t.Fatal(err)
		}
		if len(top.Lines) != lines || len(top.Unknown) != 0 {
			t.Errorf("%s: %d lines, unknown %v", file, len(top.Lines), top.Unknown)
		}
	}
}

func TestLoadPortsRejects(t *testing.T) {
	for name, text := range map[string]string{
		"unknown key": `"m:x": { port: {} }`,
		"bad entry":   `"m:x": { ports: { A: [1] } }`,
	} {
		path := filepath.Join(t.TempDir(), "ports.yaml")
		if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
		if _, err := LoadPorts(path); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
}
