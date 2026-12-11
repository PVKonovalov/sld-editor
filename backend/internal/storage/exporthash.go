package storage

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"sync"
	"time"

	"github.com/PVKonovalov/slddoc"
)

// sentBinding is a binding as an export sends it: without its status, its cached display fields and the name.
type sentBinding struct {
	Kind   slddoc.BindingKind `json:"kind"`
	Ref    string             `json:"ref"`
	Option string             `json:"option,omitempty"`
	Scale  int                `json:"scale,omitempty"`
}

// sentItem is an item with bindings of the provider as an export sends it: its component and its bindings.
type sentItem struct {
	Kind          string        `json:"kind"`
	ID            int           `json:"id"`
	Shape         string        `json:"shape,omitempty"`
	ComponentType string        `json:"componentType,omitempty"`
	Precision     int           `json:"precision,omitempty"`
	Features      string        `json:"features,omitempty"`
	Bindings      []sentBinding `json:"bindings"`
}

func sentBindings(source string, bs []slddoc.Binding) []sentBinding {
	var out []sentBinding
	for _, b := range bs {
		if b.Source == source {
			out = append(out, sentBinding{b.Kind, b.Ref, b.Option, b.Scale})
		}
	}
	return out
}

// ExportHash is a SHA-256 (hex) of what an export of d to the provider source sends: the components of the items
// with bindings of source, with those bindings (not their statuses, which an export clears), the diagram's object,
// and the static SVG, hashed without its generator comment (which names the program version). Nothing in it depends
// on the time or on identities the export doesn't send, so assigning mRIDs doesn't change it. The state colors the
// store would give d are seeded first, as a save does, so the hash of a diagram read back equals the one of the
// diagram saved.
func (s *Store) ExportHash(d *slddoc.Diagram, source string) string {
	var items []sentItem
	add := func(kind string, id int, shape, component string, precision int, features string, bs []slddoc.Binding) {
		if sent := sentBindings(source, bs); len(sent) > 0 {
			items = append(items, sentItem{kind, id, shape, component, precision, features, sent})
		}
	}
	for _, e := range d.Elements {
		add("element", e.ID, e.Shape, e.ComponentType, e.Precision, e.Features, e.Bindings)
	}
	for _, x := range d.DigitalDevices {
		add("device", x.ID, "", x.ComponentType, x.Precision, x.Features, x.Bindings)
	}
	for _, x := range d.BarInstruments {
		add("bar", x.ID, "", x.ComponentType, x.Precision, x.Features, x.Bindings)
	}
	for _, x := range d.Labels {
		add("label", x.ID, "", x.ComponentType, x.Precision, x.Features, x.Bindings)
	}
	for _, x := range d.Connectors {
		add("wire", x.ID, string(x.Kind), x.ComponentType, x.Precision, x.Features, x.Bindings)
	}
	var object *sentBinding
	if o := d.Object; o != nil && o.Source == source {
		object = &sentBinding{Ref: o.Ref}
	}
	content, _ := json.Marshal(struct {
		Items  []sentItem   `json:"items"`
		Object *sentBinding `json:"object,omitempty"`
	}{items, object})

	seeded := *d
	slddoc.SeedStateColors(&seeded, s.stateColors)
	var svg bytes.Buffer
	_ = slddoc.Render(&seeded, s.lib, &svg, slddoc.Static, s.defaultFPIText, s.fpiColors, s.stateColors...)
	sum := sha256.New()
	sum.Write(content)
	sum.Write([]byte{0})
	sum.Write(svg.Bytes())
	return hex.EncodeToString(sum.Sum(nil))
}

// hashCache remembers the ExportHash of diagrams by name and file time, so a listing hashes a diagram once per save.
type hashCache struct {
	mu sync.Mutex
	m  map[string]cachedHash
}

type cachedHash struct {
	mod  time.Time
	hash string
}

// changedSinceExport tells whether the diagram name, last written at mod, differs from what its export sent: a file
// not written after the export has not changed; one written after it has changed when its ExportHash differs from
// the one the export stored, and, with no hash stored (an export made before it was kept), as soon as it was written.
func (s *Store) changedSinceExport(name string, ref slddoc.SchemeRef, mod time.Time) bool {
	if !mod.Truncate(time.Second).After(ref.Exported.Truncate(time.Second)) {
		return false
	}
	if ref.Hash == "" {
		return true
	}
	s.hashes.mu.Lock()
	c, ok := s.hashes.m[name]
	s.hashes.mu.Unlock()
	if ok && c.mod.Equal(mod) {
		return c.hash != ref.Hash
	}
	d, err := s.Load(name)
	if err != nil {
		return true
	}
	h := s.ExportHash(d, ref.Source)
	s.hashes.mu.Lock()
	if s.hashes.m == nil {
		s.hashes.m = map[string]cachedHash{}
	}
	s.hashes.m[name] = cachedHash{mod, h}
	s.hashes.mu.Unlock()
	return h != ref.Hash
}
