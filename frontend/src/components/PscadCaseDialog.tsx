import { useEffect } from 'react'
import { useDiagramContext } from '../state/useDiagramContext'
import { t } from '../i18n'
import { GuideButton } from './GuideButton'

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

/** Asked for a zip holding several PSCAD cases (DiagramContext's pscadCasePrompt): the one to import. Esc, Cancel or
 * a backdrop click imports nothing. */
export function PscadCaseDialog() {
  const { pscadCasePrompt, resolvePscadCasePrompt } = useDiagramContext()

  useEffect(() => {
    if (!pscadCasePrompt) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') resolvePscadCasePrompt(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pscadCasePrompt, resolvePscadCasePrompt])

  if (!pscadCasePrompt) return null
  const { fileName, cases } = pscadCasePrompt

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={() => resolvePscadCasePrompt(null)} />
      <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[30rem] max-h-[80vh] overflow-y-auto rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-100">
              {t('pscadCase.title')}
              <GuideButton topic="pscad-import" />
            </h2>
            <p className="text-gray-400 mt-1">{t('pscadCase.message', { file: fileName })}</p>
          </div>
          <ul className="space-y-1">
            {cases.map(c => (
              <li key={c.path}>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded border border-surface-600 px-2 py-1 text-left text-gray-100 hover:bg-surface-600"
                  onClick={() => resolvePscadCasePrompt(c.path)}
                >
                  <span className="flex-1 break-all">{c.path}</span>
                  <span className="text-gray-400 tabular-nums">{size(c.size)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => resolvePscadCasePrompt(null)}
              className="px-3 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
