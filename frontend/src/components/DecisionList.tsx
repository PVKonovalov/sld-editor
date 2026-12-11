import { useEffect, useState } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { FUNCTION_KIND_LABEL, UNIT_CONFIG_KEY } from '../lib/functionKinds'
import { isConnection } from '../lib/hierarchy'
import { useDiagramContext } from '../state/useDiagramContext'
import { useRedesignation } from './useRedesignation'
import type { DesignationDecision, Diagram, DiagramFunction, FunctionKind } from '../types'

const NEW = 'new'
type NewKind = Exclude<FunctionKind, 'voltageLevel'>
const NEW_KINDS: NewKind[] = ['incomingFeeder', 'outgoingFeeder', 'generator', 'transformer', 'busCoupler', 'measuring', 'other']

function levelOf(diagram: Diagram, id: number | undefined): number {
  const byId = new Map((diagram.functions ?? []).map(f => [f.id, f]))
  for (let f = id ? byId.get(id) : undefined, n = 0; f && n < 8; f = f.parent ? byId.get(f.parent) : undefined, n++) {
    if (f.kind === 'voltageLevel') return f.id
  }
  return 0
}

/** Enumerate elements → "Needs a decision": the elements the wiring can't place in one connection (a part with several
 * connection ends, an element between two of them), marked on the diagram. A choice moves the element, names it by
 * Designate and pins it (it is a hand decision, kept by every later Enumerate); a pinned element decides only itself. */
export function DecisionList({ decisions }: { decisions: DesignationDecision[] }) {
  const { diagram, config, elements, selection, selectMany, focusItem, setAttention } = useDiagramContext()
  const { run, error, dialog } = useRedesignation()
  const [kind, setKind] = useState<NewKind>('outgoingFeeder')
  const [target, setTarget] = useState('')
  const [groupTarget, setGroupTarget] = useState<Record<number, string>>({})

  const key = decisions.map(d => d.element).join(',')
  useEffect(() => {
    setAttention(new Set(decisions.map(d => d.element)))
    return () => setAttention(new Set())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setAttention])

  if (!diagram || decisions.length === 0) return null
  const connections = (diagram.functions ?? []).filter(isConnection)
  const byId = new Map(connections.map(f => [f.id, f]))
  const elementById = new Map(diagram.elements.map(e => [e.id, e]))
  const name = (f: DiagramFunction) => `${diagramOps.functionDesignation(diagram.functions, f.id)} · ${t(FUNCTION_KIND_LABEL[f.kind])}`
  const symbolName = (shape: string) => elements.find(s => s.shape === shape)?.name ?? shape

  const assign = (ids: number[], value: string, candidates: number[] = []) => {
    if (ids.length === 0 || !value) return
    const set = new Set(ids)
    if (value === NEW) {
      const own = elementById.get(ids[0])?.function
      const level = levelOf(diagram, own ?? candidates[0]) || (diagram.functions ?? []).find(f => f.kind === 'voltageLevel')?.id || 0
      const unit = config?.designations?.units[UNIT_CONFIG_KEY[kind]]
      void run(d => diagramOps.addFunction(d, level, kind, unit?.code ?? 'X', unit?.digits ?? 0, ids).diagram, ids)
    } else {
      void run(d => diagramOps.moveElementsToFunction(d, set, Number(value)), ids)
    }
  }

  const options = (candidates: number[]) => {
    const first = candidates.map(id => byId.get(id)).filter((f): f is DiagramFunction => !!f)
    const rest = connections.filter(f => !candidates.includes(f.id))
    return (
      <>
        <option value="">{t('designations.chooseConnection')}</option>
        {first.map(f => (
          <option key={f.id} value={f.id}>
            {name(f)}
          </option>
        ))}
        {rest.map(f => (
          <option key={f.id} value={f.id}>
            {name(f)}
          </option>
        ))}
        <option value={NEW}>{t('designations.newConnection')}</option>
      </>
    )
  }

  const groups = new Map<number, DesignationDecision[]>()
  for (const d of decisions) groups.set(d.group, [...(groups.get(d.group) ?? []), d])
  const selectedElements = [...selection].filter(([id, kind]) => kind === 'element' && elementById.has(id)).map(([id]) => id)
  const btn = 'px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600 disabled:opacity-50'

  return (
    <div className="space-y-2 rounded border border-red-500/40 p-2">
      <p className="text-red-300 font-semibold">{t('designations.decisions', { count: decisions.length })}</p>
      <p className="text-gray-400">{t('designations.decisionsHint')}</p>
      <div className="flex flex-wrap items-center gap-2 text-gray-200">
        <label className="flex items-center gap-1">
          {t('designations.newKind')}
          <select className="bg-surface-800 border border-surface-600 rounded px-1 py-0.5" value={kind} onChange={e => setKind(e.target.value as NewKind)}>
            {NEW_KINDS.map(k => (
              <option key={k} value={k}>
                {t(FUNCTION_KIND_LABEL[k])}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1">
          {t('designations.addSelectedTo')}
          <select className="bg-surface-800 border border-surface-600 rounded px-1 py-0.5 max-w-56" value={target} onChange={e => setTarget(e.target.value)}>
            {options([])}
          </select>
        </label>
        <button type="button" className={btn} disabled={!target || selectedElements.length === 0} onClick={() => assign(selectedElements, target)}>
          {t('designations.addSelected', { count: selectedElements.length })}
        </button>
      </div>
      {error && <p className="text-red-400">{error}</p>}
      {[...groups].map(([group, list]) => {
        const candidates = list[0].candidates ?? []
        const pinned = list[0].pinned ?? []
        const pinnedFn = pinned.length > 0 ? byId.get(pinned[0]) : undefined
        const ids = list.map(d => d.element)
        return (
          <div key={group} className="rounded bg-surface-800/60 p-2 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-gray-300">
              <span>{t('designations.decisionGroup', { n: group, ends: list[0].ends })}</span>
              <select
                className="bg-surface-800 border border-surface-600 rounded px-1 py-0.5 max-w-56"
                value={groupTarget[group] ?? ''}
                onChange={e => setGroupTarget(g => ({ ...g, [group]: e.target.value }))}
              >
                {options(candidates)}
              </select>
              <button type="button" className={btn} disabled={!groupTarget[group]} title={t('designations.wholePartHint')} onClick={() => assign(ids, groupTarget[group], candidates)}>
                {t('designations.wholePart')}
              </button>
              {pinnedFn && (
                <button type="button" className={btn} onClick={() => assign(ids, String(pinnedFn.id), candidates)}>
                  {t('designations.assignRest', { name: diagramOps.functionDesignation(diagram.functions, pinnedFn.id) })}
                </button>
              )}
            </div>
            {list.map(d => {
              const el = elementById.get(d.element)
              return (
                <div key={d.element} className="flex items-center gap-2">
                  <button
                    type="button"
                    className="flex-1 min-w-0 text-left truncate hover:underline text-gray-200"
                    onClick={() => {
                      selectMany(new Map([[d.element, 'element']]))
                      focusItem(d.element, 'element')
                    }}
                  >
                    {el ? symbolName(el.shape) : ''} <span className="text-gray-500">#{d.element}</span>
                    {el?.name && <span className="ml-1 font-mono text-gray-400">{el.name}</span>}
                  </button>
                  <span className="text-gray-500">
                    {t(d.reason === 'sharedBetweenEnds' ? 'designations.reasonShared' : 'designations.reasonEnds')}
                  </span>
                  <select
                    className="bg-surface-800 border border-surface-600 rounded px-1 py-0.5 max-w-48"
                    value=""
                    onChange={e => assign([d.element], e.target.value, candidates)}
                  >
                    {options(candidates)}
                  </select>
                </div>
              )
            })}
          </div>
        )
      })}
      {dialog}
    </div>
  )
}
