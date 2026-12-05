import { useState } from 'react'
import { FilePlus2, FolderPlus, Loader2, Pencil, Trash2, X } from 'lucide-react'
import { t } from '../i18n'
import * as api from '../lib/api'
import { baseName } from '../lib/diagramPath'
import { useDiagramContext } from '../state/useDiagramContext'
import type { SchemeGroup } from '../types'

type Mode = 'folder' | 'rename' | 'delete' | 'scheme'

const BUTTON = 'flex items-center gap-1 rounded border border-surface-500 px-2 py-0.5 hover:bg-surface-600 disabled:opacity-50'
const FIELD = 'w-full bg-surface-900 border border-surface-600 rounded px-1.5 py-0.5'

/** The scheme picker's writes to the provider: create, rename and delete the chosen folder, and register a new scheme
 * in it for the diagram name. Each is done at once, after its own form. onFolder gets the folder to choose after a
 * change ("" = none), onScheme is called once the diagram is saved linked to a new scheme. */
export function SchemeFolderBar({
  name,
  folder,
  onFolder,
  onChanged,
  onScheme,
}: {
  name: string
  folder?: SchemeGroup
  onFolder: (id: string) => void
  onChanged: () => void
  onScheme: () => void
}) {
  const { dirty, openDiagram } = useDiagramContext()
  const [mode, setMode] = useState<Mode | null>(null)
  const [value, setValue] = useState('')
  const [alias, setAlias] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function start(m: Mode) {
    setMode(m)
    setError(null)
    setAlias('')
    setValue(m === 'rename' ? (folder?.name ?? '') : m === 'scheme' ? baseName(name) : '')
  }

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      if (mode === 'folder') {
        onFolder((await api.createSchemeGroup(folder?.id ?? '', value.trim())).id)
        onChanged()
      } else if (mode === 'rename' && folder) {
        await api.renameSchemeGroup(folder.id, value.trim())
        onChanged()
      } else if (mode === 'delete' && folder) {
        await api.deleteSchemeGroup(folder.id)
        onFolder(folder.parent ?? '')
        onChanged()
      } else if (mode === 'scheme' && folder) {
        await api.createScheme(name, { name: value.trim(), alias: alias.trim(), group: folder.id })
        await openDiagram(name)
        onScheme()
        return
      }
      setMode(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const button = (m: Mode, Icon: typeof X, label: string, disabled: boolean, title?: string) => (
    <button type="button" onClick={() => start(m)} disabled={busy || disabled} title={title} className={BUTTON}>
      <Icon size={12} />
      {label}
    </button>
  )

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-gray-400">
        <span className="truncate">{t('schemes.chosenFolder', { name: folder?.name || t('schemes.topLevel') })}</span>
        {folder && (
          <button
            type="button"
            onClick={() => {
              onFolder('')
              setMode(null)
            }}
            title={t('schemes.clearFolder')}
            aria-label={t('schemes.clearFolder')}
            className="hover:text-white"
          >
            <X size={12} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {button('folder', FolderPlus, t('schemes.newFolder'), false)}
        {button('rename', Pencil, t('schemes.renameFolder'), !folder)}
        {button('delete', Trash2, t('schemes.deleteFolder'), !folder)}
        {button('scheme', FilePlus2, t('schemes.newScheme'), !folder || dirty, dirty ? t('schemes.saveFirst') : undefined)}
      </div>
      {mode && (mode === 'folder' || folder) && (
        <form
          onSubmit={e => {
            e.preventDefault()
            submit()
          }}
          className="space-y-1 rounded border border-amber-700/60 bg-surface-800 p-1.5"
        >
          {mode === 'delete' ? (
            <p className="text-gray-200">{t('schemes.deleteConfirm', { name: folder?.name ?? '' })}</p>
          ) : (
            <label className="block">
              <span className="block text-gray-400">
                {t(mode === 'scheme' ? 'exportCheck.schemeName' : 'schemes.folderName')}
              </span>
              <input autoFocus value={value} maxLength={255} onChange={e => setValue(e.target.value)} className={FIELD} />
            </label>
          )}
          {mode === 'scheme' && (
            <label className="block">
              <span className="block text-gray-400">{t('exportCheck.alias')}</span>
              <input
                value={alias}
                maxLength={255}
                placeholder={value}
                onChange={e => setAlias(e.target.value)}
                className={FIELD}
              />
            </label>
          )}
          <p className="text-[11px] text-amber-300">{t('schemes.writesNow')}</p>
          {error && <p className="text-red-300 break-words">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setMode(null)} className="px-1.5 text-gray-300 hover:text-white">
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={busy || (mode !== 'delete' && !value.trim()) || (mode === 'scheme' && dirty)}
              className="flex items-center gap-1 rounded bg-accent px-2 py-0.5 text-white hover:opacity-90 disabled:opacity-50"
            >
              {busy && <Loader2 size={12} className="animate-spin" />}
              {t(mode === 'delete' ? 'schemes.deleteFolder' : 'schemes.apply')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
