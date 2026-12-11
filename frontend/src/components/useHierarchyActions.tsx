import { useState, type ReactNode } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { UNIT_CONFIG_KEY } from '../lib/functionKinds'
import { useDiagramContext } from '../state/useDiagramContext'
import { useRedesignation } from './useRedesignation'
import type { DiagramFunction, FunctionKind } from '../types'

export type ConnectionKind = Exclude<FunctionKind, 'voltageLevel'>
export const CONNECTION_KINDS = (Object.keys(UNIT_CONFIG_KEY) as ConnectionKind[]).filter(k => k !== 'busbar')

/** The hierarchy edits of the tree (create, move, merge, split, delete, confirm, flip, rename), each one undo step.
 * Where the diagram uses designations the moved elements may be renamed by Designate, after a question
 * (useRedesignation); elsewhere nothing is ever renamed. note is why the last edit was refused. */
export function useHierarchyActions(active: number | null, setActive: (id: number | null) => void): {
  note: string | null
  setNote: (note: string | null) => void
  error: string | null
  dialog: ReactNode
  moveTo: (ids: number[], target: number) => void
  merge: (into: number) => void
  split: () => void
  remove: () => void
  create: (level: number, kind: ConnectionKind, name: string, ids: number[]) => void
  unassign: (ids: number[]) => void
  confirm: (f: DiagramFunction) => void
  flip: (f: DiagramFunction) => void
  patch: (id: number, patch: Partial<DiagramFunction>) => void
  unitCode: (kind: ConnectionKind) => { code: string; digits: number } | undefined
} {
  const { diagram, config, updateDiagram, selection } = useDiagramContext()
  const { run, rename, error, dialog } = useRedesignation()
  const [note, setNote] = useState<string | null>(null)
  const selectedIds = [...selection].filter(([, kind]) => kind === 'element').map(([id]) => id)
  const unitCode = (kind: ConnectionKind) => config?.designations?.units[UNIT_CONFIG_KEY[kind]]
  const refusal = (r: diagramOps.HierarchyRefusal) => t(`hierarchy.refused.${r}`)
  const actions_unassign = (ids: number[]) => updateDiagram(d => diagramOps.moveElementsToFunction(d, new Set(ids), 0))
  const activeFn = active ? diagram?.functions?.find(f => f.id === active) : undefined

  return {
    note,
    setNote,
    error,
    dialog,
    unitCode,
    moveTo(ids, target) {
      setNote(null)
      if (!diagram || !diagram.elements.some(e => ids.includes(e.id) && (e.function ?? 0) !== target)) return
      if (target === 0) actions_unassign(ids)
      else void run(d => diagramOps.moveElementsToFunction(d, new Set(ids), target), ids)
    },
    merge(into) {
      if (!diagram || !activeFn || !into) return
      const why = diagramOps.mergeRefusal(diagram, activeFn.id, into)
      if (why) return setNote(refusal(why))
      setNote(null)
      const moved = diagram.elements.filter(e => e.function === activeFn.id).map(e => e.id)
      void run(d => diagramOps.mergeFunctions(d, activeFn.id, into), moved)
      setActive(into)
    },
    split() {
      if (!diagram || !activeFn) return
      const chosen = new Set(selectedIds)
      const why = diagramOps.splitRefusal(diagram, activeFn.id, chosen)
      if (why) return setNote(refusal(why))
      setNote(null)
      const moved = diagram.elements.filter(e => e.function === activeFn.id && chosen.has(e.id)).map(e => e.id)
      void run(d => diagramOps.splitFunction(d, activeFn.id, chosen).diagram, moved)
    },
    remove() {
      if (!diagram || !activeFn) return
      const why = diagramOps.deleteRefusal(diagram, activeFn.id)
      if (why) return setNote(refusal(why))
      setNote(null)
      updateDiagram(d => diagramOps.deleteFunction(d, activeFn.id))
      setActive(null)
    },
    create(level, kind, name, ids) {
      if (!diagram) return
      const code = unitCode(kind)
      const chosen = ids.filter(id => diagram.elements.some(e => e.id === id))
      setNote(null)
      const add = (d: Parameters<typeof diagramOps.addFunction>[0]) => {
        const made = diagramOps.addFunction(d, level, kind, code?.code ?? 'X', code?.digits ?? 0, chosen)
        return name.trim() ? diagramOps.updateFunction(made.diagram, made.id, { name: name.trim() }, new Set()) : made.diagram
      }
      if (chosen.length === 0) updateDiagram(add)
      else void run(add, chosen)
    },
    unassign(ids) {
      setNote(null)
      if (diagram) updateDiagram(d => diagramOps.moveElementsToFunction(d, new Set(ids), 0))
    },
    confirm: f => updateDiagram(d => diagramOps.updateFunction(d, f.id, { guessed: undefined })),
    flip(f) {
      const kind: ConnectionKind = f.kind === 'incomingFeeder' ? 'outgoingFeeder' : 'incomingFeeder'
      const code = unitCode(kind)
      void rename(f.id, { kind, ...(code ? { code: code.code, digits: code.digits || undefined } : {}) })
    },
    patch(id, p) {
      if ('name' in p) updateDiagram(d => diagramOps.updateFunction(d, id, p, new Set()))
      else void rename(id, p)
    },
  }
}
