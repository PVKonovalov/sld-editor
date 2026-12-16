import { useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { t } from '../i18n'
import * as api from '../lib/api'
import * as diagramOps from '../lib/diagramOps'
import { useDiagramContext } from '../state/useDiagramContext'
import { usesDesignations } from '../lib/diagramOps'
import { useRedesignation } from './useRedesignation'
import type { Diagram, NameConflict, NameItem, NameReport } from '../types'

const GLOBAL_KEY = 'sld-editor.checkNames.global'

/** Diagram → Check names: the equipment names that are not unique (in their bay or voltage level, among the items in no
 * bay, or among the lines of the diagram), the items without a name, and the names mixing Latin and Cyrillic letters.
 * Names are compared ignoring case and spacing, with Cyrillic lookalike letters read as Latin (the table is shown);
 * they are listed as written. A row selects its item and its name is editable in place, each change one undoable
 * edit; a mixed name has a one-click "to Latin" / "to Cyrillic". Opened by Enumerate (auto) it stays closed unless it
 * has something to report. Checks the diagram as edited, and re-checks after every edit. */
export function CheckNamesDialog() {
  const { diagram, checkNamesPrompt, setCheckNamesPrompt, updateDiagram, focusItem, selectMany } = useDiagramContext()
  const [report, setReport] = useState<NameReport | null>(null)
  // Only a diagram whose names are designations has names that can fail to match their connection.
  const designated = !!diagram && usesDesignations(diagram)
  const [error, setError] = useState<string | null>(null)
  const request = useRef(0)
  const redesignation = useRedesignation()
  const auto = checkNamesPrompt?.auto === true
  const shown = useRef(false)
  const [global, setGlobal] = useState(() => localStorage.getItem(GLOBAL_KEY) === '1')
  const edited = useRef(new Map<string, { item: NameItem; group: NameConflict; at: number }>())
  const close = () => setCheckNamesPrompt(null)

  useEffect(() => {
    if (!diagram) return
    const n = ++request.current
    setError(null)
    api
      .checkNames(diagram as Diagram, global)
      .then(r => {
        if (n !== request.current) return
        setReport(keepEdited(designated ? r : { ...r, mismatched: [] }))
        if (auto && !shown.current && r.conflicts.length + r.mixed.length + r.unnamed.length + (designated ? r.mismatched.length : 0) === 0) close()
        else shown.current = true
      })
      .catch(e => n === request.current && setError((e as Error).message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diagram, global])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (auto && !shown.current && !error) return null

  const rename = (item: NameItem, name: string, group?: NameConflict) => {
    if (group) {
      const key = `${item.kind}${item.id}`
      const at = edited.current.get(key)?.at ?? group.items.findIndex(i => i.kind === item.kind && i.id === item.id)
      edited.current.set(key, { item, group, at })
    }
    updateDiagram(d => (item.kind === 'function' ? diagramOps.updateFunction(d, item.id, { name }) : diagramOps.setItemName(d, item.kind, item.id, name)))
  }

  // A renamed item stays in the group it was listed in until the dialog closes, even when it no longer conflicts.
  // A function declaration, so the effect above can call it from a render that returned early.
  function keepEdited(r: NameReport): NameReport {
    if (edited.current.size === 0 || !diagram) return r
    const groupId = (c: NameConflict) => `${c.scope}${c.function ?? 0}${c.class ?? ""}${c.key}`
    const current = (i: NameItem): NameItem => {
      const name = (i.kind === 'connector' ? diagram.connectors : diagram.elements).find(x => x.id === i.id)?.name
      return { ...i, name }
    }
    const conflicts = r.conflicts.map(c => ({ ...c, items: [...c.items] }))
    for (const { item, group, at } of edited.current.values()) {
      let target = conflicts.find(c => groupId(c) === groupId(group))
      if (!target) {
        target = { ...group, items: [] }
        conflicts.push(target)
      }
      if (!target.items.some(i => i.kind === item.kind && i.id === item.id)) target.items.splice(Math.min(at, target.items.length), 0, current(item))
    }
    return { ...r, conflicts }
  }
  const clean = report && report.conflicts.length + report.mixed.length + report.unnamed.length + report.mismatched.length === 0

  const show = (item: NameItem) => {
    if (item.kind === 'function') {
      const fns = diagram?.functions ?? []
      const element = diagram?.elements.find(e => e.function === item.id || fns.some(f => f.id === e.function && f.parent === item.id))
      if (element) show({ kind: 'element', id: element.id, index: 0 })
      return
    }
    selectMany(new Map([[item.id, item.kind]]))
    focusItem(item.id, item.kind)
  }

  const row = (item: NameItem, group?: NameConflict) => (
    <NameRow key={`${item.kind}${item.id}`} item={item} onFocus={() => show(item)} onRename={name => rename(item, name, group)} />
  )

  return (
    <div className="fixed right-4 top-16 z-40 w-[26rem] max-h-[80vh] overflow-auto rounded border border-surface-600 bg-surface-700 p-3 shadow-lg space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-100">{t('names.title')}</h2>
        <button type="button" className="text-gray-400 hover:text-white" onClick={close}>
          {t('common.close')}
        </button>
      </div>
      <label className="flex items-center gap-2 text-gray-300" title={t('names.globalHint')}>
        <input
          type="checkbox"
          checked={global}
          onChange={e => {
            localStorage.setItem(GLOBAL_KEY, e.target.checked ? '1' : '0')
            edited.current.clear()
            setGlobal(e.target.checked)
          }}
        />
        {t('names.global')}
      </label>
      {!report && !error && <Loader2 className="animate-spin text-gray-400" size={16} />}
      {error && <p className="text-red-300">{error}</p>}
      {clean && <p className="text-emerald-400">{t('names.clean')}</p>}
      {report && report.conflicts.length > 0 && (
        <section className="space-y-2">
          <h3 className="uppercase tracking-wide text-gray-400">{t('names.duplicates')}</h3>
          {report.conflicts.map(c => (
            <div key={`${c.scope}${c.function ?? 0}${c.class ?? ''}${c.key}`} className="border border-surface-600 rounded p-2 space-y-1">
              <p className="text-yellow-300">
                {c.scope === 'function'
                  ? t('names.scopeFunction', { name: c.designation || String(c.function) })
                  : c.scope === 'global'
                    ? t('names.scopeGlobal', { class: c.class ?? '' })
                    : t(c.scope === 'lines' ? 'names.scopeLines' : 'names.scopeDiagram')}
              </p>
              {c.items.map(i => row(i, c))}
            </div>
          ))}
        </section>
      )}
      {report && report.mixed.length > 0 && (
        <section className="space-y-2">
          <h3 className="uppercase tracking-wide text-gray-400">{t('names.mixed')}</h3>
          {report.mixed.map(m => (
            <div key={`${m.item.kind}${m.item.id}`} className="space-y-1">
              {row(m.item)}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!m.latin}
                  title={m.latin ? m.latin : t('names.noLookalike')}
                  className="px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600 disabled:opacity-40"
                  onClick={() => m.latin && rename(m.item, m.latin)}
                >
                  {t('names.toLatin')}
                </button>
                <button
                  type="button"
                  disabled={!m.cyrillic}
                  title={m.cyrillic ? m.cyrillic : t('names.noLookalike')}
                  className="px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600 disabled:opacity-40"
                  onClick={() => m.cyrillic && rename(m.item, m.cyrillic)}
                >
                  {t('names.toCyrillic')}
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      {report && report.mismatched.length > 0 && (
        <section className="space-y-2">
          <h3 className="uppercase tracking-wide text-gray-400">{t('names.mismatched')}</h3>
          {report.mismatched.map(m => (
            <div key={`${m.item.kind}${m.item.id}`} className="space-y-1">
              {row(m.item)}
              <div className="flex items-center gap-2 text-gray-400">
                <span className="flex-1 break-words">{t('names.mismatchedExpected', { name: m.expected })}</span>
                <button
                  type="button"
                  className="px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600 text-gray-100"
                  onClick={() => void redesignation.run(d => d, [m.item.id])}
                >
                  {t('names.renameByDesignate')}
                </button>
              </div>
            </div>
          ))}
          {redesignation.error && <p className="text-red-300">{redesignation.error}</p>}
        </section>
      )}
      {report && report.unnamed.length > 0 && (
        <section className="space-y-2">
          <h3 className="uppercase tracking-wide text-gray-400">{t('names.unnamed')}</h3>
          {report.unnamed.map(i => row(i))}
        </section>
      )}
      {redesignation.dialog}
      {report && Object.keys(report.lookalikes).length > 0 && (
        <p className="text-[11px] text-gray-500 break-words">
          {t('names.lookalikes')} {Object.entries(report.lookalikes).map(([c, l]) => `${c}=${l}`).join(' ')}
        </p>
      )}
    </div>
  )
}

function NameRow({ item, onFocus, onRename }: { item: NameItem; onFocus: () => void; onRename: (name: string) => void }) {
  const [value, setValue] = useState(item.name ?? '')
  useEffect(() => setValue(item.name ?? ''), [item.name])
  const commit = () => value !== (item.name ?? '') && onRename(value)
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="text-gray-400 hover:text-white underline shrink-0" onClick={onFocus}>
        {item.class} {item.kind === 'function' ? item.designation || item.id : item.id}
      </button>
      <input
        className="flex-1 min-w-0 bg-surface-800 border border-surface-600 rounded px-1.5 py-0.5"
        value={value}
        onChange={e => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={e => e.key === 'Enter' && commit()}
      />
    </div>
  )
}
