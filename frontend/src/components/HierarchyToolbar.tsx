import { useState } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import { useDiagramContext } from '../state/useDiagramContext'
import { CONNECTION_KINDS, type ConnectionKind, useHierarchyActions } from './useHierarchyActions'
import { DecisionList } from './DecisionList'
import type { DiagramFunction, HierarchyProposal } from '../types'

const LETTER_CODE = /^[A-HJ-NP-Z]{1,3}$/
const kindLabel = (kind: DiagramFunction['kind']) => t(FUNCTION_KIND_LABEL[kind])
const btn = 'px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600 disabled:opacity-50'
const field = 'bg-surface-800 border border-surface-600 rounded px-1 py-0.5'

/** The tree's editing strip: new connection, the active function's name / kind / code / number, merge, split and delete,
 * the elements that need a decision, and where the proposal differs from what is saved. */
export function HierarchyToolbar({
  active,
  onActive,
  proposal,
  onBuild,
  actions,
}: {
  active: number | null
  onActive: (id: number | null) => void
  proposal: HierarchyProposal | null
  onBuild: () => void
  actions: ReturnType<typeof useHierarchyActions>
}) {
  const { diagram } = useDiagramContext()
  const [newKind, setNewKind] = useState<ConnectionKind>('other')
  const [mergeInto, setMergeInto] = useState('')
  const [showDiff, setShowDiff] = useState(false)
  if (!diagram) return null
  const functions = diagram.functions ?? []
  const fn = active ? functions.find(f => f.id === active) : undefined
  const mergeable = fn && fn.kind !== 'voltageLevel' ? functions.filter(f => f.id !== fn.id && f.kind !== 'voltageLevel') : []
  const missing = proposal ? proposal.assign.length + proposal.functions.filter(f => f.id < 0).length : 0
  const title = (id: number) => {
    const f = functions.find(g => g.id === id)
    return f ? diagramOps.functionTitle(f, kindLabel(f.kind)) : String(id)
  }

  return (
    <div className="px-2 py-1.5 space-y-1.5 border-b border-surface-600 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <select className={field} value={newKind} onChange={e => setNewKind(e.target.value as ConnectionKind)}>
          {CONNECTION_KINDS.map(k => (
            <option key={k} value={k}>
              {kindLabel(k)}
            </option>
          ))}
        </select>
        <button type="button" className={btn} onClick={() => actions.create(newKind)} title={t('hierarchy.newHint')}>
          {t('hierarchy.new')}
        </button>
        {missing > 0 && (
          <button type="button" className={btn} onClick={onBuild} title={t('hierarchy.buildMissingHint')}>
            {t('hierarchy.buildMissing', { count: missing })}
          </button>
        )}
        {fn && <FunctionEditor key={`${fn.id}-${fn.kind}-${fn.code}-${fn.number}-${fn.name ?? ''}`} fn={fn} actions={actions} />}
      </div>
      {fn && fn.kind !== 'voltageLevel' && (
        <div className="flex flex-wrap items-center gap-2">
          <select className={`${field} max-w-56`} value={mergeInto} onChange={e => setMergeInto(e.target.value)} aria-label={t('hierarchy.mergeInto')}>
            <option value="">{t('hierarchy.mergeInto')}</option>
            {mergeable.map(f => (
              <option key={f.id} value={f.id}>
                {title(f.id)} — {kindLabel(f.kind)}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={btn}
            disabled={!mergeInto}
            onClick={() => {
              actions.merge(Number(mergeInto))
              setMergeInto('')
            }}
          >
            {t('hierarchy.merge')}
          </button>
          <button type="button" className={btn} onClick={actions.split} title={t('hierarchy.splitHint')}>
            {t('hierarchy.split')}
          </button>
          <button type="button" className={btn} onClick={actions.remove} title={t('hierarchy.deleteHint')}>
            {t('hierarchy.delete')}
          </button>
          <button type="button" className={btn} onClick={() => onActive(null)}>
            {t('common.close')}
          </button>
        </div>
      )}
      {(actions.note || actions.error) && <p className="text-amber-300">{actions.note ?? actions.error}</p>}
      {proposal && proposal.differences.length > 0 && (
        <div>
          <button type="button" className="text-amber-300 underline" onClick={() => setShowDiff(s => !s)}>
            {t('hierarchy.differences', { count: proposal.differences.length })}
          </button>
          {showDiff && (
            <ul className="mt-1 space-y-0.5 text-gray-300">
              {proposal.differences.map(d => (
                <li key={d.element}>
                  {diagram.elements.find(e => e.id === d.element)?.name || `#${d.element}`}: {title(d.saved)} → {d.proposed < 0 ? t('hierarchy.wouldCreate') : title(d.proposed)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {proposal && proposal.decisions.length > 0 && <DecisionList decisions={proposal.decisions} />}
      {actions.dialog}
    </div>
  )
}

/** Name, kind, code and number of one function (a level has a name only). */
function FunctionEditor({ fn, actions }: { fn: DiagramFunction; actions: ReturnType<typeof useHierarchyActions> }) {
  const [name, setName] = useState(fn.name ?? '')
  const [code, setCode] = useState(fn.code)
  const [number, setNumber] = useState(String(fn.number))
  const level = fn.kind === 'voltageLevel'
  const kinds = fn.kind === 'busbar' ? (['busbar'] as ConnectionKind[]) : CONNECTION_KINDS
  const commitName = () => name.trim() !== (fn.name ?? '') && actions.patch(fn.id, { name: name.trim() || undefined })
  const commitCode = () => (code !== fn.code && LETTER_CODE.test(code) ? actions.patch(fn.id, { code }) : setCode(fn.code))
  const commitNumber = () =>
    number !== String(fn.number) && /^[1-9][0-9]*$/.test(number) ? actions.patch(fn.id, { number: Number(number) }) : setNumber(String(fn.number))
  return (
    <>
      <input
        className={`${field} w-40`}
        value={name}
        placeholder={t('hierarchy.name')}
        aria-label={t('hierarchy.name')}
        onChange={e => setName(e.target.value)}
        onBlur={commitName}
        onKeyDown={e => e.key === 'Enter' && commitName()}
      />
      {!level && (
        <>
          <select
            className={field}
            value={fn.kind}
            onChange={e => {
              const kind = e.target.value as ConnectionKind
              const c = actions.unitCode(kind)
              actions.patch(fn.id, { kind, ...(c ? { code: c.code, digits: c.digits || undefined } : {}) })
            }}
          >
            {kinds.map(k => (
              <option key={k} value={k}>
                {kindLabel(k)}
              </option>
            ))}
          </select>
          <input className={`${field} w-12 font-mono`} value={code} aria-label={t('properties.functionCode')} onChange={e => setCode(e.target.value)} onBlur={commitCode} onKeyDown={e => e.key === 'Enter' && commitCode()} />
          <input className={`${field} w-12 font-mono`} value={number} aria-label={t('properties.functionNumber')} onChange={e => setNumber(e.target.value)} onBlur={commitNumber} onKeyDown={e => e.key === 'Enter' && commitNumber()} />
        </>
      )}
    </>
  )
}
