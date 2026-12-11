import { useEffect, useState } from 'react'
import { useDiagramContext } from '../state/useDiagramContext'
import * as api from '../lib/api'
import * as diagramOps from '../lib/diagramOps'
import { isUuid } from '../lib/mrid'
import { t } from '../i18n'

/** "Set mRID…": replaces one item's mRID on purpose, e.g. with one the owner of equipment of another party gave. Shows
 * the current mRID, takes the new one and warns that the DMS sees the change on its next import. An empty mRID and one
 * another item of this diagram holds are refused; one other stored diagrams hold (it may be the same shared equipment)
 * and one that is not a UUID (rdss-dms ignores it) are allowed after a second click, with the warning shown. One
 * undoable edit (diagramOps.setItemMrid); the server records it in the history of the next save. */
export function SetMridDialog({
  target,
  current,
  onClose,
}: {
  target: diagramOps.MridTarget
  current: string
  onClose: () => void
}) {
  const { diagram, diagramName, updateDiagram } = useDiagramContext()
  const [value, setValue] = useState(current)
  const [error, setError] = useState<string | null>(null)
  const [holders, setHolders] = useState<string[] | null>(null)
  const [notUuid, setNotUuid] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const mrid = value.trim()
  const warned = holders !== null || notUuid

  function edit(next: string) {
    setValue(next)
    setError(null)
    setHolders(null)
    setNotUuid(false)
  }

  function apply() {
    updateDiagram(d => diagramOps.setItemMrid(d, target, mrid))
    onClose()
  }

  async function submit() {
    if (!diagram || mrid === current) return onClose()
    const refusal = diagramOps.mridRefusal(diagram, target, mrid)
    if (refusal) return setError(t(refusal === 'empty' ? 'setMrid.empty' : 'setMrid.taken'))
    if (warned) return apply()
    setBusy(true)
    try {
      const held = Object.values(await api.mridHolders([mrid], diagramName ?? '')).flat()
      const bad = !isUuid(mrid)
      if (held.length === 0 && !bad) return apply()
      setHolders(held.length > 0 ? [...new Set(held)].sort() : null)
      setNotUuid(bad)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50" onClick={onClose} />
      <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[30rem] max-w-[95vw] rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-gray-100">{t('setMrid.title')}</h2>
          <div>
            <span className="block text-gray-400 mb-1">{t('setMrid.current')}</span>
            <code className="block font-mono text-gray-300 break-all">{current}</code>
          </div>
          <label className="block">
            <span className="block text-gray-400 mb-1">{t('setMrid.new')}</span>
            <input
              autoFocus
              className="w-full bg-surface-800 border border-surface-600 rounded px-2 py-1 font-mono"
              value={value}
              onChange={e => edit(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && void submit()}
            />
          </label>
          <p className="text-yellow-300">{t('setMrid.warning')}</p>
          {holders && (
            <p className="text-yellow-300">
              {t('setMrid.heldElsewhere')} {holders.join(', ')}
            </p>
          )}
          {notUuid && <p className="text-yellow-300">{t('setMrid.notUuid')}</p>}
          {error && <p className="text-red-300">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="px-3 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600" onClick={onClose}>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              disabled={busy || mrid === current}
              className="px-3 py-1 rounded bg-accent hover:bg-accent-hover disabled:opacity-50 text-white"
              onClick={() => void submit()}
            >
              {t(warned ? 'setMrid.setAnyway' : 'setMrid.set')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
