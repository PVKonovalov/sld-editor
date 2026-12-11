import { useState, type ReactNode } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { UNIT_CONFIG_KEY } from '../lib/functionKinds'
import { useDiagramContext } from '../state/useDiagramContext'
import { useRedesignation } from './useRedesignation'
import type { Diagram, DiagramFunction, FunctionKind } from '../types'

export type ConnectionKind = Exclude<FunctionKind, 'voltageLevel'>
export const CONNECTION_KINDS = (Object.keys(UNIT_CONFIG_KEY) as ConnectionKind[]).filter(k => k !== 'busbar')

/** The hierarchy edits of the tree (create, move, merge, split, delete, confirm, flip, rename), each one undo step; a
 * connection an edit leaves empty is dropped unless the user made it (pinned). Where the diagram uses designations the
 * moved elements may be renamed by Designate, after a question (useRedesignation); elsewhere nothing is ever renamed.
 * note is why the last edit was refused. */
export function useHierarchyActions(): {
  note: string | null
  setNote: (note: string | null) => void
  error: string | null
  dialog: ReactNode
  moveTo: (ids: number[], target: number) => void
  merge: (from: number, into: number) => void
  split: (from: number) => void
  remove: (id: number) => void
  removeEmpty: (level: number) => void
  create: (level: number, kind: ConnectionKind, name: string, ids: number[]) => void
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
  const tidy = (edit: (d: Diagram) => Diagram) => (d: Diagram) =>
    diagramOps.pruneEmptyConnections(diagramOps.clearHelperFunctions(edit(d)))

  return {
    note,
    setNote,
    error,
    dialog,
    unitCode,
    moveTo(ids, target) {
      setNote(null)
      if (!diagram || ids.length === 0) return
      const move = (d: Diagram) => diagramOps.moveElementsToFunction(d, new Set(ids), target)
      if (target === 0) updateDiagram(tidy(move))
      else void run(tidy(move), ids)
    },
    merge(from, into) {
      if (!diagram) return
      const why = diagramOps.mergeRefusal(diagram, from, into)
      if (why) return setNote(refusal(why))
      setNote(null)
      const moved = diagram.elements.filter(e => e.function === from).map(e => e.id)
      void run(tidy(d => diagramOps.mergeFunctions(d, from, into)), moved)
    },
    split(from) {
      if (!diagram) return
      const chosen = new Set(selectedIds)
      const why = diagramOps.splitRefusal(diagram, from, chosen)
      if (why) return setNote(refusal(why))
      setNote(null)
      const moved = diagram.elements.filter(e => e.function === from && chosen.has(e.id)).map(e => e.id)
      void run(tidy(d => diagramOps.splitFunction(d, from, chosen).diagram), moved)
    },
    remove(id) {
      if (!diagram) return
      const why = diagramOps.deleteRefusal(diagram, id)
      if (why) {
        const names = diagramOps.deleteBlockers(diagram, id).map(e => e.name || `#${e.id}`)
        return setNote(names.length > 0 ? `${refusal(why)} (${names.slice(0, 5).join(', ')}${names.length > 5 ? ', …' : ''})` : refusal(why))
      }
      setNote(null)
      updateDiagram(tidy(d => diagramOps.deleteFunction(d, id)))
    },
    removeEmpty(level) {
      setNote(null)
      updateDiagram(tidy(d => diagramOps.deleteEmptyConnections(d, level)))
    },
    create(level, kind, name, ids) {
      if (!diagram) return
      const code = unitCode(kind)
      const chosen = ids.filter(id => diagram.elements.some(e => e.id === id))
      setNote(null)
      const add = (d: Diagram) => {
        const made = diagramOps.addFunction(d, level, kind, code?.code ?? 'X', code?.digits ?? 0, chosen)
        return name.trim() ? diagramOps.updateFunction(made.diagram, made.id, { name: name.trim() }, new Set()) : made.diagram
      }
      if (chosen.length === 0) updateDiagram(tidy(add))
      else void run(tidy(add), chosen)
    },
    confirm: f => updateDiagram(tidy(d => diagramOps.updateFunction(d, f.id, { guessed: undefined }))),
    flip(f) {
      const kind: ConnectionKind = f.kind === 'incomingFeeder' ? 'outgoingFeeder' : 'incomingFeeder'
      const code = unitCode(kind)
      void rename(f.id, { kind, ...(code ? { code: code.code, digits: code.digits || undefined } : {}) })
    },
    patch(id, p) {
      if (Object.keys(p).length === 1 && 'name' in p) updateDiagram(tidy(d => diagramOps.updateFunction(d, id, p, new Set())))
      else void rename(id, p)
    },
  }
}
