// Package config defines sld-editor's own YAML-backed configuration
// struct, loaded through the generic reader in pkg/configuration.
package config

import (
	"fmt"
	"strings"

	"github.com/PVKonovalov/slddoc"
)

// Config is sld-editor's top-level configuration, read from a YAML file
// (see config/sld-editor.yaml) with per-field environment-variable
// overrides (env:"true" tags, read by pkg/configuration).
type Config struct {
	Server struct {
		// Bind is the address the HTTP API listens on, e.g. "0.0.0.0:8099".
		Bind string `yaml:"bind" env:"true"`
	} `yaml:"server"`

	Logging struct {
		Level string `yaml:"level" env:"true"`
	} `yaml:"logging"`

	Diagrams struct {
		// Dir is the directory diagrams are listed/loaded/saved from.
		Dir string `yaml:"dir" env:"true"`
	} `yaml:"diagrams"`

	CustomElements struct {
		// Dir is the directory custom elements are read from: each .xsld
		// file directly inside it is one predefined diagram fragment (e.g.
		// a breaker with its disconnectors and ground switches), offered as
		// a "Custom elements" palette group and placed as a copy of its
		// whole contents. Subdirectories aren't scanned.
		Dir string `yaml:"dir" env:"true"`
	} `yaml:"custom_elements"`

	Xsde struct {
		// Config is the xsde2svg.yml used to convert .xsde imports; empty = the converter's built-in one.
		Config string `yaml:"config" env:"true"`
		// Workplace is a workplace.xml whose colors .xsde imports use; empty = each document's own colors.
		Workplace string `yaml:"workplace" env:"true"`
	} `yaml:"xsde"`

	Pscx struct {
		// Ports is the component port table of the PSCAD .pscx import, read at startup; empty = no table.
		Ports string `yaml:"ports" env:"true"`
		// Import says what a PSCAD library component (its defn) becomes: a kind and a symbol.
		Import map[string]slddoc.PSCADMapping `yaml:"import"`
	} `yaml:"pscx"`

	// UserGuide is the Markdown file the sidebar's Help button shows,
	// converted to HTML on every request (GET /api/user-guide). Empty
	// disables it.
	UserGuide string `yaml:"user_guide" env:"true"`

	Elements struct {
		// Libraries lists element-library XML files (see internal/elements),
		// merged in order — a later file's definition of a shape overrides
		// an earlier one's. A site adds equipment sld-editor doesn't ship
		// with by writing its own library file and adding its path here, no
		// code change required.
		Libraries []string `yaml:"libraries" env:"true"`
	} `yaml:"elements"`

	Editor struct {
		// GridSpacing/Snap/ShowGrid/Background/JumpSameVoltage are the
		// Settings panel's defaults for a diagram that hasn't saved its own
		// (Diagram.Editor is nil). JumpSameVoltage is also copied into a new
		// diagram.
		GridSpacing     float64 `yaml:"grid_spacing" env:"true"`
		Snap            bool    `yaml:"snap" env:"true"`
		ShowGrid        bool    `yaml:"show_grid" env:"true"`
		Background      string  `yaml:"background" env:"true"`
		JumpSameVoltage bool    `yaml:"jump_same_voltage" env:"true"`
		// VoltageOrder is the order of voltage lists, by the voltage a
		// class name reads as: VoltageAscending (also when empty) or
		// VoltageDescending. ValidateVoltageOrder checks it at startup.
		VoltageOrder string `yaml:"voltage_order" env:"true"`
	} `yaml:"editor"`

	// VoltageColors is the default voltage-level -> color palette offered
	// when adding a voltage class to a diagram (or seeding a new one); it
	// has no effect on a diagram's own already-saved VoltageClasses.
	VoltageColors []VoltageColor `yaml:"voltage_colors"`

	// VoltageColorTolerance is how far (Euclidean distance in RGB, 0..441)
	// a diagram's voltage class color may be from a VoltageColors preset
	// for the editor to offer replacing it with that preset's color: other
	// systems draw the same voltage level in slightly different colors.
	// Each color matches only its nearest preset. 0 means exact matches
	// only; unset means DefaultVoltageColorTolerance.
	VoltageColorTolerance *float64 `yaml:"voltage_color_tolerance"`

	// StateColors is the install-wide Open/Close/Intermediate legend a
	// switching device's state-driven fill (and its data-fill/data-state
	// attributes — see slddoc.Render) are drawn from. Unlike
	// VoltageColors, this has no per-diagram override: a diagram's own
	// elements only ever carry a raw State value (0/1/2/...), never a
	// color, so there is nothing for a diagram to have "already saved"
	// here to fall back to.
	StateColors []StateColor `yaml:"state_colors"`

	// FPIStateColors is the install-wide Open/Close/Intermediate legend a
	// FaultPassageIndicator's own ring/text color (slddoc.Render's
	// {fpiColor}) is drawn from — a separate legend from StateColors since
	// an FPI's Open/Close meaning is inverted from a switching device's own:
	// a switching device defaults to Close/lawngreen (in service, current
	// flowing), while an FPI defaults to Open/lawngreen (no fault detected)
	// and turns red on Close (a fault passed through it).
	FPIStateColors []StateColor `yaml:"fpi_state_colors"`

	// LineHalos are the Modus composite styles a Line can carry that are drawn as a coloured halo under it, with
	// their default colours (a line can override a colour in Properties).
	LineHalos []LineHalo `yaml:"line_halos"`

	// PositionStates is the install-wide Service/Normal/Test legend a
	// withdrawable device's own racking position (Element.Position, its own
	// data-trolley attribute — see slddoc.Render) is labeled from.
	// Unlike State, position carries no color of its own — it only drives a
	// geometric offset — so there's no Color field here, just a label.
	PositionStates []PositionState `yaml:"position_states"`

	Indicators struct {
		// DefaultFPIText is the label a FaultPassageIndicator (320003)
		// draws centered on itself when its own Element.PropertyText is
		// unset (slddoc.Render's defaultFPIText) — this shape's
		// own real source draws no text at all, so there's nothing to
		// derive a default from; it's admin-configurable per install
		// rather than hardcoded, the same reasoning VoltageColors/
		// StateColors already get their own config section for. Empty
		// falls back to the literal "FPI" this project has always shown.
		DefaultFPIText string `yaml:"default_fpi_text" env:"true"`
	} `yaml:"indicators"`

	// Palette lists the Elements panel's own collapsible groups, in
	// display order — the single source of truth for palette layout,
	// replacing the per-symbol category attribute internal/elements.Symbol
	// used to carry (a Symbol is now a pure shape/class/name/template/
	// terminals definition, with no opinion on where it shows up in the
	// palette). Covers every kind of palette button, not just equipment:
	// the "Wires"/"Text" sections are ordinary groups here too, not a
	// special case. main.go validates every PaletteItem reference against
	// the loaded element library at startup, the same "fail loud on
	// misconfiguration" way Elements.Libraries itself is already checked.
	Palette []PaletteGroup `yaml:"palette"`

	// HotKeys maps a placement hot key to a palette item code: pressing the
	// key (with no Ctrl/Cmd/Alt) arms that item, the same as clicking its
	// palette button. A key is one letter or digit, case-insensitive; r and m
	// are reserved. elements.ValidateHotKeys checks it at startup.
	HotKeys map[string]string `yaml:"hot_keys"`

	// LetterCodes maps an equipment shape code to its IEC 81346-2 letter code (e.g. "41" → "QA").
	// elements.Library.ValidateLetterCodes checks it at startup.
	LetterCodes map[string]string `yaml:"letter_codes"`

	// Designations holds the letters of the functional hierarchy (ValidateDesignations checks it at startup).
	Designations Designations `yaml:"designations"`

	// NameCheck configures Diagram → Check names and the save-time warning.
	NameCheck NameCheck `yaml:"name_check"`

	// CIM is the whole mapping between symbols and CIM classes, checked at startup (slddoc.NewCIMClassTable).
	// Classes (export) maps a symbol shape code (as in Palette; "28" is a link to object) to the CIM classes it can
	// stand for, its default first; a shape left out is not exported. Import maps a CIM class, or "Class.variant",
	// to the shape it is drawn with; a class left out is drawn as a placeholder.
	CIM struct {
		Classes map[string][]string `yaml:"classes"`
		Import  map[string]string   `yaml:"import"`
	} `yaml:"cim"`

	// Bindings selects the SCADA data provider (ValidateBindings checks it at startup).
	Bindings Bindings `yaml:"bindings"`

	// BarInstrument is the default look of a bar instrument (320008); ValidateBarInstrument checks it at startup.
	BarInstrument BarInstrument `yaml:"bar_instrument"`
}

// DefaultVoltageColorTolerance is VoltageColorTolerance when unset.
const DefaultVoltageColorTolerance = 24

// ColorTolerance is VoltageColorTolerance, or its default when unset.
const (
	VoltageAscending  = "ascending"
	VoltageDescending = "descending"
)

// ValidateVoltageOrder checks editor.voltage_order and fills in
// VoltageAscending when it is empty.
// Returns an error naming the allowed values for any other value.
func (c *Config) ValidateVoltageOrder() error {
	switch c.Editor.VoltageOrder {
	case "":
		c.Editor.VoltageOrder = VoltageAscending
	case VoltageAscending, VoltageDescending:
	default:
		return fmt.Errorf("editor.voltage_order %q: want %q or %q", c.Editor.VoltageOrder, VoltageAscending, VoltageDescending)
	}
	return nil
}

func (c *Config) ColorTolerance() float64 {
	if c.VoltageColorTolerance == nil {
		return DefaultVoltageColorTolerance
	}
	return *c.VoltageColorTolerance
}

// VoltageColor is one default palette entry.
type VoltageColor struct {
	Name  string `yaml:"name" json:"name"`
	Color string `yaml:"color" json:"color"`
}

// StateColor is one entry of the global state->color legend: State is the
// raw value an Element's own State field records (0/1/2/...), Label is
// what the Properties panel's State dropdown shows for it, and Color is
// what slddoc.Render fills a switching device's body with when
// State matches.
// LineHalo is one line_halos entry: Style is the Modus composite style name, Color the halo colour, and Gap adds a
// background-coloured stripe inside the halo.
type LineHalo struct {
	Style string `yaml:"style" json:"style"`
	Color string `yaml:"color" json:"color"`
	Gap   bool   `yaml:"gap" json:"gap,omitempty"`
}

// ValidateLineHalos checks that every line_halos entry has a style and a colour, and that styles are unique and hold
// no "," or ":" (the separators of a line's styles and halo colours).
func (c *Config) ValidateLineHalos() error {
	seen := map[string]bool{}
	for i, h := range c.LineHalos {
		switch {
		case h.Style == "" || h.Color == "":
			return fmt.Errorf("line_halos[%d]: style and color are required", i)
		case strings.ContainsAny(h.Style, ",:"):
			return fmt.Errorf("line_halos[%d]: style %q must not contain \",\" or \":\"", i, h.Style)
		case seen[h.Style]:
			return fmt.Errorf("line_halos[%d]: style %q is listed twice", i, h.Style)
		}
		seen[h.Style] = true
	}
	return nil
}

type StateColor struct {
	State int    `yaml:"state" json:"state"`
	Label string `yaml:"label" json:"label"`
	Color string `yaml:"color" json:"color"`
}

// PositionState is one entry of the global withdrawable-position legend:
// Position is the raw value an Element's own Position field records
// (0/1/2), and Label is what the Properties panel's Position status
// dropdown shows for it.
type PositionState struct {
	Position int    `yaml:"position" json:"position"`
	Label    string `yaml:"label" json:"label"`
}

// PaletteGroup is one collapsible section of the Elements panel (e.g.
// "Wires", "Text", "Switching devices"), in the order its own Items should
// be shown. Name is looked up in the frontend's own
// elementCatalog.category.<Name> i18n dictionary the same way an equipment
// Symbol's own category used to be, falling back to the raw string when no
// translation exists.
//
// Each Item is a bare xsde2svg ObjectType code, one and the same
// vocabulary for every kind of palette entry — deliberately not a mix of
// human-readable names for some kinds and codes for others: a real
// internal/elements.Symbol's own Shape ("41", "335", ...), one of the 4
// connector-kind codes (internal/elements.PaletteConnectorKinds — "21" for
// BusWork, ...), or Label's/DigitalDevice's own codes
// (internal/elements.PaletteLabelShape/PaletteDigitalDeviceShape, "5"/
// "134") are all the same kind of value, distinguished only by which set
// they fall in, never by their own shape. internal/elements.Library.
// ValidatePalette checks every Item against those fixed code sets or this
// Library's own loaded Symbols, so an unrecognized code still fails loud
// at startup.
type PaletteGroup struct {
	Name  string   `yaml:"name" json:"name"`
	Items []string `yaml:"items" json:"items"`
}
