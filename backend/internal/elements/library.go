// Package elements loads the element libraries an sld-editor deployment is
// configured with (see config/sld-editor.yaml's elements.libraries) into a
// palette catalog for the frontend and a symbol library for
// slddoc.Render.
//
// Each library file is XML in the same shape/template format sld-svg's
// symbols.xml uses, extended with class/name attributes this editor needs
// to label shapes in the Elements palette (where each one shows up in
// that palette is a separate, config-side concern — see
// config.Config.Palette). A site adds equipment sld-editor doesn't already
// know about by writing its own library file in this format and adding
// its path to elements.libraries — no code change required. When two
// configured libraries define the same shape, the later one in the list
// wins, for both its template and its catalog metadata.
package elements

import (
	"encoding/xml"
	"fmt"
	"os"
	"strings"

	"sld-editor/internal/config"

	"github.com/PVKonovalov/slddoc"
)

// Symbol is one equipment shape a library defines: how to render it
// (Template) and how to present it in the Elements palette (Class, Name).
// Template is included in the JSON encoding (unlike a plain internal
// detail) because the frontend's Elements palette reuses it as-is to draw
// each button's preview icon, substituting placeholder values ({color},
// {fill}, ...) that make sense for a static, state-less preview rather
// than a real placed element — see the frontend's lib/elementIcon.ts. A
// Symbol carries no opinion on where it shows up in the palette (that was
// this field's own former Category attribute) — see config.Config's own
// Palette field, the single source of truth for that now.
//
// Terminals is optional (a shape like a busbar simply has none) and, when
// present, is also in local/unrotated coordinates. It's purely
// informational for now — the frontend draws a marker at each one on the
// current selection, but Ctrl/Cmd-click-to-connect still just joins two
// elements' bare anchors, not these.
type Symbol struct {
	Shape     string         `xml:"shape,attr" json:"shape"`
	Class     string         `xml:"class,attr" json:"class"`
	Name      string         `xml:"name,attr" json:"name"`
	Terminals []slddoc.Point `xml:"terminals>terminal,omitempty" json:"terminals,omitempty"`
	Template  string         `xml:"template" json:"template"`
	// Scalable is whether an element of this symbol takes a size step
	// (slddoc.Element.Scale, slddoc.UsesSizeStep): true when it is drawn
	// from Template. Derived from Class on Load, never read from the file.
	Scalable bool `xml:"-" json:"scalable,omitempty"`
	// Leads is whether an element of this symbol draws its leads to a
	// per-instance length (slddoc.Element.Span, slddoc.HasLeads). Derived
	// from Shape on Load.
	Leads bool `xml:"-" json:"leads,omitempty"`
	// CIM lists the CIM classes an element of this symbol can be exported as, the default first, from the cim
	// configuration (ApplyCIMClasses).
	CIM []string `xml:"-" json:"cim,omitempty"`
}

type rawLibrary struct {
	XMLName xml.Name `xml:"symbols"`
	Symbol  []Symbol `xml:"symbol"`
}

// Library is a merged, in-memory set of Symbols, keyed by Shape.
type Library struct {
	// Symbols is in the order symbols were first seen across the merged
	// files, for a stable palette listing.
	Symbols []Symbol
}

// Load parses a single library file's XML content.
func Load(data []byte) (*Library, error) {
	var raw rawLibrary
	if err := xml.Unmarshal(data, &raw); err != nil {
		return nil, fmt.Errorf("elements: parsing library: %w", err)
	}
	lib := &Library{}
	for _, s := range raw.Symbol {
		s.Template = strings.TrimSpace(s.Template)
		if s.Shape == "" {
			return nil, fmt.Errorf("elements: symbol %q missing shape attribute", s.Name)
		}
		s.Scalable = slddoc.UsesSizeStep(slddoc.Class(s.Class))
		s.Leads = slddoc.HasLeads(s.Shape)
		lib.Symbols = append(lib.Symbols, s)
	}
	return lib, nil
}

// LoadFile reads and parses a single library file from disk.
func LoadFile(path string) (*Library, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("elements: reading library %s: %w", path, err)
	}
	return Load(data)
}

// LoadAll reads every path in order and merges them (see the package doc
// comment for the override rule). paths must contain at least one entry.
func LoadAll(paths []string) (*Library, error) {
	if len(paths) == 0 {
		return nil, fmt.Errorf("elements: no element libraries configured")
	}
	merged := &Library{}
	index := map[string]int{} // shape -> index in merged.Symbols
	for _, p := range paths {
		lib, err := LoadFile(p)
		if err != nil {
			return nil, err
		}
		for _, s := range lib.Symbols {
			if i, ok := index[s.Shape]; ok {
				merged.Symbols[i] = s
			} else {
				index[s.Shape] = len(merged.Symbols)
				merged.Symbols = append(merged.Symbols, s)
			}
		}
	}
	return merged, nil
}

// PaletteConnectorKinds maps a wire-kind palette item's own xsde2svg
// ObjectType code to the slddoc.ConnectorKind it arms — the same 4 codes
// slddoc internal/render/render.go's own connectorTypeCode maps the other
// direction for rendering ("21"/"22"/"23"/"28"), so a config.Palette item
// and a rendered connector's own data-type agree on what these codes mean.
// 'BusbarWire' is a real slddoc.ConnectorKind but was deliberately never
// offered as a palette choice (no rendering distinction to justify one),
// so it has no code here either. The frontend keeps its own copy of this
// same mapping (frontend/src/lib/paletteItem.ts) to classify a
// PaletteGroup.Items string it gets back from /api/config — exported here
// so this Go-side copy is the one other Go code (this file's own
// ValidatePalette) reads from, not a private implementation detail.
var PaletteConnectorKinds = map[string]string{
	"21": "BusWork",
	"22": "OverheadLine",
	"23": "CableLine",
	"28": "LinkToObject",
}

// PaletteLabelShape/PaletteDigitalDeviceShape are the xsde2svg ObjectType
// codes for this editor's own two built-in non-Element palette widgets —
// "5" (Текст/Text, armedLabel) and "134" (Прибор цифровой/Digital
// instrument, armedDigitalDevice) — real codes, but neither is ever a real
// elements.Symbol (Label/DigitalDevice are each their own top-level
// Diagram entity, not an Element), so neither can ever collide with one.
const (
	PaletteLabelShape         = "5"
	PaletteDigitalDeviceShape = "134"
)

// PaletteBarInstrumentShape is the bar instrument (slddoc.BarInstrumentShape), its own Diagram entity like the digital
// device and drawn by slddoc without a symbol.
const PaletteBarInstrumentShape = slddoc.BarInstrumentShape

// ValidatePalette checks every config.PaletteGroup.Items string — always a
// real xsde2svg ObjectType code, never a name, the same convention every
// item kind already follows — against the fixed wireKind/label/
// digitalDevice codes above or this Library's own loaded Symbols, failing
// loud at startup rather than letting a typo in config.Palette silently
// produce a palette button that does nothing when clicked — the same
// "fail loud on misconfiguration" reasoning cmd/sld-editor/main.go already
// applies to Elements.Libraries itself.
func (l *Library) ValidatePalette(groups []config.PaletteGroup) error {
	shapes := make(map[string]bool, len(l.Symbols))
	for _, s := range l.Symbols {
		shapes[s.Shape] = true
	}
	for _, g := range groups {
		for _, it := range g.Items {
			if _, ok := PaletteConnectorKinds[it]; ok {
				continue
			}
			if it == PaletteLabelShape || it == PaletteDigitalDeviceShape || it == PaletteBarInstrumentShape {
				continue
			}
			if !shapes[it] {
				return fmt.Errorf("elements: palette group %q: %q is neither a recognized wireKind/label/digitalDevice/barInstrument code nor an element shape in the loaded element libraries", g.Name, it)
			}
		}
	}
	return nil
}

// ReservedHotKeys are keys config.Config.HotKeys may not use: kept for the
// editor's own planned single-key shortcuts.
var ReservedHotKeys = map[string]string{"r": "rotate", "m": "mirror"}

// ValidateHotKeys checks config.Config.HotKeys against the palette and
// returns them with every key lower-cased: each key is one letter or digit,
// not reserved (ReservedHotKeys) and not repeated in another case ("C" and
// "c"), and each item a code that is in the palette. Called at startup next
// to ValidatePalette, so a mistake fails loudly.
func ValidateHotKeys(keys map[string]string, groups []config.PaletteGroup) (map[string]string, error) {
	inPalette := map[string]bool{}
	for _, g := range groups {
		for _, it := range g.Items {
			inPalette[it] = true
		}
	}
	out := make(map[string]string, len(keys))
	for key, item := range keys {
		k := strings.ToLower(strings.TrimSpace(key))
		if len(k) != 1 || !(k[0] >= 'a' && k[0] <= 'z' || k[0] >= '0' && k[0] <= '9') {
			return nil, fmt.Errorf("elements: hot_keys: %q must be a single letter or digit", key)
		}
		if what, ok := ReservedHotKeys[k]; ok {
			return nil, fmt.Errorf("elements: hot_keys: %q is reserved (%s)", key, what)
		}
		if _, dup := out[k]; dup {
			return nil, fmt.Errorf("elements: hot_keys: %q is given twice (keys are case-insensitive)", key)
		}
		if !inPalette[item] {
			return nil, fmt.Errorf("elements: hot_keys: %q → %q: not a palette item", key, item)
		}
		out[k] = item
	}
	return out, nil
}

// ValidateLetterCodes checks config.Config.LetterCodes.
// codes maps a shape code to an IEC 81346-2 letter code; each shape must be in the library and each code
// 1 to 3 capital letters other than I and O. Returns the first mistake found.
func (l *Library) ValidateLetterCodes(codes map[string]string) error {
	shapes := make(map[string]bool, len(l.Symbols))
	for _, s := range l.Symbols {
		shapes[s.Shape] = true
	}
	for shape, code := range codes {
		if !shapes[shape] {
			return fmt.Errorf("elements: letter_codes: %q is not an element shape in the loaded element libraries", shape)
		}
		if !config.ValidLetterCode(code) {
			return fmt.Errorf("elements: letter_codes: %q → %q: want 1 to 3 capital letters other than I and O", shape, code)
		}
	}
	return nil
}

// ValidateEndClasses checks config.Designations.EndClasses: each must be the class of a symbol in the library.
func (l *Library) ValidateEndClasses(classes []string) error {
	return l.ValidateClasses("designations.end_classes", classes)
}

// ValidateClasses checks that every class in classes, the value of config key, is the class of a symbol in the library.
func (l *Library) ValidateClasses(key string, classes []string) error {
	known := make(map[string]bool, len(l.Symbols))
	for _, s := range l.Symbols {
		known[s.Class] = true
	}
	for _, c := range classes {
		if !known[c] {
			return fmt.Errorf("elements: %s: %q is not an element class in the loaded element libraries", key, c)
		}
	}
	return nil
}

// ValidateShapes checks that every shape code in shapes, the value of config key, is a symbol of the library.
func (l *Library) ValidateShapes(key string, shapes []string) error {
	known := make(map[string]bool, len(l.Symbols))
	for _, s := range l.Symbols {
		known[s.Shape] = true
	}
	for _, c := range shapes {
		if !known[c] {
			return fmt.Errorf("elements: %s: %q is not a symbol shape in the loaded element libraries", key, c)
		}
	}
	return nil
}

// Terminals maps each shape that declares terminals to them, for slddoc.Repair and slddoc.InferSizeSteps.
func (l *Library) Terminals() map[string][]slddoc.Point {
	out := make(map[string][]slddoc.Point, len(l.Symbols))
	for _, s := range l.Symbols {
		if len(s.Terminals) > 0 {
			out[s.Shape] = s.Terminals
		}
	}
	return out
}

// ApplyCIMClasses sets every symbol's CIM classes from table, by its shape (default first).
func (l *Library) ApplyCIMClasses(table slddoc.CIMClassTable) {
	for i := range l.Symbols {
		l.Symbols[i].CIM = table.Of(l.Symbols[i].Shape)
	}
}

// Classes maps each shape to its element class, for slddoc.ImportCIM.
func (l *Library) Classes() map[string]slddoc.Class {
	out := make(map[string]slddoc.Class, len(l.Symbols))
	for _, s := range l.Symbols {
		out[s.Shape] = slddoc.Class(s.Class)
	}
	return out
}

// SymbolLibrary builds an slddoc.SymbolLibrary from this Library's
// templates, for rendering.
func (l *Library) SymbolLibrary() *slddoc.SymbolLibrary {
	templates := make(map[string]string, len(l.Symbols))
	for _, s := range l.Symbols {
		if s.Template != "" {
			templates[s.Shape] = s.Template
		}
	}
	return slddoc.NewSymbolLibrary(templates)
}
