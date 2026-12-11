import * as api from './api'
import { applyDesignations, updateFunction } from './diagramOps'
import type { DesignationPlan, DesignationRow, Diagram, DiagramFunction } from '../types'

/** A hierarchy edit that renames elements: the rows whose name changes (with the Bound / MRID / Exported flags of
 * Enumerate elements), and apply, which makes the edit on a diagram with only the accepted rows (element ids) renamed.
 * sent is the diagram it was planned for. */
export interface Redesignation {
  sent: Diagram
  rows: DesignationRow[]
  apply: (d: Diagram, accepted: ReadonlySet<number>, layerName: string) => Diagram
}

/** Edits diagram with edit (a move, merge or split of connections) and asks the server (POST /api/designations, scoped to
 * ids and renumbering them, the same slddoc code as Enumerate elements) what those elements are then called under the
 * connection they are in. */
export async function planRedesignation(diagram: Diagram, edit: (d: Diagram) => Diagram, ids: number[]): Promise<Redesignation> {
  const edited = edit(diagram)
  const format = diagram.editor?.designationFormat ?? 'full'
  const plan: DesignationPlan =
    ids.length > 0
      ? await api.planDesignations(edited, ids, true, format)
      : { functions: edited.functions ?? [], rows: [], unplaced: [], levels: [], decisions: [] }
  return {
    sent: diagram,
    rows: plan.rows.filter(r => r.name !== (r.oldName ?? '')),
    apply: (d, accepted, layerName) => {
      const done = edit(d)
      const out = applyDesignations(done, plan, accepted, new Map(), layerName, format)
      // A connection the edit left empty stays: only deleting it removes one.
      const have = new Set((out.functions ?? []).map(f => f.id))
      const lost = (done.functions ?? []).filter(f => !have.has(f.id))
      return lost.length > 0 ? { ...out, functions: [...(out.functions ?? []), ...lost] } : out
    },
  }
}

/** Changing connection id (kind, code, number) renames the elements under it by replacing its designation prefix
 * (diagramOps.updateFunction); the rows are those, with the flags the server gives them. */
export async function planFunctionRename(diagram: Diagram, id: number, patch: Partial<DiagramFunction>): Promise<Redesignation> {
  const edited = updateFunction(diagram, id, patch)
  const before = new Map(diagram.elements.map(e => [e.id, e.name ?? '']))
  const changed = edited.elements.filter(e => (e.name ?? '') !== before.get(e.id))
  const flags = new Map<number, DesignationRow>()
  if (changed.length > 0) {
    const plan = await api.planDesignations(diagram, changed.map(e => e.id), false, diagram.editor?.designationFormat ?? 'full')
    for (const r of plan.rows) flags.set(r.element, r)
  }
  const rows: DesignationRow[] = changed.map(e => ({
    element: e.id,
    function: e.function ?? 0,
    oldName: before.get(e.id),
    name: e.name ?? '',
    bound: flags.get(e.id)?.bound,
    mrid: flags.get(e.id)?.mrid,
    exported: flags.get(e.id)?.exported,
  }))
  return { sent: diagram, rows, apply: (d, accepted) => updateFunction(d, id, patch, accepted) }
}
