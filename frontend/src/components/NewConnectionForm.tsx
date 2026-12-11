import { useState } from 'react'
import { t } from '../i18n'
import { FUNCTION_KIND_LABEL } from '../lib/functionKinds'
import { CONNECTION_KINDS, type ConnectionKind } from './useHierarchyActions'

/** The small form of the "New connection…" menu items: the kind and the name of the connection to make. */
export function NewConnectionForm({
  levels,
  initialLevel,
  onCreate,
  onCancel,
}: {
  levels?: { id: number; label: string }[]
  /** The level preselected in the select, which the user still confirms with Create. */
  initialLevel?: number
  onCreate: (kind: ConnectionKind, name: string, level: number) => void
  onCancel: () => void
}) {
  const [level, setLevel] = useState(initialLevel ?? 0)
  const [kind, setKind] = useState<ConnectionKind>('outgoingFeeder')
  const [name, setName] = useState('')
  const ready = !levels || level !== 0
  const field = 'bg-surface-900 border border-surface-600 rounded px-1 py-0.5'
  return (
    <div className="px-3 py-2 space-y-1.5" onClick={e => e.stopPropagation()}>
      {levels && (
        <select className={`${field} w-full`} value={level} onChange={e => setLevel(Number(e.target.value))} aria-label={t('hierarchy.level')}>
          <option value={0}>{t('hierarchy.level')}</option>
          {levels.map(l => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      )}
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
            if (e.key === 'Enter' && ready) onCreate(kind, name, level)
            if (e.key === 'Escape') onCancel()
          }}
        />
        <button
          type="button"
          disabled={!ready}
          className="px-2 py-0.5 rounded border border-surface-500 hover:bg-surface-600 disabled:opacity-40"
          onClick={() => onCreate(kind, name, level)}
        >
          {t('hierarchy.create')}
        </button>
      </div>
    </div>
  )
}
