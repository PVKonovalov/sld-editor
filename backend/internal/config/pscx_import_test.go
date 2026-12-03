package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/PVKonovalov/slddoc"
	"gopkg.in/yaml.v3"
)

func TestAppendPSCADImport(t *testing.T) {
	add := map[string]slddoc.PSCADMapping{"master:breaker1": {Kind: slddoc.PSCADPlaced, Shape: "11"}}
	for name, text := range map[string]string{
		"entries":   "pscx:\n  ports: \"p.yaml\"\n  import:\n    \"master:a\": { kind: load, shape: \"1\" }\n\nlast: 1 # kept\n",
		"empty":     "pscx:\n  import:\nlast: 1 # kept\n",
		"no import": "pscx:\n  ports: \"p.yaml\"\nlast: 1 # kept\n",
		"no pscx":   "last: 1 # kept\n",
	} {
		path := filepath.Join(t.TempDir(), "c.yaml")
		if err := os.WriteFile(path, []byte(text), 0o600); err != nil {
			t.Fatal(err)
		}
		for range 2 {
			if err := AppendPSCADImport(path, add); err != nil {
				t.Fatalf("%s: %v", name, err)
			}
		}
		data, _ := os.ReadFile(path)
		var c Config
		if err := yaml.Unmarshal(data, &c); err != nil || c.Pscx.Import["master:breaker1"] != add["master:breaker1"] {
			t.Errorf("%s: %v\n%s", name, err, data)
		}
		if !strings.Contains(string(data), "last: 1 # kept") || strings.Count(string(data), "breaker1") != 1 {
			t.Errorf("%s:\n%s", name, data)
		}
	}
}
