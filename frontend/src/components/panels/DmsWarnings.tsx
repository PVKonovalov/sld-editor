import { useDiagramContext } from '../../state/useDiagramContext'
import { elementDisplayName } from '../../lib/elementCatalogI18n'
import { t } from '../../i18n'
import type { TranslationKey } from '../../i18n'
import type { DMSWarning } from '../../types'

type WarningItem = NonNullable<DMSWarning['items']>[number]

/** What the last package for the DMS failed to check, one line per check, the items a check found as links that
 * highlight them on the canvas; or that it passed every one. */
export function DmsWarnings({ warnings }: { warnings: DMSWarning[] }) {
  const { diagram, elements, highlighted, highlightItem } = useDiagramContext()

  function itemName(item: WarningItem): string {
    if (item.kind === 'connector') {
      const c = diagram?.connectors.find(x => x.id === item.id)
      return c?.name || `${c ? t(`connectorKind.${c.kind}` as TranslationKey) : ''} #${item.id}`
    }
    const el = diagram?.elements.find(x => x.id === item.id)
    if (el?.name) return el.name
    const symbol = el && elements.find(s => s.shape === el.shape)
    return `${symbol ? elementDisplayName(symbol) : (el?.class ?? '')} #${item.id}`
  }

  if (warnings.length === 0) return <p className="text-[11px] text-emerald-400 mt-1">{t('dms.done')}</p>
  return (
    <div className="mt-1">
      <p className="text-[11px] text-amber-300">{t('dms.notes')}</p>
      <ul className="mt-1 space-y-1 text-[11px] text-gray-300 list-disc pl-4">
        {warnings.map(w => (
          <li key={w.code}>
            {t(`dms.warning.${w.code}` as TranslationKey, { count: w.count })}
            {w.items && diagram && (
              <>
                <p className="text-gray-500">{t('dms.itemsHint')}</p>
                <ul className="max-h-48 overflow-y-auto">
                  {w.items
                    .filter(i => (i.kind === 'connector' ? diagram.connectors : diagram.elements).some(x => x.id === i.id))
                    .map(i => {
                      const lit = highlighted?.id === i.id && highlighted.kind === i.kind
                      return (
                        <li key={`${i.kind}${i.id}`}>
                          <button
                            type="button"
                            aria-pressed={lit}
                            className={`text-left hover:underline ${lit ? 'text-amber-300' : 'text-sky-300'}`}
                            onClick={() => highlightItem(i.id, i.kind)}
                          >
                            {itemName(i)}
                          </button>
                        </li>
                      )
                    })}
                </ul>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
