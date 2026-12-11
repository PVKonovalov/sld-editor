import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { t } from '../../i18n'
import type { MridTarget } from '../../lib/diagramOps'
import { SetMridDialog } from '../SetMridDialog'

/** The item's identity (mRID), read-only, with a Copy icon and, for a target, "Set mRID…" (SetMridDialog); nothing when it has none (an item that is not equipment).
 * Keyed by the caller on the mRID, so "Copied" lasts until another item is shown. */
export function MridRow({ mrid, target }: { mrid?: string; target?: MridTarget }) {
  const [copied, setCopied] = useState(false)
  const [setting, setSetting] = useState(false)
  const inputId = `item-mrid-${target?.id ?? 0}-${target?.winding ?? 'item'}`
  if (!mrid) return null
  const hint = t(copied ? 'properties.mridCopied' : 'properties.mridCopy')
  return (
    <div className="text-xs">
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={inputId} className="text-gray-400" title={t('properties.mridHint')}>
          {t('properties.mrid')}
        </label>
        <button
          type="button"
          title={hint}
          aria-label={hint}
          onClick={() => navigator.clipboard.writeText(mrid).then(() => setCopied(true))}
          className="text-gray-400 hover:text-white"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
      <input
        id={inputId}
        className="w-full bg-surface-800 border border-surface-600 rounded px-2 py-1 font-mono opacity-50"
        value={mrid}
        title={mrid}
        readOnly
      />
      {target && (
        <button
          type="button"
          className="mt-1 text-gray-400 hover:text-white underline"
          title={t('setMrid.hint')}
          onClick={() => setSetting(true)}
        >
          {t('setMrid.open')}
        </button>
      )}
      {setting && target && <SetMridDialog target={target} current={mrid} onClose={() => setSetting(false)} />}
    </div>
  )
}
