import { useState } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import { isConnection } from '../lib/hierarchy'
import { useDiagramContext } from '../state/useDiagramContext'
import { NewConnectionForm } from './NewConnectionForm'
import { CONNECTION_KINDS, type ConnectionKind, type useHierarchyActions } from './useHierarchyActions'
import type { DiagramFunction } from '../types'

const LETTER_CODE = /^[A-HJ-NP-Z]{1,3}$/
const item = 'block w-full text-left px-3 py-1 hover:bg-surface-600'
const field = 'bg-surface-900 border border-surface-600 rounded px-1 py-0.5'

type Mode = 'menu' | 'edit' | 'merge' | 'new' | 'newSelected'

/** The context menu of a hierarchy row: rename (F2), kind / code / number and Merge into… in a small inline form, split
 * the selected elements off, Delete (refused while it holds elements), and on a voltage level New connection… (empty),
 * New connection from selected and Delete empty connections.
 * It stays open while a form is in it and closes with the click on anything else. */
export function FunctionMenu({
  fn,
  x,
  y,
  actions,
  selected,
  onRename,
  onClose,
}: {
  fn: DiagramFunction
  x: number
  y: number
  actions: ReturnType<typeof useHierarchyActions>
  selected: number[]
  onRename: () => void
  onClose: () => void
}) {
  const { diagram } = useDiagramContext()
  const [mode, setMode] = useState<Mode>('menu')
  const [kind, setKind] = useState<ConnectionKind>(fn.kind === 'voltageLevel' ? 'other' : (fn.kind as ConnectionKind))
  const [code, setCode] = useState(fn.code)
  const [number, setNumber] = useState(String(fn.number))
  const [into, setInto] = useState('')
  if (!diagram) return null
  const functions = diagram.functions ?? []
  const level = fn.kind === 'voltageLevel'
  const label = (f: DiagramFunction) => diagramOps.functionTitle(f, t(FUNCTION_KIND_LABEL[f.kind]))
  const targets = functions.filter(f => f.id !== fn.id && (fn.kind === 'busbar' ? f.kind === 'busbar' : isConnection(f)))
  const validCode = LETTER_CODE.test(code)
  const validNumber = /^[1-9][0-9]*$/.test(number)
  const field2 = (v: Partial<DiagramFunction>) => {
    actions.patch(fn.id, v)
    onClose()
  }
  const run = (f: () => void) => {
    f()
    onClose()
  }

  return (
    <div
      className="fixed z-50 max-h-80 overflow-auto rounded border border-surface-600 bg-surface-700 shadow-lg py-1 text-xs min-w-48"
      style={{ left: x, top: y }}
      onClick={e => e.stopPropagation()}
    >
      {mode === 'menu' && (
        <>
          <button type="button" className={item} onClick={() => run(onRename)}>
            {t('hierarchy.rename')} <span className="text-gray-500">F2</span>
          </button>
          {!level && (
            <button type="button" className={item} onClick={() => setMode('edit')}>
              {t('hierarchy.editKind')}
            </button>
          )}
          {!level && (
            <button type="button" className={item} onClick={() => setMode('merge')}>
              {t('hierarchy.mergeInto')}
            </button>
          )}
          {!level && (
            <button type="button" className={item} onClick={() => run(() => actions.split(fn.id))}>
              {t('hierarchy.split')}
            </button>
          )}
          {!level && (
            <button type="button" className={item} onClick={() => run(() => actions.remove(fn.id))}>
              {t('hierarchy.delete')}
            </button>
          )}
          {level && (
            <button type="button" className={item} onClick={() => setMode('new')}>
              {t('hierarchy.newConnectionMenu')}
            </button>
          )}
          {level && (
            <button type="button" disabled={selected.length === 0} className={`${item} disabled:opacity-40`} onClick={() => setMode('newSelected')}>
              {t('hierarchy.newFromSelected')}
            </button>
          )}
          {level && (
            <button type="button" className={item} onClick={() => run(() => actions.removeEmpty(fn.id))}>
              {t('hierarchy.deleteEmpty')}
            </button>
          )}
        </>
      )}
      {mode === 'edit' && (
        <div className="px-3 py-2 space-y-1.5">
          <select
            className={`${field} w-full`}
            value={kind}
            onChange={e => {
              const k = e.target.value as ConnectionKind
              setKind(k)
              const c = actions.unitCode(k)
              if (c) setCode(c.code)
            }}
          >
            {(fn.kind === 'busbar' ? (['busbar'] as ConnectionKind[]) : CONNECTION_KINDS).map(k => (
              <option key={k} value={k}>
                {t(FUNCTION_KIND_LABEL[k])}
              </option>
            ))}
          </select>
          <div className="flex gap-1.5">
            <input className={`${field} w-16 font-mono`} value={code} aria-label={t('properties.functionCode')} onChange={e => setCode(e.target.value)} />
            <input className={`${field} w-16 font-mono`} value={number} aria-label={t('properties.functionNumber')} onChange={e => setNumber(e.target.value)} />
            <button
              type="button"
              disabled={!validCode || !validNumber}
              className="px-2 py-0.5 rounded border border-surface-500 hover:bg-surface-600 disabled:opacity-40"
              onClick={() => {
                const c = actions.unitCode(kind)
                field2({ kind, code, number: Number(number), ...(c && kind !== fn.kind ? { digits: c.digits || undefined } : {}) })
              }}
            >
              {t('hierarchy.apply')}
            </button>
          </div>
        </div>
      )}
      {(mode === 'new' || mode === 'newSelected') && (
        <NewConnectionForm
          onCancel={onClose}
          onCreate={(kind, name) => run(() => actions.create(fn.id, kind, name, mode === 'new' ? [] : selected))}
        />
      )}
      {mode === 'merge' && (
        <div className="px-3 py-2 space-y-1.5">
          <select className={`${field} w-full max-w-64`} value={into} onChange={e => setInto(e.target.value)} aria-label={t('hierarchy.mergeInto')}>
            <option value="">{t('hierarchy.mergeInto')}</option>
            {targets.map(f => (
              <option key={f.id} value={f.id}>
                {label(f)}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!into}
            className="px-2 py-0.5 rounded border border-surface-500 hover:bg-surface-600 disabled:opacity-40"
            onClick={() => run(() => actions.merge(fn.id, Number(into)))}
          >
            {t('hierarchy.merge')}
          </button>
        </div>
      )}
    </div>
  )
}
