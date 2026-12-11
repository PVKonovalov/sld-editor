import { useEffect } from 'react'
import { t } from '../i18n'

/** Asked when what was cut is pasted and another stored diagram still holds the mRIDs of its items (the source was
 * not saved after the cut): pasting with the same mRIDs would leave one piece of equipment in two diagrams. The user
 * pastes with new mRIDs, or cancels to save the source diagram first. holders: mRID → the diagrams that hold it. */
export function MovedMridsDialog({
  holders,
  onNewMrids,
  onCancel,
}: {
  holders: Record<string, string[]>
  onNewMrids: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  const diagrams = [...new Set(Object.values(holders).flat())].sort()
  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50" onClick={onCancel} />
      <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[28rem] max-w-[95vw] rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-gray-100">{t('movedMrids.title')}</h2>
          <p className="text-gray-300">{t('movedMrids.text', { count: Object.keys(holders).length })}</p>
          <ul className="list-disc pl-4 text-gray-100">
            {diagrams.map(d => (
              <li key={d} className="break-all">
                {d}
              </li>
            ))}
          </ul>
          <p className="text-gray-400">{t('movedMrids.hint')}</p>
          <p className="text-yellow-300">{t('mrid.newWarning')}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className="px-3 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600" onClick={onCancel}>
              {t('movedMrids.saveFirst')}
            </button>
            <button type="button" className="px-3 py-1 rounded bg-accent hover:bg-accent-hover text-white" onClick={onNewMrids}>
              {t('movedMrids.newMrids')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
