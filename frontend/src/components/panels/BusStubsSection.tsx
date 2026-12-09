import { useState } from 'react'
import { Eraser } from 'lucide-react'
import { useDiagramContext } from '../../state/useDiagramContext'
import * as diagramOps from '../../lib/diagramOps'
import { t } from '../../i18n'
import { GuideButton } from '../GuideButton'

/** The diagram Properties' "Remove bus stubs" command: deletes the BusWork wires that only repeat a stretch of a
 * busbar, with the busbar ports they leave unused (diagramOps.removeBusStubs), as one undo step. */
export function BusStubsSection() {
  const { diagram, updateDiagram } = useDiagramContext()
  const [result, setResult] = useState<string | null>(null)
  if (!diagram) return null

  function clean() {
    const r = diagramOps.removeBusStubs(diagram!)
    if (r.diagram !== diagram) updateDiagram(() => r.diagram)
    setResult(r.removed > 0 ? t('properties.busStubsDone', { count: r.removed }) : t('properties.busStubsNone'))
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          title={t('properties.busStubsHint')}
          onClick={clean}
          className="flex flex-1 items-center justify-center gap-1.5 px-2 py-1 text-xs rounded bg-surface-600 text-gray-200 hover:bg-surface-500"
        >
          <Eraser size={14} />
          {t('properties.busStubs')}
        </button>
        <GuideButton topic="bus-stubs" />
      </div>
      {result && <p className="text-[11px] text-gray-500">{result}</p>}
    </div>
  )
}
