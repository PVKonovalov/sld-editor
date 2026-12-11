import type { Binding, BindingKind, Diagram, DiagramElement, DiagramFunction, ElementSymbol } from '../types'
import { functionSegment, type BindingTarget } from './diagramOps'
import { elementDisplayName } from './elementCatalogI18n'
import { t, type TranslationKey } from '../i18n'
import { expectsBinding, isHelper } from './helperClasses'
import { BAR_INSTRUMENT_SHAPE, DIGITAL_DEVICE_SHAPE, LABEL_SHAPE } from './paletteItem'

export const BINDING_KINDS: BindingKind[] = ['equipment', 'meas1', 'meas2', 'jump']

export { expectsBinding }

/** A bindable item: an element, digital device, text label or wire, with its shape (a wire: "") and binding fields. */
export interface Bindable {
  target: BindingTarget
  shape: string
  /** An element that is expected to be bound, or a digital device. */
  expected: boolean
  name: string
  bindings?: Binding[]
  precision?: number
  features?: string
  componentType?: string
  /** A wire's connector kind, an element's class. */
  sub?: string
  /** An element's functional unit (DiagramFunction.id). */
  function?: number
}

/** Every bindable item of diagram: elements, digital devices, bar instruments, text labels (named by their first line), wires. */
export function bindables(diagram: Diagram): Bindable[] {
  const out: Bindable[] = []
  const fields = (i: { bindings?: Binding[]; precision?: number; features?: string; componentType?: string }) => ({
    bindings: i.bindings,
    precision: i.precision,
    features: i.features,
    componentType: i.componentType,
  })
  for (const e of diagram.elements) {
    out.push({ target: { kind: 'element', id: e.id }, shape: e.shape, expected: expectsBinding(e), name: e.name ?? '', sub: e.class, function: expectsBinding(e) ? e.function : undefined, ...fields(e) })
  }
  for (const d of diagram.digitalDevices) {
    out.push({ target: { kind: 'digitaldevice', id: d.id }, shape: DIGITAL_DEVICE_SHAPE, expected: true, name: d.name ?? '', ...fields(d) })
  }
  for (const b of diagram.barInstruments) {
    out.push({ target: { kind: 'barinstrument', id: b.id }, shape: BAR_INSTRUMENT_SHAPE, expected: true, name: b.name ?? '', ...fields(b) })
  }
  for (const l of diagram.labels) {
    out.push({ target: { kind: 'label', id: l.id }, shape: LABEL_SHAPE, expected: false, name: l.text.split('\n')[0], ...fields(l) })
  }
  for (const c of diagram.connectors) {
    out.push({ target: { kind: 'connector', id: c.id }, shape: '', expected: false, name: c.name ?? '', sub: c.kind, ...fields(c) })
  }
  return out
}

/** How the overview names the types that aren't element symbols (see overviewTypeNames). */
export interface TypeNames {
  digitalDevice: string
  barInstrument: string
  label: string
  wire: (kind: string) => string
}

const ITEM_TITLE: Record<BindingTarget['kind'], TranslationKey> = {
  element: 'bindings.staleElement',
  digitaldevice: 'bindings.staleDigitalDevice',
  barinstrument: 'bindings.staleBarInstrument',
  label: 'bindings.staleLabel',
  connector: 'bindings.staleWire',
}

/** Names the item target of diagram: "name (id)", or its kind and id when it has no name. */
export function itemTitle(diagram: Diagram, target: BindingTarget): string {
  const name = bindables(diagram).find(b => b.target.kind === target.kind && b.target.id === target.id)?.name
  return name ? `${name} (${target.id})` : t(ITEM_TITLE[target.kind], { id: target.id })
}

/** The overview's type names in the current language. */
export function overviewTypeNames(): TypeNames {
  return {
    digitalDevice: t('overview.digitalDevice'),
    barInstrument: t('overview.barInstrument'),
    label: t('overview.label'),
    wire: kind => t(`connectorKind.${kind}` as TranslationKey),
  }
}

/** The type name of item: its symbol's for an element. */
export function typeName(item: Bindable, bySymbol: Map<string, ElementSymbol>, names: TypeNames): string {
  switch (item.target.kind) {
    case 'element': {
      const symbol = bySymbol.get(item.shape)
      return symbol ? elementDisplayName(symbol) : (item.sub ?? '')
    }
    case 'digitaldevice':
      return names.digitalDevice
    case 'barinstrument':
      return names.barInstrument
    case 'label':
      return names.label
    case 'connector':
      return names.wire(item.sub ?? '')
  }
}

/** One item of the overview and its bindings by kind. */
export interface OverviewRow {
  id: number
  kind: BindingTarget['kind']
  name: string
  typeName: string
  bindings: Partial<Record<BindingKind, Binding>>
  function?: number
  /** A drawing helper listed for its binding: it is never in a connection, whatever its saved function says. */
  helper?: boolean
}

function byKind(bindings: Binding[] | undefined): Partial<Record<BindingKind, Binding>> {
  const out: Partial<Record<BindingKind, Binding>> = {}
  for (const b of bindings ?? []) out[b.kind] = b
  return out
}

/** Returns the overview rows of diagram: the items expected to be bound (elements, digital devices) and every item
 * carrying a binding (text labels and wires included). */
export function overviewRows(diagram: Diagram, symbols: ElementSymbol[], names: TypeNames): OverviewRow[] {
  const bySymbol = new Map(symbols.map(s => [s.shape, s]))
  return bindables(diagram)
    .filter(i => i.expected || i.bindings?.length)
    .map(i => ({
      id: i.target.id,
      kind: i.target.kind,
      name: i.name,
      typeName: typeName(i, bySymbol, names),
      bindings: byKind(i.bindings),
      function: i.function,
      helper: i.target.kind === 'element' && !i.expected,
    }))
}

/** Where each drawing helper (isHelper) is shown: the function of the nearest equipment it touches by topology, going
 * through wires and other helpers, the first in reading order when several are equally near. assign is the function a
 * proposal gives equipment that has none yet. A helper that reaches no equipment in a function is not in the map. */
export function helperHomes(diagram: Diagram, assign: ReadonlyMap<number, number> = new Map()): Map<number, number> {
  const onNode = new Map<number, { elements: DiagramElement[]; wires: number[] }>()
  const at = (n: number) => {
    let v = onNode.get(n)
    if (!v) onNode.set(n, (v = { elements: [], wires: [] }))
    return v
  }
  for (const e of diagram.elements) for (const p of e.ports ?? []) at(p.node).elements.push(e)
  diagram.connectors.forEach((c, i) => {
    at(c.from).wires.push(i)
    at(c.to).wires.push(i)
  })
  const order = new Map(diagram.elements.map((e, i) => [e.id, i]))
  const homes = new Map<number, number>()
  for (const h of diagram.elements) {
    if (!isHelper(h) || !h.ports?.length) continue
    const seen = new Set<number>(h.ports.map(p => p.node))
    let frontier = [...seen]
    const walked = new Set<number>([h.id])
    for (let depth = 0; depth < 64 && frontier.length > 0 && !homes.has(h.id); depth++) {
      const found: DiagramElement[] = []
      const next: number[] = []
      for (const n of frontier) {
        const v = onNode.get(n)
        if (!v) continue
        for (const e of v.elements) {
          if (walked.has(e.id)) continue
          walked.add(e.id)
          if (!isHelper(e)) {
            if (e.function || assign.has(e.id)) found.push(e)
            continue
          }
          for (const p of e.ports ?? []) if (!seen.has(p.node)) (seen.add(p.node), next.push(p.node))
        }
        for (const w of v.wires) {
          const c = diagram.connectors[w]
          for (const m of [c.from, c.to]) if (!seen.has(m)) (seen.add(m), next.push(m))
        }
      }
      if (found.length > 0) {
        found.sort((a, b) => order.get(a.id)! - order.get(b.id)!)
        homes.set(h.id, found[0].function || assign.get(found[0].id)!)
      }
      frontier = next
    }
  }
  return homes
}

/** A node of the overview tree: a function of the hierarchy, an Unassigned pool (pool: the voltage level's id, 0 for the
 * items in no level), or the items in no function (fn null,
 * no pool). It holds its own designation segment, its child nodes and its own rows. */
export interface OverviewNode {
  key: string
  fn: DiagramFunction | null
  segment: string
  children: OverviewNode[]
  rows: OverviewRow[]
  pool?: number
}

const nodeOrder = (a: OverviewNode, b: OverviewNode) =>
  Number(b.fn?.kind === 'busbar') - Number(a.fn?.kind === 'busbar') ||
  (a.fn?.name || a.segment).localeCompare(b.fn?.name || b.segment, undefined, { numeric: true })

const blank = (key: string): OverviewNode => ({ key, fn: null, segment: '', children: [], rows: [] })

/** Returns rows arranged by the hierarchy: voltage level → Unassigned pool, busbar systems and
 * connections (the pool only when it holds elements). An element goes to its row's function; with none, to assign's (a proposal that is not saved yet), else to
 * the pool of its level (pool, from the topology) or of no level. Items other than elements and the elements of no level
 * are in the top pool. Functions with negative ids are only proposed. Drawing helpers are not equipment: one with a binding is listed under
 * the connection it touches (homes), one without is not shown. A connection nobody made by hand (not pinned) with no
 * equipment is hidden. */
export function hierarchyTree(
  functions: DiagramFunction[],
  assign: ReadonlyMap<number, number>,
  rows: OverviewRow[],
  pool: ReadonlyMap<number, number> = new Map(),
  homes: ReadonlyMap<number, number> = new Map(),
): OverviewNode[] {
  const nodes = new Map<number, OverviewNode>()
  for (const f of functions) {
    nodes.set(f.id, { key: `f${f.id}`, fn: f, segment: functionSegment(f), children: [], rows: [] })
  }
  const pools = new Map<number, OverviewNode>()
  const poolOf = (level: number): OverviewNode => {
    let n = pools.get(level)
    if (!n) pools.set(level, (n = { ...blank(`pool${level}`), pool: level }))
    return n
  }
  for (const f of functions) if (f.kind === 'voltageLevel') poolOf(f.id)
  const top = poolOf(0)
  for (const r of rows) {
    let target: OverviewNode | undefined
    if (r.helper) {
      const home = homes.get(r.id)
      const node = home !== undefined ? nodes.get(home) : undefined
      if (node && node.fn?.kind !== 'voltageLevel') node.rows.push(r)
      continue
    }
    if (r.kind === 'element') {
      const own = !r.helper && r.function && nodes.has(r.function) ? r.function : undefined
      const fn = r.helper ? undefined : (own ?? assign.get(r.id))
      const node = fn !== undefined ? nodes.get(fn) : undefined
      if (node && node.fn?.kind === 'voltageLevel') target = poolOf(node.fn.id)
      else target = node ?? poolOf(own === undefined ? (pool.get(r.id) ?? 0) : 0)
    }
    ;(target ?? top).rows.push(r)
  }
  const roots: OverviewNode[] = []
  for (const n of nodes.values()) {
    const parent = n.fn?.parent ? nodes.get(n.fn.parent) : undefined
    if (parent && !reaches(nodes, parent, n)) parent.children.push(n)
    else roots.push(n)
  }
  const sort = (list: OverviewNode[]): OverviewNode[] =>
    list
      .map(n => ({ ...n, children: sort(n.children) }))
      .filter(n => !n.fn || n.fn.kind === 'voltageLevel' || n.fn.pinned || n.rows.some(r => !r.helper) || n.children.length > 0)
      .sort(nodeOrder)
  const out = sort(roots)
  for (const n of out) {
    if (n.fn?.kind !== 'voltageLevel') continue
    const own = poolOf(n.fn.id)
    n.children = [...(own.rows.length > 0 ? [own] : []), ...n.children]
  }
  if (top.rows.length > 0 || out.length === 0) out.push(top)
  return out
}

function reaches(nodes: Map<number, OverviewNode>, from: OverviewNode, to: OverviewNode): boolean {
  const seen = new Set<number>()
  for (let n: OverviewNode | undefined = from; n?.fn && !seen.has(n.fn.id); n = n.fn.parent ? nodes.get(n.fn.parent) : undefined) {
    if (n === to) return true
    seen.add(n.fn.id)
  }
  return false
}

/** The voltage levels of the tree that hold the elements ids (in tree order), and whether some of them are in none. */
export function levelsOfIds(tree: OverviewNode[], ids: number[]): { levels: number[]; noLevel: boolean } {
  const found = new Set<number>()
  const levels: number[] = []
  for (const n of tree) {
    if (n.fn?.kind !== 'voltageLevel') continue
    const own = nodeRows(n).filter(r => r.kind === 'element' && ids.includes(r.id))
    for (const r of own) found.add(r.id)
    if (own.length > 0) levels.push(n.fn.id)
  }
  return { levels, noLevel: ids.some(id => !found.has(id)) }
}

/** Where "New connection from selected" makes the connection, never guessing: 'one' (its level: the elements are in that
 * one only), 'ask' (the form asks for the level, preselected when the elements are in one level plus none: initial), or
 * 'refuse' (the elements are in several levels). */
export function newConnectionLevel(
  levels: number[],
  noLevel: boolean,
): { mode: 'one'; level: number } | { mode: 'ask'; initial?: number } | { mode: 'refuse' } {
  if (levels.length > 1) return { mode: 'refuse' }
  if (levels.length === 1 && !noLevel) return { mode: 'one', level: levels[0] }
  return { mode: 'ask', initial: levels[0] }
}

/** Every row of node and of the nodes below it. */
export function nodeRows(node: OverviewNode): OverviewRow[] {
  return [...node.rows, ...node.children.flatMap(nodeRows)]
}

/** The keys of every node in nodes and below them. */
export function nodeKeys(nodes: OverviewNode[]): string[] {
  return nodes.flatMap(n => [n.key, ...nodeKeys(n.children)])
}

/** Which binding a gap is about: any (no binding at all) or one kind. */
export type GapKind = 'any' | BindingKind

/** Reports whether row has no binding (gap 'any') or none of kind gap. */
export function isUnbound(bindings: Partial<Record<BindingKind, Binding>>, gap: GapKind): boolean {
  return gap === 'any' ? Object.keys(bindings).length === 0 : !bindings[gap]
}

/** Returns the ids of diagram's elements expected to be bound and of its digital devices and bar instruments that have
 * a gap. */
export function unboundIds(
  diagram: Diagram,
  gap: GapKind,
): { elements: Set<number>; digitalDevices: Set<number>; barInstruments: Set<number> } {
  const elements = new Set<number>()
  const digitalDevices = new Set<number>()
  const barInstruments = new Set<number>()
  for (const el of diagram.elements) {
    if (expectsBinding(el) && isUnbound(byKind(el.bindings), gap)) elements.add(el.id)
  }
  for (const dd of diagram.digitalDevices) {
    if (isUnbound(byKind(dd.bindings), gap)) digitalDevices.add(dd.id)
  }
  for (const b of diagram.barInstruments) {
    if (isUnbound(byKind(b.bindings), gap)) barInstruments.add(b.id)
  }
  return { elements, digitalDevices, barInstruments }
}

function csvCell(s: string): string {
  return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Returns rows as CSV (UTF-8 with a byte-order mark, so spreadsheets read non-Latin text): header, then id, name,
 * type and the bound object's name per kind. */
export function overviewCsv(rows: OverviewRow[], kinds: BindingKind[], header: string[]): string {
  const lines = [header, ...rows.map(r => [String(r.id), r.name, r.typeName, ...kinds.map(k => r.bindings[k]?.name || r.bindings[k]?.ref || '')])]
  return '﻿' + lines.map(l => l.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
