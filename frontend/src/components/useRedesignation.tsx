import { useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { updateFunction, usesDesignations } from '../lib/diagramOps'
import { planFunctionRename, planRedesignation, type Redesignation } from '../lib/redesignation'
import { useDiagramContext } from '../state/useDiagramContext'
import type { DesignationRow, Diagram, DiagramFunction } from '../types'

/** A hierarchy edit, as one undo step. In a diagram whose names are not designations nothing is ever renamed. In one that
 * uses designations the user is asked: edit(diagram) is applied together with the names slddoc gives the elements ids
 * afterwards (what Enumerate elements would give them), or alone, keeping the names. An element with SCADA bindings, a
 * CIM identity or an export behind it is listed first with its name unchecked (it keeps its name unless ticked); the
 * dialog to return shows it. error is why the last run failed. */
export function useRedesignation(): {
  run: (edit: (d: Diagram) => Diagram, ids: number[]) => Promise<void>
  rename: (id: number, patch: Partial<DiagramFunction>) => Promise<void>
  error: string | null
  dialog: ReactNode
} {
  const { diagram, updateDiagram } = useDiagramContext()
  const latest = useRef(diagram)
  latest.current = diagram
  const [pending, setPending] = useState<{ r: Redesignation; checked: Set<number> } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const flagged = (row: DesignationRow) => !!(row.bound || row.mrid || row.exported)

  function commit(r: Redesignation, accepted: ReadonlySet<number>) {
    if (latest.current !== r.sent) {
      setError(t('designations.stale'))
      return
    }
    updateDiagram(d => r.apply(d, accepted, t('designations.layerName')))
  }

  async function offer(plan: (sent: Diagram) => Promise<Redesignation>) {
    const sent = latest.current
    if (!sent) return
    setError(null)
    try {
      const r = await plan(sent)
      if (latest.current !== sent) throw new Error(t('designations.stale'))
      if (r.rows.length === 0) commit(r, new Set())
      else setPending({ r, checked: new Set(r.rows.filter(x => !flagged(x)).map(x => x.element)) })
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const designated = !!diagram && usesDesignations(diagram)
  const run = async (edit: (d: Diagram) => Diagram, ids: number[]) => {
    if (!designated) {
      setError(null)
      updateDiagram(edit)
      return
    }
    await offer(sent => planRedesignation(sent, edit, ids))
  }
  const rename = async (id: number, patch: Partial<DiagramFunction>) => {
    if (!designated) {
      setError(null)
      updateDiagram(d => updateFunction(d, id, patch, new Set()))
      return
    }
    await offer(sent => planFunctionRename(sent, id, patch))
  }

  const names = new Map(diagram?.elements.map(e => [e.id, e.name ?? '']) ?? [])
  const dialog = pending && (
    <>
      <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setPending(null)} />
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[34rem] max-w-[95vw] max-h-[80vh] overflow-auto rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-gray-100">{t('hierarchy.renameTitle')}</h2>
          <p className="text-gray-400">{t('hierarchy.renameHint')}</p>
          <ul className="space-y-1">
            {pending.r.rows.map(row => (
              <li key={row.element} className="flex items-start gap-2">
                {flagged(row) ? (
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={pending.checked.has(row.element)}
                    onChange={e =>
                      setPending(p => {
                        if (!p) return p
                        const checked = new Set(p.checked)
                        if (e.target.checked) checked.add(row.element)
                        else checked.delete(row.element)
                        return { ...p, checked }
                      })
                    }
                  />
                ) : (
                  <span className="w-3" />
                )}
                <span className="flex-1 min-w-0 break-words">
                  <span className="text-gray-400">{row.oldName || names.get(row.element) || row.element}</span>
                  {' → '}
                  <span className="text-gray-100">{row.name}</span>
                  {row.bound && <span className="ml-2 text-yellow-300">{t('designations.warnBound')}</span>}
                  {row.mrid && <span className="ml-2 text-yellow-300">{t('designations.warnMrid')}</span>}
                  {row.exported && <span className="ml-2 text-yellow-300">{t('designations.warnExported')}</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end gap-2">
            <button type="button" className="px-3 py-1 rounded border border-surface-600 hover:bg-surface-600 text-gray-100" onClick={() => setPending(null)}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="px-3 py-1 rounded border border-surface-600 hover:bg-surface-600 text-gray-100"
              onClick={() => {
                commit(pending.r, new Set())
                setPending(null)
              }}
            >
              {t('hierarchy.keepNames')}
            </button>
            <button
              type="button"
              className="px-3 py-1 rounded bg-accent hover:bg-accent-hover text-white"
              onClick={() => {
                const accepted = new Set(pending.r.rows.filter(row => !flagged(row) || pending.checked.has(row.element)).map(row => row.element))
                commit(pending.r, accepted)
                setPending(null)
              }}
            >
              {t('hierarchy.renameApply')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
  return { run, rename, error, dialog }
}
