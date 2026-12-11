import { useState } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import type { newConnectionLevel } from '../lib/bindingOverview'
import { isConnection } from '../lib/hierarchy'
import { useDiagramContext } from '../state/useDiagramContext'
import { NewConnectionForm } from './NewConnectionForm'
import type { useHierarchyActions } from './useHierarchyActions'

const item = 'block w-full text-left px-3 py-1 hover:bg-surface-600'

type Mode = 'menu' | 'move' | 'new'

/** The context menu of one or several elements of the tree: Move to connection…, New connection from selected (kind and
 * name in the menu), Move to Unassigned, Release pin. With dropLevel set it is the menu of a drop on that voltage level:
 * New connection from these…, Leave unassigned. A new connection never guesses its level: the one level the elements
 * are in, else the form asks (elements in no level), else it is refused (elements in several levels). */
export function ElementMenu({
  ids,
  x,
  y,
  choice,
  dropLevel,
  actions,
  moveToPool,
  onClose,
}: {
  ids: number[]
  x: number
  y: number
  /** Where a new connection from the elements goes (newConnectionLevel); dropLevel is the level they were dropped on. */
  choice: ReturnType<typeof newConnectionLevel>
  dropLevel?: number
  actions: ReturnType<typeof useHierarchyActions>
  moveToPool: (ids: number[]) => void
  onClose: () => void
}) {
  const { diagram, updateDiagram } = useDiagramContext()
  const drop = dropLevel !== undefined
  const [mode, setMode] = useState<Mode>('menu')
  if (!diagram) return null
  const kindName = (k: keyof typeof FUNCTION_KIND_LABEL) => t(FUNCTION_KIND_LABEL[k])
  const connections = (diagram.functions ?? []).filter(isConnection)
  const levelChoices = (diagram.functions ?? [])
    .filter(f => f.kind === 'voltageLevel')
    .map(f => ({ id: f.id, label: diagramOps.functionTitle(f, kindName(f.kind)) }))
  const pinned = diagram.elements.some(e => ids.includes(e.id) && e.pinned)
  const run = (f: () => void) => {
    f()
    onClose()
  }

  return (
    <div
      className="fixed z-50 max-h-72 overflow-auto rounded border border-surface-600 bg-surface-700 shadow-lg py-1 text-xs min-w-48"
      style={{ left: x, top: y }}
      onClick={e => e.stopPropagation()}
    >
      {mode === 'menu' && (
        <>
          {!drop && (
            <button type="button" className={item} onClick={() => setMode('move')}>
              {t('hierarchy.moveToConnection')}
            </button>
          )}
          <button type="button" className={item} onClick={() => setMode('new')}>
            {drop ? t('hierarchy.newFromThese') : t('hierarchy.newFromSelected')}
          </button>
          <button type="button" className={item} onClick={() => run(() => moveToPool(ids))}>
            {drop ? t('hierarchy.leaveUnassigned') : t('hierarchy.moveToPool')}
          </button>
          {!drop && pinned && (
            <button
              type="button"
              className={item}
              onClick={() => run(() => updateDiagram(d => diagramOps.releasePins(d, new Set(ids), new Set())))}
            >
              {t('hierarchy.release')}
            </button>
          )}
        </>
      )}
      {mode === 'move' &&
        connections.map(f => (
          <button key={f.id} type="button" className={item} onClick={() => run(() => actions.moveTo(ids, f.id))}>
            {diagramOps.functionTitle(f, kindName(f.kind))} — {kindName(f.kind)}
          </button>
        ))}
      {mode === 'new' && !drop && choice.mode === 'refuse' && (
        <div className="px-3 py-2 max-w-64 text-amber-200">{t('hierarchy.refused.severalLevels')}</div>
      )}
      {mode === 'new' && (drop || choice.mode !== 'refuse') && (
        <NewConnectionForm
          levels={!drop && choice.mode === 'ask' ? levelChoices : undefined}
          initialLevel={choice.mode === 'ask' ? choice.initial : undefined}
          onCancel={onClose}
          onCreate={(kind, name, picked) =>
            run(() => actions.create(dropLevel ?? (choice.mode === 'one' ? choice.level : picked), kind, name, ids))
          }
        />
      )}
    </div>
  )
}
