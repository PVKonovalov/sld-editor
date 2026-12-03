// Package pscximport holds the editor's settings of the PSCAD case (.pscx) import.
package pscximport

import (
	"bytes"
	"fmt"
	"os"

	"github.com/PVKonovalov/slddoc"
	"gopkg.in/yaml.v3"
)

// LoadPorts reads and validates the component port table at path.
func LoadPorts(path string) (slddoc.PSCADPortTable, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var table slddoc.PSCADPortTable
	d := yaml.NewDecoder(bytes.NewReader(data))
	d.KnownFields(true)
	if err := d.Decode(&table); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	if err := table.Validate(); err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	return table, nil
}
