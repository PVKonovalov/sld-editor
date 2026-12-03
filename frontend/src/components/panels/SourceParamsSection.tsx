import { useState } from 'react'
import { GroupHeader } from './GroupHeader'
import { t } from '../../i18n'
import type { SourceParams } from '../../types'

// The Properties panel's read-only "PSCAD parameters" group: what an item was imported from, as the file wrote it.
export function SourceParamsSection({ params }: { params?: SourceParams }) {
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
                <div key={pi} className="grid grid-cols-2 gap-1 select-text">
                  <span className="text-gray-500 break-all">{p.name}</span>
                  <span className="break-all">{p.value}</span>
                </div>
              ))}
              {set.texts?.map((x, xi) => (
                <div key={xi}>
                  <p className="text-gray-500">{x.name}</p>
                  <pre className="max-h-40 overflow-auto select-text bg-surface-800 rounded p-1">{x.text}</pre>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
