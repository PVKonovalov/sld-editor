import { t } from '../../i18n'
import { CopyButton } from './CopyButton'

/** The item's editor id with a Copy icon that copies the number alone. */
export function IdRow({ id }: { id: number }) {
  return (
    <p className="flex items-center gap-1 text-[10px] text-gray-500">
      {t('common.idLabel', { id })}
      <CopyButton key={id} value={String(id)} label="properties.idCopy" />
    </p>
  )
}
