package pscximport

import (
	"fmt"
	"maps"
	"slices"

	"github.com/PVKonovalov/slddoc"
)

// kindPorts names the connection points each equipment kind is built from.
var kindPorts = map[string][]string{
	slddoc.PSCADTransformer: {"W1", "W2", "N"},
	slddoc.PSCADSource:      {"P"},
	slddoc.PSCADLoad:        {"P"},
	slddoc.PSCADCapacitor:   {"A", "B"},
}

// Placeable says a symbol of the class can stand for a component drawn by its symbol alone: a busbar needs its path
// and a transformer its windings.
func Placeable(class slddoc.Class) bool {
	return class != slddoc.ClassBusBarSection && class != slddoc.ClassPowerTransformer
}

// ValidateMapping checks pscx.import against the port table and the element library's shapes (classes by shape).
func ValidateMapping(mapping map[string]slddoc.PSCADMapping, table slddoc.PSCADPortTable, classes map[string]slddoc.Class) error {
	for _, defn := range slices.Sorted(maps.Keys(mapping)) {
		m := mapping[defn]
		ports, ok := kindPorts[m.Kind]
		if !ok && m.Kind != slddoc.PSCADPlaced {
			return fmt.Errorf("pscx.import %q: unknown kind %q", defn, m.Kind)
		}
		if _, ok := classes[m.Shape]; !ok {
			return fmt.Errorf("pscx.import %q: shape %q is not in the element library", defn, m.Shape)
		}
		if m.Kind == slddoc.PSCADPlaced {
			if !Placeable(classes[m.Shape]) {
				return fmt.Errorf("pscx.import %q: shape %q cannot be placed by itself", defn, m.Shape)
			}
			continue
		}
		component, ok := table[defn]
		if !ok {
			return fmt.Errorf("pscx.import %q: the port table has no such component", defn)
		}
		for _, p := range ports {
			if _, ok := component.Ports[p]; !ok {
				return fmt.Errorf("pscx.import %q: a %s needs port %q in the port table", defn, m.Kind, p)
			}
		}
	}
	return nil
}
