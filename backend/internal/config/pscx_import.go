package config

import (
	"fmt"
	"maps"
	"os"
	"slices"
	"strconv"
	"strings"

	"github.com/PVKonovalov/slddoc"
	"gopkg.in/yaml.v3"
)

// AppendPSCADImport adds the entries of add to pscx.import in the configuration file at path, keeping the rest of the
// file as it is. A definition the file already lists is left out.
func AppendPSCADImport(path string, add map[string]slddoc.PSCADMapping) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	var root yaml.Node
	if err := yaml.Unmarshal(data, &root); err != nil {
		return fmt.Errorf("%s: %w", path, err)
	}
	var before Config
	if err := yaml.Unmarshal(data, &before); err != nil {
		return fmt.Errorf("%s: %w", path, err)
	}
	var defns []string
	for _, defn := range slices.Sorted(maps.Keys(add)) {
		if _, ok := before.Pscx.Import[defn]; !ok {
			defns = append(defns, defn)
		}
	}
	if len(defns) == 0 {
		return nil
	}

	text := string(data)
	if text != "" && !strings.HasSuffix(text, "\n") {
		text += "\n"
	}
	lines := strings.SplitAfter(text, "\n")
	entries := func(indent string) string {
		var b strings.Builder
		for _, defn := range defns {
			fmt.Fprintf(&b, "%s%s: { kind: %s, shape: %s }\n", indent, strconv.Quote(defn), add[defn].Kind, strconv.Quote(add[defn].Shape))
		}
		return b.String()
	}
	insert := func(after int, added string) {
		text = strings.Join(lines[:after], "") + added + strings.Join(lines[after:], "")
	}

	failed := fmt.Errorf("%s: could not add to pscx.import, add the entries by hand", path)
	pscx := mappingValue(&root, "pscx")
	switch {
	case pscx == nil:
		text += "\npscx:\n  import:\n" + entries("    ")
	case pscx.Kind != yaml.MappingNode || pscx.Style&yaml.FlowStyle != 0 || len(pscx.Content) == 0:
		return failed
	default:
		key, value := childOf(pscx, "import")
		indent := strings.Repeat(" ", pscx.Content[0].Column-1)
		switch {
		case key == nil:
			insert(lastLine(pscx), indent+"import:\n"+entries(indent+"  "))
		case value.Kind == yaml.MappingNode && value.Style&yaml.FlowStyle == 0 && len(value.Content) > 0:
			insert(lastLine(value), entries(strings.Repeat(" ", value.Content[0].Column-1)))
		case value.Tag == "!!null":
			insert(key.Line, entries(indent+"  "))
		default:
			return failed
		}
	}

	var after Config
	if err := yaml.Unmarshal([]byte(text), &after); err != nil || len(after.Pscx.Import) != len(before.Pscx.Import)+len(defns) {
		return failed
	}
	return writeAtomic(path, []byte(text))
}

// childOf is the key and value nodes of name in a mapping, nil when it has none.
func childOf(m *yaml.Node, name string) (key, value *yaml.Node) {
	for i := 0; i+1 < len(m.Content); i += 2 {
		if m.Content[i].Value == name {
			return m.Content[i], m.Content[i+1]
		}
	}
	return nil, nil
}
