import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { t } from '../../i18n'
import type { TranslationKey } from '../../i18n'

/** An icon button that copies value to the clipboard; label names the action. Returns the button, showing a check
 * mark and "Copied" once done. Keyed by the caller on the value, so that lasts until another value is shown. */
export function CopyButton({ value, label }: { value: string; label: TranslationKey }) {
  const [copied, setCopied] = useState(false)
  const hint = t(copied ? 'properties.copied' : label)
  return (
    <button
      type="button"
      title={hint}
      aria-label={hint}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
      className="text-gray-400 hover:text-white"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}
