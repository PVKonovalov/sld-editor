import { t } from '../../i18n'
import type { TranslationKey } from '../../i18n'
import type { DMSWarning } from '../../types'

/** What the last package for the DMS failed to check, one line per check; or that it passed every one. */
export function DmsWarnings({ warnings }: { warnings: DMSWarning[] }) {
  if (warnings.length === 0) return <p className="text-[11px] text-emerald-400 mt-1">{t('dms.done')}</p>
  return (
    <div className="mt-1">
      <p className="text-[11px] text-amber-300">{t('dms.notes')}</p>
      <ul className="mt-1 space-y-1 text-[11px] text-gray-300 list-disc pl-4">
        {warnings.map(w => (
          <li key={w.code}>{t(`dms.warning.${w.code}` as TranslationKey, { count: w.count })}</li>
        ))}
      </ul>
    </div>
  )
}
