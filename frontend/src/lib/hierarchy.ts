import { functionDesignation } from './diagramOps'
import type { Diagram, DiagramElement, DiagramFunction } from '../types'

/** A connection (a functional unit that links equipment to the busbars) or a busbar system, with the elements that
 * belong to it. other is the paired side of a transformer's connection, which sits in another voltage level. */
export interface ConnectionNode {
  fn: DiagramFunction
  designation: string
  elements: DiagramElement[]
  other?: { fn: DiagramFunction; designation: string; level: string; elements: DiagramElement[] }
}

/** A voltage level (fn null: the group of everything in none) with what belongs to it. loose are the elements placed
 * directly in the level, in no connection. */
export interface LevelNode {
  fn: DiagramFunction | null
  designation: string
  busbars: ConnectionNode[]
  connections: ConnectionNode[]
  loose: DiagramElement[]
}

/** Whether f is a connection: a functional unit other than a voltage level and a busbar system (a connection links an
 * element to the busbars, a busbar system is not one). */
export function isConnection(f: DiagramFunction): boolean {
  return f.kind !== 'voltageLevel' && f.kind !== 'busbar'
}

/** The designation of e's connection when e's name is a designation that doesn't start with it (it was moved with its
 * name kept), else null. Keep in step with slddoc's DesignationMatches. */
export function nameMismatch(diagram: Diagram, e: DiagramElement): string | null {
  const name = e.name ?? ''
  if (!e.function || !name.startsWith('=')) return null
  const want = functionDesignation(diagram.functions, e.function)
  return name.startsWith(want + '-') ? null : want
}

const byDesignation = (a: { designation: string }, b: { designation: string }) =>
  a.designation.localeCompare(b.designation, undefined, { numeric: true })

/** The functional hierarchy of diagram for the tree panel: its voltage levels, each with its busbar systems,
 * connections and loose elements, then a last group for what is in no level (connections without a level, and the
 * elements in no function). */
export function buildHierarchy(diagram: Diagram): LevelNode[] {
  const functions = diagram.functions ?? []
  const byId = new Map(functions.map(f => [f.id, f]))
  const elementsOf = new Map<number, DiagramElement[]>()
  const none: DiagramElement[] = []
  for (const e of diagram.elements) {
    if (e.function && byId.has(e.function)) {
      const list = elementsOf.get(e.function) ?? []
      list.push(e)
      elementsOf.set(e.function, list)
    } else none.push(e)
  }
  const levelOf = (f: DiagramFunction) => (f.parent && byId.get(f.parent)?.kind === 'voltageLevel' ? f.parent : 0)
  const node = (f: DiagramFunction): ConnectionNode => {
    const n: ConnectionNode = { fn: f, designation: functionDesignation(functions, f.id), elements: elementsOf.get(f.id) ?? [] }
    const other = f.pair ? byId.get(f.pair) : undefined
    if (other) {
      n.other = {
        fn: other,
        designation: functionDesignation(functions, other.id),
        level: functionDesignation(functions, levelOf(other)),
        elements: elementsOf.get(other.id) ?? [],
      }
    }
    return n
  }
  const makeLevel = (fn: DiagramFunction | null): LevelNode => ({
    fn,
    designation: fn ? functionDesignation(functions, fn.id) : '',
    busbars: [],
    connections: [],
    loose: fn ? (elementsOf.get(fn.id) ?? []) : none,
  })
  const levels = new Map<number, LevelNode>()
  for (const f of functions) if (f.kind === 'voltageLevel') levels.set(f.id, makeLevel(f))
  const outside = makeLevel(null)
  for (const f of functions) {
    if (f.kind === 'voltageLevel') continue
    const into = levels.get(levelOf(f)) ?? outside
    ;(f.kind === 'busbar' ? into.busbars : into.connections).push(node(f))
  }
  const sorted = [...levels.values()].sort(byDesignation)
  for (const l of [...sorted, outside]) {
    l.busbars.sort(byDesignation)
    l.connections.sort(byDesignation)
  }
  return outside.busbars.length + outside.connections.length + outside.loose.length > 0 ? [...sorted, outside] : sorted
}
