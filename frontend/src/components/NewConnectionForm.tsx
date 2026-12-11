import { useState } from 'react'
import { t } from '../i18n'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import { CONNECTION_KINDS, type ConnectionKind } from './useHierarchyActions'

/** The small form of the "New connection…" menu items: the kind and the name of the connection to make. */
export function NewConnectionForm({
  onCreate,
  onCancel,
}: {
  onCreate: (kind: ConnectionKind, name: string) => void
  onCancel: () => void
}) {
  const [kind, setKind] = useState<ConnectionKind>('outgoingFeeder')
  const [name, setName] = useState('')
  const field = 'bg-surface-900 border border-surface-600 rounded px-1 py-0.5'
  return (
    <div className="px-3 py-2 space-y-1.5" onClick={e => e.stopPropagation()}>
      <select className={`${field} w-full`} value={kind} onChange={e => setKind(e.target.value as ConnectionKind)} aria-label={t('designations.newKind')}>
        {CONNECTION_KINDS.map(k => (
          <option key={k} value={k}>
            {t(FUNCTION_KIND_LABEL[k])}
          </option>
        ))}
      </select>
      <div className="flex gap-1.5">
        <input
          className={`${field} w-40`}
          value={name}
          autoFocus
          placeholder={t('hierarchy.name')}
          aria-label={t('hierarchy.name')}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter') onCreate(kind, name)
            if (e.key === 'Escape') onCancel()
          }}
        />
        <button type="button" className="px-2 py-0.5 rounded border border-surface-500 hover:bg-surface-600" onClick={() => onCreate(kind, name)}>
          {t('hierarchy.create')}
        </button>
      </div>
    </div>
  )
}
