import { useEffect, useState } from 'react'
import { useDiagramContext } from '../state/useDiagramContext'
import * as diagramOps from '../lib/diagramOps'
import { sortByVoltage, voltageOrder } from '../lib/voltage'
import { t } from '../i18n'
import * as api from '../lib/api'
import type { DuplicateIdGroup, DuplicateIdItem, DuplicateMridGroup, MridConflict, WindingOrderReport } from '../types'
import { downloadText, stripDiagramExtension } from '../lib/fileTransfer'
import { GuideButton } from './GuideButton'
import { ConverterMessages } from './ConverterMessages'

/** The importLog's duplicate ids as a table: per id the file gave to several items, each holder's type, name and
 * the id it has now, editable. A new id is applied to the diagram (setItemId, one undo step) when the field is left
 * or Enter pressed; an id that is taken, or not a whole number from 1 to 2147483647, is refused with a note. */
function DuplicateIds({ groups }: { groups: DuplicateIdGroup[] }) {
  const { diagram, updateDiagram } = useDiagramContext()
  const [current, setCurrent] = useState<Record<string, number>>({})
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  function commit(key: string, kind: DuplicateIdItem['kind'], was: number) {
    const text = draft[key]
    if (text === undefined || text.trim() === String(was)) return
    const id = Number(text)
    if (!diagram || diagramOps.setItemId(diagram, kind, was, id) === diagram) {
      setError(t('importLog.duplicateIdTaken', { id: text }))
      setDraft(({ [key]: _dropped, ...rest }) => rest)
      return
    }
    setError(null)
    updateDiagram(d => diagramOps.setItemId(d, kind, was, id))
    setCurrent(c => ({ ...c, [key]: id }))
    setDraft(({ [key]: _dropped, ...rest }) => rest)
  }

  return (
    <section>
      <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.duplicateIds')}</h3>
      <p className="text-gray-500 mb-1">{t('importLog.duplicateIdsHint')}</p>
      <table className="w-full">
        <thead>
          <tr className="text-left text-gray-400">
            <th className="font-normal">{t('importLog.duplicateOldId')}</th>
            <th className="font-normal">{t('importLog.duplicateType')}</th>
            <th className="font-normal">{t('importLog.duplicateName')}</th>
            <th className="font-normal">{t('importLog.duplicateNewId')}</th>
          </tr>
        </thead>
        <tbody>
          {groups.flatMap(g =>
            g.items.map((it, k) => {
              const key = `${g.id}-${k}`
              const now = current[key] ?? it.newId
              const exists = !!diagram && diagramOps.idInUse(diagram, now)
              return (
                <tr key={key} className={k === 0 ? 'border-t border-surface-600' : ''}>
                  <td className="text-gray-400 tabular-nums">{k === 0 ? g.id : ''}</td>
                  <td className="text-gray-100 pr-2">{it.class ? `${it.kind} ${it.class}` : it.kind}</td>
                  <td className="text-gray-100 pr-2 max-w-[8rem] truncate" title={it.name}>
                    {it.name}
                  </td>
                  <td>
                    {exists ? (
                      <input
                        className="w-16 bg-surface-800 border border-surface-600 rounded px-1 py-0.5 tabular-nums"
                        value={draft[key] ?? String(now)}
                        onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))}
                        onBlur={() => commit(key, it.kind, now)}
                        onKeyDown={e => e.key === 'Enter' && commit(key, it.kind, now)}
                      />
                    ) : (
                      <span className="text-gray-500">{t('importLog.duplicateIdGone')}</span>
                    )}
                  </td>
                </tr>
              )
            }),
          )}
        </tbody>
      </table>
      {error && <p className="text-red-300 mt-1">{error}</p>}
    </section>
  )
}

/** Transformers whose windings are not in CIM's end order (end 1 the highest voltage), found by checking the diagram
 * as it is now: "Reorder windings" puts them in order as one undoable edit and moves only data, so nothing on the
 * canvas moves. A transformer with a winding of unknown voltage is listed and left alone. Renders nothing when there
 * is nothing to report. */
function WindingOrder({ onShow }: { onShow: (id: number, kind: 'element' | 'connector') => void }) {
  const { diagram, reorderWindings } = useDiagramContext()
  const [report, setReport] = useState<WindingOrderReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!diagram) return
    let current = true
    api
      .checkWindings(diagram)
      .then(r => current && setReport(r))
      .catch(e => current && setError((e as Error).message))
    return () => {
      current = false
    }
  }, [diagram])
  if (!report || report.misordered.length + report.unknown.length === 0) return error ? <p className="text-red-300">{error}</p> : null
  const kvs = (i: { windings: { end: number; kv: number }[] }) => i.windings.map(w => (w.kv > 0 ? w.kv : '?')).join(' / ')
  return (
    <section>
      <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.windingOrder')}</h3>
      {report.misordered.length > 0 && (
        <>
          <p className="text-gray-500 mb-1">{t('importLog.windingOrderHint')}</p>
          <ul className="space-y-0.5 mb-1">
            {report.misordered.map(i => (
              <li key={i.element}>
                <button type="button" className="text-accent underline mr-2" onClick={() => onShow(i.element, 'element')}>
                  {i.name || i.element}
                </button>
                <span className="text-gray-300">{t('importLog.windingOrderNow', { kv: kvs(i) })}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="px-2 py-1 rounded border border-surface-600 hover:bg-surface-600 text-gray-100"
            onClick={() => void reorderWindings().catch(e => setError((e as Error).message))}
          >
            {t('importLog.windingOrderFix')}
          </button>
        </>
      )}
      {report.unknown.length > 0 && (
        <>
          <p className="text-gray-500 mt-2 mb-1">{t('importLog.windingOrderUnknown')}</p>
          <ul className="space-y-0.5">
            {report.unknown.map(i => (
              <li key={i.element}>
                <button type="button" className="text-accent underline mr-2" onClick={() => onShow(i.element, 'element')}>
                  {i.name || i.element}
                </button>
                <span className="text-gray-300">{kvs(i)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p className="text-red-300 mt-1">{error}</p>}
    </section>
  )
}

/** The importLog's duplicate mRIDs as a table: per mRID the file gave to several items, each holder's type and name
 * and the mRID it has now (the first holder kept it); Show selects the item on the canvas. */
function DuplicateMrids({ groups, onShow }: { groups: DuplicateMridGroup[]; onShow: (id: number, kind: 'element' | 'connector') => void }) {
  const { diagram } = useDiagramContext()
  return (
    <section>
      <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.duplicateMrids')}</h3>
      <p className="text-gray-500 mb-1">{t('importLog.duplicateMridsHint')}</p>
      <table className="w-full">
        <thead>
          <tr className="text-left text-gray-400">
            <th className="font-normal">{t('importLog.duplicateType')}</th>
            <th className="font-normal">{t('importLog.duplicateName')}</th>
            <th className="font-normal">{t('importLog.mridNow')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {groups.flatMap(g =>
            g.items.map((it, k) => {
              const kind = it.kind === 'connector' ? 'connector' : 'element'
              const id = (kind === 'connector' ? diagram?.connectors : diagram?.elements)?.[it.index]?.id
              return (
                <tr key={`${g.mrid}-${k}`} className={k === 0 ? 'border-t border-surface-600' : ''}>
                  <td className="text-gray-100 pr-2">
                    {it.kind === 'winding' ? t('importLog.winding', { n: (it.winding ?? 0) + 1 }) : it.class ? `${it.kind} ${it.class}` : it.kind}
                  </td>
                  <td className="text-gray-100 pr-2 max-w-[8rem] truncate" title={it.name}>
                    {it.name}
                  </td>
                  <td className="font-mono text-gray-300 pr-2 max-w-[10rem] truncate" title={it.newMrid}>
                    {k === 0 ? t('importLog.mridKept') : it.newMrid}
                  </td>
                  <td>
                    {id !== undefined && (
                      <button type="button" className="text-accent underline" onClick={() => onShow(id, kind)}>
                        {t('importLog.show')}
                      </button>
                    )}
                  </td>
                </tr>
              )
            }),
          )}
        </tbody>
      </table>
    </section>
  )
}

/** The importLog's mRIDs that equipment of stored diagrams holds too (the file may be a copy made outside the editor),
 * each item with the diagrams' names, and the explicit choice "Assign new mRIDs": after the warning and a second
 * click every item of the imported diagram gets a new mRID (one undoable edit), so the DMS takes it for new
 * equipment. Nothing is done unless the user chooses it. */
function MridConflicts({ conflicts }: { conflicts: MridConflict[] }) {
  const { diagram, updateDiagram } = useDiagramContext()
  const [asking, setAsking] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function renew() {
    if (!diagram) return
    try {
      const renewed = await api.renewMrids(diagram)
      updateDiagram(() => renewed, { automatic: false })
      setDone(true)
      setAsking(false)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <section>
      <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.mridConflicts')}</h3>
      <p className="text-gray-500 mb-1">{t('importLog.mridConflictsHint')}</p>
      <ul className="space-y-0.5 mb-2">
        {conflicts.map((c, i) => (
          <li key={`${c.mrid}-${i}`} className="text-gray-100">
            <span>{c.kind === 'winding' ? t('importLog.winding', { n: '' }).trim() : c.class ? `${c.kind} ${c.class}` : c.kind}</span>{' '}
            <span className="text-gray-400">{c.name}</span> <span className="text-gray-500">→ {c.diagrams.join(', ')}</span>
          </li>
        ))}
      </ul>
      {done ? (
        <p className="text-gray-400">{t('importLog.mridsRenewed')}</p>
      ) : asking ? (
        <div className="space-y-1">
          <p className="text-yellow-300">{t('mrid.newWarning')}</p>
          <div className="flex gap-2">
            <button type="button" className="px-2 py-1 rounded bg-accent hover:bg-accent-hover text-white" onClick={() => void renew()}>
              {t('importLog.assignNewMrids')}
            </button>
            <button type="button" className="px-2 py-1 rounded border border-surface-600 text-gray-100" onClick={() => setAsking(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="px-2 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600" onClick={() => setAsking(true)}>
          {t('importLog.assignNewMrids')}
        </button>
      )}
      {error && <p className="text-red-300 mt-1">{error}</p>}
    </section>
  )
}

/** A centered modal (backdrop click or Esc dismisses, same as
 * NewDiagramDialog) showing the last .svg/.xsde import's own log — xsde2svg's
 * messages for an .xsde, then what
 * slddoc.Extract captured (counts, extracted voltage classes with how many
 * elements/connectors use each), what it skipped (unsupported data-type
 * codes with their readable names) and which element ids failed to parse
 * — plus a Default voltage picker over the extracted classes, preselected
 * by loadDiagramFromFile to the most-used one. Opened automatically after
 * each .svg import, and again from the File panel's "Show import log". */
export function ImportLogDialog({ onClose }: { onClose: () => void }) {
  const { importLog, diagram, config, updateDiagram, setDefaultVoltage, selectMany, focusItem } = useDiagramContext()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!importLog) return null
  const { report, fileName, messages, completeness, openEnds } = importLog
  const usage = diagram ? diagramOps.voltageUsage(diagram) : new Map<number, number>()
  const voltageClasses = sortByVoltage(diagram?.voltageClasses ?? [], vc => vc.name, voltageOrder(config))

  function changeDefaultVoltage(raw: string) {
    const voltage = raw ? Number(raw) : undefined
    updateDiagram(d => ({ ...d, editor: { ...d.editor, defaultVoltage: voltage } }))
    setDefaultVoltage(voltage)
  }

  const choices = new Map((report.voltageChoices ?? []).map(c => [c.id, c.candidates]))

  function show(id: number, known?: 'connector' | 'element') {
    onClose()
    const kind: 'connector' | 'element' = known ?? (diagram?.connectors.some(c => c.id === id) ? 'connector' : 'element')
    selectMany(new Map([[id, kind]]))
    focusItem(id, kind)
  }

  const counts: [string, number][] = [
    [t('importLog.elements'), report.elements],
    [t('importLog.connectors'), report.connectors],
    [t('importLog.labels'), report.labels],
    [t('importLog.digitalDevices'), report.digitalDevices],
    [t('importLog.barInstruments'), report.barInstruments],
    [t('importLog.nodes'), report.nodes],
  ]

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50" onClick={onClose} />
      <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[33.6rem] min-w-[20rem] min-h-[12rem] max-w-[95vw] max-h-[95vh] resize overflow-auto rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-100">
              {t('importLog.title')}
              <GuideButton topic="import" />
            </h2>
            <p className="text-[11px] text-gray-500 break-all">{fileName}</p>
          </div>

          {openEnds && openEnds.length > 0 && (
            <section>
              <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('pscad.openEnds')}</h3>
              <ul className="space-y-0.5">
                {openEnds.map(o => (
                  <li key={o.text}>
                    {o.id ? (
                      <button type="button" className="text-left text-yellow-300 underline" onClick={() => show(o.id)}>
                        {o.text}
                      </button>
                    ) : (
                      <span className="text-yellow-300">{o.text}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {messages && (
            <section>
              <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.converterMessages')}</h3>
              <ConverterMessages messages={messages} />
            </section>
          )}

          <section>
            <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.summary')}</h3>
            <table className="w-full">
              <tbody>
                {counts.map(([label, n]) => (
                  <tr key={label}>
                    <td className="text-gray-400">{label}</td>
                    <td className="text-right text-gray-100 tabular-nums">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.voltageClasses')}</h3>
            {voltageClasses.length === 0 ? (
              <p className="text-gray-500">{t('importLog.none')}</p>
            ) : (
              <ul className="space-y-0.5">
                {voltageClasses.map(vc => (
                  <li key={vc.id} className="flex items-center gap-2">
                    <span
                      className="inline-block w-3 h-3 rounded-sm border border-surface-600 shrink-0"
                      style={{ background: vc.color }}
                    />
                    {choices.has(vc.id) ? (
                      <select
                        className="flex-1 min-w-0 bg-surface-800 border border-surface-600 rounded px-1 py-0.5 text-gray-100"
                        title={t('importLog.sharedColor', { count: choices.get(vc.id)!.length })}
                        value={vc.name}
                        onChange={e => updateDiagram(d => diagramOps.renameVoltageClass(d, vc.id, e.target.value))}
                      >
                        {[...new Set([vc.name, ...choices.get(vc.id)!])].map(n => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="flex-1 text-gray-100 truncate">{vc.name}</span>
                    )}
                    <span className="text-gray-400 tabular-nums">{usage.get(vc.id) ?? 0}</span>
                  </li>
                ))}
              </ul>
            )}
            {voltageClasses.length > 0 && (
              <label className="block mt-2">
                <span className="block text-gray-400 mb-1">{t('importLog.defaultVoltage')}</span>
                <select
                  className="w-full bg-surface-800 border border-surface-600 rounded px-2 py-1"
                  value={diagram?.editor?.defaultVoltage ?? ''}
                  onChange={e => changeDefaultVoltage(e.target.value)}
                >
                  <option value="">{t('importLog.noDefaultVoltage')}</option>
                  {voltageClasses.map(vc => (
                    <option key={vc.id} value={vc.id}>
                      {vc.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {(report.duplicateIds?.length ?? 0) > 0 && <DuplicateIds groups={report.duplicateIds!} />}
          {(report.mridConflicts?.length ?? 0) > 0 && <MridConflicts conflicts={report.mridConflicts!} />}
          {(report.duplicateMrids?.length ?? 0) > 0 && <DuplicateMrids groups={report.duplicateMrids!} onShow={show} />}
          <WindingOrder onShow={show} />
          <BuildHierarchy />

          <section>
            <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.skipped')}</h3>
            {report.skipped.length === 0 ? (
              <p className="text-gray-500">{t('importLog.none')}</p>
            ) : (
              <ul className="space-y-0.5">
                {report.skipped.map(s => (
                  <li key={`${s.code}-${s.name}`} className="flex gap-2">
                    <span className="text-gray-400 tabular-nums w-14 shrink-0">{s.code}</span>
                    <span className="flex-1 text-gray-100">{s.name || t('importLog.unknownType')}</span>
                    <span className="text-gray-400 tabular-nums">× {s.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.failed')}</h3>
            {report.failed.length === 0 ? (
              <p className="text-gray-500">{t('importLog.none')}</p>
            ) : (
              <p className="text-red-300 break-words">{report.failed.join(', ')}</p>
            )}
          </section>

          <div className="flex justify-end gap-2">
            {completeness && (
              <button
                type="button"
                className="px-3 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600"
                onClick={() =>
                  downloadText(
                    `${stripDiagramExtension(fileName)}.completeness.json`,
                    JSON.stringify(completeness, null, 2),
                    'application/json',
                  )
                }
              >
                {t('importLog.completeness')}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 rounded bg-accent hover:bg-accent-hover text-white"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

/** Import log → Hierarchy: builds the voltage levels, busbar systems and connections from the topology and the element
 * types (POST /api/hierarchy/build) as one undoable edit. It adds what is missing, moves nothing that has a function
 * and changes no name or label. */
function BuildHierarchy() {
  const { diagram, updateDiagram } = useDiagramContext()
  const [state, setState] = useState<{ busy: boolean; done?: number; error?: string }>({ busy: false })
  if (!diagram) return null
  async function build() {
    setState({ busy: true })
    try {
      const h = await api.buildHierarchy(diagram!)
      updateDiagram(d => diagramOps.applyHierarchy(d, h))
      setState({ busy: false, done: h.assign.length })
    } catch (e) {
      setState({ busy: false, error: (e as Error).message })
    }
  }
  return (
    <section>
      <h3 className="uppercase tracking-wide text-gray-400 mb-1">{t('importLog.hierarchy')}</h3>
      <p className="text-gray-400 mb-1">{t('importLog.hierarchyHint')}</p>
      <button
        type="button"
        disabled={state.busy}
        onClick={() => void build()}
        className="rounded border border-surface-500 px-2 py-0.5 hover:bg-surface-600 disabled:opacity-40"
      >
        {t('hierarchy.build')}
      </button>
      {state.done !== undefined && <span className="ml-2 text-gray-300">{t('importLog.hierarchyDone', { count: state.done })}</span>}
      {state.error && <p className="text-red-400">{state.error}</p>}
    </section>
  )
}
