import type {
  Diagram,
  SchemeRef,
  DiagramElement,
  DiagramNode,
  Connector,
  ConnectorKind,
  VoltageClass,
  StateColor,
  Layer,
  ElementClass,
  Point,
  ElementSymbol,
  EditorConfig,
  VoltageColor,
  Label,
  SourceParams,
  DigitalDevice,
  BarInstrument,
  BarInstrumentConfig,
  TerminalDirection,
  ConverterSides,
  TableCell,
  Binding,
  BindingKind,
  BindingResolved,
  DesignationFormat,
  DesignationPlan,
  HierarchyProposal,
  DiagramFunction,
  TransformerWinding,
} from '../types'
import { t } from '../i18n'
import { circularArcThrough, defaultArcBulge } from './arc'
import { isHelper } from './helperClasses'
import { newMrid } from './mrid'
import { nearestPointOnSegment, nearestSegmentOnPolyline } from './geometry'
import { traceNetwork, type TraceStart } from './trace'
import { sortByVoltage, voltageOrder } from './voltage'

// Element classes whose own geometry is a drawn Points array (two or more
// vertices) rather than a single x/y anchor+orient — BusBarSection (a real
// electrical busbar), Rectangle, Circle, Arrow, Button, Road, Line, and
// Table (the latter seven purely decorative annotations, no electrical
// meaning at all — never a routing target). Shared by every
// place/move/paste/point-drag helper that needs to treat "drag two
// corners/vertices to draw or reshape" the same way regardless of which of
// the eight classes it actually is — including, for Rectangle/Circle/
// Arrow/Button/Road/Line/Table, the anchor (x/y) recomputed as the two
// Points' own midpoint on every move/paste/drag: harmless for an Arrow
// even though its own rendering (writeArrow) reads Points[0]/[1] directly
// rather than x/y, since x/y only ever matters here as a paste-target
// anchor, never for the real drawn geometry. Table2 is deliberately not
// here — its own geometry is anchor (x/y) plus rowHeights/columnWidths,
// not Points at all (see DiagramElement's own doc comment).
export const POINTS_BASED_CLASSES: ReadonlySet<ElementClass> = new Set([
  'BusBarSection',
  'Rectangle',
  'SmallWindow',
  'Picture',
  'Arrow',
  'Button',
  'WindowIcon',
  'AutomationDevice',
  'DisplayPanel',
  'Road',
  'Line',
  'Polygon',
  'Container',
  'Arc',
  'Table',
])

// A voltage-class <select>'s option value is either an existing class's own
// id (as a string) or, for one of the server's default presets not yet
// added to this diagram, "preset:<name>" — resolveVoltageSelection turns
// either back into a real assignment, creating the class on the fly for
// the preset case. This lets Properties offer every server-default preset
// directly, without a separate "add it in Settings first" step.
const PRESET_PREFIX = 'preset:'

export interface VoltageOption {
  value: string
  label: string
}

/** Options for a voltage-class <select>: every voltage class already on
 * the diagram, plus any server-default preset not already present under
 * the same name (so an added-then-renamed preset doesn't show twice),
 * together sorted by voltage in the configured order. */
export function voltageClassOptions(diagram: Diagram, config: EditorConfig | null): VoltageOption[] {
  const existingNames = new Set(diagram.voltageClasses.map(vc => vc.name))
  const own = diagram.voltageClasses.map(vc => ({ value: String(vc.id), label: vc.name }))
  const presets = (config?.voltageColors ?? [])
    .filter(v => !existingNames.has(v.name))
    .map(v => ({ value: PRESET_PREFIX + v.name, label: v.name }))
  return sortByVoltage([...own, ...presets], o => o.label, voltageOrder(config))
}

/** Resolves a voltageClassOptions <select>'s raw string value into a
 * voltage id to assign, creating the voltage class first if the user just
 * picked a preset that isn't on the diagram yet. A preset whose name a
 * class already carries (case-insensitively) resolves to that class: the
 * options list may predate it, as when the voltage dialog renames a matched
 * class to the very preset picked below it. Returns the (possibly
 * updated) diagram alongside the id so the caller can assign it to
 * whichever element/connector in one updateDiagram call. */
export function resolveVoltageSelection(
  diagram: Diagram,
  config: EditorConfig | null,
  rawValue: string,
): { diagram: Diagram; voltage: number | undefined } {
  if (!rawValue) return { diagram, voltage: undefined }
  if (!rawValue.startsWith(PRESET_PREFIX)) return { diagram, voltage: Number(rawValue) }

  const name = rawValue.slice(PRESET_PREFIX.length)
  const preset = config?.voltageColors.find(v => v.name === name)
  if (!preset) return { diagram, voltage: undefined }
  const key = preset.name.trim().toLowerCase()
  const existing = diagram.voltageClasses.find(vc => vc.name.trim().toLowerCase() === key)
  if (existing) return { diagram, voltage: existing.id }

  const withClass = addVoltageClass(diagram, preset.name, preset.color)
  const newClass = withClass.voltageClasses[withClass.voltageClasses.length - 1]
  return { diagram: withClass, voltage: newClass.id }
}

// Hands out sequential integer ids starting after diagram.lastId, the
// high-water mark the backend persists on Diagram (see
// slddoc's LastID doc comment). One shared counter across
// elements/nodes/connectors/voltage classes, not one per kind — simplest
// way to guarantee every id in a diagram is unique regardless of what it
// names. Callers must fold `.lastId` back into the diagram they return so
// the next Save persists the new high-water mark.
class IdSequence {
  private next: number

  constructor(diagram: Diagram) {
    this.next = (diagram.lastId ?? 0) + 1
  }

  take(): number {
    return this.next++
  }

  get lastId(): number {
    return this.next - 1
  }
}

// voltageUsage counts, per VoltageClass id, how many elements (each
// PowerTransformer winding counted separately, since each carries its own)
// and connectors reference it — not a mutator, an inspection helper like
// voltageClassOptions. Unset (0/absent) references aren't counted. Used by
// an .svg import to pick the diagram's default voltage (mostUsedVoltage)
// and by the import log dialog to show each extracted class's usage.
export function voltageUsage(diagram: Diagram): Map<number, number> {
  const counts = new Map<number, number>()
  const add = (v: number | undefined) => {
    if (v) counts.set(v, (counts.get(v) ?? 0) + 1)
  }
  for (const el of diagram.elements) {
    add(el.voltage)
    el.windings?.forEach(w => add(w.voltage))
  }
  for (const c of diagram.connectors) add(c.voltage)
  return counts
}

// mostUsedVoltage is the VoltageClass id voltageUsage counts the most
// references to (ties broken by the lower id, for determinism), or
// undefined when nothing references any class at all.
export function mostUsedVoltage(diagram: Diagram): number | undefined {
  let best: number | undefined
  let bestCount = 0
  for (const [id, n] of voltageUsage(diagram)) {
    if (n > bestCount || (n === bestCount && best !== undefined && id < best)) {
      best = id
      bestCount = n
    }
  }
  return best
}

// needsDefaultVoltage reports whether a diagram has no usable
// editor.defaultVoltage of its own — unset/0, or referencing a voltage
// class no longer on the diagram — so opening it should ask for one
// (DefaultVoltageDialog).
export function needsDefaultVoltage(diagram: Diagram): boolean {
  const id = diagram.editor?.defaultVoltage
  return !id || !diagram.voltageClasses.some(vc => vc.id === id)
}

// Matches a rendered node's own data-editor-kind attribute (internal/
// slddoc's Render/RenderFragments) — "digitaldevice", not "digitalDevice",
// same lowercase-no-separator convention Canvas.tsx's own querySelector
// calls already use for one.
export type DataEditorKind = 'element' | 'connector' | 'label' | 'digitaldevice' | 'barinstrument'

export type DiagramRenderDiff =
  | { kind: 'none' }
  | { kind: 'full' }
  | { kind: 'patch'; targets: { id: number; kind: DataEditorKind }[] }

// Diffs one of the four id-keyed arrays by reference — every diagramOps
// mutator does immutable, per-id updates (only the touched entry gets a
// new object; everything else keeps its old reference), so a plain `!==`
// per id is enough to find exactly what changed, no field-by-field
// comparison or mutator instrumentation needed. Returns whether anything
// was added or removed (an "structural" change, forcing a full render —
// see diffDiagramForRender), appending any in-place-changed id's own
// {id, kind} to targets as a side effect.
function diffArrayIds<T extends { id: number }>(
  previous: T[],
  next: T[],
  kind: DataEditorKind,
  targets: { id: number; kind: DataEditorKind }[],
): boolean {
  const previousById = new Map(previous.map(x => [x.id, x]))
  const nextIds = new Set(next.map(x => x.id))
  let structural = false
  for (const x of next) {
    const old = previousById.get(x.id)
    if (!old) {
      structural = true
      continue
    }
    if (old !== x) targets.push({ id: x.id, kind })
  }
  for (const id of previousById.keys()) {
    if (!nextIds.has(id)) structural = true
  }
  return structural
}

/** Diffs two versions of the same open diagram (the one behind Canvas.tsx's
 * own last successful render, and the current one) to decide how to
 * refresh the displayed SVG cheaply — see TODO.md's own "Reducing frontend/
 * backend traffic" section for the fuller rationale:
 * - 'none': nothing rendering-relevant changed at all (skip the network
 *   round trip entirely — e.g. a no-op updateDiagram call).
 * - 'patch': only a fixed set of already-existing elements/connectors/
 *   labels/digital devices changed in place — fetch just their own fresh
 *   markup (api.renderPreviewFragments) and patch those DOM nodes
 *   directly, instead of replacing the whole injected SVG.
 * - 'full': anything was added or removed, or width/height/voltageClasses/
 *   stateColors/editor/layers changed by reference — each of those can repaint
 *   arbitrarily many ids at once (a VoltageClass's own color change, e.g.,
 *   isn't itself one of "the ids that changed"), or (add/remove) raises the
 *   question of *where* in the DOM a brand-new node belongs relative to
 *   elementZOrder's own tiers, which only exist as document order in a full
 *   Render — the existing api.renderPreview whole-document path stays
 *   exactly as it always has for this case. */
export function diffDiagramForRender(previous: Diagram, next: Diagram): DiagramRenderDiff {
  if (
    previous.width !== next.width ||
    previous.height !== next.height ||
    previous.voltageClasses !== next.voltageClasses ||
    previous.stateColors !== next.stateColors ||
    previous.editor !== next.editor ||
    previous.layers !== next.layers
  ) {
    return { kind: 'full' }
  }

  const targets: { id: number; kind: DataEditorKind }[] = []
  let structural = false
  structural = diffArrayIds(previous.elements, next.elements, 'element', targets) || structural
  structural = diffArrayIds(previous.connectors, next.connectors, 'connector', targets) || structural
  structural = diffArrayIds(previous.labels, next.labels, 'label', targets) || structural
  structural =
    diffArrayIds(previous.digitalDevices, next.digitalDevices, 'digitaldevice', targets) || structural
  structural =
    diffArrayIds(previous.barInstruments, next.barInstruments, 'barinstrument', targets) || structural

  if (structural) return { kind: 'full' }
  if (targets.length === 0) return { kind: 'none' }
  // An item moved to another layer may now belong in another layer group
  // of the document (Layer.z), which a patch in place can't do.
  if (layerChanged(previous, next, targets)) return { kind: 'full' }
  return { kind: 'patch', targets }
}

// Whether any of targets now sits on a different layer than before.
function layerChanged(previous: Diagram, next: Diagram, targets: { id: number; kind: DataEditorKind }[]): boolean {
  const layers = (d: Diagram) => {
    const m = new Map<number, number>()
    for (const list of [d.elements, d.connectors, d.labels, d.digitalDevices, d.barInstruments])
      for (const x of list) m.set(x.id, x.layer)
    return m
  }
  const before = layers(previous)
  const after = layers(next)
  return targets.some(({ id }) => before.get(id) !== after.get(id))
}

/** The layer newly placed items go on: the diagram's active layer
 * (editor.activeLayer) while it still exists, else the first layer. */
export function defaultLayer(diagram: Diagram): number {
  const active = diagram.editor?.activeLayer
  if (active !== undefined && diagram.layers.some(l => l.id === active)) return active
  return diagram.layers[0]?.id ?? 0
}

/** Places a new instance of a palette symbol at point (its anchor, for
 * every class except BusBarSection). Defaults its name to "<type>-<id>"
 * (e.g. "Breaker-3") rather than the bare symbol name, so placing several
 * of the same type doesn't leave them all identically labeled — the user
 * can still rename it in Properties afterward. defaultVoltage, when given,
 * seeds the new element's voltage class from whichever one the user last
 * picked in Properties, so placing several elements in a row doesn't
 * require re-assigning the same voltage each time. */
// A Breaker/Disconnector/DisconnectorFuse/Sectionalizer/PowerCircuitBreaker/LoadBreakSwitch (either the fixed or
// withdrawable shape — both share the same Class) starts out placed in
// service, not open, so a freshly drawn one-line reads correctly without a
// separate trip to Properties for every single device: 1 is "Close" in the
// state->color legend (config.stateColors). GroundSwitch/ShortCircuiter
// get their own default below instead, since leaving it unset now has a
// different visual consequence (see GROUND_TYPE_DEFAULT_STATE's own
// comment).
const DEFAULT_CLOSED_CLASSES = new Set<ElementClass>(['Breaker', 'Disconnector', 'DisconnectorFuse', 'Sectionalizer', 'PowerCircuitBreaker', 'LoadBreakSwitch'])
const STATE_CLOSE = 1

// GroundSwitch/ShortCircuiter (base.xml shapes 54/398) both draw
// earth-plates-up/stub-down at orient 0 — confirmed against a real
// xsde2svg corpus export, which always places GroundSwitch pre-rotated
// (90/180, never 0), so their templates are left as-is. A freshly placed
// one defaults to 180 degrees instead of unset/0 so it already reads the
// conventional way (stub up toward whatever it's tapped off of, earth
// symbol dangling below) without a separate trip to Properties'
// Orientation field first.
const GROUND_TYPE_DEFAULT_ORIENT = 180

// GroundSwitch/ShortCircuiter's own blade is state-driven (base.xml's
// {state:...}, matching Breaker/Disconnector's own mechanism), and an
// unset State reads as Close (applyStateLine's own nil-maps-to-first-
// option rule) — so leaving it unset would make a freshly placed one
// default to the grounded/shorted look. 0 (Open) instead matches both the
// real corpus (~92% of a real substation export's own GroundSwitch
// elements are Open) and each template's own pre-{state:...} fixed
// appearance, so a freshly placed one still looks the same as it always
// has.
const GROUND_TYPE_DEFAULT_STATE = 0

// Breaker/Disconnector/Fuse (withdrawable) — shapes 43/49/154, keyed by
// Shape since each shares a Class with a non-withdrawable sibling (41/162,
// 203) — get their own Position default too: base.xml's {positionOffset}
// already treats nil the same as 1 (Normal, no offset), so this doesn't
// change how a freshly placed one renders, but it does mean Properties'
// Position status dropdown starts on a real, explicit value instead of
// "— none —", matching the racked-in/connected position every such device
// starts service in. Chassis (51) has no non-withdrawable sibling of its
// own — every real instance has this same mechanism — but is still keyed
// here by Shape for consistency with the other three.
const WITHDRAWABLE_SHAPES = new Set(['43', '49', '50', '154', '51'])
const POSITION_NORMAL = 1

// A freshly placed Lamp starts unlit (state 0) with a real fillOff/fillOn/
// radius instead of all three left empty — unset radius renders as an
// invisible r="0" circle, so without this a new Lamp is blank until a trip
// to Properties.
const LAMP_DEFAULTS: Pick<DiagramElement, 'state' | 'fillOff' | 'fillOn' | 'radius'> = {
  state: 0,
  fillOff: 'none',
  fillOn: 'red',
  radius: 11,
}

// A freshly placed Lamp on pole (320002) is gray, its real corpus color
// and render.go's own unset-Stroke fallback.
const LAMP_ON_POLE_DEFAULTS: Pick<DiagramElement, 'stroke'> = { stroke: '#808080' }

// A freshly placed Connector (10) is magenta, every real instance's color
// and render.go's own unset-Stroke fallback.
const CONNECTOR_POINT_DEFAULTS: Pick<DiagramElement, 'stroke'> = { stroke: '#ff00ff' }

// A freshly placed Connector arrow (83) gets the real corpus look: a coral
// line with a white, dim-gray-outlined arrowhead, render.go's own unset
// fallbacks, pointing right at the default length.
const CONNECTOR_ARROW_DEFAULTS: Pick<DiagramElement, 'stroke' | 'headStroke' | 'fill'> = {
  stroke: '#ff7f50',
  headStroke: '#696969',
  fill: '#ffffff',
}

// A freshly placed PostPole starts as a real, visible round marker —
// matching render.go's own unset-Fill/Stroke/Radius fallback
// ("none"/"gray"/10) explicitly, the same reason LAMP_DEFAULTS/
// RECTANGLE_DEFAULTS spell theirs out. square is left unset (round is the
// default variant either way).
const POLE_DEFAULTS: Pick<DiagramElement, 'fill' | 'stroke' | 'radius'> = {
  fill: 'none',
  stroke: '#808080',
  radius: 10,
}

// A freshly placed FaultPassageIndicator starts at State 0 (Open) — same
// reasoning as GroundSwitch's own default, since an unrecorded State would
// otherwise still read as Open here too (render.go's fpiColor defaults nil
// the same way), so this just gives Properties' own dropdown a real
// starting value — with a real radius instead of unset, which (like an
// unset Lamp radius) renders as an invisible r="0" circle; 10 also matches
// where base.xml's own <terminals> for this shape are fixed, and the
// default 10-unit grid (its own overlay text is sized down to fit inside a
// ring this small). propertyText is seeded from the server's own
// config.defaultFpiText (EditorConfig — see its own doc comment) when set,
// so a freshly placed instance's saved data already carries the
// admin-configured label explicitly rather than relying on Render's own
// "FPI" fallback silently; left unset when the server has none configured,
// same fallback either way.
function fpiDefaults(defaultFpiText?: string): Pick<DiagramElement, 'state' | 'radius' | 'propertyText'> {
  return {
    state: 0,
    radius: 10,
    ...(defaultFpiText ? { propertyText: defaultFpiText } : {}),
  }
}

// A freshly placed PowerflowIndicator starts with a real, visible black
// glyph color — matching render.go's own unset-TextColor fallback ("black")
// explicitly, the same reason POLE_DEFAULTS spells its own out as a real
// hex value (#000000, not the literal "black") so the color picker shows a
// real swatch directly. state is left unset — nil already renders the same
// "→" default writePowerflowIndicator falls back to.
const POWERFLOW_INDICATOR_DEFAULTS: Pick<DiagramElement, 'textColor'> = {
  textColor: '#000000',
}

// A freshly placed PowerTransformer starts as a plain 2-winding wye/wye
// unit — matching the palette icon's own static preview (base.xml's own
// shape-47 template, used only for that preview, not the real diagram
// render — see writePowerTransformer) — rather than a blank Windings
// list, which would render two circles with no connection glyph at all
// until a trip to Properties.
function powerTransformerDefaults(defaultVoltage?: number): Pick<DiagramElement, 'windings'> {
  return {
    windings: [
      { voltage: defaultVoltage, scheme: 'wye' },
      { voltage: defaultVoltage, scheme: 'wye' },
    ],
  }
}

// Element classes that never carry a voltage class of their own, so are
// never seeded with defaultVoltage: the click-to-placed indicators/
// decorations placeElement skips (see its own comment), plus every
// decorative Points-based class (drawn by their own place* functions,
// none of which seeds a voltage either). BusBarSection is the one
// Points-based class that does carry one.
const NO_VOLTAGE_CLASSES: ReadonlySet<ElementClass> = new Set<ElementClass>([
  'AcDcConverter',
  'Lamp',
  'LampOnPole',
  'ConnectorArrow',
  'ConnectorPoint',
  'FaultPassageIndicator',
  'PostPole',
  'PowerflowIndicator',
  'Table2',
  'Circle',
  ...[...POINTS_BASED_CLASSES].filter(c => c !== 'BusBarSection'),
])

/** The voltage class of a device or wire as "Fix voltage class" sees it (see fixVoltageClass): its own, unset for a
 * transformer or anything that carries none. */
export function fixableVoltage(diagram: Diagram, item: { elementId?: number; connectorId?: number }): number | undefined {
  if (item.connectorId !== undefined) return diagram.connectors.find(c => c.id === item.connectorId)?.voltage || undefined
  const el = diagram.elements.find(e => e.id === item.elementId)
  if (!el || NO_VOLTAGE_CLASSES.has(el.class) || el.class === 'PowerTransformer' || el.class === 'Booster') return undefined
  return el.voltage || undefined
}

/** Gives everything electrically joined to a device or wire its voltage class: a trace from it through every
 * switch, open or not, up to the transformers, sets the class of each device, busbar and wire reached (but those
 * carrying none) and of each transformer winding on a reached node. Returns the diagram unchanged when the item has
 * no class to give (see fixableVoltage). */
export function fixVoltageClass(diagram: Diagram, item: { elementId?: number; connectorId?: number }): Diagram {
  const voltage = fixableVoltage(diagram, item)
  if (voltage === undefined) return diagram
  const starts: TraceStart[] =
    item.connectorId !== undefined
      ? diagram.connectors.filter(c => c.id === item.connectorId).map(c => ({ node: c.from }))
      : (diagram.elements.find(e => e.id === item.elementId)?.ports ?? []).map(p => ({ node: p.node }))
  if (starts.length === 0) starts.push({ element: item.elementId })
  return setVoltageClassFrom(diagram, starts, voltage)
}

/** Gives voltage class voltage to everything electrically joined at each of mismatches' keys (see VoltageMismatch:
 * a Node, or the negated id of the element or wire a route landed on), as fixVoltageClass does. */
export function setMismatchVoltageClass(diagram: Diagram, mismatches: VoltageMismatch[], voltage: number): Diagram {
  const nodes = new Set(diagram.nodes.map(n => n.id))
  const starts: TraceStart[] = mismatches.flatMap((m): TraceStart[] => {
    if (m.key > 0) return nodes.has(m.key) ? [{ node: m.key }] : []
    const wire = diagram.connectors.find(c => c.id === -m.key)
    if (wire) return [{ node: wire.from }]
    const el = diagram.elements.find(e => e.id === -m.key)
    if (!el) return []
    return el.ports && el.ports.length > 0 ? el.ports.map(p => ({ node: p.node })) : [{ element: el.id }]
  })
  return starts.length > 0 ? setVoltageClassFrom(diagram, starts, voltage) : diagram
}

/** Sets voltage on each device, busbar and wire (but those carrying none) reached by a trace from starts through
 * every switch up to the transformers, and on each transformer winding on a reached node. */
function setVoltageClassFrom(diagram: Diagram, starts: TraceStart[], voltage: number): Diagram {
  const traced = traceNetwork(diagram, starts, { respectStates: false, throughTransformers: false })
  let changed = false
  const elements = diagram.elements.map(e => {
    if (traced.elements.has(e.id) && !NO_VOLTAGE_CLASSES.has(e.class) && e.voltage !== voltage) {
      changed = true
      return { ...e, voltage }
    }
    if (traced.stops.has(e.id) && e.windings && e.ports) {
      let touched = false
      const windings = e.windings.map((w, i) => {
        const port = e.ports!.find(p => p.name === String(i + 1))
        if (!port || !traced.nodes.has(port.node) || w.voltage === voltage) return w
        touched = true
        return { ...w, voltage }
      })
      if (touched) {
        changed = true
        return { ...e, windings }
      }
    }
    return e
  })
  const connectors = diagram.connectors.map(c => {
    if (!traced.connectors.has(c.id) || c.voltage === voltage) return c
    changed = true
    return { ...c, voltage }
  })
  return changed ? { ...diagram, elements, connectors } : diagram
}

export function placeElement(
  diagram: Diagram,
  symbol: ElementSymbol,
  point: Point,
  defaultVoltage?: number,
  defaultFpiText?: string,
): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const elementClass = symbol.class as ElementClass
  const element: DiagramElement = {
    id,
    class: elementClass,
    shape: symbol.shape,
    name: `${symbol.name}-${id}`,
    layer: defaultLayer(diagram),
    // A Lamp is a plain indicator, not something carrying its own primary
    // voltage — it reads its two fixed FillOff/FillOn colors, not a voltage
    // class color, so it shouldn't inherit whatever the user last picked in
    // Properties the way every other symbol does. A FaultPassageIndicator
    // isn't either — its own {color} is a fixed background fill, never a
    // voltage class color (see base.xml's own header comment). Neither is a
    // PostPole — a purely decorative structural marker, same non-electrical
    // status as Rectangle/Circle/Button/Road (see slddoc's own
    // ClassPostPole doc comment), just placed via this generic click-to-
    // place path instead of one of those four's own dedicated drag-to-draw
    // one, since its own geometry is a single anchor, not drawn Points.
    // Neither is a PowerflowIndicator — same non-electrical status, its own
    // color comes from textColor, not a voltage class. Neither is a
    // Table2 (313) — same non-electrical status as Table (312)/Rectangle/
    // Button, just click-to-place (a single anchor) instead of one of
    // those three's own dedicated drag-to-draw.
    ...(NO_VOLTAGE_CLASSES.has(elementClass) ? {} : { voltage: defaultVoltage }),
    x: point.x,
    y: point.y,
    ...(DEFAULT_CLOSED_CLASSES.has(elementClass) ? { state: STATE_CLOSE } : {}),
    ...(elementClass === 'Lamp' ? LAMP_DEFAULTS : {}),
    ...(elementClass === 'PostPole' ? POLE_DEFAULTS : {}),
    ...(elementClass === 'LampOnPole' ? LAMP_ON_POLE_DEFAULTS : {}),
    ...(elementClass === 'ConnectorArrow' ? CONNECTOR_ARROW_DEFAULTS : {}),
    ...(elementClass === 'ConnectorPoint' ? CONNECTOR_POINT_DEFAULTS : {}),
    ...(elementClass === 'PowerflowIndicator' ? POWERFLOW_INDICATOR_DEFAULTS : {}),
    ...(elementClass === 'GroundSwitch' || elementClass === 'ShortCircuiter'
      ? { orient: GROUND_TYPE_DEFAULT_ORIENT, state: GROUND_TYPE_DEFAULT_STATE }
      : {}),
    // A short-circuiter without ground is normally Open too (422 of 425
    // real corpus instances), but keeps its own upright default orient.
    ...(elementClass === 'ShortCircuiterNoGround' ? { state: GROUND_TYPE_DEFAULT_STATE } : {}),
    ...(WITHDRAWABLE_SHAPES.has(symbol.shape) ? { position: POSITION_NORMAL } : {}),
    ...(elementClass === 'FaultPassageIndicator' ? fpiDefaults(defaultFpiText) : {}),
    ...(elementClass === 'PowerTransformer' ? powerTransformerDefaults(defaultVoltage) : {}),
    // One voltage class per terminal, kept in Windings[0] and [1] like a transformer's.
    ...(elementClass === 'AcDcConverter' ? { sides: 'AC/DC' as const, windings: [{ voltage: defaultVoltage }, { voltage: defaultVoltage }] } : {}),
    ...(elementClass === 'Table2' ? table2Defaults() : {}),
    // One sector, filled with the same default voltage as its outline.
    ...(elementClass === 'Substation' ? { sectors: [{ voltage: defaultVoltage }] } : {}),
  }
  // Every fixed Port exists from the start (see fitElementPorts), joined to
  // whatever wire or node the new element was dropped exactly onto.
  return fitElementPorts({ ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }, id, [symbol])
}

/** Places a copy of element sampleId at each of placements (anchor, orient, mirror): same shape, class, voltage,
 * layer, size step and other attributes, a fresh id and default name, no CIM identities, bindings or ports; its
 * terminals join what lies under them (fitElementPorts). Returns the diagram and the new ids. */
export function placeFoundElements(
  diagram: Diagram,
  sampleId: number,
  placements: { x: number; y: number; orient: number; mirror: boolean }[],
  symbols: ElementSymbol[],
): { diagram: Diagram; ids: number[] } {
  const sample = diagram.elements.find(e => e.id === sampleId)
  if (!sample || placements.length === 0) return { diagram, ids: [] }
  const typeName = symbols.find(s => s.shape === sample.shape)?.name ?? sample.class
  const seq = new IdSequence(diagram)
  const added: DiagramElement[] = placements.map(p => {
    const id = seq.take()
    return {
      ...sample,
      ...NO_BINDINGS,
      id,
      name: `${typeName}-${id}`,
      x: p.x,
      y: p.y,
      orient: normalizeOrient(p.orient) || undefined,
      mirror: p.mirror || undefined,
      ports: undefined,
      mrid: undefined,
      function: undefined,
      group: undefined,
      componentEdited: undefined,
      ...(sample.windings ? { windings: sample.windings.map(w => ({ ...w, mrid: undefined })) } : {}),
    }
  })
  let d: Diagram = { ...diagram, lastId: seq.lastId, elements: [...diagram.elements, ...added] }
  for (const el of added) d = fitElementPorts(d, el.id, symbols)
  return { diagram: d, ids: added.map(e => e.id) }
}

/** Places a new BusBarSection spanning start..end — busbars are drawn from
 * their own Points, not a single anchor, so placement is a drag rather
 * than a click. See placeElement for defaultVoltage. */
export function placeBusbar(diagram: Diagram, start: Point, end: Point, defaultVoltage?: number): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'BusBarSection',
    shape: '24',
    name: `Busbar-${id}`,
    layer: defaultLayer(diagram),
    voltage: defaultVoltage,
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
  }
  // A busbar drawn over existing wire ends or terminals connects to them.
  return joinBusbar({ ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }, id)
}

// A freshly placed Rectangle's own colors/border thickness — matching
// render.go's own unset-Fill/Stroke/StrokeWidth fallback
// ("none"/"white"/1) explicitly, the same reason LAMP_DEFAULTS spells out
// FillOff/FillOn rather than leaving them unset: so Properties' own color
// pickers and width field show a real value immediately instead of
// empty-string/swatchColor's own fallback guesswork.
const RECTANGLE_DEFAULTS = { fill: 'none', stroke: '#ffffff', strokeWidth: 1 }

/** Places a new Rectangle spanning start..end — a purely decorative
 * annotation box, not real electrical equipment (see slddoc's own
 * ClassRectangle doc comment): no Voltage, no Ports, never a valid
 * routing target. Drawn from its own Points the same
 * drag-not-click way placeBusbar places a BusBarSection, and for the same
 * reason (its size varies per instance, there's no single "the" anchor to
 * click). */
export function placeRectangle(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Rectangle',
    shape: '3',
    name: `Rectangle-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...RECTANGLE_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

/** A Circle's radius when it has none: a plain click places one this size. */
export const CIRCLE_DEFAULT_RADIUS = 20

/** The step and minimum of a Circle's radius when drawn or resized on the canvas. */
export const CIRCLE_RADIUS_STEP = 0.5

/** A Circle's radius (CIRCLE_DEFAULT_RADIUS when unset). */
export function circleRadius(el: DiagramElement): number {
  return el.radius && el.radius > 0 ? el.radius : CIRCLE_DEFAULT_RADIUS
}

/** Rounds a radius dragged on the canvas to CIRCLE_RADIUS_STEP, never below it. */
export function roundCircleRadius(r: number): number {
  return Math.max(CIRCLE_RADIUS_STEP, Math.round(r / CIRCLE_RADIUS_STEP) * CIRCLE_RADIUS_STEP)
}

/** Places a new Circle (a decorative annotation, like placeRectangle's box) with its center at center and the given
 * radius; same RECTANGLE_DEFAULTS fill/stroke. */
export function placeCircle(diagram: Diagram, center: Point, radius: number): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Circle',
    shape: '4',
    name: `Circle-${id}`,
    layer: defaultLayer(diagram),
    x: center.x,
    y: center.y,
    radius,
    ...RECTANGLE_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

/** Converts each Circle still stored the old way (two bounding-box corners, as slddoc.Load also converts on the
 * server) to center + radius: the box's center, and half its larger side; one with neither gets
 * CIRCLE_DEFAULT_RADIUS. For a diagram that didn't come through the server, such as a recovery draft. Returns
 * diagram itself when there is none. */
export function migrateCircles(diagram: Diagram): Diagram {
  if (!diagram.elements.some(e => e.class === 'Circle' && (e.points || !(e.radius && e.radius > 0)))) return diagram
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.class !== 'Circle') return e
      const { points, ...rest } = e
      if (points && points.length >= 2) {
        const [p0, p1] = points
        const radius = Math.max(Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y)) / 2
        return { ...rest, x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2, radius: radius > 0 ? radius : CIRCLE_DEFAULT_RADIUS }
      }
      return e.radius && e.radius > 0 && !points ? e : { ...rest, radius: CIRCLE_DEFAULT_RADIUS }
    }),
  }
}

// A freshly placed Arrow's own color/width — same reasoning as
// RECTANGLE_DEFAULTS (no fill: an arrow has no interior).
const ARROW_DEFAULTS = { stroke: '#ffffff', strokeWidth: 1 }

/** Places a new Arrow from start to end — the arrowhead is always drawn at
 * end (see slddoc's own ClassArrow doc comment on why Points order
 * matters here, unlike a Rectangle's). Same "purely decorative, not real
 * electrical equipment, drawn from its own Points" reasoning as
 * placeRectangle. */
export function placeArrow(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Arrow',
    shape: '2',
    name: `Arrow-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...ARROW_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly placed Button's own colors/text — matching render.go's own
// unset-Fill/Stroke/TextColor fallback ("none"/"white"/"white") explicitly,
// the same reason RECTANGLE_DEFAULTS/LAMP_DEFAULTS spell theirs out.
// propertyText defaults to a placeholder ("Button") rather than empty so a
// freshly placed one isn't blank until Properties' own Text field is filled
// in.
const BUTTON_DEFAULTS = { fill: 'none', stroke: '#ffffff', strokeWidth: 1, textColor: '#ffffff', bold: false }

/** Places a new Button spanning start..end — a purely decorative
 * annotation widget, not real electrical equipment (see slddoc's own
 * ClassButton doc comment): no Voltage, no Ports, never a valid
 * routing target. Drawn from its own Points the same
 * drag-not-click way placeRectangle places a Rectangle, and for the same
 * reason (its size varies per instance, there's no single "the" anchor to
 * click). */
export function placeButton(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Button',
    shape: '113',
    name: `Button-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    propertyText: 'Button',
    ...BUTTON_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly drawn Small window's own colors: unfilled with the light-blue
// border real corpus mostly uses; the border is always 1px (writeSmallWindow).
const SMALL_WINDOW_DEFAULTS = { fill: 'none', stroke: '#00a0f0' }

/** Places a new Small window (shape 319) spanning start..end: Rectangle's
 * same decorative box (see slddoc's ClassSmallWindow), no Voltage, no
 * Ports, never a routing target. */
export function placeSmallWindow(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'SmallWindow',
    shape: '319',
    name: `Small window-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...SMALL_WINDOW_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

/** Places a new Picture (shape 11, Backdrop/image file) spanning
 * start..end: a decorative two-corner frame (see slddoc's ClassPicture),
 * no Voltage, no Ports, never a routing target. It starts with no image
 * (drawn as a dashed placeholder); setPictureHref gives it one. It goes
 * first in the element list, so it draws beneath everything else (a
 * backdrop), since an opaque picture on top would hide the equipment. */
export function placePicture(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Picture',
    shape: '11',
    name: `Picture-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
  }
  return { ...diagram, lastId: ids.lastId, elements: [element, ...diagram.elements] }
}

/** Sets the image (a data URI) of Picture id. */
export function setPictureHref(diagram: Diagram, id: number, href: string): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(el => (el.id === id && el.class === 'Picture' ? { ...el, href } : el)),
  }
}

// A freshly placed Automation device starts Off: a gray tile when Off, green
// when On, white text in both, the source's black 1px border.
const AUTOMATION_DEVICE_DEFAULTS = {
  state: 0,
  fillOff: '#808080',
  fillOn: '#00aa00',
  textColor: '#ffffff',
  textColorOn: '#ffffff',
  stroke: '#000000',
}

// A freshly placed Display panel starts Off: xsde2svg's gray tile and border, lawngreen when On.
const DISPLAY_PANEL_DEFAULTS = {
  state: 0,
  fillOff: 'gray',
  fillOn: 'lawngreen',
  textColor: '#000000',
  textColorOn: '#000000',
  stroke: 'gray',
}

const STATUS_TILES = {
  '103': { class: 'AutomationDevice', name: 'Automation', defaults: AUTOMATION_DEVICE_DEFAULTS },
  '102': { class: 'DisplayPanel', name: 'Panel', defaults: DISPLAY_PANEL_DEFAULTS },
} as const

/** Places a new status tile spanning start..end: an Automation device (shape 103) or a Display panel (102), a
 * decorative two-state tile (see slddoc's ClassAutomationDevice), no Voltage, no Ports, never a routing target. */
export function placeStatusTile(diagram: Diagram, shape: '103' | '102', start: Point, end: Point): Diagram {
  const tile = STATUS_TILES[shape]
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: tile.class,
    shape,
    name: `${tile.name}-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...tile.defaults,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly placed Window icon's own colors — the real corpus look (an
// orange tile with a black border and black text), with render.go's own
// fixed 1px border.
const WINDOW_ICON_DEFAULTS = { fill: 'orange', stroke: '#000000', textColor: '#000000', bold: false }

/** Places a new Window icon (shape 302) spanning start..end: Button's
 * smaller sibling (see slddoc's ClassWindowIcon), decorative, no Voltage,
 * no Ports, never a routing target. */
export function placeWindowIcon(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'WindowIcon',
    shape: '302',
    name: `Window-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    propertyText: t('elementCatalog.defaultText.302'),
    ...WINDOW_ICON_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly placed Table's own colors — matching render.go's own
// unset-Fill/Stroke/TextColor fallback ("none"/"white"/"black")
// explicitly, the same reason BUTTON_DEFAULTS spells its own out. Unlike
// Button, propertyText is left empty (no placeholder text) — a Table is
// often just a plain annotated box with no label at all, matching real
// corpus more often than Button's own always-labeled convention.
const TABLE_DEFAULTS = { fill: 'none', stroke: '#ffffff', strokeWidth: 1, textColor: '#000000' }

/** Places a new Table spanning start..end — a purely decorative
 * annotation box, not real electrical equipment (see slddoc's own
 * ClassTable doc comment): no Voltage, no Ports, never a valid
 * routing target. Drawn from its own Points the same
 * drag-not-click way placeRectangle/placeButton place theirs. */
export function placeTable(diagram: Diagram, start: Point, end: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Table',
    shape: '312',
    name: `Table-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...TABLE_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly placed Table2's own default grid — a plain 2x2 with no cell
// text, giving the user something real to immediately see/select/resize
// in Properties rather than an invisible zero-row/zero-column instance
// (writeTable2 draws nothing at all until rowHeights/columnWidths are both
// non-empty). Row/column sizes match the same default grid spacing most
// diagrams start with, so a freshly placed table already looks roughly
// on-grid. Called from placeElement's own dispatch below — Table2 is
// click-to-place (a single anchor point, like PostPole/Lamp), not
// drag-two-corners like Table (312)/Rectangle/Button, since its own real
// geometry (an N-row-by-M-column grid) isn't expressible as two dragged
// corners at all; it always starts as this fixed small default grid,
// resized afterward via Properties' own row/column count fields — the
// same "seed a real starting value via a small generator function" PowerTransformer's
// own powerTransformerDefaults already does for its own array field.
const TABLE2_ROWS = 2
const TABLE2_COLS = 2
const TABLE2_ROW_HEIGHT = 20
const TABLE2_COL_WIDTH = 60

function table2Defaults(): Pick<DiagramElement, 'rowHeights' | 'columnWidths' | 'cells' | 'stroke' | 'strokeWidth' | 'fill'> {
  const cells: TableCell[] = []
  for (let row = 0; row < TABLE2_ROWS; row++) {
    for (let col = 0; col < TABLE2_COLS; col++) {
      cells.push({ row, col })
    }
  }
  return {
    rowHeights: Array(TABLE2_ROWS).fill(TABLE2_ROW_HEIGHT),
    columnWidths: Array(TABLE2_COLS).fill(TABLE2_COL_WIDTH),
    cells,
    stroke: '#ffffff',
    strokeWidth: 1,
    fill: 'none',
  }
}

// A rectangle of Table2 grid positions, inclusive.
export interface TableRect {
  row0: number
  col0: number
  row1: number
  col1: number
}

// The selected cells of a Table2 (id): the cell clicked first and the one extended to.
export interface TableCellRange {
  id: number
  anchor: { row: number; col: number }
  focus: { row: number; col: number }
}

function cellSpans(c: TableCell): { rows: number; cols: number } {
  return { rows: Math.max(c.rowSpan ?? 1, 1), cols: Math.max(c.colSpan ?? 1, 1) }
}

/** The cell drawn over (row, col) of el: the cell itself or the merged one covering it; undefined if none. */
export function table2CellOver(el: DiagramElement, row: number, col: number): TableCell | undefined {
  return (el.cells ?? []).find(c => {
    const { rows, cols } = cellSpans(c)
    return row >= c.row && row < c.row + rows && col >= c.col && col < c.col + cols
  })
}

/** The rectangle spanned by a and b, grown until it cuts no merged cell in two, clipped to el's grid. */
export function table2Rect(el: DiagramElement, a: { row: number; col: number }, b: { row: number; col: number }): TableRect {
  const maxRow = (el.rowHeights?.length ?? 1) - 1
  const maxCol = (el.columnWidths?.length ?? 1) - 1
  const r: TableRect = {
    row0: Math.max(0, Math.min(a.row, b.row)),
    col0: Math.max(0, Math.min(a.col, b.col)),
    row1: Math.min(maxRow, Math.max(a.row, b.row)),
    col1: Math.min(maxCol, Math.max(a.col, b.col)),
  }
  for (let grown = true; grown; ) {
    grown = false
    for (const c of el.cells ?? []) {
      const { rows, cols } = cellSpans(c)
      const last = { row: c.row + rows - 1, col: c.col + cols - 1 }
      if (c.row > r.row1 || last.row < r.row0 || c.col > r.col1 || last.col < r.col0) continue
      const next = {
        row0: Math.min(r.row0, c.row),
        col0: Math.min(r.col0, c.col),
        row1: Math.max(r.row1, last.row),
        col1: Math.max(r.col1, last.col),
      }
      if (next.row0 !== r.row0 || next.col0 !== r.col0 || next.row1 !== r.row1 || next.col1 !== r.col1) {
        Object.assign(r, next)
        grown = true
      }
    }
  }
  return r
}

/** The rectangle of range, or null when range doesn't belong to el or lies outside its grid. */
export function table2RangeRect(el: DiagramElement, range: TableCellRange | null): TableRect | null {
  if (!range || range.id !== el.id || el.class !== 'Table2') return null
  const rows = el.rowHeights?.length ?? 0
  const cols = el.columnWidths?.length ?? 0
  if (range.anchor.row >= rows || range.anchor.col >= cols) return null
  return table2Rect(el, range.anchor, range.focus)
}

/** The cells of el whose top-left lies in r. */
export function table2CellsIn(el: DiagramElement, r: TableRect): TableCell[] {
  return (el.cells ?? []).filter(c => c.row >= r.row0 && c.row <= r.row1 && c.col >= r.col0 && c.col <= r.col1)
}

/** The diagram box of rectangle r of el's grid. */
export function table2RectBox(el: DiagramElement, r: TableRect): { x: number; y: number; width: number; height: number } {
  const heights = el.rowHeights ?? []
  const widths = el.columnWidths ?? []
  const sum = (list: number[], from: number, to: number) => list.slice(from, to).reduce((a, b) => a + b, 0)
  return {
    x: el.x + sum(widths, 0, r.col0),
    y: el.y + sum(heights, 0, r.row0),
    width: sum(widths, r.col0, r.col1 + 1),
    height: sum(heights, r.row0, r.row1 + 1),
  }
}

/** The grid position of el under diagram point p, or null outside the grid. */
export function table2PositionAt(el: DiagramElement, p: Point): { row: number; col: number } | null {
  const find = (sizes: number[], offset: number) => {
    let edge = 0
    for (let i = 0; i < sizes.length; i++) {
      edge += sizes[i]
      if (offset < edge) return offset >= 0 ? i : -1
    }
    return -1
  }
  const row = find(el.rowHeights ?? [], p.y - el.y)
  const col = find(el.columnWidths ?? [], p.x - el.x)
  return row < 0 || col < 0 ? null : { row, col }
}

function updateTable2(diagram: Diagram, id: number, fn: (e: DiagramElement) => DiagramElement): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => (e.id === id && e.class === 'Table2' ? fn(e) : e)),
  }
}

// Every grid position of a rows x cols grid that no cell draws over gets a blank cell; cells keep the column-major
// order xsde2svg draws them in.
function fillTable2(cells: TableCell[], rows: number, cols: number): TableCell[] {
  const covered = new Set<string>()
  for (const c of cells) {
    const { rows: rs, cols: cs } = cellSpans(c)
    for (let r = c.row; r < c.row + rs; r++) for (let k = c.col; k < c.col + cs; k++) covered.add(`${r}:${k}`)
  }
  const out = [...cells]
  for (let col = 0; col < cols; col++)
    for (let row = 0; row < rows; row++) if (!covered.has(`${row}:${col}`)) out.push({ row, col })
  return out.sort((a, b) => a.col - b.col || a.row - b.row)
}

/** Resizes a Table2's grid to rows x cols (at least 1 each), keeping the cells and sizes that still fit; a merged
 * cell is cut back to the new edge, and every uncovered position gets a blank cell. */
export function resizeTable2(diagram: Diagram, id: number, rows: number, cols: number): Diagram {
  const safeRows = Math.max(1, rows)
  const safeCols = Math.max(1, cols)
  return updateTable2(diagram, id, e => {
    const oldRowHeights = e.rowHeights ?? []
    const oldColumnWidths = e.columnWidths ?? []
    const rowHeights = Array.from({ length: safeRows }, (_, i) => oldRowHeights[i] ?? TABLE2_ROW_HEIGHT)
    const columnWidths = Array.from({ length: safeCols }, (_, j) => oldColumnWidths[j] ?? TABLE2_COL_WIDTH)
    const kept = (e.cells ?? [])
      .filter(c => c.row < safeRows && c.col < safeCols)
      .map(c => {
        const { rows: rs, cols: cs } = cellSpans(c)
        const rowSpan = Math.min(rs, safeRows - c.row)
        const colSpan = Math.min(cs, safeCols - c.col)
        return compactCell({ ...c, rowSpan, colSpan })
      })
    return { ...e, rowHeights, columnWidths, cells: fillTable2(kept, safeRows, safeCols) }
  })
}

/** Updates one already-existing row's own height or column's own width in
 * place — row/col must already be a valid index (see resizeTable2 to add
 * or remove one); out of range is a no-op. */
export function updateTable2RowHeight(diagram: Diagram, id: number, row: number, height: number): Diagram {
  return updateTable2(diagram, id, e =>
    !e.rowHeights || row < 0 || row >= e.rowHeights.length
      ? e
      : { ...e, rowHeights: e.rowHeights.map((h, i) => (i === row ? height : h)) },
  )
}

export function updateTable2ColumnWidth(diagram: Diagram, id: number, col: number, width: number): Diagram {
  return updateTable2(diagram, id, e =>
    !e.columnWidths || col < 0 || col >= e.columnWidths.length
      ? e
      : { ...e, columnWidths: e.columnWidths.map((w, i) => (i === col ? width : w)) },
  )
}

// Drops a cell's unset fields (undefined, empty, false, 0, a span of 1), so it saves as slddoc writes it.
function compactCell(c: TableCell): TableCell {
  const out = { ...c } as Record<string, unknown>
  for (const [k, v] of Object.entries(out)) {
    if (k === 'row' || k === 'col') continue
    if (v === undefined || v === '' || v === false || v === 0 || ((k === 'rowSpan' || k === 'colSpan') && v === 1))
      delete out[k]
  }
  return out as unknown as TableCell
}

/** Applies patch to every cell of rectangle r of Table2 id; a field patched to undefined, '' or false is removed. */
export function updateTable2Cells(diagram: Diagram, id: number, r: TableRect, patch: Partial<TableCell>): Diagram {
  return updateTable2(diagram, id, e => ({
    ...e,
    cells: (e.cells ?? []).map(c =>
      c.row >= r.row0 && c.row <= r.row1 && c.col >= r.col0 && c.col <= r.col1 ? compactCell({ ...c, ...patch }) : c,
    ),
  }))
}

/** Merges rectangle r of Table2 id (grown so it cuts no merged cell, see table2Rect) into its top-left cell, as
 * Modus does: that cell keeps its look and gets every cell's text joined column by column with spaces; the rest go. */
export function mergeTable2Cells(diagram: Diagram, id: number, r: TableRect): Diagram {
  return updateTable2(diagram, id, e => {
    const rect = table2Rect(e, { row: r.row0, col: r.col0 }, { row: r.row1, col: r.col1 })
    const inside = table2CellsIn(e, rect).sort((a, b) => a.col - b.col || a.row - b.row)
    const first = inside.find(c => c.row === rect.row0 && c.col === rect.col0)
    if (!first || inside.length < 2) return e
    const text = inside
      .map(c => c.text ?? '')
      .filter(t => t !== '')
      .join(' ')
    const merged = compactCell({
      ...first,
      text,
      rowSpan: rect.row1 - rect.row0 + 1,
      colSpan: rect.col1 - rect.col0 + 1,
    })
    const cells = (e.cells ?? []).filter(c => !inside.includes(c))
    return { ...e, cells: [...cells, merged].sort((a, b) => a.col - b.col || a.row - b.row) }
  })
}

/** Splits every merged cell of rectangle r of Table2 id, as Modus does: the top-left cell keeps the text and look, the
 * others come back blank. */
export function unmergeTable2Cells(diagram: Diagram, id: number, r: TableRect): Diagram {
  return updateTable2(diagram, id, e => {
    const cells = (e.cells ?? []).map(c =>
      c.row >= r.row0 && c.row <= r.row1 && c.col >= r.col0 && c.col <= r.col1
        ? compactCell({ ...c, rowSpan: undefined, colSpan: undefined })
        : c,
    )
    return { ...e, cells: fillTable2(cells, e.rowHeights?.length ?? 0, e.columnWidths?.length ?? 0) }
  })
}

// A freshly placed Road's own color/width — matching render.go's own
// unset-Stroke/StrokeWidth fallback ("white"/8) explicitly, the same
// reason ARROW_DEFAULTS spells theirs out — except the stroke, a road
// brown (#A0451A) rather than render.go's white. No fill (an open line,
// like Arrow).
const ROAD_DEFAULTS = { stroke: '#A0451A', strokeWidth: 8 }

/** Places a new Road through points (at least 2) — a purely decorative
 * geographic background polyline, not real electrical equipment (see
 * slddoc's own ClassRoad doc comment): no Voltage, no Ports, never a valid
 * routing target. Canvas collects the points pen-tool style, one click per
 * vertex (an open line, unlike Polygon); its bends are edited afterwards
 * with insertElementPoint/removeElementPoint and the per-point handles. */
export function placeRoad(diagram: Diagram, points: Point[]): Diagram {
  if (points.length < 2) return diagram
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const first = points[0]
  const last = points[points.length - 1]
  const element: DiagramElement = {
    id,
    class: 'Road',
    shape: '335',
    name: `Road-${id}`,
    layer: defaultLayer(diagram),
    // Same first/last-vertex midpoint updateBusbarPoint keeps it at.
    x: (first.x + last.x) / 2,
    y: (first.y + last.y) / 2,
    points,
    ...ROAD_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly placed Line's own color/width — matching render.go's own
// unset-Stroke/StrokeWidth fallback ("black"/1) explicitly, the same
// reason ROAD_DEFAULTS spells theirs out (placeLine overrides the stroke
// with the default voltage class's colour, or one contrasting with the
// background). No fill (an open line, like
// Arrow/Road); lineStyle left unset (solid, the real default either way).
const LINE_DEFAULTS = { stroke: '#000000', strokeWidth: 1 }

// The diagram background new items are drawn against when it sets none —
// slddoc's own defaultBackground.
export const DEFAULT_BACKGROUND = '#12161d'

/** White on a dark background, black on a light one, by perceived
 * brightness. Reads #rgb, #rrggbb and rgb()/rgba(); anything else (a
 * colour name) counts as dark, like the default background. */
export function contrastColor(background: string): string {
  const s = background.trim().toLowerCase()
  let rgb: number[] | null = null
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s)
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map(c => c + c).join('') : hex[1]
    rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16))
  } else {
    const fn = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(s)
    if (fn) rgb = fn.slice(1, 4).map(Number)
    else if (s === 'white') rgb = [255, 255, 255]
  }
  if (!rgb) return '#ffffff'
  const brightness = (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000
  return brightness > 128 ? '#000000' : '#ffffff'
}

/** A new Line's stroke: the defaultVoltage class's colour, else the colour
 * contrasting with background (the diagram's own when not given). */
function newLineStroke(diagram: Diagram, defaultVoltage?: number, background?: string): string {
  return (
    diagram.voltageClasses.find(vc => vc.id === defaultVoltage)?.color ||
    contrastColor(background ?? diagram.editor?.background ?? DEFAULT_BACKGROUND)
  )
}

/** Places a new Line through points (at least 2) — a purely decorative
 * generic polyline, not real electrical equipment (see slddoc's own
 * ClassLine doc comment): no Voltage, no Ports, never a valid routing
 * target. Drawn and edited the same way as placeRoad's Road. Its stroke is
 * the colour of the defaultVoltage class (the one new devices get), else
 * the colour contrasting with background (contrastColor). */
export function placeLine(diagram: Diagram, points: Point[], defaultVoltage?: number, background?: string): Diagram {
  if (points.length < 2) return diagram
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const first = points[0]
  const last = points[points.length - 1]
  const element: DiagramElement = {
    id,
    class: 'Line',
    shape: '1',
    name: `Line-${id}`,
    layer: defaultLayer(diagram),
    x: (first.x + last.x) / 2,
    y: (first.y + last.y) / 2,
    points,
    ...LINE_DEFAULTS,
    stroke: newLineStroke(diagram, defaultVoltage, background),
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly drawn Polygon's own defaults: a white outline filled with the
// most common real corpus fill color (#663300); lineStyle left unset
// (solid, the real default).
const POLYGON_DEFAULTS = { fill: '#663300', stroke: '#ffffff', strokeWidth: 1 }

/** Places a new Polygon through points (at least 3; the path closes back
 * to points[0] implicitly) — a purely decorative closed shape, not real
 * electrical equipment (see slddoc's own ClassPolygon doc comment): no
 * Voltage, no Ports, never a valid routing target. Canvas
 * collects points pen-tool style, one click per vertex; each vertex can
 * then be dragged one at a time, the same way a Line's can. */
export function placePolygon(diagram: Diagram, points: Point[]): Diagram {
  if (points.length < 3) return diagram
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Polygon',
    shape: '16',
    name: `Polygon-${id}`,
    layer: defaultLayer(diagram),
    // Same first/last-vertex midpoint updateBusbarPoint keeps it at.
    x: (points[0].x + points[points.length - 1].x) / 2,
    y: (points[0].y + points[points.length - 1].y) / 2,
    points,
    ...POLYGON_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly drawn Container's own defaults: the real corpus look (a dim
// gray dotted outline, no fill) with a visible white 14px caption above it.
const CONTAINER_DEFAULTS = { fill: 'none', stroke: '#696969', strokeWidth: 1, lineStyle: 'dotted' as const, textColor: '#ffffff', textSize: 14 }

/** The caption placements Properties offers for a Container (shape 310):
 * the ones real corpus uses, computed the way xsde2svg's element_310.go
 * does from the outline's bounding box with its 5-unit gap. */
export const CONTAINER_CAPTION_PRESETS = [
  'aboveCenter',
  'aboveLeft',
  'aboveRight',
  'belowCenter',
  'belowLeft',
  'belowRight',
  'left',
  'right',
  'center',
] as const
export type ContainerCaptionPreset = (typeof CONTAINER_CAPTION_PRESETS)[number]

const CONTAINER_CAPTION_GAP = 5

/** A Container caption's textDx/textDy/textAnchor/textBaseline for preset,
 * relative to the outline's top-left, for the given vertices. */
export function containerCaptionPlacement(
  points: Point[],
  preset: ContainerCaptionPreset,
): Pick<DiagramElement, 'textDx' | 'textDy' | 'textAnchor' | 'textBaseline'> {
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const w = Math.max(...xs) - Math.min(...xs)
  const h = Math.max(...ys) - Math.min(...ys)
  const g = CONTAINER_CAPTION_GAP
  switch (preset) {
    case 'aboveCenter':
      return { textDx: w / 2, textDy: -g, textAnchor: 'middle', textBaseline: 'baseline' }
    case 'aboveLeft':
      return { textDx: 0, textDy: -g, textAnchor: 'start', textBaseline: 'baseline' }
    case 'aboveRight':
      return { textDx: w, textDy: -g, textAnchor: 'end', textBaseline: 'baseline' }
    case 'belowCenter':
      return { textDx: w / 2, textDy: h, textAnchor: 'middle', textBaseline: 'text-before-edge' }
    case 'belowLeft':
      return { textDx: 0, textDy: h, textAnchor: 'start', textBaseline: 'text-before-edge' }
    case 'belowRight':
      return { textDx: w, textDy: h, textAnchor: 'end', textBaseline: 'text-before-edge' }
    case 'left':
      return { textDx: -g, textDy: h / 2, textAnchor: 'end', textBaseline: 'middle' }
    case 'right':
      return { textDx: w + g, textDy: h / 2, textAnchor: 'start', textBaseline: 'middle' }
    case 'center':
      return { textDx: w / 2, textDy: h / 2, textAnchor: 'middle', textBaseline: 'middle' }
  }
}

/** Which preset el's caption currently matches, or null for a custom
 * placement (e.g. an imported one). */
export function containerCaptionPresetOf(el: DiagramElement): ContainerCaptionPreset | null {
  if (!el.points || el.points.length === 0) return null
  for (const preset of CONTAINER_CAPTION_PRESETS) {
    const p = containerCaptionPlacement(el.points, preset)
    if (
      (el.textDx ?? 0) === p.textDx &&
      (el.textDy ?? 0) === p.textDy &&
      (el.textAnchor || 'middle') === p.textAnchor &&
      (el.textBaseline || 'middle') === p.textBaseline
    ) {
      return preset
    }
  }
  return null
}

/** Places a new Container through points (at least 3, closed implicitly):
 * a decorative outline around a group of equipment with a caption (see
 * slddoc's ClassContainer), no Voltage, no Ports, never a routing target.
 * Drawn pen-tool style like a Polygon. */
export function placeContainer(diagram: Diagram, points: Point[]): Diagram {
  if (points.length < 3) return diagram
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Container',
    shape: '310',
    name: `Container-${id}`,
    layer: defaultLayer(diagram),
    x: (points[0].x + points[points.length - 1].x) / 2,
    y: (points[0].y + points[points.length - 1].y) / 2,
    points,
    propertyText: t('elementCatalog.defaultText.310'),
    ...CONTAINER_DEFAULTS,
    ...containerCaptionPlacement(points, 'aboveCenter'),
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

// A freshly drawn Arc's own defaults: white, width 1 (the real source's
// own 0.25 is barely visible on a fresh drawing).
const ARC_DEFAULTS = { stroke: '#ffffff', strokeWidth: 1 }

/** Places a new Arc from start to end — a purely decorative arc, not real
 * electrical equipment (see slddoc's own ClassArc doc comment): no
 * Voltage, no Ports, never a valid routing target. It
 * starts as the circular arc through arc.defaultArcBulge (a quarter of the
 * chord out, on the upper side); Canvas then offers start/end/bulge
 * handles to reshape it (updateBusbarPoint/updateArcBulge). */
export function placeArc(diagram: Diagram, start: Point, end: Point): Diagram {
  const params = circularArcThrough(start, end, defaultArcBulge(start, end))
  if (!params) return diagram
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const element: DiagramElement = {
    id,
    class: 'Arc',
    shape: '9',
    name: `Arc-${id}`,
    layer: defaultLayer(diagram),
    x: (start.x + end.x) / 2,
    y: (start.y + end.y) / 2,
    points: [start, end],
    ...params,
    ...ARC_DEFAULTS,
  }
  return { ...diagram, lastId: ids.lastId, elements: [...diagram.elements, element] }
}

/** Reshapes Arc id into the circular arc from its own start through bulge
 * to its own end (radius and both flags recomputed — an elliptical arc,
 * e.g. an imported one, becomes circular). Unchanged when bulge is
 * collinear with start/end, since no circle passes through all three. */
export function updateArcBulge(diagram: Diagram, id: number, bulge: Point): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.id !== id || e.class !== 'Arc' || !e.points || e.points.length < 2) return e
      const params = circularArcThrough(e.points[0], e.points[1], bulge)
      return params ? { ...e, ...params } : e
    }),
  }
}

type GroupLists = Pick<Diagram, 'elements' | 'labels' | 'digitalDevices' | 'connectors'> &
  Partial<Pick<Diagram, 'barInstruments'>>

// Every anchor a group of items is placed by: each element's/label's/
// digital device's/bar instrument's own x/y, plus every connector point.
function groupAnchors(d: GroupLists): Point[] {
  return [
    ...d.elements.map(e => ({ x: e.x, y: e.y })),
    ...d.labels.map(l => ({ x: l.x, y: l.y })),
    ...d.digitalDevices.map(dd => ({ x: dd.x, y: dd.y })),
    ...(d.barInstruments ?? []).map(b => ({ x: b.x, y: b.y })),
    ...d.connectors.flatMap(c => c.points),
  ]
}

/** The point placeCustomElement lands on its target point: the average of
 * every anchor in d (groupAnchors), or null when d is empty. */
export function groupCentroid(d: GroupLists): Point | null {
  const anchors = groupAnchors(d)
  if (anchors.length === 0) return null
  return {
    x: anchors.reduce((sum, p) => sum + p.x, 0) / anchors.length,
    y: anchors.reduce((sum, p) => sum + p.y, 0) / anchors.length,
  }
}

/** groupCentroid of a selection, in the diagram's own coordinates — so a
 * copy placed there with placeCustomElement lands exactly on top of the
 * original, and one placed at this point + (dx, dy) is the original moved
 * by (dx, dy). */
export function selectionCentroid(
  diagram: Diagram,
  selection: Map<number, DataEditorKind>,
): Point | null {
  const has = (id: number, kind: string) => selection.get(id) === kind
  return groupCentroid({
    elements: diagram.elements.filter(e => has(e.id, 'element')),
    connectors: diagram.connectors.filter(c => has(c.id, 'connector')),
    labels: diagram.labels.filter(l => has(l.id, 'label')),
    digitalDevices: diagram.digitalDevices.filter(dd => has(dd.id, 'digitaldevice')),
    barInstruments: diagram.barInstruments.filter(b => has(b.id, 'barinstrument')),
  })
}

/** Places a copy of a whole custom element (see CustomElement) — every
 * node, element, connector, label, and digital device of template — so
 * its centroid (the same anchor average pasteGroup uses) lands at point.
 * Unlike pasteGroup, the template's node topology is kept exactly: every
 * Node is copied once under a fresh id and every Port/Connector end still
 * points at the copy of the same Node, so two wires meeting at a shared
 * junction stay connected rather than coming out as two dangling ends.
 *
 * The whole group moves by one rigid offset, chosen so the first element's
 * (or, with none, the first anchor's) snapped position is exact — a
 * template drawn on-grid therefore lands on-grid without distorting it.
 * Every id is fresh (IdSequence), elements are renamed "<type>-<id>" like a
 * paste, and a named-line connector (overhead/cable) gets a fresh default
 * name. A voltage reference is kept when the target diagram has a voltage
 * class of the same name (case-insensitive), otherwise — including when
 * unset — it becomes defaultVoltage (never for a class in
 * NO_VOLTAGE_CLASSES). A layer is kept when the target has it, otherwise
 * it becomes the target's default layer (defaultLayer); with toActiveLayer
 * (a custom element from the palette, whose layers mean nothing here) every
 * item goes on the default layer. Label.for is remapped to the copied
 * element or link to object. Each template group becomes a fresh group of its copies (a
 * one-member group is dropped). Also what Paste uses, with the copied
 * selection (extractSelection) as the template. dropBindings (a custom element from the palette) clears the
 * SCADA bindings, precision and features of every element and digital device. */
export function placeCustomElement(
  diagram: Diagram,
  template: Diagram,
  point: Point,
  symbols: ElementSymbol[],
  snap: (p: Point) => Point = p => p,
  defaultVoltage?: number,
  toActiveLayer = false,
  dropBindings = false,
  keepMrids = false,
): Diagram {
  const anchors = groupAnchors(template)
  const centroid = groupCentroid(template)
  if (!centroid) return diagram
  const ref = anchors[0]
  const snappedRef = snap({ x: ref.x + point.x - centroid.x, y: ref.y + point.y - centroid.y })
  const dx = snappedRef.x - ref.x
  const dy = snappedRef.y - ref.y
  const shift = (p: Point): Point => ({ x: p.x + dx, y: p.y + dy })

  const ids = new IdSequence(diagram)
  // A moved item (keepMrids: what Cut took) keeps its mRID unless an item of this diagram holds it.
  const held = keepMrids ? heldMrids(diagram) : new Set<string>()
  const movedMrid = (mrid: string | undefined): string | undefined => (keepMrids && mrid && !held.has(mrid) ? mrid : undefined)

  const templateVoltageNames = new Map(template.voltageClasses.map(v => [v.id, v.name.trim().toLowerCase()]))
  const targetVoltageByName = new Map(diagram.voltageClasses.map(v => [v.name.trim().toLowerCase(), v.id]))
  const mapVoltage = (v: number | undefined): number | undefined => {
    const name = v ? templateVoltageNames.get(v) : undefined
    return (name !== undefined ? targetVoltageByName.get(name) : undefined) ?? defaultVoltage
  }
  const targetLayers = new Set(diagram.layers.map(l => l.id))
  const mapLayer = (layer: number): number =>
    !toActiveLayer && targetLayers.has(layer) ? layer : defaultLayer(diagram)
  const groupIds = new Map<number, number>()
  const mapGroup = (group: number | undefined): number | undefined => {
    if (!group) return undefined
    if (!groupIds.has(group)) groupIds.set(group, ids.take())
    return groupIds.get(group)
  }

  const newNodes: DiagramNode[] = []
  const nodeIds = new Map<number, number>()
  for (const n of template.nodes) {
    const id = ids.take()
    nodeIds.set(n.id, id)
    newNodes.push({ id, ...shift(n) })
  }
  // A reference to a Node the template doesn't actually define still gets a
  // real (fresh) Node, at the referencing end's own position.
  const mapNode = (old: number, at: Point): number => {
    const known = nodeIds.get(old)
    if (known !== undefined) return known
    const id = ids.take()
    nodeIds.set(old, id)
    newNodes.push({ id, ...at })
    return id
  }

  const elementIds = new Map<number, number>()
  const newElements: DiagramElement[] = template.elements.map(e => {
    const id = ids.take()
    elementIds.set(e.id, id)
    const at = shift(e)
    const baseName = (e.name ?? e.class).replace(/-\d+$/, '')
    const electrical = !NO_VOLTAGE_CLASSES.has(e.class)
    return {
      ...e,
      id,
      name: `${baseName}-${id}`,
      layer: mapLayer(e.layer),
      group: mapGroup(e.group),
      x: at.x,
      y: at.y,
      ...(e.points ? { points: e.points.map(shift) } : {}),
      ...(e.ports ? { ports: e.ports.map(p => ({ ...p, node: mapNode(p.node, at), mrid: undefined })) } : {}),
      ...(electrical ? { voltage: mapVoltage(e.voltage) } : {}),
      ...(e.windings
        ? { windings: e.windings.map(w => ({ ...w, voltage: mapVoltage(w.voltage), mrid: movedMrid(w.mrid) })) }
        : {}),
      // A copy is new equipment: no CIM identity or functional unit of its own; a moved item keeps its mRID.
      mrid: movedMrid(e.mrid),
      function: undefined,
      ...(dropBindings ? NO_BINDINGS : {}),
    }
  })

  const connectorIds = new Map<number, number>()
  const newConnectors: Connector[] = template.connectors.map(c => {
    const id = ids.take()
    connectorIds.set(c.id, id)
    const points = c.points.map(shift)
    const start = points[0] ?? shift(ref)
    const end = points[points.length - 1] ?? start
    return {
      ...c,
      id,
      name: defaultConnectorName(c.kind, id) ?? c.name,
      layer: mapLayer(c.layer),
      group: mapGroup(c.group),
      voltage: mapVoltage(c.voltage),
      from: mapNode(c.from, start),
      to: mapNode(c.to, end),
      points,
      mrid: movedMrid(c.mrid),
      fromMrid: undefined,
      toMrid: undefined,
      ...(dropBindings ? NO_BINDINGS : {}),
    }
  })

  const barIds = new Map<number, number>()
  const newBarInstruments: BarInstrument[] = (template.barInstruments ?? []).map(b => {
    const id = ids.take()
    barIds.set(b.id, id)
    return { ...b, id, layer: mapLayer(b.layer), group: mapGroup(b.group), ...shift(b), ...(dropBindings ? NO_BINDINGS : {}) }
  })

  const newLabels: Label[] = template.labels.map(l => ({
    ...l,
    id: ids.take(),
    layer: mapLayer(l.layer),
    group: mapGroup(l.group),
    ...shift(l),
    for: l.for ? (elementIds.get(l.for) ?? connectorIds.get(l.for) ?? barIds.get(l.for)) : undefined,
    ...(dropBindings ? NO_BINDINGS : {}),
  }))

  const newDigitalDevices: DigitalDevice[] = template.digitalDevices.map(dd => ({
    ...dd,
    id: ids.take(),
    layer: mapLayer(dd.layer),
    group: mapGroup(dd.group),
    ...shift(dd),
    ...(dropBindings ? NO_BINDINGS : {}),
  }))

  const placed: Diagram = {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, ...newNodes],
    elements: [...diagram.elements, ...newElements],
    connectors: [...diagram.connectors, ...newConnectors],
    labels: [...diagram.labels, ...newLabels],
    digitalDevices: [...diagram.digitalDevices, ...newDigitalDevices],
    barInstruments: [...diagram.barInstruments, ...newBarInstruments],
  }
  // The copy gets its shapes' full fixed Ports even when the template (an
  // older file) lacked some, and joins whatever it was dropped onto.
  let result = normalizeTopology(placed, symbols, new Set(newElements.map(e => e.id)))
  for (const e of newElements) result = joinPortNodes(result, e.id)
  return pruneGroups(result)
}

// What a custom element never carries: SCADA bindings belong to one diagram's objects.
const NO_BINDINGS = { bindings: undefined, precision: undefined, features: undefined, componentType: undefined }

// How far a symbol's own drawing reaches beyond its anchor, for sizing an
// extracted custom element's page — a symbol has no measured extent here,
// and most base.xml shapes fit within about this radius.
const SYMBOL_EXTENT = 12

/** Turns a selection into a small standalone diagram for "Save selection
 * as custom element" — placeCustomElement's inverse. Only what's selected
 * is copied (an unselected wire touching a selected element is left out;
 * that element keeps its Port and Node, just with nothing attached), plus
 * exactly the Nodes, voltage classes and layers those reference, the base
 * layer always included. Label.for is kept only when its element or link
 * to object is selected too. Ids stay as they are — placeCustomElement gives every
 * entry a fresh one anyway. Everything is shifted by a whole number of grid
 * steps so the contents start one step in from the top-left, and the page
 * is cropped to fit; editor settings are copied from the source. Returns
 * null for an empty selection. SCADA bindings, precision and features are
 * kept for a copy (several pictures may show one object) and dropped
 * forCustomElement. */
export function extractSelection(
  diagram: Diagram,
  selection: Map<number, DataEditorKind>,
  gridSpacing: number,
  forCustomElement = false,
  keepMrids = false,
): Diagram | null {
  const has = (id: number, kind: string) => selection.get(id) === kind
  const elements = diagram.elements.filter(e => has(e.id, 'element'))
  const connectors = diagram.connectors.filter(c => has(c.id, 'connector'))
  const labels = diagram.labels.filter(l => has(l.id, 'label'))
  const digitalDevices = diagram.digitalDevices.filter(dd => has(dd.id, 'digitaldevice'))
  const barInstruments = diagram.barInstruments.filter(b => has(b.id, 'barinstrument'))
  if (elements.length + connectors.length + labels.length + digitalDevices.length + barInstruments.length === 0) return null

  const extent: Point[] = [
    ...elements.flatMap(e => [
      { x: e.x - SYMBOL_EXTENT, y: e.y - SYMBOL_EXTENT },
      { x: e.x + SYMBOL_EXTENT, y: e.y + SYMBOL_EXTENT },
      ...(e.points ?? []),
    ]),
    ...connectors.flatMap(c => c.points),
    ...labels.map(l => ({ x: l.x, y: l.y })),
    ...digitalDevices.map(dd => ({ x: dd.x, y: dd.y })),
    ...barInstruments.flatMap(b => [{ x: b.x, y: b.y }, barInstrumentEnd(b)]),
  ]
  const g = gridSpacing > 0 ? gridSpacing : 10
  const minX = Math.min(...extent.map(p => p.x))
  const minY = Math.min(...extent.map(p => p.y))
  const dx = g - Math.floor(minX / g) * g
  const dy = g - Math.floor(minY / g) * g
  const shift = (p: Point): Point => ({ x: p.x + dx, y: p.y + dy })
  const width = Math.ceil((Math.max(...extent.map(p => p.x)) + dx + g) / g) * g
  const height = Math.ceil((Math.max(...extent.map(p => p.y)) + dy + g) / g) * g

  const nodeIds = new Set<number>([
    ...elements.flatMap(e => (e.ports ?? []).map(p => p.node)),
    ...connectors.flatMap(c => [c.from, c.to]),
  ])
  const voltageIds = new Set<number>(
    [
      ...elements.flatMap(e => [e.voltage, ...(e.windings ?? []).map(w => w.voltage)]),
      ...connectors.map(c => c.voltage),
    ].filter((v): v is number => !!v),
  )
  const layerIds = new Set<number>([
    BASE_LAYER,
    ...elements.map(e => e.layer),
    ...connectors.map(c => c.layer),
    ...labels.map(l => l.layer),
    ...digitalDevices.map(dd => dd.layer),
    ...barInstruments.map(b => b.layer),
  ])
  const elementIds = new Set([...elements.map(e => e.id), ...connectors.map(c => c.id), ...barInstruments.map(b => b.id)])

  return {
    width,
    height,
    lastId: diagram.lastId,
    editor: diagram.editor,
    layers: diagram.layers.filter(l => layerIds.has(l.id)),
    voltageClasses: diagram.voltageClasses.filter(v => voltageIds.has(v.id)),
    // Without CIM identities (mrid): a custom element or a clipboard copy is new equipment wherever it lands; what
    // Cut takes (keepMrids) keeps the mRIDs of its equipment, as a move does.
    nodes: diagram.nodes.filter(n => nodeIds.has(n.id)).map(n => ({ ...n, ...shift(n), mrid: undefined })),
    elements: elements.map(e => ({
      ...e,
      ...shift(e),
      ...(e.points ? { points: e.points.map(shift) } : {}),
      ...(e.ports ? { ports: e.ports.map(p => ({ ...p, mrid: undefined })) } : {}),
      ...(e.windings ? { windings: e.windings.map(w => ({ ...w, mrid: keepMrids ? w.mrid : undefined })) } : {}),
      mrid: keepMrids ? e.mrid : undefined,
      function: undefined,
      ...(forCustomElement ? NO_BINDINGS : {}),
    })),
    connectors: connectors.map(c => ({
      ...c,
      points: c.points.map(shift),
      mrid: keepMrids ? c.mrid : undefined,
      fromMrid: undefined,
      toMrid: undefined,
      ...(forCustomElement ? NO_BINDINGS : {}),
    })),
    labels: labels.map(l => ({
      ...l,
      ...shift(l),
      for: l.for !== undefined && elementIds.has(l.for) ? l.for : undefined,
      ...(forCustomElement ? NO_BINDINGS : {}),
    })),
    digitalDevices: digitalDevices.map(dd => ({ ...dd, ...shift(dd), ...(forCustomElement ? NO_BINDINGS : {}) })),
    barInstruments: barInstruments.map(b => ({ ...b, ...shift(b), ...(forCustomElement ? NO_BINDINGS : {}) })),
  }
}

/** Translates an element by (dx, dy) — its anchor for most classes, or
 * every vertex (plus the anchor, kept in sync for labeling/hit-testing)
 * for a points-based one (BusBarSection/Rectangle — see
 * POINTS_BASED_CLASSES). */
export function moveElement(diagram: Diagram, id: number, dx: number, dy: number): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.id !== id) return e
      if (POINTS_BASED_CLASSES.has(e.class) && e.points) {
        return {
          ...e,
          x: e.x + dx,
          y: e.y + dy,
          points: e.points.map(p => ({ x: p.x + dx, y: p.y + dy })),
        }
      }
      return { ...e, x: e.x + dx, y: e.y + dy }
    }),
  }
}

/** Moves a whole mixed selection (elements, connectors, and labels
 * together) by (dx, dy) — the unified counterpart of the old moveElements,
 * now also covering connectors/labels selected in their own right rather
 * than just carried along by a moving element's port.
 *
 * Elements move exactly as moveElements always did. Every connector
 * attached to a moving element's port is re-routed to follow ("Piece C",
 * endpoint-follows-only): a connector whose *both* ends belong to moving
 * elements translates as a rigid whole; one with only one end attached
 * instead has just that end dragged to its new position, with the segment
 * touching it kept orthogonal the same way moveConnectorVertex keeps an
 * interior vertex's own segments orthogonal.
 *
 * A connector explicitly in ids.connectorIds (selected in its own right,
 * not just touching a moving element) moves as a whole. An end of it on a
 * Port of an element that isn't moving is first detached (detachWireEnds):
 * the wire moves away and a buswork stub keeps it joined to that terminal.
 *
 * A label in ids.labelIds, a digital device in ids.digitalDeviceIds or a
 * bar instrument in ids.barInstrumentIds just has its own x/y shifted by (dx, dy) — neither has a Port/Node of
 * its own to reroute anything through.
 *
 * Only a plain whole-selection drag goes through here — a BusBarSection's
 * own single-endpoint drag handle (updateBusbarPoint) is a separate,
 * harder case (there's no single "moved by dx,dy" delta for the rest of
 * the shape) and isn't rerouted. */
export function moveSelection(
  diagram: Diagram,
  ids: {
    elementIds: Set<number>
    connectorIds: Set<number>
    labelIds: Set<number>
    digitalDeviceIds: Set<number>
    barInstrumentIds?: Set<number>
  },
  dx: number,
  dy: number,
): Diagram {
  diagram = detachWireEnds(detachSharedPorts(diagram, ids.elementIds), ids)
  const movedNodeIds = new Set<number>()
  for (const el of diagram.elements) {
    if (!ids.elementIds.has(el.id)) continue
    for (const p of el.ports ?? []) movedNodeIds.add(p.node)
  }

  for (const c of diagram.connectors) {
    if (!ids.connectorIds.has(c.id)) continue
    movedNodeIds.add(c.from)
    movedNodeIds.add(c.to)
  }

  let moved = [...ids.elementIds].reduce((acc, id) => moveElement(acc, id, dx, dy), diagram)
  if (ids.labelIds.size > 0) {
    moved = {
      ...moved,
      labels: moved.labels.map(l => (ids.labelIds.has(l.id) ? { ...l, x: l.x + dx, y: l.y + dy } : l)),
    }
  }
  if (ids.digitalDeviceIds.size > 0) {
    moved = {
      ...moved,
      digitalDevices: moved.digitalDevices.map(dd =>
        ids.digitalDeviceIds.has(dd.id) ? { ...dd, x: dd.x + dx, y: dd.y + dy } : dd,
      ),
    }
  }
  const barIds = ids.barInstrumentIds
  if (barIds && barIds.size > 0) {
    moved = {
      ...moved,
      barInstruments: moved.barInstruments.map(b => (barIds.has(b.id) ? { ...b, x: b.x + dx, y: b.y + dy } : b)),
    }
  }
  if (movedNodeIds.size === 0) return moved

  const shift = (p: Point): Point => ({ x: p.x + dx, y: p.y + dy })

  const connectors = moved.connectors.map(connector => {
    const fromMoved = movedNodeIds.has(connector.from)
    const toMoved = movedNodeIds.has(connector.to)
    if (!fromMoved && !toMoved) return connector
    if (fromMoved && toMoved) return { ...connector, points: connector.points.map(shift) }

    const end = fromMoved ? 'from' : 'to'
    const p = fromMoved ? connector.points[0] : connector.points[connector.points.length - 1]
    return { ...connector, points: rerouteConnectorEnd(connector.points, end, shift(p)) }
  })

  const nodes = moved.nodes.map(n => {
    if (!movedNodeIds.has(n.id)) return n
    for (const c of connectors) {
      if (c.from === n.id) return { ...n, x: c.points[0].x, y: c.points[0].y }
      if (c.to === n.id) return { ...n, x: c.points[c.points.length - 1].x, y: c.points[c.points.length - 1].y }
    }
    // A port node with no wire on it moves with its element all the same.
    return { ...n, ...shift(n) }
  })

  // A drop that squeezes a wire to zero length (a terminal dragged onto
  // that wire's far end) joins its two ends instead of leaving a one-point
  // wire behind, and a moved element's terminal that lands exactly on a
  // node or a wire joins it there — see removeDegenerateConnectors and
  // joinPortNodes.
  let result = joinMovedWireEnds(removeDegenerateConnectors({ ...moved, connectors, nodes }), movedNodeIds)
  for (const id of ids.elementIds) {
    const el = result.elements.find(e => e.id === id)
    result = el?.class === 'BusBarSection' ? joinBusbar(result, id) : joinPortNodes(result, id)
  }
  return joinNodesToBusbars(result, movedNodeIds)
}

/** Gives each port of an element in movedIds that shares its Node with a port of an element staying put (two
 * devices touching terminal to terminal, or a device on a busbar's Node) a fresh Node at the same point, joined to the
 * shared one by a zero-length buswork wire. The shared Node then stays with the unmoved element and moveSelection
 * stretches the wire to the moved terminal, keeping the connection; a later move bringing the terminals back together
 * collapses the wire again (removeDegenerateConnectors). Returns diagram itself when nothing is shared. */
function detachSharedPorts(diagram: Diagram, movedIds: Set<number>): Diagram {
  if (movedIds.size === 0) return diagram
  const staying = new Set(
    diagram.elements.filter(e => !movedIds.has(e.id)).flatMap(e => (e.ports ?? []).map(p => p.node)),
  )
  const nodes = new Map(diagram.nodes.map(n => [n.id, n]))
  let ids: IdSequence | null = null
  const newNodes: DiagramNode[] = []
  const newWires: Connector[] = []
  const elements = diagram.elements.map(el => {
    if (!movedIds.has(el.id) || !el.ports?.some(p => staying.has(p.node))) return el
    const ports = el.ports.map(port => {
      const shared = nodes.get(port.node)
      if (!staying.has(port.node) || !shared) return port
      ids ??= new IdSequence(diagram)
      const node = { id: ids.take(), x: shared.x, y: shared.y }
      const wireId = ids.take()
      newNodes.push(node)
      newWires.push({
        id: wireId,
        kind: 'BusWork',
        name: defaultConnectorName('BusWork', wireId),
        voltage: el.voltage,
        layer: el.layer,
        from: shared.id,
        to: node.id,
        points: [
          { x: shared.x, y: shared.y },
          { x: shared.x, y: shared.y },
        ],
      })
      return { ...port, node: node.id }
    })
    return { ...el, ports }
  })
  if (!ids) return diagram
  return {
    ...diagram,
    lastId: (ids as IdSequence).lastId,
    elements,
    nodes: [...diagram.nodes, ...newNodes],
    connectors: [...diagram.connectors, ...newWires],
  }
}

/** Merges each of nodeIds that no element Port uses (a moved wire end) into another Node lying exactly at its point,
 * then drops wires left as exact copies of another one (same ends, same path; the lower id stays). So wires moved
 * onto the ends of others, or in several drags off the same terminal, join instead of overlapping unconnected.
 * Returns diagram itself when nothing joins. */
function joinMovedWireEnds(diagram: Diagram, nodeIds: Set<number>): Diagram {
  const portNodes = new Set(diagram.elements.flatMap(e => (e.ports ?? []).map(p => p.node)))
  let d = diagram
  const joined = new Set<number>()
  for (const id of nodeIds) {
    if (portNodes.has(id)) continue
    const node = d.nodes.find(n => n.id === id)
    if (!node) continue
    const other =
      d.nodes.find(n => n.id !== id && portNodes.has(n.id) && samePoint(n, node)) ??
      d.nodes.find(n => n.id !== id && samePoint(n, node))
    if (!other || !voltagesJoin(other.id, nodeVoltages(d, id), nodeVoltages(d, other.id))) continue
    d = mergeNode(d, id, other.id)
    joined.add(other.id)
  }
  if (joined.size === 0) return diagram
  const key = (c: Connector) => {
    const pts = c.points.map(p => `${p.x},${p.y}`)
    const fwd = `${c.from}>${c.to}:${pts.join(' ')}`
    const rev = `${c.to}>${c.from}:${pts.reverse().join(' ')}`
    return `${c.kind}|${fwd < rev ? fwd : rev}`
  }
  const seen = new Set<string>()
  const drop = new Set<number>()
  for (const c of [...d.connectors].sort((a, b) => a.id - b.id)) {
    if (!joined.has(c.from) && !joined.has(c.to)) continue
    const k = key(c)
    if (seen.has(k)) drop.add(c.id)
    else seen.add(k)
  }
  return drop.size === 0 ? d : { ...d, connectors: d.connectors.filter(c => !drop.has(c.id)) }
}

/** Gives every end of a wire in ids.connectorIds that sits on a Port of an element not in ids.elementIds a fresh
 * Node at the same point (one per terminal, shared by the moving wires on it), joined to the terminal's Node by a
 * zero-length buswork wire. The terminal, its element and the wires not moving keep the old Node; moveSelection then
 * moves the wires and stretches the stub. Returns diagram itself when no such end exists. */
function detachWireEnds(diagram: Diagram, ids: { elementIds: Set<number>; connectorIds: Set<number> }): Diagram {
  if (ids.connectorIds.size === 0) return diagram
  const fixedPorts = new Set(
    diagram.elements.filter(e => !ids.elementIds.has(e.id)).flatMap(e => (e.ports ?? []).map(p => p.node)),
  )
  for (const el of diagram.elements) {
    if (ids.elementIds.has(el.id)) for (const p of el.ports ?? []) fixedPorts.delete(p.node)
  }
  const nodes = new Map(diagram.nodes.map(n => [n.id, n]))
  let seq: IdSequence | null = null
  const replaced = new Map<number, number>()
  const newNodes: DiagramNode[] = []
  const newWires: Connector[] = []
  const detach = (nodeId: number, wire: Connector): number => {
    const port = nodes.get(nodeId)
    if (!fixedPorts.has(nodeId) || !port) return nodeId
    const known = replaced.get(nodeId)
    if (known !== undefined) return known
    seq ??= new IdSequence(diagram)
    const node = { id: seq.take(), x: port.x, y: port.y }
    const wireId = seq.take()
    newNodes.push(node)
    newWires.push({
      id: wireId,
      kind: 'BusWork',
      name: defaultConnectorName('BusWork', wireId),
      voltage: wire.voltage,
      layer: wire.layer,
      from: port.id,
      to: node.id,
      points: [
        { x: port.x, y: port.y },
        { x: port.x, y: port.y },
      ],
    })
    replaced.set(nodeId, node.id)
    return node.id
  }
  const connectors = diagram.connectors.map(c => {
    if (!ids.connectorIds.has(c.id)) return c
    const from = detach(c.from, c)
    const to = detach(c.to, c)
    return from === c.from && to === c.to ? c : { ...c, from, to }
  })
  if (!seq) return diagram
  return {
    ...diagram,
    lastId: (seq as IdSequence).lastId,
    nodes: [...diagram.nodes, ...newNodes],
    connectors: [...connectors, ...newWires],
  }
}

/** Moves one end of a connector's own path to newPoint, keeping the segment
 * touching it orthogonal: a two-point wire gets a bend inserted, a longer
 * one has its neighboring vertex slid along the axis that preserves that
 * segment's orientation (moveConnectorVertex's projection-lock rule).
 * Repeated points and points inside a straight run (an imported path may
 * carry them) are dropped first, so the vertex that slides is a real bend. */
function rerouteConnectorEnd(points: Point[], end: 'from' | 'to', newPoint: Point): Point[] {
  if (points.length < 2) return points
  const simple = simplifyOrthogonalPath(points)
  if (simple.length >= 2) points = simple
  if (end === 'from') {
    const old0 = points[0]
    const new0 = newPoint
    if (points.length === 2) {
      const other = points[1]
      const wasHorizontal = old0.y === other.y
      const bend = wasHorizontal ? { x: new0.x, y: other.y } : { x: other.x, y: new0.y }
      return simplifyOrthogonalPath([new0, bend, other])
    }
    const neighbor = points[1]
    const wasHorizontal = old0.y === neighbor.y
    const adjusted = wasHorizontal
      ? { ...neighbor, y: new0.y }
      : old0.x === neighbor.x
        ? { ...neighbor, x: new0.x }
        : neighbor
    return simplifyOrthogonalPath([new0, adjusted, ...points.slice(2)])
  }

  const oldLast = points[points.length - 1]
  const newLast = newPoint
  if (points.length === 2) {
    const other = points[0]
    const wasHorizontal = oldLast.y === other.y
    const bend = wasHorizontal ? { x: newLast.x, y: other.y } : { x: other.x, y: newLast.y }
    return simplifyOrthogonalPath([other, bend, newLast])
  }
  const neighbor = points[points.length - 2]
  const wasHorizontal = oldLast.y === neighbor.y
  const adjusted = wasHorizontal
    ? { ...neighbor, y: newLast.y }
    : oldLast.x === neighbor.x
      ? { ...neighbor, x: newLast.x }
      : neighbor
  return simplifyOrthogonalPath([...points.slice(0, -2), adjusted, newLast])
}

/** Updates one endpoint of a points-based element's own Points in place
 * (BusBarSection or Rectangle — see POINTS_BASED_CLASSES; for a Rectangle
 * this is how dragging a corner handle resizes it) — its anchor (X/Y) is
 * recomputed as the midpoint of the first and last point, the same
 * convention placeBusbar/placeRectangle establish when first drawing one.
 * A no-op for any other class, or an out-of-range point index. Kept the
 * name "Busbar" for historical reasons (every caller predates Rectangle),
 * not because it's busbar-specific. */
/** Element classes whose Points are an open polyline the user edits vertex
 * by vertex (insertElementPoint/removeElementPoint). */
export const POLYLINE_ELEMENT_CLASSES: ReadonlySet<string> = new Set(['Road', 'Line'])

/** Inserts point as a new vertex of a Road/Line after points[segmentIndex]
 * (the segment it lies on). The anchor stays the first/last-vertex
 * midpoint, which an inner vertex doesn't change. */
export function insertElementPoint(diagram: Diagram, id: number, segmentIndex: number, point: Point): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.id !== id || !POLYLINE_ELEMENT_CLASSES.has(e.class) || !e.points) return e
      if (segmentIndex < 0 || segmentIndex >= e.points.length - 1) return e
      const points = [...e.points.slice(0, segmentIndex + 1), point, ...e.points.slice(segmentIndex + 1)]
      return { ...e, points }
    }),
  }
}

/** Removes vertex pointIndex of a Road/Line, keeping at least 2; removing
 * an end recomputes the first/last-vertex midpoint anchor. */
export function removeElementPoint(diagram: Diagram, id: number, pointIndex: number): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.id !== id || !POLYLINE_ELEMENT_CLASSES.has(e.class) || !e.points || e.points.length <= 2) return e
      if (pointIndex < 0 || pointIndex >= e.points.length) return e
      const points = e.points.filter((_, i) => i !== pointIndex)
      const first = points[0]
      const last = points[points.length - 1]
      return { ...e, points, x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
    }),
  }
}

export function updateBusbarPoint(diagram: Diagram, id: number, pointIndex: number, point: Point): Diagram {
  return joinBusbar(reshapePoints(diagram, id, pointIndex, point), id)
}

function reshapePoints(diagram: Diagram, id: number, pointIndex: number, point: Point): Diagram {
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      if (e.id !== id || !POINTS_BASED_CLASSES.has(e.class) || !e.points || !e.points[pointIndex]) return e
      const points = e.points.map((p, i) => (i === pointIndex ? point : p))
      const first = points[0]
      const last = points[points.length - 1]
      return { ...e, points, x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
    }),
  }
}

function nextPortName(e: DiagramElement): string {
  return String((e.ports?.length ?? 0) + 1)
}

// A newly drawn OverheadLine/CableLine/LinkToObject connector gets an
// auto-generated Name — the same "<kind label>-<id>" convention
// placeElement already uses for a newly placed equipment symbol
// ("Breaker-3") — since these are meant to carry a real identity a plain
// BusWork/BusbarWire connector never does. For OverheadLine/CableLine
// it's also what actually makes writeNamedLine's own data-name attribute
// non-empty (confirmed against a real xsde2svg-exported line's own
// data-name, e.g. a line named "Line2" in rdss-dms's assets/sld/ — see
// slddoc internal/render/render.go). LinkToObject renders as one
// <g id data-type="28"> wrapping its line and arrowhead (slddoc's
// writeObjectLink, xsde2svg 1.4.21+), which carries this Name as data-name.
// Every other kind returns undefined, same as never setting Name at all.
const NAMED_CONNECTOR_KIND_LABEL: Partial<Record<ConnectorKind, string>> = {
  OverheadLine: 'Overhead line',
  CableLine: 'Cable line',
  LinkToObject: 'Object link',
}

function defaultConnectorName(kind: ConnectorKind, id: number): string | undefined {
  const label = NAMED_CONNECTOR_KIND_LABEL[kind]
  return label ? `${label}-${id}` : undefined
}

/** Mirrors (if set), rotates, and translates a local (unrotated) point by
 * an element's own mirror/orient/anchor — matching exactly how
 * slddoc.Render places a symbol's template, via
 * transform="translate(x,y) rotate(orient) scale(-1,1)" (mirror is the
 * innermost transform, applied to the point first, same as the backend's
 * own transform-attribute order). Exported for Canvas.tsx's own
 * elementBoxes, which maps a symbol's real rendered-DOM local bounding box
 * (getBBox(), still in that same pre-transform local space) through this
 * same math to get its true diagram-space footprint. */
export function placeLocalPoint(el: DiagramElement, p: Point): Point {
  const mx = el.mirror ? -p.x : p.x
  const rad = ((el.orient ?? 0) * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return { x: el.x + mx * cos - p.y * sin, y: el.y + mx * sin + p.y * cos }
}

// Power transformer (shape 47) geometry constants — mirrors
// slddoc internal/render/render.go's TransformerRadius, transformerGridShift,
// transformerTopShift, transformerSideShift and transformerVertShift
// exactly (see writePowerTransformer's own doc comment for why these, not
// real xsde2svg's own Size 11-24 table, are the only numbers this editor
// ever uses). Kept in sync by hand, like every other JSON-shape mirror in
// this file — there's no codegen linking the two.
const TRANSFORMER_RADIUS = 22
const TRANSFORMER_GRID_SHIFT = 20
const TRANSFORMER_TOP_SHIFT = 30
const TRANSFORMER_SIDE_SHIFT = 30
const TRANSFORMER_VERT_SHIFT = 20

/** Every winding's lead length past its circle edge — mirrors slddoc
 * internal/render/render.go's TransformerLeadLength. Every circle offset is a multiple of 10, so with
 * the radius of 22 each lead tip lands on the 10-unit grid in any
 * direction. */
const TRANSFORMER_LEAD_LENGTH = 8

/** Real winding index i's own local (pre-rotation) circle-center offset,
 * for a PowerTransformer with the given real winding count — mirrors
 * render.go's transformerWindingOffset exactly. */
function transformerWindingOffset(count: number, i: number): Point {
  switch (count) {
    case 2:
      return i === 0 ? { x: TRANSFORMER_GRID_SHIFT, y: 0 } : { x: -TRANSFORMER_GRID_SHIFT, y: 0 }
    case 3:
      if (i === 0) return { x: 0, y: -TRANSFORMER_TOP_SHIFT }
      return i === 1 ? { x: TRANSFORMER_GRID_SHIFT, y: 0 } : { x: -TRANSFORMER_GRID_SHIFT, y: 0 }
    case 4:
      switch (i) {
        case 0:
          return { x: 0, y: -TRANSFORMER_VERT_SHIFT }
        case 1:
          return { x: 0, y: TRANSFORMER_GRID_SHIFT }
        case 2:
          return { x: -TRANSFORMER_SIDE_SHIFT, y: 0 }
        default:
          return { x: TRANSFORMER_SIDE_SHIFT, y: 0 }
      }
    default:
      return { x: 0, y: 0 }
  }
}

/** Real winding index i's own conventional lead direction for a
 * transformer with the given real winding count, used when that winding's
 * own `terminal` field is empty — mirrors render.go's defaultTerminal
 * exactly. */
function defaultTransformerTerminal(count: number, i: number): TerminalDirection {
  switch (count) {
    case 2:
      return i === 0 ? 'right' : 'left'
    case 3:
      if (i === 0) return 'top'
      return i === 1 ? 'right' : 'left'
    case 4:
      switch (i) {
        case 0:
          return 'top'
        case 1:
          return 'bottom'
        case 2:
          return 'left'
        default:
          return 'right'
      }
    default:
      return 'right'
  }
}

/** A winding's own lead tip — its real electrical terminal — given its own
 * circle center, lead direction, and lead length (TRANSFORMER_LEAD_LENGTH);
 * mirrors render.go's transformerLegEndpoint exactly. */
function transformerLegEndpoint(cx: number, cy: number, dir: TerminalDirection, legLen: number): Point {
  switch (dir) {
    case 'top':
      return { x: cx, y: cy - TRANSFORMER_RADIUS - legLen }
    case 'bottom':
      return { x: cx, y: cy + TRANSFORMER_RADIUS + legLen }
    case 'left':
      return { x: cx - TRANSFORMER_RADIUS - legLen, y: cy }
    default:
      return { x: cx + TRANSFORMER_RADIUS + legLen, y: cy }
  }
}

// An autotransformer's own extra "line" terminal — the tap arc's own far
// tip (see render.go's writeAutotransformerTap and its own
// transformerTapOffsetY), a real electrical connection distinct from
// every winding's own regular lead. Always directly above the anchor
// (local x=0) regardless of winding count or Windings[0]'s own dX, so it
// stays grid-aligned the same way every other fixed-offset terminal here
// does.
const TRANSFORMER_TAP_OFFSET_Y = -70

/** A PowerTransformer's own local (pre-rotation) lead-tip positions, one
 * per winding, in Windings order, plus (autotransformer only) the tap's
 * own extra terminal last — the dynamic counterpart to a static shape's
 * own catalog Terminals, since a transformer's own terminal count and
 * positions depend on its own Windings (winding count, each one's own
 * terminal direction) and Autotransformer flag, not anything base.xml can
 * declare once per shape. Without the tap terminal here, the click-to-
 * route tool could never find it as a connection target at all — a real
 * gap a user hit, since the tap arc used to be purely cosmetic. */
function transformerLocalTerminals(el: DiagramElement): Point[] {
  const count = Math.max(2, el.windings?.length ?? 2)
  const points: Point[] = []
  for (let i = 0; i < count; i++) {
    const offset = transformerWindingOffset(count, i)
    const dir = el.windings?.[i]?.terminal || defaultTransformerTerminal(count, i)
    points.push(transformerLegEndpoint(offset.x, offset.y, dir, TRANSFORMER_LEAD_LENGTH))
  }
  if (el.autotransformer) {
    points.push({ x: 0, y: TRANSFORMER_TAP_OFFSET_Y })
  }
  const step = el.scale ?? 0
  return points.map(p => ({ x: scaledLength(p.x, step), y: scaledLength(p.y, step) }))
}

/** An element's own real terminal positions — where a wire would actually
 * meet it — or null when its shape carries no <terminals> (most shapes,
 * for now; see base.xml's own doc comment) and it isn't a PowerTransformer
 * (whose own terminals are computed dynamically instead — see
 * transformerLocalTerminals). These are where an element's fixed Ports sit
 * (see fitElementPorts), and Canvas draws a marker at each one for the
 * current selection. */
/** One thing attached to a Node: an element's Port, or a connector's end. */
export type NodeAttachment =
  | { kind: 'element'; id: number; port: string }
  | { kind: 'connector'; id: number; end: 'from' | 'to' }

/** Everything attached to each Node, keyed by node id — the Properties
 * panel's Connections section lists it per port / wire end. */
export function nodeAttachments(diagram: Diagram): Map<number, NodeAttachment[]> {
  const byNode = new Map<number, NodeAttachment[]>()
  const add = (node: number, a: NodeAttachment) => {
    const list = byNode.get(node)
    if (list) list.push(a)
    else byNode.set(node, [a])
  }
  for (const el of diagram.elements) for (const p of el.ports ?? []) add(p.node, { kind: 'element', id: el.id, port: p.name })
  for (const c of diagram.connectors) {
    add(c.from, { kind: 'connector', id: c.id, end: 'from' })
    add(c.to, { kind: 'connector', id: c.id, end: 'to' })
  }
  return byNode
}

/** The ids of every node two or more things use (element ports and wire
 * ends): a wire on a terminal, two wires meeting, a terminal sitting straight
 * on a busbar or another device. A node only one thing uses (a terminal with
 * nothing on it, or a wire end left in mid-air) is free: Canvas draws its
 * mark red, connected ones green, matching the Connections section's
 * "not connected"/"free end". */
export function connectedNodeIds(diagram: Diagram): Set<number> {
  const uses = new Map<number, number>()
  const use = (id: number) => uses.set(id, (uses.get(id) ?? 0) + 1)
  for (const c of diagram.connectors) {
    use(c.from)
    use(c.to)
  }
  for (const el of diagram.elements) for (const p of el.ports ?? []) use(p.node)
  const connected = new Set<number>()
  for (const [id, n] of uses) if (n >= 2 && id !== 0) connected.add(id)
  return connected
}

/** Whether el is an AC/DC converter (always) or a Two-terminal box with its terminals left and right (slddoc's SideTerminals): its library
 * terminals (above and below) are then taken with x and y swapped. */
export function hasSideTerminals(el: DiagramElement): boolean {
  return el.class === 'AcDcConverter' || (el.class === 'TwoTerminalBox' && (el.terminal === 'left' || el.terminal === 'right'))
}

/** Whether el's terminal ignores its orient and mirror (slddoc's UprightTerminal): a Device (meter) has its one
 * terminal on the side its terminal names (top when unset) as seen on the diagram. */
export function hasUprightTerminal(el: DiagramElement): boolean {
  return el.class === 'Device'
}

/** The rotation from the top to side dir (slddoc's TerminalAngle). */
function terminalAngle(dir: TerminalDirection | undefined): number {
  return dir === 'right' ? 90 : dir === 'bottom' ? 180 : dir === 'left' ? -90 : 0
}

export function symbolTerminals(el: DiagramElement, symbols: ElementSymbol[]): Point[] | null {
  if (el.class === 'PowerTransformer') {
    return transformerLocalTerminals(el).map(t => placeLocalPoint(el, t))
  }
  const symbol = symbols.find(s => s.shape === el.shape)
  if (!symbol?.terminals || symbol.terminals.length === 0) return null
  // A Fork's own template is drawn at its own Radius (arm length, unset =
  // FORK_ARM_LENGTH — see slddoc's own ClassFork), while base.xml declares
  // its terminals at the default size, so they scale along with it.
  const scale = el.class === 'Fork' && el.radius ? el.radius / FORK_ARM_LENGTH : 1
  const step = symbol.scalable ? (el.scale ?? 0) : 0
  const half = symbol.leads && el.span ? el.span / 2 : 0
  const side = hasSideTerminals(el)
  const at = hasUprightTerminal(el) ? { ...el, orient: terminalAngle(el.terminal), mirror: undefined } : el
  return symbol.terminals.map(({ x: tx, y: ty }) => {
    let x = scaledLength(tx * scale, step)
    let y = scaledLength(ty * scale, step)
    // A lead shape's leads reach ±span/2 (slddoc's LeadTerminal).
    if (half > Math.abs(y) && y !== 0) y = Math.sign(y) * half
    if (side) [x, y] = [y, x]
    return placeLocalPoint(at, { x, y })
  })
}

/** The lead distances (xsde2svg's Distance) the Properties panel offers. */
export const LEAD_DISTANCES = [2, 3, 4]

/** xsde2svg's own lead unit (Xsde2svgScale): a Distance of 2 is 20 apart. */
export const XSDE_LEAD_UNIT = 10

/** A lead shape's terminal spacing for a Distance: the source's
 * Scale(step, distance·unit), unit being the grid step when snapping (so
 * the terminals stay on the grid) or XSDE_LEAD_UNIT. */
export function leadSpanFor(distance: number, unit: number, step: number): number {
  return scaledLength(distance * unit, step)
}

/** A lead shape's terminal-to-terminal distance at its size step when its
 * span is unset: the library's own spacing, scaled. */
export function defaultLeadSpan(el: DiagramElement, symbols: ElementSymbol[]): number {
  const symbol = symbols.find(s => s.shape === el.shape)
  const ys = (symbol?.terminals ?? []).map(t => t.y)
  if (ys.length < 2) return 0
  const step = symbol?.scalable ? (el.scale ?? 0) : 0
  return scaledLength(Math.max(...ys), step) - scaledLength(Math.min(...ys), step)
}

/** The size steps (DiagramElement.scale) offered in Properties and tried
 * on SVG import. */
export const SIZE_STEPS = [-2, -1, 0, 1, 2, 3, 4, 5]

/** A size step's own scale factor, √2^step — slddoc's SizeFactor. */
export function sizeFactor(step: number): number {
  return Math.SQRT2 ** step
}

/** The factor el's template is drawn at (its size step, when its symbol
 * takes one), for mapping its rendered local geometry to the diagram. */
export function elementSizeFactor(el: DiagramElement, symbols: ElementSymbol[]): number {
  if (!el.scale) return 1
  return symbols.find(s => s.shape === el.shape)?.scalable ? sizeFactor(el.scale) : 1
}

// xsde2svg's Scale(step, v) = int(v·√2^step), truncated toward zero, with
// a nudge so an exact whole product isn't truncated one short by
// floating-point noise — slddoc's scaledLength.
function scaledLength(v: number, step: number): number {
  if (step === 0) return v
  const p = v * sizeFactor(step)
  return Math.trunc(p < 0 ? p - 1e-9 : p + 1e-9)
}

// A Fork's (shape 26) own default arm length — slddoc's own forkArmLength.
export const FORK_ARM_LENGTH = 10


/** The voltage class a wire end on element el's port Node nodeId takes: for a PowerTransformer, the winding that
 * port belongs to (an AC/DC converter's two terminals likewise) (ports "1"…"N" follow the windings; an autotransformer's tap, the port after them, has none), for
 * any other element its own voltage. undefined when unset. */
export function terminalVoltage(el: DiagramElement, nodeId: number): number | undefined {
  if (el.class !== 'PowerTransformer' && el.class !== 'AcDcConverter') return el.voltage ?? undefined
  const port = el.ports?.find(p => p.node === nodeId)
  return (port && el.windings?.[Number(port.name) - 1]?.voltage) || undefined
}

/** Electrically joins two elements with an explicit, possibly multi-segment
 * path (points.length >= 2 — points[0] the from-side endpoint, the last
 * entry the to-side one), the routing tool's element-to-element creator.
 * Each end attaches to that element's terminal Port Node nearest it
 * (attachElementEnd). The new connector's
 * voltage class comes from whichever of from/to already has one, at the
 * terminal it attached to (terminalVoltage: a transformer's winding) — it's
 * electrically joining them, so it should read as the same voltage they
 * already do, not some unrelated value — falling back to defaultVoltage
 * (the last one picked in Properties, same seed placeElement/placeBusbar
 * use) only when neither end has one at all; either way, without this a
 * freshly drawn wire could render with no color (Render's fallback for an
 * unset/unknown voltage id) even while the in-progress preview drew in a
 * visible highlight color during routing. */
export function drawConnectorPath(
  diagram: Diagram,
  fromId: number,
  toId: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (fromId === toId || points.length < 2) return diagram
  const from = diagram.elements.find(e => e.id === fromId)
  const to = diagram.elements.find(e => e.id === toId)
  if (!from || !to) return diagram
  const startVoltage = [elementVoltageAt(diagram, fromId, points[0])]
  if (!voltagesJoin(-toId, startVoltage, [elementVoltageAt(diagram, toId, points[points.length - 1])])) {
    return drawDanglingConnectorPath(diagram, fromId, points, defaultVoltage, kind)
  }

  const ids = new IdSequence(diagram)
  const start = points[0]
  const end = points[points.length - 1]
  const acc = { elements: diagram.elements, nodes: diagram.nodes }
  const fromNodeId = attachElementEnd(acc, fromId, start, ids)
  const toNodeId = attachElementEnd(acc, toId, end, ids)
  const connectorId = ids.take()
  const connector: Connector = {
    id: connectorId,
    kind,
    name: defaultConnectorName(kind, connectorId),
    layer: from.layer,
    voltage: terminalVoltage(from, fromNodeId) ?? terminalVoltage(to, toNodeId) ?? defaultVoltage,
    from: fromNodeId,
    to: toNodeId,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: acc.nodes,
    elements: acc.elements,
    connectors: [...diagram.connectors, connector],
  }
}

/** Splits connectorId into up to two connectors at tapPoint, along its own
 * segmentIndex..segmentIndex+1 span, introducing a shared junction Node
 * there — the core operation behind tapping a new route into an existing
 * wire, on whichever end(s) of the new route the tap lands (see
 * drawConnectorPathToConnector/drawConnectorPathFromConnector/
 * drawConnectorBetweenConnectors below). Mirrors deleteConnectorSegment's
 * own split, just inserting a junction instead of cutting one out. Doesn't
 * touch diagram itself — the caller folds the returned nodes/connectors
 * into whatever diagram it eventually returns, and ids is an IdSequence
 * already open on that diagram (so two splices in the same edit, one per
 * end, share one counter). Returns null if connectorId/segmentIndex don't
 * resolve to a real span to split.
 *
 * tapPoint landing exactly on one of the connector's own two true
 * endpoints (its from/to Node's own position) is a special, cheaper case:
 * rather than spawning a new junction Node plus a zero-length duplicate
 * connector alongside the original, it reuses that end's already-existing
 * Node directly and leaves the original connector untouched — the same
 * thing an element's own terminal already does, just against a connector
 * end instead of a Port. This is also what makes a 'OverheadLine'
 * connector's own begin/end-only connect targets (Canvas's
 * findConnectionTarget) a plain, correct node reuse rather than a
 * needless split. */
function spliceConnectorAt(
  diagram: Diagram,
  connectorId: number,
  segmentIndex: number,
  tapPoint: Point,
  ids: IdSequence,
): { connectors: Connector[]; nodes: DiagramNode[]; junctionNode: DiagramNode } | null {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return null
  if (segmentIndex < 0 || segmentIndex >= connector.points.length - 1) return null

  const start = connector.points[0]
  const end = connector.points[connector.points.length - 1]
  if (tapPoint.x === start.x && tapPoint.y === start.y) {
    const fromNode = diagram.nodes.find(n => n.id === connector.from)
    if (fromNode) return { connectors: [connector], nodes: [], junctionNode: fromNode }
  }
  if (tapPoint.x === end.x && tapPoint.y === end.y) {
    const toNode = diagram.nodes.find(n => n.id === connector.to)
    if (toNode) return { connectors: [connector], nodes: [], junctionNode: toNode }
  }

  const junctionNode: DiagramNode = { id: ids.take(), x: tapPoint.x, y: tapPoint.y }
  const beforePoints = simplifyOrthogonalPath([...connector.points.slice(0, segmentIndex + 1), tapPoint])
  const afterPoints = simplifyOrthogonalPath([tapPoint, ...connector.points.slice(segmentIndex + 1)])

  const connectors: Connector[] = []
  if (beforePoints.length >= 2) {
    connectors.push({
      id: ids.take(),
      kind: connector.kind,
      voltage: connector.voltage,
      layer: connector.layer,
      dashed: connector.dashed,
      lineStyle: connector.lineStyle,
      from: connector.from,
      to: junctionNode.id,
      points: beforePoints,
    })
  }
  if (afterPoints.length >= 2) {
    connectors.push({
      id: ids.take(),
      kind: connector.kind,
      voltage: connector.voltage,
      layer: connector.layer,
      dashed: connector.dashed,
      lineStyle: connector.lineStyle,
      from: junctionNode.id,
      to: connector.to,
      points: afterPoints,
    })
  }

  return { connectors, nodes: [junctionNode], junctionNode }
}

/** Like drawConnectorPath, but the target is a point along an *existing*
 * connector's own line (targetConnectorId, at segmentIndex — see
 * geometry.nearestSegmentOnPolyline) rather than a second element's
 * terminal — lets the routing tool tap a new wire straight into an
 * already-drawn run (e.g. a breaker tying into a buswork jumper that's
 * itself headed to the bus), the same way it can already land on any point
 * along a real BusBarSection. Splits the target connector (spliceConnectorAt)
 * and gives all three connectors — both new halves and the new path drawn
 * here — a shared Node there, so it's a real electrical junction rather
 * than a merely-visual touch. */
export function drawConnectorPathToConnector(
  diagram: Diagram,
  fromId: number,
  targetConnectorId: number,
  segmentIndex: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const from = diagram.elements.find(e => e.id === fromId)
  const target = diagram.connectors.find(c => c.id === targetConnectorId)
  if (!from || !target) return diagram
  if (!voltagesJoin(-targetConnectorId, [elementVoltageAt(diagram, fromId, points[0])], [target.voltage])) {
    return drawDanglingConnectorPath(diagram, fromId, points, defaultVoltage, kind)
  }

  const ids = new IdSequence(diagram)
  const start = points[0]
  const tapPoint = points[points.length - 1]
  const splice = spliceConnectorAt(diagram, targetConnectorId, segmentIndex, tapPoint, ids)
  if (!splice) return diagram
  const acc = { elements: diagram.elements, nodes: diagram.nodes }
  const fromNodeId = attachElementEnd(acc, fromId, start, ids)

  const tapConnectorId = ids.take()
  const tapConnector: Connector = {
    id: tapConnectorId,
    kind,
    name: defaultConnectorName(kind, tapConnectorId),
    layer: from.layer,
    voltage: terminalVoltage(from, fromNodeId) ?? target.voltage ?? defaultVoltage,
    from: fromNodeId,
    to: splice.junctionNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...acc.nodes, ...splice.nodes],
    elements: acc.elements,
    connectors: [...diagram.connectors.filter(c => c.id !== targetConnectorId), ...splice.connectors, tapConnector],
  }
}

/** Like drawConnectorPathToConnector, but the roles are swapped: the
 * *source* end of the new path (points[0]) is the tap, into
 * sourceConnectorId at sourceSegmentIndex, and the far end
 * (points[points.length-1]) lands on a second element's terminal — used
 * when a route is *started* by Ctrl/Cmd-clicking a point along an existing
 * connector rather than clicking an element's own pin (see Canvas's
 * routing-start handling). */
export function drawConnectorPathFromConnector(
  diagram: Diagram,
  sourceConnectorId: number,
  sourceSegmentIndex: number,
  toId: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const source = diagram.connectors.find(c => c.id === sourceConnectorId)
  const to = diagram.elements.find(e => e.id === toId)
  if (!source || !to) return diagram
  if (!voltagesJoin(-toId, [source.voltage], [elementVoltageAt(diagram, toId, points[points.length - 1])])) {
    return drawDanglingConnectorPathFromConnector(diagram, sourceConnectorId, sourceSegmentIndex, points, defaultVoltage, kind)
  }

  const ids = new IdSequence(diagram)
  const tapPoint = points[0]
  const end = points[points.length - 1]
  const splice = spliceConnectorAt(diagram, sourceConnectorId, sourceSegmentIndex, tapPoint, ids)
  if (!splice) return diagram
  const acc = { elements: diagram.elements, nodes: diagram.nodes }
  const toNodeId = attachElementEnd(acc, toId, end, ids)

  const tapConnectorId = ids.take()
  const tapConnector: Connector = {
    id: tapConnectorId,
    kind,
    name: defaultConnectorName(kind, tapConnectorId),
    layer: to.layer,
    voltage: source.voltage ?? terminalVoltage(to, toNodeId) ?? defaultVoltage,
    from: splice.junctionNode.id,
    to: toNodeId,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...acc.nodes, ...splice.nodes],
    elements: acc.elements,
    connectors: [...diagram.connectors.filter(c => c.id !== sourceConnectorId), ...splice.connectors, tapConnector],
  }
}

/** Like drawConnectorPathToConnector/drawConnectorPathFromConnector, but
 * *both* ends of the new path are taps into an existing connector — a
 * route Ctrl/Cmd-started on one wire and finished on a different one.
 * Splices both (each independently, off the same original diagram, since
 * they're necessarily two different connectors — guarded below) and joins
 * their two junction Nodes. */
export function drawConnectorBetweenConnectors(
  diagram: Diagram,
  sourceConnectorId: number,
  sourceSegmentIndex: number,
  targetConnectorId: number,
  targetSegmentIndex: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2 || sourceConnectorId === targetConnectorId) return diagram
  const source = diagram.connectors.find(c => c.id === sourceConnectorId)
  const target = diagram.connectors.find(c => c.id === targetConnectorId)
  if (!source || !target) return diagram
  if (!voltagesJoin(-targetConnectorId, [source.voltage], [target.voltage])) {
    return drawDanglingConnectorPathFromConnector(diagram, sourceConnectorId, sourceSegmentIndex, points, defaultVoltage, kind)
  }

  const ids = new IdSequence(diagram)
  const startTap = points[0]
  const endTap = points[points.length - 1]
  const sourceSplice = spliceConnectorAt(diagram, sourceConnectorId, sourceSegmentIndex, startTap, ids)
  if (!sourceSplice) return diagram
  const targetSplice = spliceConnectorAt(diagram, targetConnectorId, targetSegmentIndex, endTap, ids)
  if (!targetSplice) return diagram

  const tapConnectorId = ids.take()
  const tapConnector: Connector = {
    id: tapConnectorId,
    kind,
    name: defaultConnectorName(kind, tapConnectorId),
    layer: source.layer,
    voltage: source.voltage ?? target.voltage ?? defaultVoltage,
    from: sourceSplice.junctionNode.id,
    to: targetSplice.junctionNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, ...sourceSplice.nodes, ...targetSplice.nodes],
    connectors: [
      ...diagram.connectors.filter(c => c.id !== sourceConnectorId && c.id !== targetConnectorId),
      ...sourceSplice.connectors,
      ...targetSplice.connectors,
      tapConnector,
    ],
  }
}

/** Like drawConnectorPath, but ends "in mid-air" instead of on a second
 * element — a Node is still created at the far end (points[points.length -
 * 1]) so the Connector has somewhere to point its own `to`, but no
 * element gets a Port referencing it, leaving that end dangling (matching
 * how removeElement already treats a connector touching a node no element
 * still ports into). Used to let double-click end an in-progress route
 * without requiring a target element. defaultVoltage: see drawConnectorPath
 * — here there's no `to` element to check, so it's from's own voltage,
 * then defaultVoltage. */
export function drawDanglingConnectorPath(
  diagram: Diagram,
  fromId: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const from = diagram.elements.find(e => e.id === fromId)
  if (!from) return diagram

  const ids = new IdSequence(diagram)
  const start = points[0]
  const end = points[points.length - 1]
  const acc = { elements: diagram.elements, nodes: diagram.nodes }
  const fromNodeId = attachElementEnd(acc, fromId, start, ids)
  const toNode: DiagramNode = { id: ids.take(), x: end.x, y: end.y }
  const connectorId = ids.take()
  const connector: Connector = {
    id: connectorId,
    kind,
    name: defaultConnectorName(kind, connectorId),
    layer: from.layer,
    voltage: terminalVoltage(from, fromNodeId) ?? defaultVoltage,
    from: fromNodeId,
    to: toNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...acc.nodes, toNode],
    elements: acc.elements,
    connectors: [...diagram.connectors, connector],
  }
}

/** Like drawDanglingConnectorPath, but the source end is a tap into an
 * existing connector (sourceConnectorId/sourceSegmentIndex) rather than an
 * element's own terminal — double-clicking to end a route in mid-air when
 * it was itself started by Ctrl/Cmd-clicking a busbar or wire. */
export function drawDanglingConnectorPathFromConnector(
  diagram: Diagram,
  sourceConnectorId: number,
  sourceSegmentIndex: number,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const source = diagram.connectors.find(c => c.id === sourceConnectorId)
  if (!source) return diagram

  const ids = new IdSequence(diagram)
  const tapPoint = points[0]
  const end = points[points.length - 1]
  const splice = spliceConnectorAt(diagram, sourceConnectorId, sourceSegmentIndex, tapPoint, ids)
  if (!splice) return diagram
  const endNode: DiagramNode = { id: ids.take(), x: end.x, y: end.y }

  const tapConnectorId = ids.take()
  const tapConnector: Connector = {
    id: tapConnectorId,
    kind,
    name: defaultConnectorName(kind, tapConnectorId),
    layer: source.layer,
    voltage: source.voltage ?? defaultVoltage,
    from: splice.junctionNode.id,
    to: endNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, ...splice.nodes, endNode],
    connectors: [...diagram.connectors.filter(c => c.id !== sourceConnectorId), ...splice.connectors, tapConnector],
  }
}

/** Like drawConnectorPath, but the *source* end (points[0]) isn't an
 * element's terminal at all — a bare point in mid-air, with no Node
 * created there referencing any Port. Used when a route is started by
 * double-clicking empty canvas rather than clicking a terminal (see
 * Canvas's own routing-start handling) — lets a diagram be drawn
 * wire-first, with equipment placed onto it (or not) afterward, instead
 * of always needing an element to exist before a wire can touch it. */
export function drawConnectorPathFromPoint(
  diagram: Diagram,
  points: Point[],
  toId: number,
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const to = diagram.elements.find(e => e.id === toId)
  if (!to) return diagram

  const ids = new IdSequence(diagram)
  const start = points[0]
  const end = points[points.length - 1]
  const fromNode: DiagramNode = { id: ids.take(), x: start.x, y: start.y }
  const acc = { elements: diagram.elements, nodes: diagram.nodes }
  const toNodeId = attachElementEnd(acc, toId, end, ids)
  const connectorId = ids.take()
  const connector: Connector = {
    id: connectorId,
    kind,
    name: defaultConnectorName(kind, connectorId),
    layer: to.layer,
    voltage: terminalVoltage(to, toNodeId) ?? defaultVoltage,
    from: fromNode.id,
    to: toNodeId,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...acc.nodes, fromNode],
    elements: acc.elements,
    connectors: [...diagram.connectors, connector],
  }
}

/** Like drawConnectorPathFromPoint, but the target end is a tap into an
 * *existing connector's own line* (targetConnectorId/segmentIndex) rather
 * than an element — a route started in mid-air and finished by tapping
 * into an already-drawn wire. */
export function drawConnectorPathFromPointToConnector(
  diagram: Diagram,
  points: Point[],
  targetConnectorId: number,
  segmentIndex: number,
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram
  const target = diagram.connectors.find(c => c.id === targetConnectorId)
  if (!target) return diagram

  const ids = new IdSequence(diagram)
  const start = points[0]
  const tapPoint = points[points.length - 1]
  const splice = spliceConnectorAt(diagram, targetConnectorId, segmentIndex, tapPoint, ids)
  if (!splice) return diagram
  const fromNode: DiagramNode = { id: ids.take(), x: start.x, y: start.y }

  const tapConnectorId = ids.take()
  const tapConnector: Connector = {
    id: tapConnectorId,
    kind,
    name: defaultConnectorName(kind, tapConnectorId),
    layer: target.layer,
    voltage: target.voltage ?? defaultVoltage,
    from: fromNode.id,
    to: splice.junctionNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, fromNode, ...splice.nodes],
    connectors: [...diagram.connectors.filter(c => c.id !== targetConnectorId), ...splice.connectors, tapConnector],
  }
}

/** Like drawConnectorPathFromPoint, but ends in mid-air too (points[points.
 * length-1]) rather than on an element or connector — a route both
 * started and finished by double-clicking empty canvas, so the whole
 * connector has no element or connector attached to either end at all
 * (matching what a hand-built "just a wire" diagram already looks like —
 * see RELEASE.md's overhead-line-only). Since there's no element/
 * connector to borrow a layer from, falls back to defaultLayer (the same
 * seed placeElement/placeBusbar use for a brand new one). */
export function drawDanglingConnectorPathFromPoint(
  diagram: Diagram,
  points: Point[],
  defaultVoltage?: number,
  kind: ConnectorKind = 'BusWork',
): Diagram {
  if (points.length < 2) return diagram

  const ids = new IdSequence(diagram)
  const start = points[0]
  const end = points[points.length - 1]
  const fromNode: DiagramNode = { id: ids.take(), x: start.x, y: start.y }
  const toNode: DiagramNode = { id: ids.take(), x: end.x, y: end.y }
  const connectorId = ids.take()
  const connector: Connector = {
    id: connectorId,
    kind,
    name: defaultConnectorName(kind, connectorId),
    layer: defaultLayer(diagram),
    voltage: defaultVoltage,
    from: fromNode.id,
    to: toNode.id,
    points,
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, fromNode, toNode],
    connectors: [...diagram.connectors, connector],
  }
}

/** Removes an element, and any connector left dangling because it was the
 * element's own node's only remaining user (a node still ported into by
 * another element is left alone, along with any connector touching it).
 * Every Node nothing uses any more goes too, the far ends of those
 * connectors included, so no lonely node is left behind.
 *
 * An in-line device (healInlineDevice: one wire on each of its two
 * terminals, continuing each other through it, as when it was dropped onto a
 * wire) is instead taken out of the wire: the two wires join back into one. */
export function removeElement(diagram: Diagram, id: number): Diagram {
  const removed = diagram.elements.find(e => e.id === id)
  if (!removed) return diagram
  const healed = healInlineDevice(diagram, removed)
  if (healed) return healed

  const remainingElements = diagram.elements.filter(e => e.id !== id)
  const removedNodes = new Set((removed.ports ?? []).map(p => p.node))

  const stillUsed = new Set<number>()
  for (const e of remainingElements) {
    for (const p of e.ports ?? []) stillUsed.add(p.node)
  }

  const orphaned = (nodeId: number) => removedNodes.has(nodeId) && !stillUsed.has(nodeId)

  return dropUnusedNodes({
    ...diagram,
    elements: remainingElements,
    connectors: diagram.connectors.filter(c => !orphaned(c.from) && !orphaned(c.to)),
    labels: diagram.labels.filter(l => l.for !== id),
  })
}

/** Removes every Node that no element Port and no connector end uses (a
 * leftover a Show nodes cross would mark, but nothing can select), after
 * dropping each busbar Port with nothing else on its Node: a busbar has one
 * Port per connection point, so once the device or wire there is deleted the
 * Port means nothing (a device's Ports are fixed, so those stay). Returns
 * diagram itself when there's none. */
export function dropUnusedNodes(diagram: Diagram): Diagram {
  const uses = new Map<number, number>()
  const use = (id: number) => uses.set(id, (uses.get(id) ?? 0) + 1)
  for (const e of diagram.elements) for (const p of e.ports ?? []) use(p.node)
  for (const c of diagram.connectors) {
    use(c.from)
    use(c.to)
  }
  let d = diagram
  const emptyBusPort = (e: DiagramElement) =>
    e.class === 'BusBarSection' && (e.ports ?? []).some(p => uses.get(p.node) === 1)
  if (diagram.elements.some(emptyBusPort)) {
    d = {
      ...d,
      elements: d.elements.map(e => {
        if (!emptyBusPort(e)) return e
        const kept = (e.ports ?? []).filter(p => uses.get(p.node) !== 1)
        for (const p of e.ports ?? []) if (uses.get(p.node) === 1) uses.delete(p.node)
        return { ...e, ports: kept.map((p, i) => ({ ...p, name: String(i + 1) })) }
      }),
    }
  }
  if (d.nodes.every(n => uses.has(n.id))) return d
  return { ...d, nodes: d.nodes.filter(n => uses.has(n.id)) }
}

/** Deleting el when it sits in a wire: el has exactly two ports, on two
 * Nodes that nothing else uses but one wire each, and those two wires (of
 * the same kind and voltage) continue each other straight through el, their
 * segments at el lying on the line between its two terminals. Returns the
 * diagram without el and with the two wires joined into the first one
 * (keeping its id, name and the rest; the second is removed), or null when
 * el isn't such a device. */
function healInlineDevice(diagram: Diagram, el: DiagramElement): Diagram | null {
  const ports = el.ports ?? []
  if (ports.length !== 2 || ports[0].node === ports[1].node) return null
  const [n1, n2] = ports.map(p => diagram.nodes.find(n => n.id === p.node))
  if (!n1 || !n2) return null
  const otherPorts = diagram.elements.some(e => e.id !== el.id && (e.ports ?? []).some(p => p.node === n1.id || p.node === n2.id))
  if (otherPorts) return null
  const on = (nodeId: number) => diagram.connectors.filter(c => c.from === nodeId || c.to === nodeId)
  const w1s = on(n1.id)
  const w2s = on(n2.id)
  if (w1s.length !== 1 || w2s.length !== 1) return null
  const [w1, w2] = [w1s[0], w2s[0]]
  if (w1.id === w2.id || w1.kind !== w2.kind || w1.voltage !== w2.voltage || w1.points.length < 2 || w2.points.length < 2) return null
  // w1's path ending on n1, then w2's starting on n2.
  const into = w1.to === n1.id ? w1.points : [...w1.points].reverse()
  const out = w2.from === n2.id ? w2.points : [...w2.points].reverse()
  const horizontal = n1.y === n2.y
  const vertical = n1.x === n2.x
  if (!horizontal && !vertical) return null
  const inLine = (a: Point, b: Point) => (horizontal ? a.y === n1.y && b.y === n1.y : a.x === n1.x && b.x === n1.x)
  if (!inLine(into[into.length - 2], into[into.length - 1]) || !inLine(out[0], out[1])) return null
  const joined: Connector = {
    ...w1,
    from: w1.to === n1.id ? w1.from : w1.to,
    to: w2.from === n2.id ? w2.to : w2.from,
    points: simplifyOrthogonalPath([...into, ...out]),
  }
  return dropUnusedNodes({
    ...diagram,
    elements: diagram.elements.filter(e => e.id !== el.id),
    connectors: diagram.connectors.filter(c => c.id !== w2.id).map(c => (c.id === w1.id ? joined : c)),
    labels: diagram.labels.filter(l => l.for !== el.id),
  })
}

/** Places a new standalone (unlinked) text label at point. for, when given,
 * is saved as a plain reference to that element's id — informational only,
 * the same as Connector.name; the label does not follow the element if it's
 * later moved. */
export function placeLabel(diagram: Diagram, point: Point, forId?: number): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const label: Label = {
    id,
    layer: defaultLayer(diagram),
    x: point.x,
    y: point.y,
    size: 10,
    text: 'Label',
    ...(forId ? { for: forId } : {}),
  }
  return { ...diagram, lastId: ids.lastId, labels: [...diagram.labels, label] }
}

/** Adds a text label (shape 5) showing the name of element or link to object
 * targetId, For it, at point: size 10, start-anchored, bottom-aligned (the
 * default), Arial, white, on its own layer — the Properties panel's "Add
 * name label" button, which places it to its right. Returns diagram itself
 * when it has no name or already has a label For it. */
export const NAME_LABEL_SIZE = 10

/** The point and alignment of a new name label of element box (see placeNameLabel): one grid step to its right,
 * else to its left (right-aligned), else above its left edge, the first whose text, of estimated width textWidth,
 * stays inside a width-wide diagram. On the grid when snap. */
export function nameLabelPlacement(
  box: { x: number; y: number; width: number; height: number },
  textWidth: number,
  width: number,
  grid: number,
  snap: boolean,
): { point: Point; anchor: 'start' | 'end' } {
  const up = (v: number) => (snap ? Math.ceil(v / grid) * grid : v)
  const down = (v: number) => (snap ? Math.floor(v / grid) * grid : v)
  const round = (v: number) => (snap ? Math.round(v / grid) * grid : v)
  const y = round(box.y + box.height / 2)
  const right = snap ? up(box.x + box.width + grid / 2) : box.x + box.width + grid
  if (right + textWidth <= width) return { point: { x: right, y }, anchor: 'start' }
  const left = snap ? down(box.x - grid / 2) : box.x - grid
  if (left - textWidth >= 0) return { point: { x: left, y }, anchor: 'end' }
  return { point: { x: Math.max(0, round(box.x)), y: Math.max(NAME_LABEL_SIZE, down(box.y - grid)) }, anchor: 'start' }
}

export function placeNameLabel(
  diagram: Diagram,
  targetId: number,
  point: Point,
  anchor: 'start' | 'end' = 'start',
): Diagram {
  const target = labelTarget(diagram, targetId)
  if (!target?.name || diagram.labels.some(l => l.for === targetId)) return diagram
  const ids = new IdSequence(diagram)
  const label: Label = {
    id: ids.take(),
    for: target.id,
    layer: target.layer,
    x: point.x,
    y: point.y,
    size: NAME_LABEL_SIZE,
    anchor,
    font: 'Arial',
    color: 'white',
    text: target.name,
  }
  return { ...diagram, lastId: ids.lastId, labels: [...diagram.labels, label] }
}

/** The item a label's For may name: an element or a link to object; undefined for any other id. */
export function labelTarget(diagram: Diagram, id: number): DiagramElement | Connector | BarInstrument | undefined {
  return (
    diagram.elements.find(e => e.id === id) ??
    diagram.connectors.find(c => c.id === id && c.kind === 'LinkToObject') ??
    diagram.barInstruments.find(b => b.id === id)
  )
}

/** The full designation of function id in functions, e.g. "=E1=H03"; "" for an unknown id (slddoc
 * FunctionDesignation). */
export function functionDesignation(functions: readonly DiagramFunction[] | undefined, id: number | undefined): string {
  const byId = new Map((functions ?? []).map(f => [f.id, f]))
  const parts: string[] = []
  const seen = new Set<number>()
  for (let f = id ? byId.get(id) : undefined; f && !seen.has(f.id); f = f.parent ? byId.get(f.parent) : undefined) {
    seen.add(f.id)
    parts.unshift(functionSegment(f))
  }
  return parts.join('')
}

/** The own segment of function f's designation: "=" + code + zero-padded number (=E1). */
export function functionSegment(f: DiagramFunction): string {
  return `=${f.code}${String(f.number).padStart(Math.max(f.digits ?? 1, 1), '0')}`
}

/** What a designation label shows of name: all of it, or (short) its product part after the first "-" (QA1). */
export function designationText(name: string, format: DesignationFormat | undefined): string {
  const i = name.indexOf('-')
  return format === 'short' && i >= 0 ? name.slice(i + 1) : name
}

/** The diagram's designation layer, created on first use above every other layer: its id and the diagram. */
export function ensureDesignationLayer(diagram: Diagram, name: string): { diagram: Diagram; layer: number } {
  const current = diagram.editor?.designationLayer
  if (current && diagram.layers.some(l => l.id === current)) return { diagram, layer: current }
  const ids = new IdSequence(diagram)
  const z = Math.max(0, ...diagram.layers.map(l => l.z ?? 0)) + 1
  const layer: Layer = { id: ids.take(), name, z }
  return {
    diagram: {
      ...diagram,
      lastId: ids.lastId,
      layers: [...diagram.layers, layer],
      editor: { ...diagram.editor, designationLayer: layer.id },
    },
    layer: layer.id,
  }
}

/** Drops the functions no element and no other function belongs to, except those pinned by hand. */
function pruneFunctions(diagram: Diagram): Diagram {
  let functions = diagram.functions ?? []
  for (;;) {
    const used = new Set<number>()
    for (const e of diagram.elements) if (e.function && !isHelper(e)) used.add(e.function)
    for (const f of functions) if (f.parent) used.add(f.parent)
    const kept = functions.filter(f => used.has(f.id) || f.pinned)
    if (kept.length === functions.length) break
    functions = kept
  }
  const ids = new Set(functions.map(f => f.id))
  functions = functions.map(f => (f.pair && !ids.has(f.pair) ? { ...f, pair: undefined } : f))
  return functions === diagram.functions ? diagram : { ...diagram, functions }
}

/** Applies a designation plan (POST /api/designations) to its accepted rows (element ids): their names and units,
 * the functions they need (the plan's new ones, negative ids, get ids here), and their designation labels on the
 * designation layer (created as layerName when missing). An element's existing label For it gets the new text, and
 * moves to the designation layer when it showed the old name; one without a label gets one at labels' point for it.
 * Every designation label then shows format. Functions left without elements are dropped. */
export function applyDesignations(
  diagram: Diagram,
  plan: DesignationPlan,
  accepted: ReadonlySet<number>,
  labels: ReadonlyMap<number, Point>,
  layerName: string,
  format: DesignationFormat,
): Diagram {
  const rows = plan.rows.filter(r => accepted.has(r.element))
  const planned = new Map(plan.functions.map(f => [f.id, f]))
  const needed = new Set<number>()
  for (const r of rows) {
    for (let id: number | undefined = r.function; id && !needed.has(id); id = planned.get(id)?.parent) needed.add(id)
  }
  const ids = new IdSequence(diagram)
  const remap = new Map<number, number>()
  for (const f of plan.functions) if (f.id < 0 && needed.has(f.id)) remap.set(f.id, ids.take())
  const fresh = (id: number | undefined) => (id === undefined ? undefined : id < 0 ? remap.get(id) : id)
  const functions: DiagramFunction[] = plan.functions
    .filter(f => f.id >= 0 || remap.has(f.id))
    .map(f => ({ ...f, id: fresh(f.id)!, parent: fresh(f.parent), pair: fresh(f.pair) }))
  const byElement = new Map(rows.map(r => [r.element, r]))
  let d: Diagram = {
    ...diagram,
    lastId: ids.lastId,
    functions,
    elements: diagram.elements.map(e => {
      const r = byElement.get(e.id)
      return r ? { ...e, name: r.name, function: fresh(r.function) } : e
    }),
    editor: { ...diagram.editor, designationFormat: format },
  }
  const current = d.editor?.designationLayer
  if (rows.length === 0 && !(current && d.layers.some(l => l.id === current))) return pruneFunctions(d)
  const ensured = ensureDesignationLayer(d, layerName)
  d = ensured.diagram
  const layer = ensured.layer
  const labelled = new Set<number>()
  const elementById = new Map(d.elements.map(e => [e.id, e]))
  let labelList = d.labels.map(l => {
    if (l.for === undefined || labelled.has(l.for)) return l
    const r = byElement.get(l.for)
    const el = elementById.get(l.for)
    if (r) {
      labelled.add(l.for)
      const plain = l.text === (r.oldName ?? '') || l.layer === layer
      return { ...l, text: designationText(r.name, format), layer: plain ? layer : l.layer }
    }
    if (l.layer === layer && el?.function && el.name) {
      const text = designationText(el.name, format)
      return text === l.text ? l : { ...l, text }
    }
    return l
  })
  const seq = new IdSequence(d)
  for (const r of rows) {
    const at = labels.get(r.element)
    if (labelled.has(r.element) || !at) continue
    labelList = [
      ...labelList,
      {
        id: seq.take(),
        for: r.element,
        layer,
        x: at.x,
        y: at.y,
        size: NAME_LABEL_SIZE,
        anchor: 'start',
        font: 'Arial',
        color: 'white',
        text: designationText(r.name, format),
      },
    ]
  }
  return pruneFunctions({ ...d, lastId: seq.lastId, labels: labelList })
}

/** Moves element elementId to unit function (0: none, pinned: the user decided it belongs to no connection) and pins
 * the assignment; its name is left as it is. */
export function setElementFunction(diagram: Diagram, elementId: number, functionId: number): Diagram {
  return moveElementsToFunction(diagram, new Set([elementId]), functionId)
}

/** Renames every element designated under one of from's prefixes to the same name under to's, with its labels
 * showing the old name or its designation. */
function renameDesignations(diagram: Diagram, renames: [string, string][], only?: ReadonlySet<number>): Diagram {
  if (renames.length === 0) return diagram
  const format = diagram.editor?.designationFormat
  const renamed = new Map<number, [string, string]>()
  const elements = diagram.elements.map(e => {
    const name = e.name ?? ''
    if (only && !only.has(e.id)) return e
    for (const [from, to] of renames) {
      if (from !== to && (name.startsWith(from + '-') || name.startsWith(from + '='))) {
        const next = to + name.slice(from.length)
        renamed.set(e.id, [name, next])
        return { ...e, name: next }
      }
    }
    return e
  })
  if (renamed.size === 0) return diagram
  const labels = diagram.labels.map(l => {
    const r = l.for !== undefined ? renamed.get(l.for) : undefined
    if (!r) return l
    if (l.text === r[0]) return { ...l, text: r[1] }
    if (l.text === designationText(r[0], format)) return { ...l, text: designationText(r[1], format) }
    return l
  })
  return { ...diagram, elements, labels }
}

/** Edits function id (kind, code, number, digits, guessed — a changed kind confirms it; an edit of kind, code, number
 * or digits pins it, a change of guessed alone does not) and renames the elements
 * designated under it (only those in only, when given). */
export function updateFunction(
  diagram: Diagram,
  id: number,
  patch: Partial<DiagramFunction>,
  only?: ReadonlySet<number>,
): Diagram {
  const before = diagram.functions ?? []
  const byHand = ['kind', 'code', 'number', 'digits', 'name'].some(k => k in patch)
  const functions = before.map(f =>
    f.id === id
      ? {
          ...f,
          ...patch,
          ...(patch.kind && patch.kind !== f.kind ? { guessed: undefined } : {}),
          ...(byHand ? { pinned: true } : {}),
        }
      : f,
  )
  const renames: [string, string][] = []
  const children = (parent: number): number[] => functions.filter(f => f.parent === parent).map(f => f.id)
  const walk = (fid: number) => {
    renames.push([functionDesignation(before, fid), functionDesignation(functions, fid)])
    children(fid).forEach(walk)
  }
  walk(id)
  return renameDesignations({ ...diagram, functions }, renames, only)
}

/** Makes a new unit of kind (code, digits) for elementIds, in the voltage level of the first one's unit, numbered
 * after the highest unit of that code there; returns the diagram and the new unit's id. */
export function newFunctionFromElements(
  diagram: Diagram,
  elementIds: readonly number[],
  kind: DiagramFunction['kind'],
  code: string,
  digits: number,
): { diagram: Diagram; id: number } {
  const functions = diagram.functions ?? []
  const byId = new Map(functions.map(f => [f.id, f]))
  const first = diagram.elements.find(e => e.id === elementIds[0])
  let level = first?.function ? byId.get(first.function) : undefined
  while (level && level.kind !== 'voltageLevel' && level.parent) level = byId.get(level.parent)
  const parent = level?.kind === 'voltageLevel' ? level.id : undefined
  const number = 1 + Math.max(0, ...functions.filter(f => f.parent === parent && f.code === code).map(f => f.number))
  const ids = new IdSequence(diagram)
  const fn: DiagramFunction = { id: ids.take(), parent, kind, code, number, digits: digits || undefined, pinned: true }
  const set = new Set(elementIds)
  return {
    diagram: pruneFunctions({
      ...diagram,
      lastId: ids.lastId,
      functions: [...functions, fn],
      elements: diagram.elements.map(e => (set.has(e.id) ? { ...e, function: fn.id, pinned: true } : e)),
    }),
    id: fn.id,
  }
}

/** Translates a label's own anchor by (dx, dy). */
export function moveLabel(diagram: Diagram, id: number, dx: number, dy: number): Diagram {
  return {
    ...diagram,
    labels: diagram.labels.map(l => (l.id === id ? { ...l, x: l.x + dx, y: l.y + dy } : l)),
  }
}

/** Returns params with the value and/or unit of one imported parameter replaced; an emptied unit is dropped. */
export function updateSourceParam(
  params: SourceParams,
  setIndex: number,
  paramIndex: number,
  patch: { value?: string; unit?: string },
): SourceParams {
  return {
    ...params,
    sets: params.sets.map((set, i) =>
      i !== setIndex
        ? set
        : {
            ...set,
            params: set.params?.map((p, pi) => {
              if (pi !== paramIndex) return p
              const { unit: _unit, ...rest } = { ...p, ...patch }
              const unit = patch.unit ?? p.unit
              return unit ? { ...rest, unit } : rest
            }),
          },
    ),
  }
}

/** Returns params with the text of one imported text block replaced. */
export function updateSourceText(params: SourceParams, setIndex: number, textIndex: number, text: string): SourceParams {
  return {
    ...params,
    sets: params.sets.map((set, i) =>
      i !== setIndex ? set : { ...set, texts: set.texts?.map((x, xi) => (xi === textIndex ? { ...x, text } : x)) },
    ),
  }
}

/** Applies a partial edit (Text/Size/Anchor/Bold/For, from Properties) to a
 * label. */
export function updateLabel(diagram: Diagram, id: number, patch: Partial<Label>): Diagram {
  return {
    ...diagram,
    labels: diagram.labels.map(l => (l.id === id ? { ...l, ...patch } : l)),
  }
}

export function removeLabel(diagram: Diagram, id: number): Diagram {
  return { ...diagram, labels: diagram.labels.filter(l => l.id !== id) }
}

/** Places a new shape-134 SCADA readout at point, with a placeholder
 * default value and no unit — Properties fills in Name/Unit/Value
 * afterward, the same as any other freshly placed element. */
export function placeDigitalDevice(diagram: Diagram, point: Point): Diagram {
  const ids = new IdSequence(diagram)
  const id = ids.take()
  const digitalDevice: DigitalDevice = {
    id,
    layer: defaultLayer(diagram),
    x: point.x,
    y: point.y,
    size: 16,
    value: '0.00',
  }
  return {
    ...diagram,
    lastId: ids.lastId,
    digitalDevices: [...diagram.digitalDevices, digitalDevice],
  }
}

/** Translates a digital device's own anchor by (dx, dy). */
export function moveDigitalDevice(diagram: Diagram, id: number, dx: number, dy: number): Diagram {
  return {
    ...diagram,
    digitalDevices: diagram.digitalDevices.map(dd =>
      dd.id === id ? { ...dd, x: dd.x + dx, y: dd.y + dy } : dd,
    ),
  }
}

/** Applies a partial edit (Name/Value/Unit/Size/Anchor/Bold/Color/VAlign/Font,
 * from Properties) to a digital device. */
export function updateDigitalDevice(
  diagram: Diagram,
  id: number,
  patch: Partial<DigitalDevice>,
): Diagram {
  return {
    ...diagram,
    digitalDevices: diagram.digitalDevices.map(dd => (dd.id === id ? { ...dd, ...patch } : dd)),
  }
}

export function removeDigitalDevice(diagram: Diagram, id: number): Diagram {
  return { ...diagram, digitalDevices: diagram.digitalDevices.filter(dd => dd.id !== id) }
}

// The bar instrument's built-in defaults, for a server without config bar_instrument.
export const DEFAULT_BAR_INSTRUMENT: BarInstrumentConfig = {
  length: 80,
  thickness: 4,
  valueSize: 12,
  showValue: true,
  showScale: false,
  showZones: true,
  colors: { track: '#3a3f47', normal: 'lawngreen', warning: '#c9a800', alarm: 'red', bad: '#808080' },
}

/** A new bar instrument at point (its min end): range 0…100, value 50, no setpoints, the configured look. */
export function placeBarInstrument(
  diagram: Diagram,
  point: Point,
  cfg: BarInstrumentConfig = DEFAULT_BAR_INSTRUMENT,
  orient: 'h' | 'v' = 'h',
  length = cfg.length,
): Diagram {
  const ids = new IdSequence(diagram)
  const bar: BarInstrument = {
    id: ids.take(),
    layer: defaultLayer(diagram),
    x: point.x,
    y: point.y,
    ...(orient === 'v' ? { orient } : {}),
    length,
    thickness: cfg.thickness,
    min: 0,
    max: 100,
    value: 50,
    valueSize: cfg.valueSize,
    showValue: cfg.showValue,
    showScale: cfg.showScale,
    showZones: cfg.showZones,
  }
  return { ...diagram, lastId: ids.lastId, barInstruments: [...diagram.barInstruments, bar] }
}

export function updateBarInstrument(diagram: Diagram, id: number, patch: Partial<BarInstrument>): Diagram {
  return {
    ...diagram,
    barInstruments: diagram.barInstruments.map(b => (b.id === id ? { ...b, ...patch } : b)),
  }
}

/** Switches the bar instruments ids between horizontal and vertical, each about its min end. */
export function turnBarInstruments(diagram: Diagram, ids: number[]): Diagram {
  if (ids.length === 0) return diagram
  const set = new Set(ids)
  return {
    ...diagram,
    barInstruments: diagram.barInstruments.map(b => {
      if (!set.has(b.id)) return b
      const { orient: _, ...rest } = b
      return b.orient === 'v' ? rest : { ...rest, orient: 'v' as const }
    }),
  }
}

/** Removes bar instrument id and its name label. */
export function removeBarInstrument(diagram: Diagram, id: number): Diagram {
  return {
    ...diagram,
    barInstruments: diagram.barInstruments.filter(b => b.id !== id),
    labels: diagram.labels.some(l => l.for === id) ? diagram.labels.filter(l => l.for !== id) : diagram.labels,
  }
}

/** The max end of b's track (its resize handle): length to the right, or up for a vertical one. */
export function barInstrumentEnd(b: BarInstrument, defaultLength = DEFAULT_BAR_INSTRUMENT.length): Point {
  const length = b.length || defaultLength
  return b.orient === 'v' ? { x: b.x, y: b.y - length } : { x: b.x + length, y: b.y }
}

/** The box b's track covers in diagram units (its overflow marks and texts left out). */
export function barInstrumentBox(b: BarInstrument): { x: number; y: number; width: number; height: number } {
  const half = (b.thickness || DEFAULT_BAR_INSTRUMENT.thickness) / 2 + 3
  const end = barInstrumentEnd(b)
  return b.orient === 'v'
    ? { x: b.x - half, y: end.y, width: 2 * half, height: b.y - end.y }
    : { x: b.x, y: b.y - half, width: end.x - b.x, height: 2 * half }
}

/** The track length that puts b's max end at point, measured along its axis only: rounded to the grid (to whole
 * units without snapping), never less than two grid steps. */
export function barLengthAt(b: BarInstrument, point: Point, grid: number, snap: boolean): number {
  const along = b.orient === 'v' ? b.y - point.y : point.x - b.x
  const step = grid > 0 ? grid : 10
  const rounded = snap ? Math.round(along / step) * step : Math.round(along)
  return Math.max(rounded, 2 * step)
}

/** Placing by press-and-drag between two points: the orientation of the drag's main direction, the min end (the left
 * point, or the lower one for a vertical instrument) and the length along that direction (barLengthAt's rules). */
export function barFromDrag(
  a: Point,
  b: Point,
  grid: number,
  snap: boolean,
): { at: Point; orient: 'h' | 'v'; length: number } {
  const orient = Math.abs(b.y - a.y) > Math.abs(b.x - a.x) ? 'v' : 'h'
  const at = orient === 'v' ? (a.y >= b.y ? a : b) : a.x <= b.x ? a : b
  const along = orient === 'v' ? Math.abs(b.y - a.y) : Math.abs(b.x - a.x)
  const probe: BarInstrument = { id: 0, layer: 0, ...at, orient, min: 0, max: 1, value: 0 }
  const far = orient === 'v' ? { x: at.x, y: at.y - along } : { x: at.x + along, y: at.y }
  return { at, orient, length: barLengthAt(probe, far, grid, snap) }
}

export type BarField = 'min' | 'max' | 'origin' | 'lowAlarm' | 'lowWarning' | 'highWarning' | 'highAlarm' | 'deadband' | 'length' | 'thickness' | 'valueSize'

export type BarError = 'minMax' | 'outside' | 'order' | 'negative' | 'positive'

const BAR_SETPOINTS = ['lowAlarm', 'lowWarning', 'highWarning', 'highAlarm'] as const

/** What is wrong with b's values, by field (slddoc ValidateBarInstrument's rules): min < max; the set setpoints
 * ordered low alarm ≤ low warning ≤ high warning ≤ high alarm and, like origin, within min…max; deadband ≥ 0; length
 * and thickness > 0. A setpoint out of order is reported on itself. Empty when b is valid. */
export function barInstrumentErrors(b: BarInstrument): Partial<Record<BarField, BarError>> {
  const out: Partial<Record<BarField, BarError>> = {}
  if (!(b.min < b.max)) out.max = 'minMax'
  else
    for (const f of ['origin', ...BAR_SETPOINTS] as const) {
      const v = b[f]
      if (v !== undefined && (v < b.min || v > b.max)) out[f] = 'outside'
    }
  let prev: number | undefined
  for (const f of BAR_SETPOINTS) {
    const v = b[f]
    if (v === undefined) continue
    if (prev !== undefined && v < prev && !out[f]) out[f] = 'order'
    prev = v
  }
  if ((b.deadband ?? 0) < 0) out.deadband = 'negative'
  if (b.length !== undefined && b.length <= 0) out.length = 'positive'
  if (b.thickness !== undefined && b.thickness <= 0) out.thickness = 'positive'
  if (b.valueSize !== undefined && b.valueSize <= 0) out.valueSize = 'positive'
  return out
}

/** Removes a connector, and either of its own from/to Nodes that becomes
 * genuinely unreferenced as a result — not the from/to of any other
 * remaining connector, and not any element's Port either. A Node with no
 * *element* attached at all is still a normal, intentional thing (a route
 * started or ended in mid-air — see drawDanglingConnectorPath and its
 * *FromPoint sibling — is exactly this, deliberately), so this only prunes
 * one once literally nothing references it anymore; otherwise a diagram's
 * saved XML would accumulate a dead <node> entry every time a wire like
 * that got deleted. deleteConnectorSegment deliberately doesn't go through
 * this — it reuses this same connector's own from/to for whichever side
 * keeps the original endpoint, so pruning them here first would leave that
 * side pointing at a node that no longer exists. A label For it (a link to
 * object's name label) goes too. */
export function removeConnector(diagram: Diagram, id: number): Diagram {
  const removed = diagram.connectors.find(c => c.id === id)
  if (!removed) return diagram

  const remainingConnectors = diagram.connectors.filter(c => c.id !== id)
  const candidateNodes = new Set([removed.from, removed.to])

  const stillUsed = new Set<number>()
  for (const e of diagram.elements) {
    for (const p of e.ports ?? []) stillUsed.add(p.node)
  }
  for (const c of remainingConnectors) {
    stillUsed.add(c.from)
    stillUsed.add(c.to)
  }

  const orphaned = (nodeId: number) => candidateNodes.has(nodeId) && !stillUsed.has(nodeId)

  // A busbar Port the wire was the only thing on goes too (dropUnusedNodes).
  return dropUnusedNodes({
    ...diagram,
    connectors: remainingConnectors,
    nodes: diagram.nodes.filter(n => !orphaned(n.id)),
    labels: diagram.labels.filter(l => l.for !== id),
  })
}

/** Removes just one segment of a connector — points[segmentIndex] to
 * points[segmentIndex + 1] — splitting it into up to two independent
 * connectors rather than deleting the whole thing. The side before the cut
 * keeps the original `from` Node/Port (so whichever element it started at
 * stays connected) and gets a brand new Node at the cut, unreferenced by
 * any Port — dangling, same as a route ended in mid-air; the side after
 * the cut mirrors this, keeping the original `to` end and dangling at the
 * cut. Either side is dropped entirely when the cut leaves it with a
 * single, segment-less point (e.g. deleting the first or last segment of a
 * connector, or the only segment of a straight two-point one — in the
 * latter case both sides are dropped and this is equivalent to just
 * removing the whole connector). */
export function deleteConnectorSegment(diagram: Diagram, connectorId: number, segmentIndex: number): Diagram {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return diagram
  const points = connector.points
  if (segmentIndex < 0 || segmentIndex >= points.length - 1) return diagram

  const beforePoints = points.slice(0, segmentIndex + 1)
  const afterPoints = points.slice(segmentIndex + 1)

  // A plain filter here, not removeConnector itself: removeConnector also
  // prunes the removed connector's own now-unreferenced from/to nodes, but
  // this function is about to reuse connector.from/connector.to for
  // whichever side keeps the original endpoint — pruning them first would
  // leave that side pointing at a node that no longer exists.
  let result = { ...diagram, connectors: diagram.connectors.filter(c => c.id !== connectorId) }
  const ids = new IdSequence(result)
  const newConnectors: Connector[] = []
  const newNodes: DiagramNode[] = []

  if (beforePoints.length >= 2) {
    const end = beforePoints[beforePoints.length - 1]
    const endNode: DiagramNode = { id: ids.take(), x: end.x, y: end.y }
    newNodes.push(endNode)
    newConnectors.push({
      id: ids.take(),
      kind: connector.kind,
      voltage: connector.voltage,
      layer: connector.layer,
      dashed: connector.dashed,
      lineStyle: connector.lineStyle,
      from: connector.from,
      to: endNode.id,
      points: beforePoints,
    })
  }
  if (afterPoints.length >= 2) {
    const start = afterPoints[0]
    const startNode: DiagramNode = { id: ids.take(), x: start.x, y: start.y }
    newNodes.push(startNode)
    newConnectors.push({
      id: ids.take(),
      kind: connector.kind,
      voltage: connector.voltage,
      layer: connector.layer,
      dashed: connector.dashed,
      lineStyle: connector.lineStyle,
      from: startNode.id,
      to: connector.to,
      points: afterPoints,
    })
  }

  return {
    ...result,
    lastId: ids.lastId,
    nodes: [...result.nodes, ...newNodes],
    connectors: [...result.connectors, ...newConnectors],
  }
}

// --- Connector geometry editing (dragging/adding/removing a bend point) ---
//
// A connector's own two endpoints (points[0] and points[points.length-1])
// are fixed — they're what its `from`/`to` Nodes (and, through them, an
// element's Port) actually point at, so none of the functions below ever
// move one. Every interior point is free to move, be added, or be
// removed. See moveConnectorVertex's own doc comment for the
// orthogonality rule an interior drag follows.

/** Collapses a points array back down to its essential vertices: a
 * "straight-through" interior point (its neighbors on both sides share
 * either its X or its Y, i.e. the two segments meeting there are already
 * parallel/colinear) carries no bend of its own and is dropped, and so is
 * an exact duplicate of its neighbor (a zero-length segment). Endpoints
 * (index 0 and the last) are never dropped. Run after any edit that could
 * leave a redundant point behind — moving a vertex into its neighbor's
 * row/column, or removing one entirely. */
export function simplifyOrthogonalPath(points: Point[]): Point[] {
  if (points.length <= 2) return points
  const result: Point[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const prev = result[result.length - 1]
    const curr = points[i]
    const next = points[i + 1]
    if (prev.x === curr.x && curr.x === next.x) continue
    if (prev.y === curr.y && curr.y === next.y) continue
    if (prev.x === curr.x && prev.y === curr.y) continue
    result.push(curr)
  }
  const last = points[points.length - 1]
  const secondLast = result[result.length - 1]
  if (!(secondLast.x === last.x && secondLast.y === last.y)) result.push(last)
  return result
}

/** Drags one interior vertex (0 < vertexIndex < points.length - 1) of an
 * existing connector to point, keeping both segments that meet there
 * orthogonal — the "projection-lock" rule real schematic/PCB routers use:
 * each neighbor slides along whichever single axis keeps its own segment
 * to the dragged vertex parallel to what it always was (horizontal stays
 * horizontal, vertical stays vertical), so 90° is preserved without
 * touching anything further down the path. A neighbor that's itself a
 * fixed endpoint can't slide, so instead a new Z/U-shaped bend is inserted
 * between it and the dragged vertex — the wire still leaves that endpoint
 * in its original direction, then turns to reach the new position — one
 * new point on that side rather than moving the endpoint itself.
 * simplifyOrthogonalPath cleans up afterward, e.g. a drag that straightens
 * a bend back out, or lands exactly on top of a neighbor. */
export function moveConnectorVertex(diagram: Diagram, connectorId: number, vertexIndex: number, point: Point): Diagram {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return diagram
  const points = connector.points
  if (vertexIndex <= 0 || vertexIndex >= points.length - 1) return diagram

  const prev = points[vertexIndex - 1]
  const next = points[vertexIndex + 1]
  const old = points[vertexIndex]
  const prevIsFixed = vertexIndex - 1 === 0
  const nextIsFixed = vertexIndex + 1 === points.length - 1
  const prevWasHorizontal = prev.y === old.y
  const nextWasHorizontal = next.y === old.y

  const newPoints = [...points]

  if (prevIsFixed) {
    const bend = prevWasHorizontal ? { x: point.x, y: prev.y } : { x: prev.x, y: point.y }
    newPoints.splice(vertexIndex, 0, bend)
  } else {
    newPoints[vertexIndex - 1] = prevWasHorizontal ? { ...prev, y: point.y } : { ...prev, x: point.x }
  }

  const draggedIndex = prevIsFixed ? vertexIndex + 1 : vertexIndex
  newPoints[draggedIndex] = point

  if (nextIsFixed) {
    const bend = nextWasHorizontal ? { x: point.x, y: next.y } : { x: next.x, y: point.y }
    newPoints.splice(draggedIndex + 1, 0, bend)
  } else {
    newPoints[draggedIndex + 1] = nextWasHorizontal ? { ...next, y: point.y } : { ...next, x: point.x }
  }

  return {
    ...diagram,
    connectors: diagram.connectors.map(c => (c.id === connectorId ? { ...c, points: simplifyOrthogonalPath(newPoints) } : c)),
  }
}

/** True when a connector's own from/to Node (whichever end points at) is
 * genuinely dangling: not referenced by any Element's own Port, and not
 * shared with any other connector's own from/to (a real junction). Both
 * of those mean the endpoint is a real electrical connection, not a
 * free-floating point — Canvas only offers a drag handle for one where
 * this is true, and moveConnectorEndpoint itself re-checks it as a
 * defensive guard. */
export function isConnectorEndpointDangling(diagram: Diagram, connector: Connector, end: 'from' | 'to'): boolean {
  const nodeId = end === 'from' ? connector.from : connector.to
  for (const e of diagram.elements) {
    for (const p of e.ports ?? []) if (p.node === nodeId) return false
  }
  for (const c of diagram.connectors) {
    if (c.id === connector.id) continue
    if (c.from === nodeId || c.to === nodeId) return false
  }
  return true
}

/** How far from its terminal a port Node may lie for misplacedPortNodes to offer moving it: a source drawing's own
 * lead length differs by up to 10; anything farther is taken as drawn on purpose. */
export const MISPLACED_PORT_REACH = 20

/** One device port whose Node lies off its terminal (misplacedPortNodes). */
export interface MisplacedPort {
  nodeId: number
  elementId: number
  port: string
  terminal: Point
  distance: number
}

/** Every device port whose Node lies off its terminal, within MISPLACED_PORT_REACH, where the Node belongs to that one
 * port only (never a busbar-wide Node shared by several devices) and every wire on it is buswork. An import leaves
 * these where the source drawing's leads differ from the editor's symbols; snapPortNodesToTerminals fixes them. */
export function misplacedPortNodes(diagram: Diagram, symbols: ElementSymbol[]): MisplacedPort[] {
  const owners = new Map<number, number>()
  for (const el of diagram.elements) for (const p of el.ports ?? []) owners.set(p.node, (owners.get(p.node) ?? 0) + 1)
  const wireKinds = new Map<number, ConnectorKind[]>()
  for (const c of diagram.connectors) {
    for (const n of [c.from, c.to]) wireKinds.set(n, [...(wireKinds.get(n) ?? []), c.kind])
  }
  const nodes = new Map(diagram.nodes.map(n => [n.id, n]))
  const out: MisplacedPort[] = []
  for (const el of diagram.elements) {
    const terminals = el.ports && fixedTerminals(el, symbols)
    if (!terminals) continue
    el.ports!.forEach((port, i) => {
      const node = nodes.get(port.node)
      const terminal = terminals[i]
      const kinds = wireKinds.get(port.node) ?? []
      if (!node || !terminal || owners.get(port.node) !== 1 || samePoint(node, terminal)) return
      if (kinds.length === 0 || kinds.some(k => k !== 'BusWork')) return
      const distance = Math.hypot(node.x - terminal.x, node.y - terminal.y)
      if (distance <= MISPLACED_PORT_REACH) out.push({ nodeId: port.node, elementId: el.id, port: port.name, terminal, distance })
    })
  }
  return out
}

/** Moves each listed port Node onto its terminal, the buswork ends on it following (moveNodeBy); the devices stay put. */
export function snapPortNodesToTerminals(diagram: Diagram, ports: MisplacedPort[]): Diagram {
  let d = diagram
  for (const p of ports) {
    const node = d.nodes.find(n => n.id === p.nodeId)
    if (node) d = moveNodeBy(d, p.nodeId, { x: p.terminal.x - node.x, y: p.terminal.y - node.y })
  }
  return d
}

/** True when a connector's end is on the port Node of exactly one device and that Node lies away from the port's
 * terminal (an import placed it at the source drawing's own lead tip). Such an end may be dragged:
 * moveConnectorEndpoint then moves the Node, and every wire end on it, keeping the connection. */
export function isConnectorEndpointMisplaced(
  diagram: Diagram,
  connector: Connector,
  end: 'from' | 'to',
  symbols: ElementSymbol[],
): boolean {
  const nodeId = end === 'from' ? connector.from : connector.to
  const node = diagram.nodes.find(n => n.id === nodeId)
  const owners = diagram.elements.filter(e => (e.ports ?? []).some(p => p.node === nodeId))
  if (!node || owners.length !== 1) return false
  const el = owners[0]
  const terminal = fixedTerminals(el, symbols)?.[el.ports!.findIndex(p => p.node === nodeId)]
  return !!terminal && !samePoint(node, terminal)
}

/** The busbar a connector's end taps: the end's Node is a port of exactly one BusBarSection (and of nothing else but
 * junction dots) and lies on its line. null otherwise (a device's terminal, a junction of wires only, a dangling end). Such an end may be dragged
 * along the busbar: moveConnectorEndpoint then slides the Node, and every wire end on it, along the line. */
export function connectorEndBusbar(diagram: Diagram, connector: Connector, end: 'from' | 'to'): DiagramElement | null {
  const nodeId = end === 'from' ? connector.from : connector.to
  const node = diagram.nodes.find(n => n.id === nodeId)
  const owners = diagram.elements.filter(e => (e.ports ?? []).some(p => p.node === nodeId))
  const buses = owners.filter(e => e.class === 'BusBarSection')
  if (!node || buses.length !== 1 || owners.some(e => e !== buses[0] && e.class !== 'JunctionPoint')) return null
  const bus = buses[0]
  const pts = bus.points
  if (bus.class !== 'BusBarSection' || !pts || pts.length < 2) return null
  return pts.some((a, i) => i + 1 < pts.length && isOnSegment(node, a, pts[i + 1])) ? bus : null
}

/** Drags one of a connector's two true endpoints (points[0] for 'from',
 * points[length - 1] for 'to') to point — but only when
 * isConnectorEndpointDangling says that end is genuinely free; moving an
 * attached or shared one would silently tear it away from what it's
 * actually wired to, so this is a no-op otherwise (Canvas only offers a
 * handle for a dangling one in the first place — this check is a
 * defensive backstop, not the primary gate). An end isConnectorEndpointMisplaced
 * says is off its device's terminal moves its whole Node instead (moveNodeBy),
 * every wire end on it following, so it stays connected. Keeps the touching segment
 * orthogonal via the same projection-lock rule moveConnectorVertex uses
 * for an interior vertex, just with a single neighbor instead of two:
 * that neighbor slides along whichever axis preserves its own segment's
 * orientation when it's itself free to move, or gets a new bend inserted
 * next to it instead when it's the connector's other true endpoint (a
 * straight two-point wire) and can't. The corresponding Node is moved to
 * match, same as every other connector-endpoint edit in this file. An end tapping a busbar (connectorEndBusbar)
 * slides along the busbar to the point nearest point instead, its Node and every wire end on it following; it
 * never lands on another Node. */
export function moveConnectorEndpoint(
  diagram: Diagram,
  connectorId: number,
  end: 'from' | 'to',
  point: Point,
  symbols: ElementSymbol[] = [],
): Diagram {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return diagram
  if (!isConnectorEndpointDangling(diagram, connector, end)) {
    const bus = connectorEndBusbar(diagram, connector, end)
    if (bus) {
      const nodeId = end === 'from' ? connector.from : connector.to
      const node = diagram.nodes.find(n => n.id === nodeId)!
      const target = nearestSegmentOnPolyline(bus.points!, point).point
      if (diagram.nodes.some(n => n.id !== nodeId && samePoint(n, target))) return diagram
      const v = { x: target.x - node.x, y: target.y - node.y }
      const moved = moveNodeBy(diagram, nodeId, v)
      // The junction dots on the Node move with it.
      return {
        ...moved,
        elements: moved.elements.map(e =>
          e.class === 'JunctionPoint' && (e.ports ?? []).some(p => p.node === nodeId) ? { ...e, x: e.x + v.x, y: e.y + v.y } : e,
        ),
      }
    }
    if (!isConnectorEndpointMisplaced(diagram, connector, end, symbols)) return diagram
    const node = diagram.nodes.find(n => n.id === (end === 'from' ? connector.from : connector.to))!
    return moveNodeBy(diagram, node.id, { x: point.x - node.x, y: point.y - node.y })
  }

  const points = connector.points
  const lastIndex = points.length - 1
  const endIndex = end === 'from' ? 0 : lastIndex
  const neighborIndex = end === 'from' ? 1 : lastIndex - 1
  const neighbor = points[neighborIndex]
  const old = points[endIndex]
  const neighborIsFixed = neighborIndex === 0 || neighborIndex === lastIndex
  const wasHorizontal = neighbor.y === old.y

  const newPoints = [...points]
  newPoints[endIndex] = point

  if (neighborIsFixed) {
    const bend = wasHorizontal ? { x: point.x, y: neighbor.y } : { x: neighbor.x, y: point.y }
    newPoints.splice(end === 'from' ? 1 : lastIndex, 0, bend)
  } else {
    newPoints[neighborIndex] = wasHorizontal ? { ...neighbor, y: point.y } : { ...neighbor, x: point.x }
  }

  const nodeId = end === 'from' ? connector.from : connector.to
  const moved: Diagram = {
    ...diagram,
    connectors: diagram.connectors.map(c =>
      c.id === connectorId ? { ...c, points: simplifyOrthogonalPath(newPoints) } : c,
    ),
    nodes: diagram.nodes.map(n => (n.id === nodeId ? { ...n, x: point.x, y: point.y } : n)),
  }
  // A wire end dropped exactly on another Node (a device terminal's, or
  // another wire's end) joins it, keeping that Node; one dropped on another
  // wire's line taps it there (tapWireAt); one dropped on a busbar connects
  // to it. Never onto this wire's own other end.
  const otherEnd = end === 'from' ? connector.to : connector.from
  const onto = diagram.nodes.find(n => n.id !== nodeId && n.id !== otherEnd && samePoint(n, point))
  if (onto) {
    return voltagesJoin(onto.id, nodeVoltages(moved, nodeId), nodeVoltages(moved, onto.id))
      ? mergeNode(moved, nodeId, onto.id)
      : moved
  }
  const tapped = tapWireAt(moved, nodeId, connectorId)
  if (tapped !== moved) return tapped
  return joinNodesToBusbars(moved, new Set([nodeId]))
}

/** Splits the first wire (other than exceptId, not an overhead line, which
 * is never tapped mid-span, and not one ending on a Node in avoid) whose line
 * passes through Node nodeId's point, away from its ends, into two wires
 * meeting on that Node: a T junction. The first piece keeps the wire's id,
 * the second gets a fresh one. Returns diagram itself when no wire passes
 * there. */
function tapWireAt(diagram: Diagram, nodeId: number, exceptId: number, avoid?: Set<number>): Diagram {
  const node = diagram.nodes.find(n => n.id === nodeId)
  if (!node) return diagram
  for (const c of diagram.connectors) {
    if (c.id === exceptId || c.kind === 'OverheadLine' || c.points.length < 2 || c.from === nodeId || c.to === nodeId) continue
    if (avoid?.has(c.from) || avoid?.has(c.to)) continue
    const pts = c.points
    if (samePoint(pts[0], node) || samePoint(pts[pts.length - 1], node)) continue
    const k = pts.findIndex((a, i) => i < pts.length - 1 && isOnSegment(node, a, pts[i + 1]))
    if (k < 0) continue
    if (!voltagesJoin(nodeId, nodeVoltages(diagram, nodeId), [c.voltage])) continue
    return splitWireAt(diagram, c, k, { x: node.x, y: node.y }, nodeId)
  }
  return diagram
}

/** Splits wire c at point at, on its segment k, into two wires meeting on Node nodeId. The first piece keeps
 * c's id and electrical parameters, the second gets a fresh id and none. */
export function splitWireAt(diagram: Diagram, c: Connector, k: number, at: Point, nodeId: number): Diagram {
  const ids = new IdSequence(diagram)
  const secondId = ids.take()
  return {
    ...diagram,
    lastId: ids.lastId,
    connectors: [
      ...diagram.connectors.map(x =>
        x.id === c.id
          ? { ...c, to: nodeId, toMrid: undefined, points: simplifyOrthogonalPath([...c.points.slice(0, k + 1), at]) }
          : x,
      ),
      {
        ...c,
        id: secondId,
        name: defaultConnectorName(c.kind, secondId) ?? c.name,
        from: nodeId,
        points: simplifyOrthogonalPath([at, ...c.points.slice(k + 1)]),
        electrical: undefined,
        sourceParams: undefined,
        mrid: undefined,
        fromMrid: undefined,
      },
    ],
  }
}

/** The two BusWork wires meeting at nodeId when they can be merged into one: exactly two wire ends use the node, both
 * BusWork of the same voltage class, two different wires, and no element port uses it. Otherwise null. */
export function mergeableBusworkAt(diagram: Diagram, nodeId: number): [Connector, Connector] | null {
  if (diagram.elements.some(el => (el.ports ?? []).some(p => p.node === nodeId))) return null
  const ends = diagram.connectors.flatMap(c => [c.from, c.to].filter(n => n === nodeId).map(() => c))
  if (ends.length !== 2) return null
  const [a, b] = ends
  if (a.id === b.id || a.kind !== 'BusWork' || b.kind !== 'BusWork' || (a.voltage ?? 0) !== (b.voltage ?? 0))
    return null
  return a.id < b.id ? [a, b] : [b, a]
}

/** Merges the two BusWork wires meeting at nodeId (see mergeableBusworkAt) into the one with the lower id
 * (mergeBusworkChain). Returns the diagram unchanged when the node can't be merged. */
export function mergeBuswork(diagram: Diagram, nodeId: number): Diagram {
  const pair = mergeableBusworkAt(diagram, nodeId)
  return pair ? mergeBusworkChain(diagram, new Set(pair.map(c => c.id)), pair[0].id) : diagram
}

/** Why the wires of busworkChain can't be merged: not all BusWork, different voltage classes, not one open chain
 * joined end to end (fewer than two wires, a branch, a loop, or apart), or something else on a joint. */
export type BusworkChainError = 'kind' | 'voltage' | 'chain' | 'joint'

const reversedConnector = (c: Connector): Connector => ({
  ...c,
  from: c.to,
  to: c.from,
  fromMrid: c.toMrid,
  toMrid: c.fromMrid,
  points: [...c.points].reverse(),
})

/** Wires connectorIds in order along their chain, each turned to run along it, when they can be merged into one
 * wire: at least two BusWork wires of one voltage class joined end to end into one open chain, every joint used by
 * exactly two of them and by nothing else (no other wire end, no element Port). Otherwise the reason. */
export function busworkChain(
  diagram: Diagram,
  connectorIds: Set<number>,
): { wires: Connector[] } | { error: BusworkChainError } {
  const wires = diagram.connectors.filter(c => connectorIds.has(c.id))
  if (wires.length < 2) return { error: 'chain' }
  if (wires.some(c => c.kind !== 'BusWork')) return { error: 'kind' }
  if (new Set(wires.map(c => c.voltage ?? 0)).size > 1) return { error: 'voltage' }
  const ends = new Map<number, Connector[]>()
  for (const c of wires) {
    if (c.from === c.to) return { error: 'chain' }
    for (const n of [c.from, c.to]) ends.set(n, [...(ends.get(n) ?? []), c])
  }
  const tips = [...ends].filter(([, cs]) => cs.length === 1).map(([n]) => n)
  if (tips.length !== 2 || [...ends.values()].some(cs => cs.length > 2)) return { error: 'chain' }
  const joints = new Set([...ends].filter(([, cs]) => cs.length === 2).map(([n]) => n))
  if (
    diagram.elements.some(e => (e.ports ?? []).some(p => joints.has(p.node))) ||
    diagram.connectors.some(c => !connectorIds.has(c.id) && (joints.has(c.from) || joints.has(c.to)))
  )
    return { error: 'joint' }
  const chain: Connector[] = []
  let node = tips[0]
  let prev: Connector | undefined
  for (;;) {
    const next = ends.get(node)!.find(c => c !== prev)
    if (!next) break
    const along = next.from === node ? next : reversedConnector(next)
    chain.push(along)
    prev = next
    node = along.to
  }
  return chain.length === wires.length ? { wires: chain } : { error: 'chain' }
}

/** Merges wires connectorIds (see busworkChain) into wire keepId, which keeps its own id and attributes, runs through
 * the others' points in its own direction and connects their two outer ends; the others and the joint nodes are
 * removed. Returns the diagram unchanged when they can't be merged or keepId isn't one of them. */
export function mergeBusworkChain(diagram: Diagram, connectorIds: Set<number>, keepId: number): Diagram {
  const found = busworkChain(diagram, connectorIds)
  if (!('wires' in found)) return diagram
  let chain = found.wires
  const keep = diagram.connectors.find(c => c.id === keepId)
  const along = chain.find(c => c.id === keepId)
  if (!keep || !along) return diagram
  if (along.from !== keep.from) chain = [...chain].reverse().map(reversedConnector)
  const first = chain[0]
  const last = chain[chain.length - 1]
  const merged: Connector = {
    ...keep,
    from: first.from,
    fromMrid: first.fromMrid,
    to: last.to,
    toMrid: last.toMrid,
    points: simplifyOrthogonalPath(chain.flatMap((c, i) => (i === 0 ? c.points : c.points.slice(1)))),
  }
  const joints = new Set(chain.slice(1).map(c => c.from))
  return {
    ...diagram,
    nodes: diagram.nodes.filter(n => !joints.has(n.id)),
    connectors: diagram.connectors.flatMap(c => (c.id === keepId ? [merged] : connectorIds.has(c.id) ? [] : [c])),
  }
}

/** Reverses wire connectorId's direction: from and to swap and its points run the other way, so an Object link's
 * arrowhead (always at the to end) moves to the other end. The geometry and connections are unchanged. */
export function reverseConnector(diagram: Diagram, connectorId: number): Diagram {
  return {
    ...diagram,
    connectors: diagram.connectors.map(c =>
      c.id === connectorId ? { ...c, from: c.to, to: c.from, points: [...c.points].reverse() } : c,
    ),
  }
}

/** Inserts a new vertex at point between an existing connector's
 * points[segmentIndex] and points[segmentIndex + 1] — the raw building
 * block behind both "double-click a segment to add a bend" (used as-is,
 * the point typically lying right on that segment already) and "drag a
 * segment's midpoint to reshape it" (the caller follows up with
 * moveConnectorVertex on the same index once the drag actually moves
 * anywhere, which is what turns this into a real bend). Deliberately
 * doesn't simplify — the point just added is often momentarily colinear
 * with its new neighbors, and collapsing it right back out would defeat
 * the insert. */
export function insertConnectorVertex(diagram: Diagram, connectorId: number, segmentIndex: number, point: Point): Diagram {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return diagram
  if (segmentIndex < 0 || segmentIndex >= connector.points.length - 1) return diagram
  const points = [...connector.points]
  points.splice(segmentIndex + 1, 0, point)
  return { ...diagram, connectors: diagram.connectors.map(c => (c.id === connectorId ? { ...c, points } : c)) }
}

/** Removes one interior vertex (0 < vertexIndex < points.length - 1)
 * outright — e.g. a specific bend point the user selected, then pressed
 * Delete on — collapsing its two adjacent segments into one and cleaning
 * up any resulting redundant point with simplifyOrthogonalPath. */
export function removeConnectorVertex(diagram: Diagram, connectorId: number, vertexIndex: number): Diagram {
  const connector = diagram.connectors.find(c => c.id === connectorId)
  if (!connector) return diagram
  if (vertexIndex <= 0 || vertexIndex >= connector.points.length - 1) return diagram
  const points = connector.points.filter((_, i) => i !== vertexIndex)
  return {
    ...diagram,
    connectors: diagram.connectors.map(c => (c.id === connectorId ? { ...c, points: simplifyOrthogonalPath(points) } : c)),
  }
}

/** Adds a new voltage class to the diagram (e.g. from one of the server's
 * default voltage-color presets, or a fully custom name/color) — this is
 * the only way a diagram ever gets one to assign to an element/connector;
 * a freshly created diagram starts with none. */
export function addVoltageClass(diagram: Diagram, name: string, color: string): Diagram {
  const ids = new IdSequence(diagram)
  const voltageClass: VoltageClass = { id: ids.take(), name, color }
  return { ...diagram, lastId: ids.lastId, voltageClasses: [...diagram.voltageClasses, voltageClass] }
}

export function updateVoltageClass(diagram: Diagram, id: number, patch: Partial<VoltageClass>): Diagram {
  return {
    ...diagram,
    voltageClasses: diagram.voltageClasses.map(vc => (vc.id === id ? { ...vc, ...patch } : vc)),
  }
}

/** The colors switching devices are filled with per state of legend (config.stateColors): the diagram's own, else
 * the legend's. */
export function stateColors(diagram: Diagram, legend: StateColor[]): StateColor[] {
  return legend.map(sc => ({ ...sc, color: diagram.stateColors?.find(c => c.state === sc.state)?.color ?? sc.color }))
}

/** Sets the diagram's fill color for state, starting from legend when the diagram has no colors of its own. */
export function setStateColor(diagram: Diagram, legend: StateColor[], state: number, color: string): Diagram {
  const current = diagram.stateColors?.length ? diagram.stateColors : legend.map(sc => ({ state: sc.state, color: sc.color }))
  const next = current.some(c => c.state === state)
    ? current.map(c => (c.state === state ? { ...c, color } : c))
    : [...current, { state, color }]
  return { ...diagram, stateColors: next }
}

/** Removes a voltage class. Any element/connector still referencing it by
 * id keeps that (now-dangling) reference rather than being cleared —
 * slddoc.Render already falls back to a neutral gray for a
 * voltage id it can't resolve, so this doesn't break rendering, just
 * leaves it unassigned in effect until reassigned to something real. */
export function removeVoltageClass(diagram: Diagram, id: number): Diagram {
  return { ...diagram, voltageClasses: diagram.voltageClasses.filter(vc => vc.id !== id) }
}

// BASE_LAYER mirrors slddoc's BaseLayer: the always-present layer
// every object falls back to, which can't be deleted.
export const BASE_LAYER = 0

/** Adds a new, empty visibility layer, its id taken from the diagram's own
 * shared IdSequence. */
export function addLayer(diagram: Diagram, name: string): Diagram {
  const ids = new IdSequence(diagram)
  const layer: Layer = { id: ids.take(), name }
  return { ...diagram, lastId: ids.lastId, layers: [...diagram.layers, layer] }
}

export function updateLayer(diagram: Diagram, id: number, patch: Partial<Layer>): Diagram {
  return { ...diagram, layers: diagram.layers.map(l => (l.id === id ? { ...l, ...patch } : l)) }
}

/** Removes a layer (never BASE_LAYER), moving every element/connector/
 * label/digital device still on it back to BASE_LAYER, so nothing is left
 * referencing a layer that no longer exists — unlike removeVoltageClass,
 * which leaves its references dangling, since every object must always
 * carry exactly one resolvable layer. */
/** Moves the given items (a selection: id → kind) onto layer. */
export function setItemsLayer(diagram: Diagram, items: ReadonlyMap<number, string>, layer: number): Diagram {
  const move = <T extends { id: number; layer: number }>(list: T[], kind: string): T[] =>
    list.some(x => items.get(x.id) === kind && x.layer !== layer)
      ? list.map(x => (items.get(x.id) === kind && x.layer !== layer ? { ...x, layer } : x))
      : list
  return {
    ...diagram,
    elements: move(diagram.elements, 'element'),
    connectors: move(diagram.connectors, 'connector'),
    labels: move(diagram.labels, 'label'),
    digitalDevices: move(diagram.digitalDevices, 'digitaldevice'),
    barInstruments: move(diagram.barInstruments, 'barinstrument'),
  }
}

export function removeLayer(diagram: Diagram, id: number): Diagram {
  if (id === BASE_LAYER) return diagram
  const move = <T extends { layer: number }>(items: T[]): T[] =>
    items.some(x => x.layer === id) ? items.map(x => (x.layer === id ? { ...x, layer: BASE_LAYER } : x)) : items
  const editor = diagram.editor?.activeLayer === id ? { ...diagram.editor, activeLayer: undefined } : diagram.editor
  return {
    ...diagram,
    editor,
    layers: diagram.layers.filter(l => l.id !== id),
    elements: move(diagram.elements),
    connectors: move(diagram.connectors),
    labels: move(diagram.labels),
    digitalDevices: move(diagram.digitalDevices),
    barInstruments: move(diagram.barInstruments),
  }
}

// layerUsage counts, per Layer id, how many elements/connectors/labels/
// digital devices sit on it — an inspection helper like voltageUsage.
export function layerUsage(diagram: Diagram): Map<number, number> {
  const counts = new Map<number, number>()
  const add = (layer: number) => counts.set(layer, (counts.get(layer) ?? 0) + 1)
  for (const x of diagram.elements) add(x.layer)
  for (const x of diagram.connectors) add(x.layer)
  for (const x of diagram.labels) add(x.layer)
  for (const x of diagram.digitalDevices) add(x.layer)
  for (const x of diagram.barInstruments) add(x.layer)
  return counts
}

// ---------------------------------------------------------------------------
// Fixed ports and node topology.
//
// An element whose shape declares terminals (symbolTerminals — base.xml's
// <terminals>, or a PowerTransformer's per-winding legs) always has exactly
// that many Ports, named "1".."N" in terminal order, each on its own Node at
// the terminal's real position — the same model slddoc's Extract produces
// for an imported diagram. Wiring never adds a Port to one: a wire end on a
// terminal uses that terminal's Node, so several wires on one terminal share
// it. A BusBarSection is the exception — it has no discrete terminals, and a
// tap anywhere along it still adds a Port of its own. An element whose shape
// isn't in the loaded catalog is never touched.
// ---------------------------------------------------------------------------

const TOPOLOGY_EPSILON = 1e-6
// How far an existing Port's Node may sit from a terminal and still count as
// that terminal's (absorbs rotation rounding in older diagrams).
const PORT_MATCH_TOLERANCE = 0.5

function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < TOPOLOGY_EPSILON && Math.abs(a.y - b.y) < TOPOLOGY_EPSILON
}

function roundPoint(p: Point): Point {
  return { x: Math.round(p.x * 1e6) / 1e6, y: Math.round(p.y * 1e6) / 1e6 }
}

function isOnSegment(p: Point, a: Point, b: Point): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 === 0) return samePoint(p, a)
  const cross = (p.x - a.x) * dy - (p.y - a.y) * dx
  if (Math.abs(cross) > TOPOLOGY_EPSILON * Math.sqrt(len2)) return false
  const dot = (p.x - a.x) * dx + (p.y - a.y) * dy
  return dot >= -TOPOLOGY_EPSILON && dot <= len2 + TOPOLOGY_EPSILON
}

// ---------------------------------------------------------------------------
// Joining different voltage classes
// ---------------------------------------------------------------------------

/** A connection point where an edit would join different voltage classes (key tells them apart). */
export interface VoltageMismatch {
  key: number
  voltages: number[]
}

// Set only while withVoltagePolicy runs: whether a join of different voltage classes is skipped, and every one met.
let voltagePolicy: { skip: boolean; found: Map<number, Set<number>> } | null = null

/** Runs edit (synchronously) with every new connection checked for voltage classes: a join of two different ones
 * (a class unset on either side always matches) is made only when skip is false, and is reported either way. Outside
 * it, joins are never checked. */
export function withVoltagePolicy<T>(skip: boolean, edit: () => T): { result: T; mismatches: VoltageMismatch[] } {
  const outer = voltagePolicy
  voltagePolicy = { skip, found: new Map() }
  try {
    const result = edit()
    const mismatches = [...voltagePolicy.found].map(([key, v]) => ({ key, voltages: [...v] }))
    return { result, mismatches }
  } finally {
    voltagePolicy = outer
  }
}

/** Whether a new connection at Node key (or a route end, keyed by the negated id of what it lands on) between
 * things of voltage classes a and b may be made (see withVoltagePolicy). */
function voltagesJoin(key: number, a: Iterable<number | undefined>, b: Iterable<number | undefined>): boolean {
  if (!voltagePolicy) return true
  const all = new Set([...a, ...b].filter((v): v is number => !!v))
  if (all.size <= 1) return true
  const seen = voltagePolicy.found.get(key) ?? new Set<number>()
  for (const v of all) seen.add(v)
  voltagePolicy.found.set(key, seen)
  return !voltagePolicy.skip
}

/** The voltage classes of everything attached to Node nodeId: element Ports (terminalVoltage) and wire ends. */
function nodeVoltages(diagram: Diagram, nodeId: number): (number | undefined)[] {
  const out: (number | undefined)[] = []
  for (const e of diagram.elements) if ((e.ports ?? []).some(p => p.node === nodeId)) out.push(terminalVoltage(e, nodeId))
  for (const c of diagram.connectors) if (c.from === nodeId || c.to === nodeId) out.push(c.voltage)
  return out
}

/** The terminal positions an element's fixed Ports must sit on, or null
 * when its Ports aren't fixed (a BusBarSection, a shape with no terminals,
 * or one missing from the catalog). */
function fixedTerminals(el: DiagramElement, symbols: ElementSymbol[]): Point[] | null {
  if (el.class === 'BusBarSection') return null
  const terminals = symbolTerminals(el, symbols)
  return terminals && terminals.length > 0 ? terminals.map(roundPoint) : null
}

/** Replaces every reference to Node drop with keep (Ports, connector ends)
 * and removes drop. */
function mergeNode(diagram: Diagram, drop: number, keep: number): Diagram {
  if (drop === keep) return diagram
  return {
    ...diagram,
    nodes: diagram.nodes.filter(n => n.id !== drop),
    elements: diagram.elements.map(e =>
      (e.ports ?? []).some(p => p.node === drop)
        ? { ...e, ports: e.ports!.map(p => (p.node === drop ? { ...p, node: keep } : p)) }
        : e,
    ),
    connectors: diagram.connectors.map(c =>
      c.from === drop || c.to === drop
        ? { ...c, from: c.from === drop ? keep : c.from, to: c.to === drop ? keep : c.to }
        : c,
    ),
  }
}

/** Removes every zero-length connector (fewer than two points, or all of
 * them the same point) and joins its two end Nodes into one, keeping
 * whichever an element's Port references — such a wire means its two ends
 * were meant to be one connection (e.g. a terminal dragged onto a wire's
 * far end), and a one-point wire has no segment for hit-testing to work
 * with. Returns diagram itself when there's none. */
export function removeDegenerateConnectors(diagram: Diagram): Diagram {
  const degenerate = diagram.connectors.filter(
    c => c.points.length < 2 || c.points.every(p => samePoint(p, c.points[0])),
  )
  if (degenerate.length === 0) return diagram
  let d: Diagram = { ...diagram, connectors: diagram.connectors.filter(c => !degenerate.includes(c)) }
  for (const c of degenerate) {
    const portNodes = new Set(d.elements.flatMap(e => (e.ports ?? []).map(p => p.node)))
    const keep = portNodes.has(c.from) || !portNodes.has(c.to) ? c.from : c.to
    d = mergeNode(d, keep === c.from ? c.to : c.from, keep)
  }
  const used = new Set([
    ...d.elements.flatMap(e => (e.ports ?? []).map(p => p.node)),
    ...d.connectors.flatMap(c => [c.from, c.to]),
  ])
  return { ...d, nodes: d.nodes.filter(n => used.has(n.id)) }
}

/** Joins every device terminal lying on a wire of after that is new or has a changed path since before (not at one
 * of its ends) to that wire, as joinPortNodes does for a moved device, but only with those wires. Busbars are left
 * out (joinBusbar joins what lies on them). Returns after itself when nothing joins. */
export function joinTerminalsOnChangedWires(before: Diagram, after: Diagram): Diagram {
  const prev = new Map(before.connectors.map(c => [c.id, c.points]))
  const samePath = (a: Point[], b: Point[]) => a === b || (a.length === b.length && a.every((p, i) => samePoint(p, b[i])))
  const changed = after.connectors.filter(c => {
    const old = prev.get(c.id)
    return c.kind !== 'OverheadLine' && c.points.length >= 2 && (!old || !samePath(old, c.points))
  })
  if (changed.length === 0) return after
  const nodes = new Map(after.nodes.map(n => [n.id, n]))
  const lies = (n: DiagramNode, c: Connector) =>
    n.id !== c.from &&
    n.id !== c.to &&
    !samePoint(n, c.points[0]) &&
    !samePoint(n, c.points[c.points.length - 1]) &&
    c.points.some((a, i) => i < c.points.length - 1 && isOnSegment(n, a, c.points[i + 1]))
  const devices = after.elements.filter(
    el =>
      el.class !== 'BusBarSection' &&
      (el.ports ?? []).some(p => {
        const n = nodes.get(p.node)
        return !!n && changed.some(c => lies(n, c))
      }),
  )
  if (devices.length === 0) return after
  const wires = new Set(changed.map(c => c.id))
  const known = new Set(after.connectors.map(c => c.id))
  let d = after
  for (const el of devices) {
    d = joinPortNodes(d, el.id, wires)
    for (const c of d.connectors) if (!known.has(c.id)) wires.add(c.id)
  }
  return d
}

/** Joins each of an element's Port Nodes to whatever lies exactly at its
 * position: another Node there is merged into it, a wire whose line passes
 * through it (not at one of its ends, and not an OverheadLine, which can't
 * be tapped mid-span) is split there with this Node as the junction, and a
 * BusBarSection whose line passes through it gets a Port on it. Wires
 * already touching one of this element's own Ports are left alone, so a
 * wire drawn past its own other terminal doesn't short it. */
export function joinPortNodes(diagram: Diagram, elementId: number, onlyWires?: Set<number>): Diagram {
  const el = diagram.elements.find(e => e.id === elementId)
  if (!el || !el.ports || el.ports.length === 0) return diagram
  const ownNodes = new Set(el.ports.map(p => p.node))
  const wires = onlyWires && new Set(onlyWires)
  let ids: IdSequence | null = null
  let d = cutWireThroughDevice(diagram, el, wires)
  if (d !== diagram) ids = new IdSequence(d)

  for (const port of el.ports) {
    const node = d.nodes.find(n => n.id === port.node)
    if (!node) continue

    for (const other of wires ? [] : d.nodes.filter(n => !ownNodes.has(n.id) && samePoint(n, node))) {
      if (voltagesJoin(node.id, nodeVoltages(d, node.id), nodeVoltages(d, other.id))) d = mergeNode(d, other.id, node.id)
    }

    const split: Connector[] = []
    const touched = new Set<number>()
    for (const c of d.connectors) {
      if (wires && !wires.has(c.id)) continue
      if (ownNodes.has(c.from) || ownNodes.has(c.to) || c.kind === 'OverheadLine' || c.points.length < 2) continue
      if (samePoint(c.points[0], node) || samePoint(c.points[c.points.length - 1], node)) continue
      const k = c.points.findIndex((a, i) => i < c.points.length - 1 && isOnSegment(node, a, c.points[i + 1]))
      if (k < 0) continue
      if (!voltagesJoin(node.id, nodeVoltages(d, node.id), [c.voltage])) continue
      ids ??= new IdSequence(d)
      const at = { x: node.x, y: node.y }
      const before = simplifyOrthogonalPath([...c.points.slice(0, k + 1), at])
      const after = simplifyOrthogonalPath([at, ...c.points.slice(k + 1)])
      const isDegenerate = (pts: Point[]) => pts.length < 2 || pts.every(q => samePoint(q, pts[0]))
      if (isDegenerate(before) || isDegenerate(after)) continue
      const secondId = ids.take()
      wires?.add(secondId)
      split.push(
        { ...c, to: node.id, toMrid: undefined, points: before },
        {
          ...c,
          id: secondId,
          name: defaultConnectorName(c.kind, secondId) ?? c.name,
          from: node.id,
          points: after,
          electrical: undefined,
          sourceParams: undefined,
          mrid: undefined,
          fromMrid: undefined,
        },
      )
      touched.add(c.id)
    }
    if (touched.size > 0) d = { ...d, connectors: [...d.connectors.filter(c => !touched.has(c.id)), ...split] }
    if (wires) continue

    const tappedBuses = d.elements.filter(
      bus =>
        bus.id !== elementId &&
        bus.class === 'BusBarSection' &&
        bus.points &&
        bus.points.length >= 2 &&
        !(bus.ports ?? []).some(p => p.node === node.id) &&
        bus.points.some((a, i) => i < bus.points!.length - 1 && isOnSegment(node, a, bus.points![i + 1])) &&
        voltagesJoin(node.id, nodeVoltages(d, node.id), [bus.voltage]),
    )
    if (tappedBuses.length > 0) {
      const tapped = new Set(tappedBuses.map(b => b.id))
      d = {
        ...d,
        elements: d.elements.map(bus =>
          tapped.has(bus.id) ? { ...bus, ports: [...(bus.ports ?? []), { name: nextPortName(bus), node: node.id }] } : bus,
        ),
      }
    }
  }
  return ids ? { ...d, lastId: ids.lastId } : d
}

/** A two-port element dropped onto a wire, both terminals on the same
 * stretch of it (one segment, or two in line): the wire is cut there, its
 * piece under the element removed, so it runs from its start to the nearer
 * terminal and from the other terminal on, each piece ending on that
 * terminal's Port Node. The first piece keeps the wire's id, the second
 * gets a fresh one. Without this, splitting at one terminal left the rest
 * of the wire running through the element to the far side, touching its
 * own Port, so the other terminal was never joined and the wire shorted it.
 * Returns diagram itself when el isn't lying in a wire. */
function cutWireThroughDevice(diagram: Diagram, el: DiagramElement, onlyWires?: Set<number>): Diagram {
  const ports = el.ports ?? []
  if (ports.length !== 2 || ports[0].node === ports[1].node) return diagram
  const [n1, n2] = ports.map(p => diagram.nodes.find(n => n.id === p.node))
  if (!n1 || !n2) return diagram
  const own = new Set([n1.id, n2.id])
  // Where along c's path a point lies (segment index plus fraction), or null.
  const at = (pts: Point[], p: Point) => {
    for (let i = 0; i < pts.length - 1; i++) {
      if (isOnSegment(p, pts[i], pts[i + 1])) {
        const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y)
        return i + (len ? Math.hypot(p.x - pts[i].x, p.y - pts[i].y) / len : 0)
      }
    }
    return null
  }
  for (const c of diagram.connectors) {
    if (onlyWires && !onlyWires.has(c.id)) continue
    if (own.has(c.from) || own.has(c.to) || c.kind === 'OverheadLine' || c.points.length < 2) continue
    const pts = c.points
    if (pts.some((p, i) => (i === 0 || i === pts.length - 1) && (samePoint(p, n1) || samePoint(p, n2)))) continue
    const s1 = at(pts, n1)
    const s2 = at(pts, n2)
    if (s1 === null || s2 === null || s1 === s2) continue
    if (!voltagesJoin(n1.id, [terminalVoltage(el, n1.id), terminalVoltage(el, n2.id)], [c.voltage])) continue
    const [first, second, a, b] = s1 < s2 ? [n1, n2, s1, s2] : [n2, n1, s2, s1]
    // Only a stretch of the wire with no bend between the terminals.
    if (Math.floor(b) - Math.floor(a) > 1 || (Math.floor(b) !== Math.floor(a) && b % 1 !== 0)) continue
    const head = simplifyOrthogonalPath([...pts.slice(0, Math.floor(a) + 1), { x: first.x, y: first.y }])
    const tail = simplifyOrthogonalPath([{ x: second.x, y: second.y }, ...pts.slice(Math.floor(b) + 1)])
    const ids = new IdSequence(diagram)
    const tailId = ids.take()
    onlyWires?.add(tailId)
    return {
      ...diagram,
      lastId: ids.lastId,
      connectors: [
        ...diagram.connectors.map(x => (x.id === c.id ? { ...c, to: first.id, toMrid: undefined, points: head } : x)),
        {
          ...c,
          id: tailId,
          name: defaultConnectorName(c.kind, tailId) ?? c.name,
          from: second.id,
          points: tail,
          electrical: undefined,
          sourceParams: undefined,
          mrid: undefined,
          fromMrid: undefined,
        },
      ],
    }
  }
  return diagram
}

/** Gives an element exactly its shape's fixed Ports (see this section's
 * header), each on a Node at its terminal. An existing Port whose Node sits
 * at a terminal keeps it; duplicates on the same terminal are merged into
 * one Node (their wires now share it); a leftover Port goes to the nearest
 * still-free terminal; any Port beyond that is dropped, its wires left
 * unconnected; a terminal with no Port gets a fresh Node, joined to
 * whatever lies exactly there (joinPortNodes).
 *
 * With moveNodes (an edit that really moved the element's terminals —
 * orientation, mirror, position, size), each kept Node is moved onto its
 * terminal, the wire ends on it following. Without it (repairing a diagram
 * on open), existing Nodes and wires are never moved: an imported diagram
 * can legitimately keep a Port on a Node away from its terminal, such as
 * one Node standing for a whole busbar that every device on it shares. A
 * Node another element's Port also uses is never moved either way.
 * Returns diagram itself when nothing changed. */
export function fitElementPorts(
  diagram: Diagram,
  elementId: number,
  symbols: ElementSymbol[],
  moveNodes = false,
  nodeIndex?: Map<number, DiagramNode>,
  element?: DiagramElement,
): Diagram {
  const el = element ?? diagram.elements.find(e => e.id === elementId)
  if (!el) return diagram
  if (el.class === 'BusBarSection') return joinBusbar(diagram, elementId)
  const terminals = fixedTerminals(el, symbols)
  if (!terminals) return diagram

  const nodeById = nodeIndex ?? new Map(diagram.nodes.map(n => [n.id, n]))
  const slots: number[][] = terminals.map(() => [])
  const leftover: number[] = []
  for (const port of el.ports ?? []) {
    const node = nodeById.get(port.node)
    if (!node) continue
    const i = terminals.findIndex(t => Math.hypot(t.x - node.x, t.y - node.y) <= PORT_MATCH_TOLERANCE)
    if (i >= 0) {
      if (!slots[i].includes(port.node)) slots[i].push(port.node)
    } else if (!leftover.includes(port.node)) leftover.push(port.node)
  }
  // Each free terminal takes its closest leftover Port (closest pairs
  // first). A leftover still unplaced then joins its nearest terminal when
  // it's unambiguously that one's — within half the gap between terminals —
  // so a stray second Port on the same terminal (an older diagram, or an
  // import drawn a few units off) keeps its wire; anything farther (e.g. a
  // winding a transformer no longer has) is dropped.
  const dist = (nodeId: number, i: number) => {
    const node = nodeById.get(nodeId)!
    return Math.hypot(terminals[i].x - node.x, terminals[i].y - node.y)
  }
  const pairs = leftover.flatMap(nodeId => terminals.map((_, i) => ({ nodeId, i, d: dist(nodeId, i) })))
  pairs.sort((a, b) => a.d - b.d)
  const placed = new Set<number>()
  const taken = new Set(slots.flatMap((nodes, i) => (nodes.length > 0 ? [i] : [])))
  for (const { nodeId, i } of pairs) {
    if (placed.has(nodeId) || taken.has(i)) continue
    slots[i].push(nodeId)
    placed.add(nodeId)
    taken.add(i)
  }
  let minGap = Infinity
  for (let i = 0; i < terminals.length; i++) {
    for (let j = i + 1; j < terminals.length; j++) {
      minGap = Math.min(minGap, Math.hypot(terminals[i].x - terminals[j].x, terminals[i].y - terminals[j].y))
    }
  }
  for (const nodeId of leftover) {
    if (placed.has(nodeId)) continue
    let best = 0
    for (let i = 1; i < terminals.length; i++) if (dist(nodeId, i) < dist(nodeId, best)) best = i
    if (dist(nodeId, best) <= minGap / 2) slots[best].push(nodeId)
  }

  let d = diagram
  const ids = new IdSequence(d)
  const newNodes: DiagramNode[] = []
  const portNodes = slots.map((nodes, i) => {
    if (nodes.length === 0) {
      const node = { id: ids.take(), ...terminals[i] }
      newNodes.push(node)
      return node.id
    }
    const [keep, ...rest] = nodes
    for (const drop of rest) d = mergeNode(d, drop, keep)
    return keep
  })

  // Move each kept Node (and the wire ends on it) onto its terminal.
  const target = new Map<number, Point>()
  if (moveNodes) {
    const sharedNodes = new Set(
      d.elements.filter(e => e.id !== elementId).flatMap(e => (e.ports ?? []).map(p => p.node)),
    )
    portNodes.forEach((nodeId, i) => {
      const node = d.nodes.find(n => n.id === nodeId)
      if (node && !sharedNodes.has(nodeId) && !samePoint(node, terminals[i])) target.set(nodeId, terminals[i])
    })
  }
  if (target.size > 0) {
    d = {
      ...d,
      nodes: d.nodes.map(n => (target.has(n.id) ? { ...n, ...target.get(n.id)! } : n)),
      connectors: d.connectors.map(c => {
        const from = target.get(c.from)
        const to = target.get(c.to)
        if (!from && !to) return c
        let points = c.points
        if (from && points.length > 0) points = rerouteConnectorEnd(points, 'from', from)
        if (to && points.length > 0) points = rerouteConnectorEnd(points, 'to', to)
        return { ...c, points }
      }),
    }
  }
  if (newNodes.length > 0) d = { ...d, nodes: [...d.nodes, ...newNodes], lastId: ids.lastId }

  const ports = portNodes.map((node, i) => ({ name: String(i + 1), node }))
  const samePorts =
    (el.ports ?? []).length === ports.length &&
    ports.every((p, i) => el.ports![i].name === p.name && el.ports![i].node === p.node)
  if (!samePorts) d = { ...d, elements: d.elements.map(e => (e.id === elementId ? { ...e, ports } : e)) }
  // Joining only ever concerns a Node that is really on its terminal — a
  // fresh one, or one moved there; never an imported off-terminal Node.
  return newNodes.length > 0 || target.size > 0 ? joinPortNodes(d, elementId) : d
}

/** Repairs the topology around just-inserted elements onlyIds (a pasted or
 * duplicated group, a custom element) — removeDegenerateConnectors, then
 * fitElementPorts (with join) for those elements. A whole diagram is repaired
 * by the server on open and import (slddoc.Repair, the same rules). Returns
 * diagram itself when nothing needed fixing. */
export function normalizeTopology(diagram: Diagram, symbols: ElementSymbol[], onlyIds: Set<number>): Diagram {
  if (symbols.length === 0) return diagram
  let d = moveLegacyTerminalNodes(removeDegenerateConnectors(diagram), symbols, onlyIds)
  // One shared node index (rebuilt only after a fit actually changed
  // something) keeps this linear on a large diagram rather than
  // re-indexing every node for every element.
  let index = new Map(d.nodes.map(n => [n.id, n]))
  const elementsById = new Map(d.elements.map(e => [e.id, e]))
  for (const el of diagram.elements) {
    if (!onlyIds.has(el.id)) continue
    const current = elementsById.get(el.id)
    if (!current) continue
    const next = fitElementPorts(d, el.id, symbols, false, index, current)
    if (next !== d) {
      d = next
      index = new Map(d.nodes.map(n => [n.id, n]))
      for (const e of d.elements) elementsById.set(e.id, e)
    }
  }
  // After fitElementPorts has matched each Port to its nearest terminal, so
  // only Nodes still stray are moved, onto the terminal their Port now has.
  // Nodes nothing uses (left by an older delete) are dropped.
  d = mergeNodesOntoPorts(moveStrayPortNodes(removeDegenerateConnectors(d), symbols, onlyIds), onlyIds)
  return dropUnusedNodes(d)
}

/** Local terminal positions base.xml used before they were snapped to the
 * 10-grid, by shape, in terminal order. */
const LEGACY_TERMINALS: Record<string, Point[]> = {
  '32': [{ x: 0, y: -12 }, { x: 0, y: 14 }],
  '154': [{ x: 0, y: -31 }, { x: 0, y: 31 }],
  '385': [{ x: 0, y: -22 }],
}

/** Moves each port Node lying on one of LEGACY_TERMINALS (placed on
 * diagram's element) onto the matching current terminal, rerouting the wire
 * ends on it. A Node another element's Port also uses stays put. Only
 * elements in onlyIds when given. Returns diagram itself when nothing moved. */
function moveLegacyTerminalNodes(diagram: Diagram, symbols: ElementSymbol[], onlyIds?: Set<number>): Diagram {
  const portUsers = new Map<number, number>()
  for (const el of diagram.elements) {
    for (const p of el.ports ?? []) portUsers.set(p.node, (portUsers.get(p.node) ?? 0) + 1)
  }
  const nodeIndex = new Map(diagram.nodes.map(n => [n.id, n]))
  const target = new Map<number, Point>()
  for (const el of diagram.elements) {
    const legacy = LEGACY_TERMINALS[el.shape]
    if (!legacy || !el.ports || (onlyIds && !onlyIds.has(el.id))) continue
    const symbol = symbols.find(s => s.shape === el.shape)
    const current = fixedTerminals(el, symbols)
    if (!symbol || !current) continue
    const old = symbolTerminals(el, [{ ...symbol, terminals: legacy }])?.map(roundPoint) ?? []
    for (const port of el.ports) {
      const node = nodeIndex.get(port.node)
      if (!node || portUsers.get(port.node) !== 1) continue
      const i = old.findIndex(t => Math.hypot(t.x - node.x, t.y - node.y) <= PORT_MATCH_TOLERANCE)
      if (i >= 0 && current[i] && !samePoint(node, current[i])) target.set(port.node, current[i])
    }
  }
  if (target.size === 0) return diagram
  return {
    ...diagram,
    nodes: diagram.nodes.map(n => (target.has(n.id) ? { ...n, ...target.get(n.id)! } : n)),
    connectors: diagram.connectors.map(c => {
      const from = target.get(c.from)
      const to = target.get(c.to)
      if (!from && !to) return c
      let points = c.points
      if (from && points.length > 0) points = rerouteConnectorEnd(points, 'from', from)
      if (to && points.length > 0) points = rerouteConnectorEnd(points, 'to', to)
      return { ...c, points }
    }),
  }
}

/** Moves each port Node that nothing else uses (no wire, no other Port) and
 * that lies away from its element's terminal onto that terminal: port i on
 * terminal i, when no other Port of the element is already there. An older
 * .svg import put some ports beside their device (a Capacitor's plate
 * corners, a Starter's bar ends, a Package substation's center), so the
 * wires drawn to the real terminals never reached them; once the Node is on
 * the terminal, mergeNodesOntoPorts joins the wire end lying there. A Node
 * shared with anything, or with another Node lying on it, is never moved, so an imported diagram that uses one
 * Node for a whole busbar stays as drawn. Returns diagram itself when
 * nothing moved. */
function moveStrayPortNodes(diagram: Diagram, symbols: ElementSymbol[], onlyIds?: Set<number>): Diagram {
  const uses = new Map<number, number>()
  const use = (id: number) => uses.set(id, (uses.get(id) ?? 0) + 1)
  for (const c of diagram.connectors) {
    use(c.from)
    use(c.to)
  }
  for (const el of diagram.elements) for (const p of el.ports ?? []) use(p.node)
  // Another Node at exactly the same point (a wire end lying on the port)
  // is joined to it by mergeNodesOntoPorts, so it counts as in use too.
  const atPoint = new Map<string, number>()
  for (const n of diagram.nodes) atPoint.set(`${n.x},${n.y}`, (atPoint.get(`${n.x},${n.y}`) ?? 0) + 1)
  const nodeIndex = new Map(diagram.nodes.map(n => [n.id, n]))
  const moved = new Map<number, Point>()
  for (const el of diagram.elements) {
    if (onlyIds && !onlyIds.has(el.id)) continue
    const terminals = fixedTerminals(el, symbols)
    if (!terminals || !el.ports) continue
    const nodes = el.ports.map(p => moved.get(p.node) ?? nodeIndex.get(p.node))
    el.ports.forEach((port, i) => {
      const node = nodes[i]
      const t = terminals[i]
      if (!node || !t || uses.get(port.node) !== 1 || (atPoint.get(`${node.x},${node.y}`) ?? 0) > 1) return
      const at = (p: Point) => Math.hypot(p.x - t.x, p.y - t.y) <= PORT_MATCH_TOLERANCE
      if (at(node) || nodes.some((n, k) => k !== i && n && at(n))) return
      moved.set(port.node, t)
      nodes[i] = { ...node, ...t }
    })
  }
  if (moved.size === 0) return diagram
  return { ...diagram, nodes: diagram.nodes.map(n => (moved.has(n.id) ? { ...n, ...moved.get(n.id)! } : n)) }
}

/** Merges every Node that isn't any element's Port but sits exactly on a
 * Port Node into that Port Node (a wire end left lying on a terminal
 * without being attached, e.g. by an older drag of a free wire end). No
 * Node moves and no wire is split, so an imported diagram stays as drawn.
 * With onlyIds, only those elements' Port Nodes collect. */
function mergeNodesOntoPorts(diagram: Diagram, onlyIds?: Set<number>): Diagram {
  const allPorts = new Set(diagram.elements.flatMap(e => (e.ports ?? []).map(p => p.node)))
  const collecting = onlyIds
    ? new Set(diagram.elements.filter(e => onlyIds.has(e.id)).flatMap(e => (e.ports ?? []).map(p => p.node)))
    : allPorts
  const byPoint = new Map<string, number>()
  for (const n of diagram.nodes) if (collecting.has(n.id)) byPoint.set(`${n.x},${n.y}`, n.id)
  let d = diagram
  for (const n of diagram.nodes) {
    if (allPorts.has(n.id)) continue
    const keep = byPoint.get(`${n.x},${n.y}`)
    if (keep === undefined) continue
    // Don't collapse a wire running from this terminal straight back onto it.
    if (d.connectors.some(c => (c.from === n.id && c.to === keep) || (c.to === n.id && c.from === keep))) continue
    if (!voltagesJoin(keep, nodeVoltages(d, keep), nodeVoltages(d, n.id))) continue
    d = mergeNode(d, n.id, keep)
  }
  return d
}

/** Whether an element's Ports are fixed and already in place (see this
 * section's header) — attachElementEnd then picks one of them rather than
 * adding a Port. */
function hasFixedPorts(el: DiagramElement): boolean {
  return el.class !== 'BusBarSection' && !!el.ports && el.ports.length > 0
}

/** The Node a new wire end at `at` attaches to on element elementId: for an
 * element with fixed Ports, the Port Node nearest `at` (no Port is ever
 * added); for a BusBarSection, or an element with no Ports at all (a shape
 * without terminals), a fresh Node at `at` plus a new Port, as before.
 * Mutates acc's elements/nodes in place of the caller's own copies. */
function attachElementEnd(
  acc: { elements: DiagramElement[]; nodes: DiagramNode[] },
  elementId: number,
  at: Point,
  ids: IdSequence,
): number {
  const el = acc.elements.find(e => e.id === elementId)
  if (el && hasFixedPorts(el)) return nearestPortNode(el, acc.nodes, at)
  const node: DiagramNode = { id: ids.take(), x: at.x, y: at.y }
  acc.nodes = [...acc.nodes, node]
  acc.elements = acc.elements.map(e =>
    e.id === elementId ? { ...e, ports: [...(e.ports ?? []), { name: nextPortName(e), node: node.id }] } : e,
  )
  return node.id
}

/** The Port Node of el (which has fixed Ports) nearest at. */
function nearestPortNode(el: DiagramElement, nodes: DiagramNode[], at: Point): number {
  let best = el.ports![0].node
  let bestDist = Infinity
  for (const p of el.ports!) {
    const n = nodes.find(x => x.id === p.node)
    if (!n) continue
    const dist = Math.hypot(n.x - at.x, n.y - at.y)
    if (dist < bestDist) {
      best = p.node
      bestDist = dist
    }
  }
  return best
}

/** The voltage class a wire end at `at` on element elementId would meet: its nearest terminal's (terminalVoltage)
 * for an element with fixed Ports, its own otherwise (a busbar). */
function elementVoltageAt(diagram: Diagram, elementId: number, at: Point): number | undefined {
  const el = diagram.elements.find(e => e.id === elementId)
  if (!el) return undefined
  return hasFixedPorts(el) ? terminalVoltage(el, nearestPortNode(el, diagram.nodes, at)) : (el.voltage ?? undefined)
}

/** One end of a "Topology → Connect to…" join: an element at the terminal
 * (or busbar point) nearest point, or a connector at point on segment
 * segmentIndex — Canvas's own ConnectTarget. */
export type TopologyTarget =
  | { kind: 'element'; elementId: number; point: Point }
  | { kind: 'connector'; connectorId: number; segmentIndex: number; point: Point }

/** The Node target resolves to, adding what it needs: a device's terminal
 * Port Node, a new busbar Port at the point, or a connector's end Node (a
 * point mid-wire splits it there, spliceConnectorAt). */
function topologyTargetNode(
  diagram: Diagram,
  target: TopologyTarget,
  ids: IdSequence,
): { diagram: Diagram; node: number } | null {
  if (target.kind === 'element') {
    if (!diagram.elements.some(e => e.id === target.elementId)) return null
    const acc = { elements: diagram.elements, nodes: diagram.nodes }
    const node = attachElementEnd(acc, target.elementId, target.point, ids)
    return { diagram: { ...diagram, elements: acc.elements, nodes: acc.nodes }, node }
  }
  const splice = spliceConnectorAt(diagram, target.connectorId, target.segmentIndex, target.point, ids)
  if (!splice) return null
  return {
    diagram: {
      ...diagram,
      nodes: [...diagram.nodes, ...splice.nodes],
      connectors: [...diagram.connectors.filter(c => c.id !== target.connectorId), ...splice.connectors],
    },
    node: splice.junctionNode.id,
  }
}

/** "Topology → Connect to…": joins first to second without drawing
 * anything — first's Node is merged into second's, which keeps its
 * position (wires that ended on first's Node keep their drawn geometry).
 * For an imported diagram whose drawing already touches but whose topology
 * doesn't. Returns diagram itself when both are the same item or already
 * share a Node. */
export function joinTopologyTargets(diagram: Diagram, first: TopologyTarget, second: TopologyTarget): Diagram {
  const sameItem =
    first.kind === second.kind &&
    (first.kind === 'element'
      ? first.elementId === (second as typeof first).elementId
      : first.connectorId === (second as typeof first).connectorId)
  if (sameItem) return diagram
  const ids = new IdSequence(diagram)
  // They are different items, so resolving one (splitting its wire) never
  // renumbers the other.
  const b = topologyTargetNode(diagram, second, ids)
  if (!b) return diagram
  const a = topologyTargetNode(b.diagram, first, ids)
  if (!a || a.node === b.node) return diagram
  if (!voltagesJoin(b.node, nodeVoltages(a.diagram, a.node), nodeVoltages(a.diagram, b.node))) return diagram
  return removeDegenerateConnectors({ ...mergeNode(a.diagram, a.node, b.node), lastId: ids.lastId })
}

/** A busbar has one Port per connection point (each on its own Node — the
 * downstream topology processor merges a busbar's terminals into one
 * node). This makes every Node lying exactly on the busbar's line that
 * isn't one of its Ports yet a new Port of it: a wire end or a device
 * terminal the busbar was drawn, moved or reshaped over. A wire that only
 * crosses the busbar has no Node there, so it stays unconnected. Returns
 * diagram itself when there's nothing to join. */
export function joinBusbar(diagram: Diagram, busId: number): Diagram {
  const bus = diagram.elements.find(e => e.id === busId)
  if (!bus || bus.class !== 'BusBarSection' || !bus.points || bus.points.length < 2) return diagram
  const pts = bus.points
  const own = new Set((bus.ports ?? []).map(p => p.node))
  const onLine = diagram.nodes.filter(
    n =>
      !own.has(n.id) &&
      pts.some((a, i) => i < pts.length - 1 && isOnSegment(n, a, pts[i + 1])) &&
      voltagesJoin(n.id, nodeVoltages(diagram, n.id), [bus.voltage]),
  )
  if (onLine.length === 0) return diagram
  const ports = [...(bus.ports ?? [])]
  for (const n of onLine) ports.push({ name: String(ports.length + 1), node: n.id })
  return { ...diagram, elements: diagram.elements.map(e => (e.id === busId ? { ...e, ports } : e)) }
}

/** Connects each of nodeIds that lies exactly on a busbar's line to that
 * busbar (a new Port of it, see joinBusbar) — for a wire end or terminal
 * just moved onto one. */
function joinNodesToBusbars(diagram: Diagram, nodeIds: Set<number>): Diagram {
  if (nodeIds.size === 0) return diagram
  const nodes = diagram.nodes.filter(n => nodeIds.has(n.id))
  let d = diagram
  for (const bus of diagram.elements) {
    if (bus.class !== 'BusBarSection' || !bus.points || bus.points.length < 2) continue
    const pts = bus.points
    const own = new Set((bus.ports ?? []).map(p => p.node))
    const add = nodes.filter(
      n =>
        !own.has(n.id) &&
        pts.some((a, i) => i < pts.length - 1 && isOnSegment(n, a, pts[i + 1])) &&
        voltagesJoin(n.id, nodeVoltages(d, n.id), [bus.voltage]),
    )
    if (add.length === 0) continue
    const ports = [...(bus.ports ?? [])]
    for (const n of add) ports.push({ name: String(ports.length + 1), node: n.id })
    d = { ...d, elements: d.elements.map(e => (e.id === bus.id ? { ...e, ports } : e)) }
  }
  return d
}

// ---------------------------------------------------------------------------
// Snapping to the grid
// ---------------------------------------------------------------------------

const snapToGrid = (v: number, grid: number) => Math.round(v / grid) * grid

/** The point of el that should sit on a grid point of spacing grid: of its
 * anchor and its terminals, the one whose snapping puts the most of those
 * points on grid points, preferring, on a tie, the anchor, then a
 * connected terminal (a port whose node lies exactly on it and has
 * something else attached), then the rest in order. So an imported device
 * whose anchor sits off-grid relative to its on-grid terminals snaps by a
 * terminal, keeping its connection on the grid, while a device whose
 * terminals can't share the grid with its anchor (a size step's √2
 * lengths: a Wire jump one step up has terminals 14.14 from its center)
 * keeps its center on the grid. A points-based element's reference is its
 * first vertex. Shared by snapDiagramToGrid and the canvas's absolute-snap
 * moves. */
export function gridReferencePoint(
  diagram: Diagram,
  el: DiagramElement,
  symbols: ElementSymbol[],
  grid: number,
  connected: Set<number> = connectedNodeIds(diagram),
  nodeIndex?: Map<number, DiagramNode>,
): Point {
  if (POINTS_BASED_CLASSES.has(el.class) && el.points && el.points.length > 0) return el.points[0]
  const anchor = { x: el.x, y: el.y }
  const terminals = symbolTerminals(el, symbols)
  if (!terminals || terminals.length === 0 || !(grid > 0)) return terminals?.[0] ?? anchor
  const ports = el.ports ?? []
  const isConnected = (i: number) => {
    const port = ports[i]
    if (!port || !connected.has(port.node)) return false
    const node = nodeIndex ? nodeIndex.get(port.node) : diagram.nodes.find(n => n.id === port.node)
    return !!node && samePoint(node, terminals[i])
  }
  const candidates = [
    anchor,
    ...terminals.filter((_, i) => isConnected(i)),
    ...terminals.filter((_, i) => !isConnected(i)),
  ]
  const all = [anchor, ...terminals]
  const onGrid = (v: number) => Math.abs(v - snapToGrid(v, grid)) < 1e-6
  let best = candidates[0]
  let bestScore = -1
  for (const c of candidates) {
    const dx = snapToGrid(c.x, grid) - c.x
    const dy = snapToGrid(c.y, grid) - c.y
    const score = all.filter(p => onGrid(p.x + dx) && onGrid(p.y + dy)).length
    if (score > bestScore) {
      best = c
      bestScore = score
    }
  }
  return best
}

/** Moves every element, wire and connection point onto the nearest point of
 * a grid of spacing grid, keeping everything connected (the diagram
 * Properties' "Snap to grid" command). Text labels snap by their anchor;
 * digital devices are left where they are.
 *
 * Connection points come first: every Node and every wire vertex snaps on
 * its own, x and y separately, so a point shared by a busbar, a wire end and
 * a terminal lands on the same grid point from each side, and wires that
 * were straight stay straight. A device then moves by the offset of its
 * gridReferencePoint, and each of its port Nodes that sat on its terminal
 * moves with it (the first device to claim a shared Node wins); a wire end
 * on such a Node follows it, keeping its last segment orthogonal
 * (rerouteConnectorEnd); a wire end that wasn't on its Node (an imported
 * busbar's shared Node) just snaps where it is. A points-based element snaps each vertex; its
 * anchor follows the vertex it coincides with, or else the first/last
 * vertex midpoint. Finally a wire squeezed to zero length is removed, its
 * two ends joined (they were connected through it anyway).
 *
 * The topology is otherwise left exactly as it was: unlike a move, nothing
 * that merely lands on a busbar, wire or Node is connected to it, since
 * snapping pulls nearby but unrelated items together and must never create
 * a connection the diagram didn't have.
 *
 * Returns the diagram and how many elements and wires moved. */
export function snapDiagramToGrid(
  diagram: Diagram,
  grid: number,
  symbols: ElementSymbol[],
): { diagram: Diagram; moved: number } {
  if (!(grid > 0)) return { diagram, moved: 0 }
  const snap = (p: Point): Point => ({ x: snapToGrid(p.x, grid), y: snapToGrid(p.y, grid) })
  const nodeIndex = new Map(diagram.nodes.map(n => [n.id, n]))
  const connected = connectedNodeIds(diagram)

  const nodePos = new Map<number, Point>(diagram.nodes.map(n => [n.id, snap(n)]))
  const claimed = new Set<number>()
  let moved = 0

  const elements = diagram.elements.map(el => {
    if (POINTS_BASED_CLASSES.has(el.class) && el.points && el.points.length > 0) {
      const old = el.points
      const points = old.map(snap)
      const i = old.findIndex(p => samePoint(p, el))
      const last = old.length - 1
      const anchor =
        i >= 0
          ? points[i]
          : {
              x: el.x + (points[0].x + points[last].x - old[0].x - old[last].x) / 2,
              y: el.y + (points[0].y + points[last].y - old[0].y - old[last].y) / 2,
            }
      if (samePoint(anchor, el) && points.every((p, k) => samePoint(p, old[k]))) return el
      moved++
      return { ...el, x: anchor.x, y: anchor.y, points }
    }
    const ref = gridReferencePoint(diagram, el, symbols, grid, connected, nodeIndex)
    const target = snap(ref)
    const dx = target.x - ref.x
    const dy = target.y - ref.y
    // Ports on this device's own terminals move with it, even with no
    // offset: that overrides their own independent snap, so a terminal
    // never parts from its node.
    const terminals = symbolTerminals(el, symbols)
    if (terminals) {
      ;(el.ports ?? []).forEach((port, k) => {
        const node = nodeIndex.get(port.node)
        const t = terminals[k]
        if (!node || !t || !samePoint(node, t) || claimed.has(port.node)) return
        claimed.add(port.node)
        nodePos.set(port.node, { x: t.x + dx, y: t.y + dy })
      })
    }
    if (dx === 0 && dy === 0) return el
    moved++
    return { ...el, x: el.x + dx, y: el.y + dy }
  })

  // A wire end follows its Node only when it was on it: an imported busbar
  // shares one Node (at its first point) with every wire end along it.
  const follows = (end: Point, nodeId: number) => {
    const node = nodeIndex.get(nodeId)
    return !!node && samePoint(end, node)
  }
  const connectors = diagram.connectors.map(c => {
    if (c.points.length === 0) return c
    let points = c.points.map(snap)
    const from = follows(c.points[0], c.from) ? nodePos.get(c.from) : undefined
    const to = follows(c.points[c.points.length - 1], c.to) ? nodePos.get(c.to) : undefined
    if (from && !samePoint(points[0], from)) points = rerouteConnectorEnd(points, 'from', from)
    if (to && !samePoint(points[points.length - 1], to)) points = rerouteConnectorEnd(points, 'to', to)
    points = simplifyOrthogonalPath(points)
    if (points.length === c.points.length && points.every((p, k) => samePoint(p, c.points[k]))) return c
    moved++
    return { ...c, points }
  })

  const labels = diagram.labels.map(l => {
    const p = snap(l)
    if (samePoint(p, l)) return l
    moved++
    return { ...l, x: p.x, y: p.y }
  })

  const nodes = diagram.nodes.map(n => {
    const p = nodePos.get(n.id)!
    return samePoint(p, n) ? n : { ...n, x: p.x, y: p.y }
  })

  if (moved === 0 && nodes.every((n, k) => n === diagram.nodes[k])) return { diagram, moved: 0 }

  return { diagram: removeDegenerateConnectors({ ...diagram, elements, connectors, nodes, labels }), moved }
}

// ---------------------------------------------------------------------------
// Topology → Disconnect
// ---------------------------------------------------------------------------

/** What disconnectTopologyTarget acts on at target: the Node at the
 * connection point nearest target.point (a device's terminal, a busbar's
 * Port, or a wire's nearer end) and what else is attached to that Node.
 * null when target has no such Node. */
function disconnectSubject(
  diagram: Diagram,
  target: TopologyTarget,
): { node: DiagramNode; wires: Connector[]; ports: { elementId: number; index: number }[] } | null {
  let nodeId: number | undefined
  let selfWire: { id: number; end: 'from' | 'to' } | null = null
  if (target.kind === 'element') {
    const el = diagram.elements.find(e => e.id === target.elementId)
    let best = Infinity
    for (const p of el?.ports ?? []) {
      const n = diagram.nodes.find(x => x.id === p.node)
      const dist = n ? Math.hypot(n.x - target.point.x, n.y - target.point.y) : Infinity
      if (dist < best) {
        best = dist
        nodeId = p.node
      }
    }
  } else {
    const c = diagram.connectors.find(x => x.id === target.connectorId)
    if (!c || c.points.length < 2 || c.from === c.to) return null
    const first = c.points[0]
    const last = c.points[c.points.length - 1]
    const end =
      Math.hypot(first.x - target.point.x, first.y - target.point.y) <=
      Math.hypot(last.x - target.point.x, last.y - target.point.y)
        ? 'from'
        : 'to'
    nodeId = c[end]
    selfWire = { id: c.id, end }
  }
  const node = diagram.nodes.find(n => n.id === nodeId)
  if (!node) return null
  const wires = diagram.connectors.filter(
    c => (c.from === node.id || c.to === node.id) && !(selfWire && c.id === selfWire.id),
  )
  const ports: { elementId: number; index: number }[] = []
  for (const el of diagram.elements) {
    if (target.kind === 'element' && el.id === target.elementId) continue
    ;(el.ports ?? []).forEach((p, index) => {
      if (p.node === node.id) ports.push({ elementId: el.id, index })
    })
  }
  return { node, wires, ports }
}

/** The Properties Connections section's Disconnect: removes attachment a
 * (an element's Port, or a wire's end) from Node node, through
 * disconnectTopologyTarget aimed at exactly that Port or end. Everything
 * else on the Node stays attached. Returns diagram itself when a isn't on
 * node or nothing else is. */
export function disconnectAttachment(
  diagram: Diagram,
  node: number,
  a: NodeAttachment,
  grid: number,
  symbols: ElementSymbol[],
): Diagram {
  const n = diagram.nodes.find(x => x.id === node)
  if (!n) return diagram
  if (a.kind === 'element') {
    const el = diagram.elements.find(e => e.id === a.id)
    if (!el?.ports?.some(p => p.name === a.port && p.node === node)) return diagram
    // The Port on node is the one nearest node's own position.
    return disconnectTopologyTarget(diagram, { kind: 'element', elementId: a.id, point: { x: n.x, y: n.y } }, grid, symbols)
  }
  const c = diagram.connectors.find(x => x.id === a.id)
  if (!c || c[a.end] !== node || c.points.length < 2) return diagram
  const point = a.end === 'from' ? c.points[0] : c.points[c.points.length - 1]
  return disconnectTopologyTarget(diagram, { kind: 'connector', connectorId: a.id, segmentIndex: 0, point }, grid, symbols)
}

/** A unit vector along the dominant axis of v ((0,0) for a zero v). */
function axisUnit(v: Point): Point {
  if (v.x === 0 && v.y === 0) return { x: 0, y: 0 }
  return Math.abs(v.x) >= Math.abs(v.y) ? { x: Math.sign(v.x), y: 0 } : { x: 0, y: Math.sign(v.y) }
}

/** Moves Node nodeId by v, every wire end on it following with its last
 * segment kept orthogonal (rerouteConnectorEnd). */
function moveNodeBy(diagram: Diagram, nodeId: number, v: Point): Diagram {
  const node = diagram.nodes.find(n => n.id === nodeId)
  if (!node || (v.x === 0 && v.y === 0)) return diagram
  const to = { x: node.x + v.x, y: node.y + v.y }
  return {
    ...diagram,
    nodes: diagram.nodes.map(n => (n.id === nodeId ? { ...n, ...to } : n)),
    connectors: diagram.connectors.map(c => {
      let points = c.points
      if (c.from === nodeId) points = rerouteConnectorEnd(points, 'from', to)
      if (c.to === nodeId) points = rerouteConnectorEnd(points, 'to', to)
      return points === c.points ? c : { ...c, points }
    }),
  }
}

/** The step that pulls a wire's end at Node nodeId back along its own last
 * segment: grid long, or half the segment when that is shorter. */
function pullBackStep(c: Connector, nodeId: number, grid: number): Point {
  const pts = c.points
  const [end, prev] = c.from === nodeId ? [pts[0], pts[1]] : [pts[pts.length - 1], pts[pts.length - 2]]
  const len = Math.hypot(prev.x - end.x, prev.y - end.y)
  if (len === 0) return { x: 0, y: 0 }
  const step = Math.min(grid, len / 2)
  return { x: ((prev.x - end.x) / len) * step, y: ((prev.y - end.y) / len) * step }
}

/** Disconnect (Properties → Connections, via disconnectAttachment):
 * detaches the item at target from everything else at its connection point
 * nearest target.point, and pulls the two
 * apart, since the editor rejoins whatever lies exactly on a connection
 * point (on open: fitElementPorts/joinBusbar/mergeNodesOntoPorts; on a
 * move: joinPortNodes), so a topology-only split would not last.
 *
 * - A device terminal gets a fresh Node of its own. What stays on the old
 *   Node remains connected to each other. With only wires there, that Node
 *   moves off the terminal: along the single wire (pulled back one grid
 *   step, or half its last segment), or outward from the device for
 *   several. With another element's Port there (a direct contact) the
 *   device itself moves one grid step away from the contact.
 * - A busbar drops that Port. Devices sitting on it there move one grid
 *   step away from the busbar; otherwise the Node with its wires moves one
 *   grid step off the busbar line, toward where the first wire goes.
 * - A wire's nearer end gets a fresh Node, pulled back along the wire.
 *
 * Returns diagram itself when nothing is attached there. */
export function disconnectTopologyTarget(
  diagram: Diagram,
  target: TopologyTarget,
  grid: number,
  symbols: ElementSymbol[],
): Diagram {
  const s = disconnectSubject(diagram, target)
  if (!s || (s.wires.length === 0 && s.ports.length === 0)) return diagram
  const step = grid > 0 ? grid : 10
  const ids = new IdSequence(diagram)
  const { node } = s
  let d = diagram

  if (target.kind === 'connector') {
    const c = d.connectors.find(x => x.id === target.connectorId)!
    const end: 'from' | 'to' = c.from === node.id ? 'from' : 'to'
    // At the wire's drawn end, which an imported diagram may keep away
    // from the Node it shares.
    const at = end === 'from' ? c.points[0] : c.points[c.points.length - 1]
    const fresh: DiagramNode = { id: ids.take(), x: at.x, y: at.y }
    const detached = { ...c, [end]: fresh.id }
    d = {
      ...d,
      lastId: ids.lastId,
      nodes: [...d.nodes, fresh],
      connectors: d.connectors.map(x => (x.id === c.id ? detached : x)),
    }
    return moveNodeBy(d, fresh.id, pullBackStep(detached, fresh.id, step))
  }

  const el = d.elements.find(e => e.id === target.elementId)!
  if (el.class === 'BusBarSection') {
    d = {
      ...d,
      elements: d.elements.map(e => (e.id === el.id ? { ...e, ports: (e.ports ?? []).filter(p => p.node !== node.id) } : e)),
    }
    const perp = busbarNormal(el, node)
    const side = (p: Point) => (p.x - node.x) * perp.x + (p.y - node.y) * perp.y
    const devices = [...new Set(s.ports.map(p => p.elementId))]
    if (devices.length > 0) {
      for (const id of devices) {
        const dev = d.elements.find(e => e.id === id)
        if (!dev) continue
        const sign = side(dev) < 0 ? -1 : 1
        d = stepElementApart(d, id, { x: perp.x * step * sign, y: perp.y * step * sign })
      }
      return d
    }
    const w = s.wires[0]
    const next = w.from === node.id ? w.points[1] : w.points[w.points.length - 2]
    const sign = next && side(next) < 0 ? -1 : 1
    return moveNodeBy(d, node.id, { x: perp.x * step * sign, y: perp.y * step * sign })
  }

  // A device terminal. The fresh Node goes on the terminal itself, not at
  // the old Node: an imported diagram may keep one Node for a whole busbar,
  // far from the terminals sharing it.
  const portIndex = (el.ports ?? []).findIndex(p => p.node === node.id)
  const terminal = symbolTerminals(el, symbols)?.[portIndex] ?? node
  const fresh: DiagramNode = { id: ids.take(), x: terminal.x, y: terminal.y }
  d = {
    ...d,
    lastId: ids.lastId,
    nodes: [...d.nodes, fresh],
    elements: d.elements.map(e =>
      e.id === el.id ? { ...e, ports: (e.ports ?? []).map(p => (p.node === node.id ? { ...p, node: fresh.id } : p)) } : e,
    ),
  }
  const outward = axisUnit({ x: terminal.x - el.x, y: terminal.y - el.y })
  if (s.ports.length > 0) {
    // A direct contact: the device steps back from it, or off the line of
    // a busbar it touches (sliding along the busbar would stay on it).
    const bus = s.ports.map(p => d.elements.find(e => e.id === p.elementId)).find(e => e?.class === 'BusBarSection')
    let away = outward.x === 0 && outward.y === 0 ? { x: 0, y: -1 } : { x: -outward.x, y: -outward.y }
    if (bus) {
      const n = busbarNormal(bus, terminal)
      away = away.x * n.x + away.y * n.y < 0 ? { x: -n.x, y: -n.y } : n
    }
    return stepElementApart(d, el.id, { x: away.x * step, y: away.y * step })
  }
  if (s.wires.length === 1) return moveNodeBy(d, node.id, pullBackStep(s.wires[0], node.id, step))
  const out = outward.x === 0 && outward.y === 0 ? { x: 0, y: 1 } : outward
  return moveNodeBy(d, node.id, { x: out.x * step, y: out.y * step })
}

/** Moves element id by v, its own Port Nodes and the wire ends on them
 * following. Unlike moveSelection, nothing is joined where it lands: a
 * disconnect must not reconnect the element to whatever it steps onto
 * (such as a wire running straight through a junction point). */
function stepElementApart(diagram: Diagram, id: number, v: Point): Diagram {
  const el = diagram.elements.find(e => e.id === id)
  if (!el) return diagram
  let d = moveElement(diagram, id, v.x, v.y)
  for (const nodeId of new Set((el.ports ?? []).map(p => p.node))) d = moveNodeBy(d, nodeId, v)
  return d
}

/** A unit normal (dominant axis) of busbar bus's segment nearest p. */
function busbarNormal(bus: DiagramElement, p: Point): Point {
  const pts = bus.points ?? []
  if (pts.length < 2) return { x: 0, y: 1 }
  const { index } = nearestSegmentOnPolylinePoints(pts, p)
  const along = axisUnit({ x: pts[index + 1].x - pts[index].x, y: pts[index + 1].y - pts[index].y })
  return along.x === 0 && along.y === 0 ? { x: 0, y: 1 } : { x: -along.y, y: along.x }
}

/** The segment of pts nearest p (its index, as nearestSegmentOnPolyline). */
function nearestSegmentOnPolylinePoints(pts: Point[], p: Point): { index: number } {
  let index = 0
  let best = Infinity
  for (let i = 0; i < pts.length - 1; i++) {
    const q = nearestPointOnSegment(pts[i], pts[i + 1], p)
    const dist = Math.hypot(q.x - p.x, q.y - p.y)
    if (dist < best) {
      best = dist
      index = i
    }
  }
  return { index }
}

// ---------------------------------------------------------------------------
// Matching voltage class colors to the server presets
// ---------------------------------------------------------------------------

/** voltageColorTolerance when the server doesn't send one. */
export const DEFAULT_VOLTAGE_COLOR_TOLERANCE = 24

/** A #rgb or #rrggbb color as [r, g, b]; null for anything else (a named
 * color such as "gray"). */
export function parseHexColor(color: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return null
  const hex = m[1].length === 3 ? [...m[1]].map(c => c + c).join('') : m[1]
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
}

/** Euclidean distance between two colors in RGB (0..441); null when either
 * isn't a hex color. */
export function colorDistance(a: string, b: string): number | null {
  const p = parseHexColor(a)
  const q = parseHexColor(b)
  if (!p || !q) return null
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
}

/** One voltage class whose color is close to, but not exactly, a preset. */
export interface VoltageColorMatch {
  classId: number
  className: string
  from: string
  to: string
  presetName: string
  distance: number
}

/** What applying a VoltageColorMatch does (planVoltageColorMatches):
 * - 'recolor': the class keeps its own name (one somebody typed) and takes
 *   the preset color;
 * - 'rename': a class with no name of its own (hasNoOwnName) also takes the
 *   preset name;
 * - 'merge': such a class whose preset name another class already carries
 *   is merged into that one (mergeInto): everything using it moves there
 *   and it is removed, so no two classes share a name. */
export interface VoltageColorPlan extends VoltageColorMatch {
  action: 'recolor' | 'rename' | 'merge'
  mergeInto?: number
}

/** Whether a voltage class has no name of its own: empty, or just a color
 * code (as slddoc.Extract names a color it had no hint for, which stays
 * after the class is recolored). */
function hasNoOwnName(name: string): boolean {
  return name.trim() === '' || parseHexColor(name) !== null
}

/** Every voltage class whose color lies within tolerance (Euclidean RGB
 * distance) of its nearest server preset: other systems draw the same
 * voltage level in slightly different colors. Each class matches only its
 * nearest preset. A class already exactly that color is listed only when
 * it has no name of its own, so it still gets the preset name (or merges
 * into the class carrying it). */
export function voltageColorMatches(diagram: Diagram, config: EditorConfig | null): VoltageColorMatch[] {
  const presets = config?.voltageColors ?? []
  const tolerance = config?.voltageColorTolerance ?? DEFAULT_VOLTAGE_COLOR_TOLERANCE
  if (presets.length === 0 || !(tolerance > 0)) return []
  const matches: VoltageColorMatch[] = []
  for (const vc of diagram.voltageClasses) {
    let best: { preset: VoltageColor; distance: number } | null = null
    for (const preset of presets) {
      const distance = colorDistance(vc.color, preset.color)
      if (distance !== null && (!best || distance < best.distance)) best = { preset, distance }
    }
    if (!best || best.distance > tolerance) continue
    if (best.distance === 0 && (!hasNoOwnName(vc.name) || vc.name.trim() === best.preset.name.trim())) continue
    matches.push({
      classId: vc.id,
      className: vc.name,
      from: vc.color,
      to: best.preset.color,
      presetName: best.preset.name,
      distance: best.distance,
    })
  }
  return matches
}

/** Decides what applying matches (the ticked ones) does to each class, in
 * diagram order: see VoltageColorPlan. A preset name is "taken" by any
 * class already carrying it, or by an earlier match renamed to it. */
export function planVoltageColorMatches(diagram: Diagram, matches: VoltageColorMatch[]): VoltageColorPlan[] {
  const key = (name: string) => name.trim().toLowerCase()
  const byName = new Map<string, number>()
  for (const vc of diagram.voltageClasses) if (!byName.has(key(vc.name))) byName.set(key(vc.name), vc.id)
  return matches.map(m => {
    if (!hasNoOwnName(m.className)) return { ...m, action: 'recolor' as const }
    const owner = byName.get(key(m.presetName))
    if (owner !== undefined && owner !== m.classId) return { ...m, action: 'merge' as const, mergeInto: owner }
    byName.set(key(m.presetName), m.classId)
    return { ...m, action: 'rename' as const }
  })
}

/** Applies matches (planVoltageColorMatches decides how): recolored and
 * renamed classes take the preset color (and name); a merged class's
 * users (elements, transformer windings, substation sectors, wires, the
 * default voltage) move to the class it merges into, which takes the preset
 * color too, and the merged class is removed. Returns diagram itself when
 * matches is empty. */
export function applyVoltageColorMatches(diagram: Diagram, matches: VoltageColorMatch[]): Diagram {
  if (matches.length === 0) return diagram
  const plans = planVoltageColorMatches(diagram, matches)
  const recolor = new Map<number, { color: string; name?: string }>()
  const remap = new Map<number, number>()
  for (const p of plans) {
    if (p.action === 'merge' && p.mergeInto !== undefined) {
      remap.set(p.classId, p.mergeInto)
      recolor.set(p.mergeInto, { ...recolor.get(p.mergeInto), color: p.to })
    } else {
      recolor.set(p.classId, { ...recolor.get(p.classId), color: p.to, ...(p.action === 'rename' ? { name: p.presetName } : {}) })
    }
  }
  const voltageClasses = diagram.voltageClasses
    .filter(vc => !remap.has(vc.id))
    .map(vc => {
      const r = recolor.get(vc.id)
      return r ? { ...vc, color: r.color, ...(r.name !== undefined ? { name: r.name } : {}) } : vc
    })
  if (remap.size === 0) return { ...diagram, voltageClasses }
  const to = (v: number | undefined) => (v !== undefined && remap.has(v) ? remap.get(v) : v)
  const moved = <T extends { voltage?: number }>(x: T): T => (remap.has(x.voltage ?? 0) ? { ...x, voltage: to(x.voltage) } : x)
  return {
    ...diagram,
    voltageClasses,
    elements: diagram.elements.map(el => {
      const windings = el.windings?.some(w => remap.has(w.voltage ?? 0)) ? el.windings.map(moved) : el.windings
      const sectors = el.sectors?.some(sc => remap.has(sc.voltage ?? 0)) ? el.sectors.map(moved) : el.sectors
      const next = moved(el)
      return next === el && windings === el.windings && sectors === el.sectors ? el : { ...next, windings, sectors }
    }),
    connectors: diagram.connectors.map(moved),
    editor:
      diagram.editor && remap.has(diagram.editor.defaultVoltage ?? 0)
        ? { ...diagram.editor, defaultVoltage: to(diagram.editor.defaultVoltage) }
        : diagram.editor,
  }
}

/** Whether opening or importing diagram asks the voltage dialog
 * (DefaultVoltageDialog): it has no usable default voltage, or a voltage
 * class color it could match to a preset. */
export function needsVoltagePrompt(diagram: Diagram, config: EditorConfig | null): boolean {
  return needsDefaultVoltage(diagram) || voltageColorMatches(diagram, config).length > 0
}

// ---------------------------------------------------------------------------
// Groups
//
// A group is a selection aid only: its members (elements, connectors, labels,
// digital devices) share one `group` id from IdSequence. Groups don't nest and
// never change rendering order or topology; members may sit on different
// layers. A group always has at least two members (pruneGroups).

export type GroupItemKind = DataEditorKind

function groupLists(d: Diagram): [GroupItemKind, { id: number; layer: number; group?: number }[]][] {
  return [
    ['element', d.elements],
    ['connector', d.connectors],
    ['label', d.labels],
    ['digitaldevice', d.digitalDevices],
    ['barinstrument', d.barInstruments],
  ]
}

/** The group of item (id, kind), or undefined when it isn't grouped. */
export function itemGroup(d: Diagram, id: number, kind: GroupItemKind): number | undefined {
  const list = groupLists(d).find(([k]) => k === kind)![1]
  return list.find(x => x.id === id)?.group || undefined
}

/** Every member of group, keyed by id, leaving out those on hiddenLayers. */
export function groupMembers(d: Diagram, group: number, hiddenLayers?: ReadonlySet<number>): Map<number, GroupItemKind> {
  const out = new Map<number, GroupItemKind>()
  for (const [kind, list] of groupLists(d))
    for (const x of list) if (x.group === group && !hiddenLayers?.has(x.layer)) out.set(x.id, kind)
  return out
}

/** The groups that selection touches. */
export function selectionGroups(d: Diagram, selection: Map<number, GroupItemKind>): Set<number> {
  const groups = new Set<number>()
  for (const [kind, list] of groupLists(d))
    for (const x of list) if (x.group && selection.get(x.id) === kind) groups.add(x.group)
  return groups
}

/** selection plus every other member of each group it touches, leaving out
 * those on hiddenLayers. */
export function expandToGroups(
  d: Diagram,
  selection: Map<number, GroupItemKind>,
  hiddenLayers?: ReadonlySet<number>,
): Map<number, GroupItemKind> {
  const groups = selectionGroups(d, selection)
  if (groups.size === 0) return selection
  const out = new Map(selection)
  for (const [kind, list] of groupLists(d))
    for (const x of list) if (x.group && groups.has(x.group) && !hiddenLayers?.has(x.layer)) out.set(x.id, kind)
  return out
}

function mapGroups(
  d: Diagram,
  next: (x: { id: number; group?: number }, kind: GroupItemKind) => number | undefined,
): Diagram {
  const apply = <T extends { id: number; group?: number }>(list: T[], kind: GroupItemKind): T[] => {
    let changed = false
    const out = list.map(x => {
      const g = next(x, kind) || undefined
      if (g === (x.group || undefined)) return x
      changed = true
      const { group: _, ...rest } = x
      return (g ? { ...rest, group: g } : rest) as T
    })
    return changed ? out : list
  }
  const elements = apply(d.elements, 'element')
  const connectors = apply(d.connectors, 'connector')
  const labels = apply(d.labels, 'label')
  const digitalDevices = apply(d.digitalDevices, 'digitaldevice')
  const barInstruments = apply(d.barInstruments, 'barinstrument')
  if (
    elements === d.elements &&
    connectors === d.connectors &&
    labels === d.labels &&
    digitalDevices === d.digitalDevices &&
    barInstruments === d.barInstruments
  )
    return d
  return { ...d, elements, connectors, labels, digitalDevices, barInstruments }
}

/** Ungroups every group left with fewer than two members. */
export function pruneGroups(d: Diagram): Diagram {
  const counts = new Map<number, number>()
  for (const [, list] of groupLists(d)) for (const x of list) if (x.group) counts.set(x.group, (counts.get(x.group) ?? 0) + 1)
  if ([...counts.values()].every(n => n > 1)) return d
  return mapGroups(d, x => (x.group && counts.get(x.group)! > 1 ? x.group : undefined))
}

/** Puts the selection, together with every group it touches, into one new
 * group. Returns d unchanged when that is fewer than two items or already
 * exactly one group. */
export function groupItems(d: Diagram, selection: Map<number, GroupItemKind>): Diagram {
  const members = expandToGroups(d, selection)
  if (members.size < 2) return d
  const groups = selectionGroups(d, members)
  if (groups.size === 1 && [...members].every(([id, kind]) => itemGroup(d, id, kind) !== undefined)) return d
  const ids = new IdSequence(d)
  const group = ids.take()
  const grouped = mapGroups(d, (x, kind) => (members.get(x.id) === kind ? group : x.group))
  return { ...grouped, lastId: ids.lastId }
}

/** Ungroups every group the selection touches. */
export function ungroupItems(d: Diagram, selection: Map<number, GroupItemKind>): Diagram {
  const groups = selectionGroups(d, selection)
  if (groups.size === 0) return d
  return mapGroups(d, x => (x.group && groups.has(x.group) ? undefined : x.group))
}

// ---------------------------------------------------------------------------
// Rotate and mirror (the R/M keys and Properties' Orientation/Mirror)

// Classes drawn from their own Points: Properties edits those instead of an
// orientation (Table's and Line's own label rotation is a separate field).
const POINTS_DRAWN_CLASSES = new Set([
  'BusBarSection', 'Rectangle', 'SmallWindow', 'Picture', 'Arrow', 'Button', 'WindowIcon',
  'AutomationDevice', 'DisplayPanel', 'Road', 'Line', 'Polygon', 'Container', 'Arc', 'Table',
])
// Look and connect the same at every orientation, or (Table2, TwoTerminalBox) have none.
const NO_ORIENT_CLASSES = new Set([
  'Lamp', 'PostPole', 'LampOnPole', 'ConnectorArrow', 'ConnectorPoint', 'Table2', 'TwoTerminalBox',
])
// Have no mirrored layout in xsde2svg.
const NO_MIRROR_CLASSES = new Set([
  'PowerflowIndicator', 'Fork', 'Booster', 'Resistor', 'SynchronousCompensator', 'SynchronousMotor',
  'KnifeSwitch3', 'KnifeSwitch', 'BlockingFilter', 'PowerPole', 'Load', 'NetworkInfeed', 'StaticVarCompensator',
  'TwoTerminalBox', 'Device',
])
// A Power plant's (38) hydro kind (NType), the only one with a mirrored layout.
export const POWER_PLANT_HYDRO = 1

/** Whether el has an Orientation of 0/90/180/-90. */
export function canRotate(el: DiagramElement): boolean {
  return !(POINTS_DRAWN_CLASSES.has(el.class) && el.points) && !NO_ORIENT_CLASSES.has(el.class)
}

/** Whether el has a Mirror flag. */
export function canMirror(el: DiagramElement): boolean {
  return (
    canRotate(el) &&
    !NO_MIRROR_CLASSES.has(el.class) &&
    !(el.class === 'PowerPlant' && el.nType !== POWER_PLANT_HYDRO)
  )
}

// One of 0, 90, 180, -90 for a multiple of 90.
function normalizeOrient(a: number): number {
  const r = ((a % 360) + 360) % 360
  return r === 270 ? -90 : r
}

function updateElementsInPlace(
  diagram: Diagram,
  ids: Iterable<number>,
  symbols: ElementSymbol[],
  change: (el: DiagramElement) => Partial<DiagramElement> | null,
): Diagram {
  let d = diagram
  for (const id of ids) {
    const el = d.elements.find(e => e.id === id)
    const fields = el ? change(el) : null
    if (!el || !fields) continue
    const next = { ...el, ...fields }
    d = fitElementPorts({ ...d, elements: d.elements.map(e => (e === el ? next : e)) }, id, symbols, true)
  }
  return d
}

/** Turns each element of ids that canRotate by 90° about its own anchor,
 * clockwise or not, its ports and wire ends following. Others are skipped.
 * Returns diagram itself when none turned. */
export function rotateElements(diagram: Diagram, ids: Iterable<number>, symbols: ElementSymbol[], clockwise: boolean): Diagram {
  return updateElementsInPlace(diagram, ids, symbols, el =>
    canRotate(el) ? { orient: normalizeOrient((el.orient ?? 0) + (clockwise ? 90 : -90)) } : null,
  )
}

/** labelRotation keeps an angle in degrees in (-180, 180], as a label's rotate is stored. */
export function labelRotation(angle: number): number {
  let a = angle % 360
  if (a > 180) a -= 360
  else if (a <= -180) a += 360
  return a
}

/** Turns each label of ids by 90° about its own anchor, clockwise or not. Returns diagram itself when ids holds no
 * label. */
export function rotateLabels(diagram: Diagram, ids: Iterable<number>, clockwise: boolean): Diagram {
  const turn = new Set(ids)
  if (!diagram.labels.some(l => turn.has(l.id))) return diagram
  return {
    ...diagram,
    labels: diagram.labels.map(l =>
      turn.has(l.id) ? { ...l, rotate: labelRotation((l.rotate ?? 0) + (clockwise ? 90 : -90)) || undefined } : l,
    ),
  }
}

/** Flips Mirror on each element of ids that canMirror, its ports and wire
 * ends following. Others are skipped. Returns diagram itself when none
 * flipped. */
export function mirrorElements(diagram: Diagram, ids: Iterable<number>, symbols: ElementSymbol[]): Diagram {
  return updateElementsInPlace(diagram, ids, symbols, el => (canMirror(el) ? { mirror: !el.mirror || undefined } : null))
}

// ---------------------------------------------------------------------------
// Wire jumps on a new buswork wire
// ---------------------------------------------------------------------------

const WIRE_JUMP_SHAPE = '14'
// A jump over a busbar is one size step larger (terminals ±14 instead of ±10).
const WIRE_JUMP_BUSBAR_STEP = 1
const CROSSING_EPS = 1e-6
// Lines a buswork wire hops over besides busbars and other buswork; the buswork wire is always the one cut.
const JUMPED_LINE_KINDS: ReadonlySet<ConnectorKind> = new Set<ConnectorKind>(['OverheadLine', 'CableLine', 'LinkToObject'])

/** Where segment a→b crosses segment p→q through both interiors (not at an end, not along it): the point and its
 * distance from a, or null. */
function segmentCrossing(a: Point, b: Point, p: Point, q: Point): { at: Point; along: number } | null {
  const rx = b.x - a.x
  const ry = b.y - a.y
  const sx = q.x - p.x
  const sy = q.y - p.y
  const den = rx * sy - ry * sx
  if (Math.abs(den) < CROSSING_EPS) return null
  const t = ((p.x - a.x) * sy - (p.y - a.y) * sx) / den
  const u = ((p.x - a.x) * ry - (p.y - a.y) * rx) / den
  if (t <= CROSSING_EPS || t >= 1 - CROSSING_EPS || u <= CROSSING_EPS || u >= 1 - CROSSING_EPS) return null
  return { at: { x: a.x + t * rx, y: a.y + t * ry }, along: t * Math.hypot(rx, ry) }
}

/** Puts a Wire jump (shape 14) into the new buswork wire connectorId wherever it crosses a busbar, another
 * buswork wire, an overhead or cable line or a link to object of a different voltage class (another buswork wire of
 * the same class too with the diagram's editor.jumpSameVoltage, else jumpSameVoltageDefault): the wire is cut around the crossing and its pieces end on the jump's
 * two ports, so it hops over the other line without joining it. A jump over a busbar is size step 1. A crossing too
 * close to a bend or end of the wire, or to the previous jump, for the jump to fit on one straight run is left as a
 * plain crossing. Returns diagram unchanged when there is nothing to do. */
export function addCrossingJumps(
  diagram: Diagram,
  connectorId: number,
  symbols: ElementSymbol[],
  jumpSameVoltageDefault = false,
): Diagram {
  const wire = diagram.connectors.find(c => c.id === connectorId)
  const symbol = symbols.find(s => s.shape === WIRE_JUMP_SHAPE)
  if (!wire || !symbol || wire.kind !== 'BusWork' || wire.voltage == null || wire.points.length < 2) return diagram

  const others: { points: Point[]; step: number }[] = []
  for (const e of diagram.elements) {
    if (e.class === 'BusBarSection' && e.points && e.voltage != null && e.voltage !== wire.voltage) {
      others.push({ points: e.points, step: WIRE_JUMP_BUSBAR_STEP })
    }
  }
  const sameVoltage = diagram.editor?.jumpSameVoltage ?? jumpSameVoltageDefault
  for (const c of diagram.connectors) {
    const jumped = c.kind === 'BusWork' || JUMPED_LINE_KINDS.has(c.kind)
    const otherVoltage = c.voltage !== wire.voltage || (sameVoltage && c.kind === 'BusWork')
    if (c.id !== wire.id && jumped && c.voltage != null && otherVoltage) {
      others.push({ points: c.points, step: 0 })
    }
  }

  // The jump's half length at a size step: its farthest terminal from the anchor.
  const halfAt = (step: number) => {
    const probe: DiagramElement = { id: 0, class: 'NonIntersection', shape: WIRE_JUMP_SHAPE, layer: 0, x: 0, y: 0, scale: step }
    return Math.max(...(symbolTerminals(probe, symbols) ?? []).map(t => Math.hypot(t.x, t.y)))
  }

  type Crossing = { segment: number; at: Point; along: number; step: number }
  const found: Crossing[] = []
  let start = 0
  const pts = wire.points
  for (let k = 0; k + 1 < pts.length; k++) {
    for (const o of others) {
      for (let i = 0; i + 1 < o.points.length; i++) {
        const x = segmentCrossing(pts[k], pts[k + 1], o.points[i], o.points[i + 1])
        if (x) found.push({ segment: k, at: x.at, along: start + x.along, step: o.step })
      }
    }
    start += Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].y - pts[k].y)
  }
  found.sort((a, b) => a.along - b.along || b.step - a.step)

  const ids = new IdSequence(diagram)
  const jumps: DiagramElement[] = []
  const nodes: DiagramNode[] = []
  const pieces: Connector[] = []
  let from = wire.from
  let rest = pts
  let restStart = -Infinity
  let restSegment = 0
  for (const c of found) {
    const half = halfAt(c.step)
    const a = pts[c.segment]
    const b = pts[c.segment + 1]
    const segStart = c.along - Math.hypot(c.at.x - a.x, c.at.y - a.y)
    const segEnd = segStart + Math.hypot(b.x - a.x, b.y - a.y)
    // The jump must lie inside one straight run, clear of the previous jump and of the run's ends.
    if (!Number.isFinite(half) || c.along - half <= Math.max(segStart, restStart) + CROSSING_EPS) continue
    if (c.along + half >= segEnd - CROSSING_EPS) continue

    const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    let orient = Math.round(angle * 1e6) / 1e6
    while (orient >= 90) orient -= 180
    while (orient < -90) orient += 180
    const at = roundPoint(c.at)
    const jump: DiagramElement = {
      id: ids.take(),
      class: 'NonIntersection',
      shape: WIRE_JUMP_SHAPE,
      layer: wire.layer,
      voltage: wire.voltage,
      x: at.x,
      y: at.y,
      ...(orient !== 0 ? { orient } : {}),
      ...(c.step !== 0 ? { scale: c.step } : {}),
    }
    jump.name = `${symbol.name}-${jump.id}`
    const terminals = (symbolTerminals(jump, symbols) ?? []).map(roundPoint)
    if (terminals.length !== 2) continue
    const dist = (p: Point) => Math.hypot(p.x - a.x, p.y - a.y)
    const [near, far] = dist(terminals[0]) <= dist(terminals[1]) ? [0, 1] : [1, 0]
    const portNodes = terminals.map(t => ({ id: ids.take(), x: t.x, y: t.y }))
    jump.ports = portNodes.map((n, i) => ({ name: String(i + 1), node: n.id }))

    const headPoints = simplifyOrthogonalPath([...rest.slice(0, c.segment - restSegment + 1), terminals[near]])
    pieces.push({ ...wire, id: pieces.length === 0 ? wire.id : ids.take(), from, to: portNodes[near].id, points: headPoints })
    jumps.push(jump)
    nodes.push(...portNodes)
    from = portNodes[far].id
    rest = [terminals[far], ...pts.slice(c.segment + 1)]
    restStart = c.along + half
    restSegment = c.segment
  }
  if (jumps.length === 0) return diagram
  pieces.push({ ...wire, id: ids.take(), from, to: wire.to, points: simplifyOrthogonalPath(rest) })
  for (const p of pieces) {
    if (p.id !== wire.id) p.name = defaultConnectorName(p.kind, p.id)
  }

  return {
    ...diagram,
    lastId: ids.lastId,
    nodes: [...diagram.nodes, ...nodes],
    elements: [...diagram.elements, ...jumps],
    connectors: diagram.connectors.flatMap(c => (c.id === wire.id ? pieces : [c])),
  }
}

function samePoints(a: Point[] | undefined, b: Point[] | undefined): boolean {
  if (a === b) return true
  if (!a || !b || a.length !== b.length) return false
  return a.every((p, i) => p.x === b[i].x && p.y === b[i].y)
}

/** Applies addCrossingJumps after the edit prev → next to every buswork wire it touched: one that is new or whose
 * points or voltage changed, and one crossed by a busbar, overhead or cable line or link to object that is new or
 * whose points or voltage changed. Lines the edit left alone keep their crossings as they are. */
export function jumpChangedCrossings(
  prev: Diagram,
  next: Diagram,
  symbols: ElementSymbol[],
  jumpSameVoltageDefault = false,
): Diagram {
  if (next === prev || (next.connectors === prev.connectors && next.elements === prev.elements)) return next
  const oldWires = new Map(prev.connectors.map(c => [c.id, c]))
  const oldElements = new Map(prev.elements.map(e => [e.id, e]))
  const wires = new Set<number>()
  for (const c of next.connectors) {
    if (c.kind !== 'BusWork') continue
    const old = oldWires.get(c.id)
    if (!old || old.voltage !== c.voltage || !samePoints(old.points, c.points)) wires.add(c.id)
  }
  const changedLines: { points: Point[]; voltage: number }[] = []
  for (const bus of next.elements) {
    if (bus.class !== 'BusBarSection' || !bus.points || bus.voltage == null) continue
    const old = oldElements.get(bus.id)
    if (old && old.voltage === bus.voltage && samePoints(old.points, bus.points)) continue
    changedLines.push({ points: bus.points, voltage: bus.voltage })
  }
  for (const c of next.connectors) {
    if (!JUMPED_LINE_KINDS.has(c.kind) || c.voltage == null) continue
    const old = oldWires.get(c.id)
    if (old && old.voltage === c.voltage && samePoints(old.points, c.points)) continue
    changedLines.push({ points: c.points, voltage: c.voltage })
  }
  for (const { points: line, voltage } of changedLines) {
    for (const c of next.connectors) {
      if (c.kind !== 'BusWork' || wires.has(c.id) || c.voltage == null || c.voltage === voltage) continue
      const crosses = c.points.some(
        (a, k) =>
          k + 1 < c.points.length &&
          line.some((p, i) => i + 1 < line.length && segmentCrossing(a, c.points[k + 1], p, line[i + 1]) !== null),
      )
      if (crosses) wires.add(c.id)
    }
  }
  let d = next
  for (const id of wires) d = addCrossingJumps(d, id, symbols, jumpSameVoltageDefault)
  return d
}

/** Whether busbar busId's port on Node nodeId may be removed: nothing else is attached to that Node and it lies
 * away from both ends of the busbar's line. */
export function canRemoveBusbarPort(diagram: Diagram, busId: number, nodeId: number): boolean {
  const bus = diagram.elements.find(e => e.id === busId)
  const node = diagram.nodes.find(n => n.id === nodeId)
  if (!bus || bus.class !== 'BusBarSection' || !bus.points || bus.points.length < 2 || !node) return false
  if (samePoint(node, bus.points[0]) || samePoint(node, bus.points[bus.points.length - 1])) return false
  const used =
    diagram.connectors.some(c => c.from === nodeId || c.to === nodeId) ||
    diagram.elements.some(e => e.id !== busId && (e.ports ?? []).some(p => p.node === nodeId))
  return !used && (bus.ports ?? []).filter(p => p.node === nodeId).length === 1
}

/** Removes busbar busId's unused port on Node nodeId (see canRemoveBusbarPort) and that Node, renumbering the
 * remaining ports "1"…"N". Returns diagram unchanged when the port can't be removed. */
export function removeBusbarPort(diagram: Diagram, busId: number, nodeId: number): Diagram {
  if (!canRemoveBusbarPort(diagram, busId, nodeId)) return diagram
  return {
    ...diagram,
    nodes: diagram.nodes.filter(n => n.id !== nodeId),
    elements: diagram.elements.map(e =>
      e.id === busId
        ? { ...e, ports: e.ports!.filter(p => p.node !== nodeId).map((p, i) => ({ ...p, name: String(i + 1) })) }
        : e,
    ),
  }
}

/** The BusWork wires that only repeat a stretch of a busbar: every point on the busbar's line, both ends on ports of
 * that busbar, and one end's Node used by nothing but that port and the wire (a stub left by moving a feeder's wire).
 * Wires carrying a device on either end are never listed. */
function busStubWires(diagram: Diagram): Connector[] {
  const uses = new Map<number, number>()
  const use = (id: number) => uses.set(id, (uses.get(id) ?? 0) + 1)
  for (const e of diagram.elements) for (const p of e.ports ?? []) use(p.node)
  for (const c of diagram.connectors) {
    use(c.from)
    use(c.to)
  }
  return diagram.connectors.filter(c => {
    if (c.kind !== 'BusWork' || c.from === c.to || c.points.length < 2) return false
    return diagram.elements.some(bus => {
      const pts = bus.points
      if (bus.class !== 'BusBarSection' || !pts || pts.length < 2) return false
      const ports = new Set((bus.ports ?? []).map(p => p.node))
      if (!ports.has(c.from) || !ports.has(c.to)) return false
      if (uses.get(c.from) !== 2 && uses.get(c.to) !== 2) return false
      return c.points.every(p => pts.some((a, i) => i + 1 < pts.length && isOnSegment(p, a, pts[i + 1])))
    })
  })
}

/** Removes the BusWork wires lying along a busbar between two of its own ports where one end's Node serves nothing
 * else (busStubWires), with that busbar Port and Node. Moving a feeder's BusWork can leave such stubs; the busbar
 * conducts along its whole length, so the wire adds no connection. Returns diagram itself when there is none, and
 * how many wires went. */
export function removeBusStubs(diagram: Diagram): { diagram: Diagram; removed: number } {
  let d = diagram
  let removed = 0
  for (let stubs = busStubWires(d); stubs.length > 0; stubs = busStubWires(d)) {
    d = removeConnector(d, stubs[0].id)
    removed++
  }
  return { diagram: d, removed }
}

/** Whether id is held by any node, element, connector, label, digital device, bar instrument, voltage class, layer or
 * function of diagram. */
export function idInUse(diagram: Diagram, id: number): boolean {
  const held = (list: { id: number }[] | undefined) => !!list && list.some(x => x.id === id)
  return (
    held(diagram.nodes) ||
    held(diagram.elements) ||
    held(diagram.connectors) ||
    held(diagram.labels) ||
    held(diagram.digitalDevices) ||
    held(diagram.barInstruments) ||
    held(diagram.voltageClasses) ||
    held(diagram.layers) ||
    held(diagram.functions)
  )
}

/** Gives the item of the given kind and id the id newId, the labels linked to it (For) following. Returns diagram
 * itself when newId is not a whole number from 1 to 2147483647, is held by anything else (idInUse) or no such item
 * exists. */
export function setItemId(
  diagram: Diagram,
  kind: 'element' | 'connector' | 'label' | 'digitalDevice' | 'barInstrument',
  id: number,
  newId: number,
): Diagram {
  if (id === newId) return diagram
  if (!Number.isInteger(newId) || newId <= 0 || newId > 2147483647 || idInUse(diagram, newId)) return diagram
  const rename = <T extends { id: number }>(list: T[]): T[] => list.map(x => (x.id === id ? { ...x, id: newId } : x))
  const key = ({ element: 'elements', connector: 'connectors', label: 'labels', digitalDevice: 'digitalDevices', barInstrument: 'barInstruments' } as const)[kind]
  if (!diagram[key].some(x => x.id === id)) return diagram
  let next: Diagram = { ...diagram, [key]: rename(diagram[key] as { id: number }[]), lastId: Math.max(diagram.lastId ?? 0, newId) }
  if (kind === 'element' || kind === 'connector') {
    next = { ...next, labels: next.labels.map(l => (l.for === id ? { ...l, for: newId } : l)) }
  }
  return next
}

const JUNCTION_POINT_SHAPE = '7'

/** The Nodes where a busbar's port meets a buswork wire's end. */
function busbarBusworkNodes(diagram: Diagram): Set<number> {
  const busNodes = new Set<number>()
  for (const e of diagram.elements) if (e.class === 'BusBarSection') for (const p of e.ports ?? []) busNodes.add(p.node)
  const out = new Set<number>()
  for (const c of diagram.connectors) {
    if (c.kind !== 'BusWork') continue
    if (busNodes.has(c.from)) out.add(c.from)
    if (busNodes.has(c.to)) out.add(c.to)
  }
  return out
}

/** Puts a Junction point (shape 7) on every busbar–buswork connection the edit prev → next created, unless one is
 * there already: on that Node, with the busbar's voltage class and layer. Connections that existed before are left
 * as they are. */
export function addJunctionPoints(prev: Diagram, next: Diagram, symbols: ElementSymbol[]): Diagram {
  if (next === prev || (next.connectors === prev.connectors && next.elements === prev.elements)) return next
  const symbol = symbols.find(s => s.shape === JUNCTION_POINT_SHAPE)
  if (!symbol) return next
  const before = busbarBusworkNodes(prev)
  const fresh = [...busbarBusworkNodes(next)].filter(n => !before.has(n))
  if (fresh.length === 0) return next
  const nodes = new Map(next.nodes.map(n => [n.id, n]))
  const ids = new IdSequence(next)
  const added: DiagramElement[] = []
  for (const nodeId of fresh) {
    const node = nodes.get(nodeId)
    if (!node) continue
    const hasDot = next.elements.some(
      e => e.class === 'JunctionPoint' && ((e.ports ?? []).some(p => p.node === nodeId) || samePoint(e, node)),
    )
    if (hasDot) continue
    const bus = next.elements.find(e => e.class === 'BusBarSection' && (e.ports ?? []).some(p => p.node === nodeId))!
    const id = ids.take()
    added.push({
      id,
      class: 'JunctionPoint',
      shape: JUNCTION_POINT_SHAPE,
      name: `${symbol.name}-${id}`,
      layer: bus.layer,
      ...(bus.voltage != null ? { voltage: bus.voltage } : {}),
      x: node.x,
      y: node.y,
      ports: [{ name: '1', node: nodeId }],
    })
  }
  if (added.length === 0) return next
  return { ...next, lastId: ids.lastId, elements: [...next.elements, ...added] }
}

// ---- SCADA bindings ----

/** An item that carries bindings. */
export interface BindingTarget {
  kind: DataEditorKind
  id: number
}

type BindingFields = { bindings?: Binding[]; precision?: number; features?: string; componentType?: string }

/** The diagram list holding each kind of bindable item. */
const BINDABLE_LISTS = {
  element: 'elements',
  digitaldevice: 'digitalDevices',
  barinstrument: 'barInstruments',
  label: 'labels',
  connector: 'connectors',
} as const satisfies Record<BindingTarget['kind'], keyof Diagram>

/** Maps every bindable item through fn; a list (and the diagram) whose items fn returns unchanged keeps its object. */
export function mapBindables(
  diagram: Diagram,
  fn: <T extends BindingFields & { id: number }>(item: T, kind: BindingTarget['kind']) => T,
): Diagram {
  let next: Diagram | null = null
  for (const [kind, key] of Object.entries(BINDABLE_LISTS) as [BindingTarget['kind'], (typeof BINDABLE_LISTS)[BindingTarget['kind']]][]) {
    const list = diagram[key] as (BindingFields & { id: number })[]
    let changed = false
    const out = list.map(item => {
      const r = fn(item, kind)
      if (r !== item) changed = true
      return r
    })
    if (changed) next = { ...(next ?? diagram), [key]: out }
  }
  return next ?? diagram
}

function cleanBindable<T extends BindingFields>(item: T): T {
  if (!item.bindings?.length) delete item.bindings
  if (!item.precision) delete item.precision
  if (!item.features) delete item.features
  if (!item.componentType) delete item.componentType
  return item
}

// patchBindable applies patch to the target's binding fields; every other entry keeps its object.
function patchBindable(diagram: Diagram, target: BindingTarget, patch: (item: BindingFields) => BindingFields): Diagram {
  return mapBindables(diagram, (item, kind) =>
    kind === target.kind && item.id === target.id ? cleanBindable({ ...item, ...patch(item) }) : item,
  )
}

/** Binds the target: binding replaces the target's binding of the same kind. */
export function setItemBinding(diagram: Diagram, target: BindingTarget, binding: Binding): Diagram {
  return patchBindable(diagram, target, item => ({
    bindings: [...(item.bindings ?? []).filter(b => b.kind !== binding.kind), binding],
  }))
}

/** Binds the target with every binding of bindings at once (one undo step), each replacing the target's binding of
 * its kind. */
export function setItemBindings(diagram: Diagram, target: BindingTarget, bindings: Binding[]): Diagram {
  const kinds = new Set(bindings.map(b => b.kind))
  return patchBindable(diagram, target, item => ({
    bindings: [...(item.bindings ?? []).filter(b => !kinds.has(b.kind)), ...bindings.map(normalizeBinding)],
  }))
}

/** Changes fields of the target's binding of kind (option, scale); scale 0 or 1 is stored as unset. */
export function updateItemBinding(
  diagram: Diagram,
  target: BindingTarget,
  kind: BindingKind,
  patch: Partial<Pick<Binding, 'option' | 'scale'>>,
): Diagram {
  return patchBindable(diagram, target, item => ({
    bindings: (item.bindings ?? []).map(b => (b.kind === kind ? normalizeBinding({ ...b, ...patch }) : b)),
  }))
}

/** Removes the target's binding of kind. */
export function removeItemBinding(diagram: Diagram, target: BindingTarget, kind: BindingKind): Diagram {
  return patchBindable(diagram, target, item => ({ bindings: (item.bindings ?? []).filter(b => b.kind !== kind) }))
}

/** Removes the bindings of kinds from every target (one edit); items that lose nothing keep their reference. */
export function removeBindingKinds(diagram: Diagram, targets: BindingTarget[], kinds: BindingKind[]): Diagram {
  const drop = new Set(kinds)
  const ids = new Set(targets.map(t => `${t.kind}:${t.id}`))
  return mapBindables(diagram, (item, kind) => {
    if (!ids.has(`${kind}:${item.id}`) || !item.bindings?.some(b => drop.has(b.kind))) return item
    const next: typeof item = { ...item, bindings: item.bindings.filter(b => !drop.has(b.kind)) }
    if (!next.bindings?.length) delete next.bindings
    return next
  })
}

/** Removes the target's bindings of source, its precision, features and component type; bindings of other sources
 * stay. */
export function removeAllItemBindings(diagram: Diagram, target: BindingTarget, source: string): Diagram {
  return patchBindable(diagram, target, item => ({
    bindings: (item.bindings ?? []).filter(b => b.source !== source),
    precision: undefined,
    features: undefined,
    componentType: undefined,
  }))
}

/** Sets the target's precision (decimal places, 0 = unset), features (comma-separated aliases) and/or component type
 * ("" = by shape). */
export function setItemBindingExtras(
  diagram: Diagram,
  target: BindingTarget,
  patch: { precision?: number; features?: string; componentType?: string },
): Diagram {
  return patchBindable(diagram, target, () => patch)
}

/** Sets (or, with undefined, clears) the object the whole diagram is bound to. */
/** Links the diagram to scheme, or with undefined unlinks it. */
export function setDiagramScheme(diagram: Diagram, scheme: SchemeRef | undefined): Diagram {
  const next = { ...diagram, scheme }
  if (!scheme) delete next.scheme
  return next
}

export function setDiagramObject(diagram: Diagram, object: Binding | undefined): Diagram {
  const next = { ...diagram, object }
  if (!object) delete next.object
  return next
}

/** An item's bindings of one source, with its precision and features, as an import sets them. */
export interface ImportedItem {
  target: BindingTarget
  bindings: Binding[]
  precision?: number
  features?: string
  componentType?: string
}

/** Sets each item's bindings of source, precision, features and component type to the imported ones (no bindings: cleared); its
 * bindings of other sources stay. object sets the diagram's object (null removes it, undefined leaves it). Items not
 * listed keep their object. What is applied matches the provider: no export statuses, no pending deletions (the edit
 * goes through updateDiagram with untracked). */
export function applyImportedBindings(diagram: Diagram, source: string, items: ImportedItem[], object?: Binding | null): Diagram {
  const byTarget = new Map(items.map(i => [`${i.target.kind}:${i.target.id}`, i]))
  let next = mapBindables(diagram, (item, kind) => {
    const imported = byTarget.get(`${kind}:${item.id}`)
    if (!imported) return item
    const applied = cleanBindable({
      ...item,
      bindings: [...(item.bindings ?? []).filter(b => b.source !== source), ...imported.bindings.map(normalizeBinding)],
      precision: imported.precision,
      features: imported.features,
      componentType: imported.componentType,
    }) as typeof item & { componentEdited?: boolean }
    delete applied.componentEdited
    return applied
  })
  if (object !== undefined) next = setDiagramObject(next, object ? normalizeBinding(object) : undefined)
  const applied = new Set(items.map(i => i.target.id))
  if (object !== undefined) applied.add(0)
  const deleted = next.deletedBindings?.filter(x => x.source !== source || !applied.has(x.item))
  if (deleted?.length !== next.deletedBindings?.length) next = { ...next, deletedBindings: deleted?.length ? deleted : undefined }
  return next
}

function normalizeBinding(b: Binding): Binding {
  const { status: _, ...next } = b
  if (!next.scale || next.scale === 1) delete next.scale
  if (!next.option) delete next.option
  return next
}

/** A binding of source made from a resolved object, of kind with option. */
export function bindingFromResolved(source: string, obj: BindingResolved, kind: BindingKind, option?: string): Binding {
  return normalizeBinding({
    source,
    kind,
    ref: obj.ref,
    option,
    name: obj.name || undefined,
    type: obj.typeName || obj.type || undefined,
    uid: obj.uid || undefined,
  })
}

/** A binding that no longer resolves, found by refreshBindings. */
export interface StaleBinding {
  target: BindingTarget | null
  kind: BindingKind | null
  ref: string
}

/** The refs of every binding of source (the diagram object included). */
export function bindingRefs(diagram: Diagram, source: string): string[] {
  const refs = new Set<string>()
  const add = (bs?: Binding[]) => bs?.forEach(b => b.source === source && refs.add(b.ref))
  mapBindables(diagram, item => {
    add(item.bindings)
    return item
  })
  if (diagram.object) add([diagram.object])
  return [...refs]
}

/** Updates the cached name, type and uid of every binding of source from objects (ref → object); only items whose
 * cache changes get a new object. Returns the diagram, how many bindings changed, and the bindings whose ref is in
 * missing (null target: the diagram object). */
export function refreshBindings(
  diagram: Diagram,
  source: string,
  objects: Record<string, BindingResolved>,
  missing: string[],
): { diagram: Diagram; updated: number; stale: StaleBinding[] } {
  const gone = new Set(missing)
  const stale: StaleBinding[] = []
  let updated = 0
  const refresh = (b: Binding, target: BindingTarget | null): Binding => {
    if (b.source !== source) return b
    if (gone.has(b.ref)) {
      stale.push({ target, kind: target ? b.kind : null, ref: b.ref })
      return b
    }
    const obj = objects[b.ref]
    if (!obj) return b
    const fresh = bindingFromResolved(source, obj, b.kind, b.option)
    if (b.scale) fresh.scale = b.scale
    if (fresh.name === b.name && fresh.type === b.type && fresh.uid === b.uid) return b
    updated++
    return fresh
  }
  let next = mapBindables(diagram, (item, kind) => {
    if (!item.bindings?.length) return item
    const bs = item.bindings.map(b => refresh(b, { kind, id: item.id }))
    if (bs.every((b, i) => b === item.bindings![i])) return item
    return { ...item, bindings: bs }
  })
  const object = diagram.object ? refresh(diagram.object, null) : undefined
  if (object !== diagram.object) next = { ...next, object }
  return { diagram: next, updated, stale }
}

const MRID_CONNECTORS: ReadonlySet<string> = new Set(['BusWork', 'OverheadLine', 'CableLine', 'LinkToObject'])

/** diagram with an mRID on every equipment item that lacks one, and a new one on every holder of an mRID but the one
 * with the lowest id (ids only grow, so that is the original): an element with ports or windings, each transformer
 * winding, and a BusWork, OverheadLine, CableLine or LinkToObject connector. The same rule as slddoc EnsureMRIDs; an
 * mRID that is present and unique is never replaced, and untouched items keep their reference (diagram itself when
 * nothing is missing). */
export function ensureMrids(diagram: Diagram): Diagram {
  type Slot = { id: number; sub: number; held: string | undefined; set: (mrid: string) => void }
  const slots: Slot[] = []
  const elementMrid = new Map<number, string>()
  const windingMrid = new Map<string, string>()
  const connectorMrid = new Map<number, string>()
  for (const e of diagram.elements) {
    if (!(e.ports?.length || e.windings?.length)) continue
    slots.push({ id: e.id, sub: 0, held: e.mrid, set: m => elementMrid.set(e.id, m) })
    e.windings?.forEach((w, i) =>
      slots.push({ id: e.id, sub: i + 1, held: w.mrid, set: m => windingMrid.set(`${e.id}:${i}`, m) }),
    )
  }
  for (const c of diagram.connectors) {
    if (MRID_CONNECTORS.has(c.kind)) slots.push({ id: c.id, sub: 0, held: c.mrid, set: m => connectorMrid.set(c.id, m) })
  }
  slots.sort((a, b) => a.id - b.id || a.sub - b.sub)
  const seen = new Set<string>()
  for (const s of slots) {
    if (!s.held || seen.has(s.held)) {
      const fresh = newMrid()
      s.set(fresh)
      seen.add(fresh)
    } else {
      seen.add(s.held)
    }
  }
  if (elementMrid.size + windingMrid.size + connectorMrid.size === 0) return diagram
  return {
    ...diagram,
    elements: diagram.elements.map(e => {
      const mrid = elementMrid.get(e.id)
      const windings = e.windings?.map((w, i) => {
        const m = windingMrid.get(`${e.id}:${i}`)
        return m ? { ...w, mrid: m } : w
      })
      if (!mrid && !(windings && windings.some((w, i) => w !== e.windings![i]))) return e
      return { ...e, ...(mrid ? { mrid } : {}), ...(windings ? { windings } : {}) }
    }),
    connectors: diagram.connectors.map(c => {
      const mrid = connectorMrid.get(c.id)
      return mrid ? { ...c, mrid } : c
    }),
  }
}

/** The mRIDs the equipment of diagram holds (elements, their windings, connectors). */
export function heldMrids(diagram: Diagram): Set<string> {
  const out = new Set<string>()
  for (const e of diagram.elements) {
    if (e.mrid) out.add(e.mrid)
    for (const w of e.windings ?? []) if (w.mrid) out.add(w.mrid)
  }
  for (const c of diagram.connectors) if (c.mrid) out.add(c.mrid)
  return out
}

/** Why setItemMrid refuses: the new mRID is empty, or another item of the diagram holds it. */
export type MridRefusal = 'empty' | 'taken'

/** The item whose mRID is set: an element or connector by id, or one of an element's transformer windings. */
export interface MridTarget {
  kind: 'element' | 'connector'
  id: number
  winding?: number
}

/** Whether mrid (trimmed) could be given to target: null when it can, else why not. Holding the target's own current
 * mRID is allowed (nothing changes). */
export function mridRefusal(diagram: Diagram, target: MridTarget, mrid: string): MridRefusal | null {
  const m = mrid.trim()
  if (!m) return 'empty'
  const current = currentMrid(diagram, target)
  if (m !== current && heldMrids(diagram).has(m)) return 'taken'
  return null
}

function currentMrid(diagram: Diagram, target: MridTarget): string | undefined {
  if (target.kind === 'connector') return diagram.connectors.find(c => c.id === target.id)?.mrid
  const e = diagram.elements.find(x => x.id === target.id)
  return target.winding === undefined ? e?.mrid : e?.windings?.[target.winding]?.mrid
}

/** diagram with the mRID of target replaced by mrid, deliberately (the user's "Set mRID"): the only edit besides
 * creation and Save As that changes an mRID. The change is recorded in diagram.mridChanges for the server to write
 * into the next save's history revision. diagram itself when mrid is refused (mridRefusal) or the same. */
export function setItemMrid(diagram: Diagram, target: MridTarget, mrid: string): Diagram {
  const m = mrid.trim()
  const from = currentMrid(diagram, target)
  if (mridRefusal(diagram, target, m) || m === from) return diagram
  const change = { item: target.id, ...(target.winding !== undefined ? { winding: target.winding + 1 } : {}), ...(from ? { from } : {}), to: m }
  const mridChanges = [...(diagram.mridChanges ?? []), change]
  if (target.kind === 'connector') {
    return { ...diagram, mridChanges, connectors: diagram.connectors.map(c => (c.id === target.id ? { ...c, mrid: m } : c)) }
  }
  return {
    ...diagram,
    mridChanges,
    elements: diagram.elements.map(e => {
      if (e.id !== target.id) return e
      if (target.winding === undefined) return { ...e, mrid: m }
      return { ...e, windings: e.windings?.map((w, i) => (i === target.winding ? { ...w, mrid: m } : w)) }
    }),
  }
}

/** diagram with the name of the element or connector id replaced by name (the Check names fix), and the text of the
 * labels For an element that showed its old name or designation; diagram itself when nothing changes. */
export function setItemName(diagram: Diagram, kind: 'element' | 'connector', id: number, name: string): Diagram {
  if (kind === 'connector') {
    if (diagram.connectors.find(c => c.id === id)?.name === name) return diagram
    return { ...diagram, connectors: diagram.connectors.map(c => (c.id === id ? { ...c, name } : c)) }
  }
  const old = diagram.elements.find(e => e.id === id)?.name
  if (old === name) return diagram
  const format = diagram.editor?.designationFormat
  const labels = diagram.labels.map(l => {
    if (l.for !== id || old === undefined) return l
    if (l.text === old) return { ...l, text: name }
    if (l.text === designationText(old, format)) return { ...l, text: designationText(name, format) }
    return l
  })
  return { ...diagram, elements: diagram.elements.map(e => (e.id === id ? { ...e, name } : e)), labels }
}

/** windings with their drawing slots renumbered after one was added or removed: the slots stay in the same order and
 * fill 1..n again, with none written for a winding drawn in its own position. */
export function compactWindingSlots(windings: TransformerWinding[]): TransformerWinding[] {
  if (!windings.some(w => w.slot)) return windings
  const slots = windings.map((w, i) => (w.slot ? w.slot - 1 : i))
  const sorted = [...slots].sort((a, b) => a - b)
  return windings.map((w, i) => {
    const rank = sorted.indexOf(slots[i])
    const { slot: _old, ...rest } = w
    return rank === i ? rest : { ...rest, slot: rank + 1 }
  })
}

/** Why a hierarchy edit is refused (merge, split, delete): both must be connections (or both busbar systems) of one
 * voltage level, and a transformer's paired connection has no merging. */
export type HierarchyRefusal = 'self' | 'kind' | 'level' | 'paired' | 'notEmpty' | 'nothing' | 'all'

function functionById(diagram: Diagram, id: number): DiagramFunction | undefined {
  return (diagram.functions ?? []).find(f => f.id === id)
}

/** Why connection from can't be merged into connection into, or null when it can. */
export function mergeRefusal(diagram: Diagram, from: number, into: number): HierarchyRefusal | null {
  const a = functionById(diagram, from)
  const b = functionById(diagram, into)
  if (!a || !b || a.id === b.id) return 'self'
  if (a.kind === 'voltageLevel' || b.kind === 'voltageLevel' || (a.kind === 'busbar') !== (b.kind === 'busbar')) return 'kind'
  if (a.pair || b.pair) return 'paired'
  if (a.parent !== b.parent) return 'level'
  return null
}

/** Moves the elements ids to function functionId, keeping their names, and pins the assignment (a move is a hand
 * decision). 0 puts them in the Unassigned pool, pinned without a function: the user decided they belong to no
 * connection, so Build hierarchy never assigns them (releasePins lets it). A function left empty stays until it is
 * deleted. */
export function moveElementsToFunction(diagram: Diagram, ids: ReadonlySet<number>, functionId: number): Diagram {
  if (!diagram.elements.some(e => ids.has(e.id) && ((e.function ?? 0) !== functionId || (!functionId && !e.pinned)))) return diagram
  return {
    ...diagram,
    elements: diagram.elements.map(e => (ids.has(e.id) ? { ...e, function: functionId || undefined, pinned: true } : e)),
  }
}

/** A new connection of kind in parent (a voltage level, 0: none), numbered after the highest of its code there, holding
 * the elements elementIds (kept even when none); returns the diagram and the new connection's id. */
export function addFunction(
  diagram: Diagram,
  parent: number,
  kind: DiagramFunction['kind'],
  code: string,
  digits: number,
  elementIds: readonly number[] = [],
): { diagram: Diagram; id: number } {
  const functions = diagram.functions ?? []
  const number = 1 + Math.max(0, ...functions.filter(f => (f.parent ?? 0) === parent && f.code === code).map(f => f.number))
  const ids = new IdSequence(diagram)
  const fn: DiagramFunction = { id: ids.take(), parent: parent || undefined, kind, code, number, digits: digits || undefined, pinned: true }
  const set = new Set(elementIds)
  return {
    diagram: {
      ...diagram,
      lastId: ids.lastId,
      functions: [...functions, fn],
      elements: set.size === 0 ? diagram.elements : diagram.elements.map(e => (set.has(e.id) ? { ...e, function: fn.id, pinned: true } : e)),
    },
    id: fn.id,
  }
}

/** Merges connection from into connection into: its elements move there and it is dropped (mergeRefusal). The elements
 * keep their names. diagram itself when refused. */
export function mergeFunctions(diagram: Diagram, from: number, into: number): Diagram {
  if (mergeRefusal(diagram, from, into)) return diagram
  return {
    ...diagram,
    functions: (diagram.functions ?? [])
      .filter(f => f.id !== from)
      .map(f => (f.parent === from ? { ...f, parent: into } : f.id === into ? { ...f, pinned: true } : f)),
    elements: diagram.elements.map(e => (e.function === from ? { ...e, function: into, pinned: true } : e)),
  }
}

/** Why connection id can't be split with elementIds: none given, or all of its elements (it would be left empty). */
export function splitRefusal(diagram: Diagram, id: number, elementIds: ReadonlySet<number>): HierarchyRefusal | null {
  const own = diagram.elements.filter(e => e.function === id)
  const chosen = own.filter(e => elementIds.has(e.id))
  if (chosen.length === 0) return 'nothing'
  return chosen.length === own.length ? 'all' : null
}

/** Splits the elements elementIds off connection id into a new connection of the same parent and kind (and code);
 * returns the diagram and the new id (0 and diagram itself when refused). The elements keep their names. */
export function splitFunction(diagram: Diagram, id: number, elementIds: ReadonlySet<number>): { diagram: Diagram; id: number } {
  const f = functionById(diagram, id)
  if (!f || splitRefusal(diagram, id, elementIds)) return { diagram, id: 0 }
  const own = diagram.elements.filter(e => e.function === id && elementIds.has(e.id)).map(e => e.id)
  return addFunction(diagram, f.parent ?? 0, f.kind, f.code, f.digits ?? 0, own)
}

/** Removes the empty connections and busbar systems nobody created or edited by hand (not pinned), repeatedly, and the
 * pairing of the one left behind. Voltage levels stay. diagram itself when there are none. */
export function pruneEmptyConnections(diagram: Diagram): Diagram {
  return removeEmpty(diagram, f => !f.pinned)
}

/** Deletes every empty connection and busbar system in voltage level level, pinned or not (one edit). */
export function deleteEmptyConnections(diagram: Diagram, level: number): Diagram {
  const byId = new Map((diagram.functions ?? []).map(f => [f.id, f]))
  const under = (f: DiagramFunction) => {
    for (let g: DiagramFunction | undefined = f, n = 0; g && n < 8; g = g.parent ? byId.get(g.parent) : undefined, n++) {
      if (g.id === level) return true
    }
    return false
  }
  return removeEmpty(diagram, f => under(f))
}

function removeEmpty(diagram: Diagram, removable: (f: DiagramFunction) => boolean): Diagram {
  let functions = diagram.functions ?? []
  for (;;) {
    const used = new Set<number>()
    for (const e of diagram.elements) if (e.function && !isHelper(e)) used.add(e.function)
    for (const f of functions) if (f.parent) used.add(f.parent)
    const kept = functions.filter(f => f.kind === 'voltageLevel' || used.has(f.id) || !removable(f))
    if (kept.length === functions.length) break
    functions = kept
  }
  if (functions.length === (diagram.functions ?? []).length) return diagram
  const ids = new Set(functions.map(f => f.id))
  return {
    ...diagram,
    elements: diagram.elements.map(e => (e.function && !ids.has(e.function) ? { ...e, function: undefined } : e)),
    functions: functions.map(f => (f.pair && !ids.has(f.pair) ? { ...f, pair: undefined } : f)),
  }
}

/** Clears the function of every drawing helper (isHelper): helpers never belong to a connection. diagram itself when
 * none has one. */
export function clearHelperFunctions(diagram: Diagram): Diagram {
  if (!diagram.elements.some(e => e.function && isHelper(e))) return diagram
  return { ...diagram, elements: diagram.elements.map(e => (e.function && isHelper(e) ? { ...e, function: undefined } : e)) }
}

/** Why function id can't be deleted: it holds elements or other functions (move or release them first). */
export function deleteRefusal(diagram: Diagram, id: number): HierarchyRefusal | null {
  const f = functionById(diagram, id)
  if (!f) return 'nothing'
  if (deleteBlockers(diagram, id).length > 0 || (diagram.functions ?? []).some(g => g.parent === id)) return 'notEmpty'
  return null
}

/** The elements that keep connection id from being deleted: its own, not counting drawing helpers (the tree hides
 * them and the delete clears them). */
export function deleteBlockers(diagram: Diagram, id: number): DiagramElement[] {
  return diagram.elements.filter(e => e.function === id && !isHelper(e))
}

/** Deletes an empty connection (deleteRefusal); the connection paired with it becomes unpaired. */
export function deleteFunction(diagram: Diagram, id: number): Diagram {
  if (deleteRefusal(diagram, id)) return diagram
  return {
    ...diagram,
    elements: diagram.elements.map(e => (e.function === id ? { ...e, function: undefined } : e)),
    functions: (diagram.functions ?? []).filter(f => f.id !== id).map(f => (f.pair === id ? { ...f, pair: undefined } : f)),
  }
}

/** Renames voltage class id (its color and elements stay); diagram itself when it already has that name. */
export function renameVoltageClass(diagram: Diagram, id: number, name: string): Diagram {
  if (diagram.voltageClasses.every(vc => vc.id !== id || vc.name === name)) return diagram
  return { ...diagram, voltageClasses: diagram.voltageClasses.map(vc => (vc.id === id ? { ...vc, name } : vc)) }
}

/** Releases the hand decisions: the pin of the elements ids and of the functions functionIds (all pinned ones when
 * both are omitted), so Enumerate may decide them again. diagram itself when nothing was pinned. */
export function releasePins(diagram: Diagram, ids?: ReadonlySet<number>, functionIds?: ReadonlySet<number>): Diagram {
  const all = !ids && !functionIds
  const element = (e: Diagram['elements'][number]) => e.pinned && (all || ids?.has(e.id))
  const fn = (f: DiagramFunction) => f.pinned && (all || functionIds?.has(f.id))
  if (!diagram.elements.some(element) && !(diagram.functions ?? []).some(fn)) return diagram
  return {
    ...diagram,
    elements: diagram.elements.map(e => (element(e) ? { ...e, pinned: undefined } : e)),
    functions: diagram.functions?.map(f => (fn(f) ? { ...f, pinned: undefined } : f)),
  }
}

/** Whether the diagram's equipment names are reference designations: <editor designationFormat> is set (written when
 * designations are assigned), else most of its named equipment is named "=...". */
export function usesDesignations(diagram: Diagram): boolean {
  if (diagram.editor?.designationFormat) return true
  const named = diagram.elements.filter(e => (e.ports?.length ?? 0) > 0 && (e.name ?? '').trim() !== '')
  return named.length > 0 && named.filter(e => (e.name ?? '').startsWith('=')).length * 2 > named.length
}

/** Saves a hierarchy proposal (POST /api/hierarchy/build) into diagram: its functions (new ones, negative ids, get
 * ids here) replace the function list, and the elements without a function get theirs. An element that has a function
 * is never moved, and no name or label changes. */
export function applyHierarchy(diagram: Diagram, h: HierarchyProposal): Diagram {
  const ids = new IdSequence(diagram)
  const remap = new Map<number, number>()
  for (const f of h.functions) if (f.id < 0) remap.set(f.id, ids.take())
  const fresh = (id: number | undefined) => (id === undefined ? undefined : id < 0 ? remap.get(id) : id)
  const functions = h.functions.map(f => ({ ...f, id: fresh(f.id)!, parent: fresh(f.parent), pair: fresh(f.pair) }))
  const known = new Set(functions.map(f => f.id))
  const assigned = new Map(h.assign.map(a => [a.element, fresh(a.function)]))
  return pruneEmptyConnections({
    ...diagram,
    lastId: ids.lastId,
    functions,
    elements: diagram.elements.map(e => {
      if (isHelper(e)) return e.function ? { ...e, function: undefined } : e
      const fn = assigned.get(e.id)
      return fn !== undefined && known.has(fn) && !(e.function && known.has(e.function)) ? { ...e, function: fn } : e
    }),
  })
}

/** What a function is called in the tree: its name, else its kind and number. */
export function functionTitle(f: DiagramFunction, kindLabel: string): string {
  return f.name || `${kindLabel} ${f.number}`
}

/** Whether terminal n (1 or 2) of the AC/DC converter el is a DC side (slddoc's ConverterSideDC). */
export function converterSideIsDC(el: DiagramElement, n: 1 | 2): boolean {
  return n === 1 ? el.sides === 'DC/AC' : el.sides === 'AC/DC'
}

/** el with terminal n of the AC/DC converter set to a DC or AC side. A converter has no DC/DC: turning the other
 * side's DC on too returns null and nothing changes. */
export function setConverterSide(el: DiagramElement, n: 1 | 2, dc: boolean): DiagramElement | null {
  const other = converterSideIsDC(el, n === 1 ? 2 : 1)
  if (dc && other) return null
  const sides: ConverterSides | undefined = dc ? (n === 1 ? 'DC/AC' : 'AC/DC') : other ? (n === 1 ? 'AC/DC' : 'DC/AC') : undefined
  return { ...el, sides }
}
