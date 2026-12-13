package config

import "fmt"

// DefaultNameCheckSkipShapes is name_check.skip_shapes when the key is left out.
var DefaultNameCheckSkipShapes = []string{"7"}

// NameCheck is the name_check section.
type NameCheck struct {
	// SkipShapes are the symbol shape codes (as in Palette) whose elements' names Check names ignores: never reported
	// as missing, duplicated or mixing alphabets. Left out: DefaultNameCheckSkipShapes; an empty list checks every shape.
	SkipShapes []string `yaml:"skip_shapes" json:"skipShapes"`
}

// Skipped returns the shape codes to skip: the configured list, or the default when the key is left out.
func (n NameCheck) Skipped() []string {
	if n.SkipShapes == nil {
		return DefaultNameCheckSkipShapes
	}
	return n.SkipShapes
}

// Validate checks that every skipped shape is given once.
func (n NameCheck) Validate() error {
	seen := map[string]bool{}
	for i, c := range n.SkipShapes {
		if c == "" || seen[c] {
			return fmt.Errorf("name_check.skip_shapes[%d]: %q: want a shape code given once", i, c)
		}
		seen[c] = true
	}
	return nil
}
