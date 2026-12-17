import { useState } from 'react'
import { t } from '../i18n'
import * as diagramOps from '../lib/diagramOps'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import { useDiagramContext } from '../state/useDiagramContext'
import type { HierarchyProposal } from '../types'

const btn = 'px-2 py-0.5 rounded border border-surface-600 hover:bg-surface-600'

/** A one-line note over the tree, only when there is something to say: the proposal has something the saved hierarchy
 * lacks (Build missing), the proposal differs from what is saved, or the last edit was refused. */
export function HierarchyBar({
  proposal,
  onBuild,
  note,
}: {
  proposal: HierarchyProposal | null
  onBuild: () => void
  note: string | null
}) {
  const { diagram, highlighted, highlightItem } = useDiagramContext()
  const [showDiff, setShowDiff] = useState(false)
  if (!diagram) return null
  const functions = diagram.functions ?? []
  const missing = proposal ? proposal.assign.length + proposal.functions.filter(f => f.id < 0).length : 0
  const differences = proposal?.differences ?? []
  if (!note && missing === 0 && differences.length === 0) return null
  const title = (id: number) => {
    const f = functions.find(g => g.id === id)
    return f ? diagramOps.functionTitle(f, t(FUNCTION_KIND_LABEL[f.kind])) : String(id)
  }
  return (
    <div className="px-2 py-1 space-y-1 border-b border-surface-600 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        {missing > 0 && (
          <button type="button" className={btn} onClick={onBuild} title={t('hierarchy.buildMissingHint')}>
            {t('hierarchy.buildMissing', { count: missing })}
          </button>
        )}
        {differences.length > 0 && (
          <button type="button" className="text-amber-300 underline" onClick={() => setShowDiff(s => !s)}>
            {t('hierarchy.differences', { count: differences.length })}
          </button>
        )}
        {note && <span className="text-amber-300">{note}</span>}
      </div>
      {showDiff && differences.length > 0 && (
        <div className="flex items-start gap-1">
          <ul className="flex-1 max-h-48 overflow-y-auto space-y-0.5 text-gray-300">
            {differences.map(d => {
              const lit = highlighted?.id === d.element && highlighted.kind === 'element'
              return (
                <li key={d.element}>
                  <button
                    type="button"
                    aria-pressed={lit}
                    className={`text-left hover:underline ${lit ? 'text-amber-300' : 'text-sky-300'}`}
                    onClick={() => highlightItem(d.element, 'element')}
                  >
                    {diagram.elements.find(e => e.id === d.element)?.name || `#${d.element}`}
                  </button>
                  : {title(d.saved)} → {d.proposed < 0 ? t('hierarchy.wouldCreate') : title(d.proposed)}
                </li>
              )
            })}
          </ul>
          <button type="button" className={btn} title={t('common.close')} aria-label={t('common.close')} onClick={() => setShowDiff(false)}>
            ×
          </button>
        </div>
      )}
    </div>
  )
}
