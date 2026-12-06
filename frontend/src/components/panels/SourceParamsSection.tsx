import { useState } from 'react'
import { GroupHeader } from './GroupHeader'
import { t } from '../../i18n'
import { updateSourceParam, updateSourceText } from '../../lib/diagramOps'
import type { SourceParams } from '../../types'

const INPUT = 'w-full bg-surface-800 border border-surface-600 rounded px-1 py-0.5 min-w-0'

// The Properties panel's "PSCAD parameters" group: what an item was imported from, as the file wrote it. A value, a
// unit and a text can be edited; they feed nothing else, the item's own fields are edited in their own groups.
export function SourceParamsSection({ params, onChange }: { params?: SourceParams; onChange: (next: SourceParams) => void }) {
  const [collapsed, setCollapsed] = useState(true)
  if (!params?.sets?.length) return null
  return (
    <div>
      <GroupHeader
        label={params.source === 'pscad' ? t('sourceParams.pscad') : t('sourceParams.title')}
        collapsed={collapsed}
        onToggle={() => setCollapsed(c => !c)}
        topic="source-parameters"
      />
      {!collapsed && (
        <div className="space-y-2">
          {params.sets.map((set, i) => (
            <div key={i} className="text-[11px]">
              <p className="text-gray-400 break-all">
                {set.role}
                {set.defn && ` · ${set.defn}`}
              </p>
              {set.params?.map((p, pi) => (
                <div key={pi} className="grid grid-cols-[1fr_1fr_4rem] gap-1 items-center">
                  <span className="text-gray-500 break-all select-text">{p.name}</span>
                  <input
                    className={INPUT}
                    value={p.value}
                    onChange={e => onChange(updateSourceParam(params, i, pi, { value: e.target.value }))}
                  />
                  <input
                    className={INPUT}
                    value={p.unit ?? ''}
                    title={t('sourceParams.unit')}
                    onChange={e => onChange(updateSourceParam(params, i, pi, { unit: e.target.value }))}
                  />
                </div>
              ))}
              {set.texts?.map((x, xi) => (
                <div key={xi}>
                  <p className="text-gray-500">{x.name}</p>
                  <textarea
                    className={`${INPUT} max-h-40 font-mono`}
                    rows={4}
                    value={x.text}
                    onChange={e => onChange(updateSourceText(params, i, xi, e.target.value))}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
