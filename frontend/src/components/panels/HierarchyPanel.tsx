import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Pin } from 'lucide-react'
import { t } from '../../i18n'
import * as diagramOps from '../../lib/diagramOps'
import { FUNCTION_KIND_LABEL, UNIT_CONFIG_KEY } from '../../lib/functionKinds'
import { buildHierarchy, isConnection, nameMismatch, type ConnectionNode, type LevelNode } from '../../lib/hierarchy'
import { useDiagramContext } from '../../state/useDiagramContext'
import { useRedesignation } from '../useRedesignation'
import { PanelShell } from './PanelShell'
import type { DiagramElement, DiagramFunction, FunctionKind } from '../../types'

const DRAG_TYPE = 'application/x-sld-elements'
const LETTER_CODE = /^[A-HJ-NP-Z]{1,3}$/
type ConnectionKind = Exclude<FunctionKind, 'voltageLevel'>
const CONNECTION_KINDS = (Object.keys(UNIT_CONFIG_KEY) as ConnectionKind[]).filter(k => k !== 'busbar')

/** The name of a function kind in the UI: a busbar system is not a connection. */
const kindLabel = (kind: FunctionKind) => t(FUNCTION_KIND_LABEL[kind])

interface MoveMenu {
  x: number
  y: number
  ids: number[]
}

/** Hierarchy → the diagram's voltage levels, their busbar systems and connections (a transformer's two paired
 * connections each under their own level, pointing to the other side), and the elements of each, with the items in
 * no connection in their own groups. Selecting in the tree selects on the canvas and the reverse. Connections can be
 * created, renamed (kind, code, number), merged, split and deleted when empty, and elements moved between them by
 * drag or by a context menu; each is one undo step and renames the moved elements the way Enumerate elements does
 * (useRedesignation). A guessed feeder shows its mark, with Confirm and Flip. An element whose name no longer matches
 * its connection (it was moved with its name kept) is marked "≠". */
export function HierarchyPanel({ onClose }: { onClose: () => void }) {
  const { diagram, config, updateDiagram, selection, selectMany, toggleSelection } = useDiagramContext()
  const { run, rename, error, dialog } = useRedesignation()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [active, setActive] = useState<number | null>(null)
  const [menu, setMenu] = useState<MoveMenu | null>(null)
  const [mergeInto, setMergeInto] = useState('')
  const [newKind, setNewKind] = useState<ConnectionKind>('other')
  const [note, setNote] = useState<string | null>(null)
  const [dropOn, setDropOn] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)

  const tree = useMemo(() => (diagram ? buildHierarchy(diagram) : []), [diagram])
  const functions = useMemo(() => diagram?.functions ?? [], [diagram])
  const fnById = useMemo(() => new Map(functions.map(f => [f.id, f])), [functions])
  const q = query.trim().toLowerCase()
  const selectedIds = useMemo(() => [...selection].filter(([, kind]) => kind === 'element').map(([id]) => id), [selection])
  const activeFn = active ? fnById.get(active) : undefined

  const toggleOpen = (key: string) =>
    setOpen(o => {
      const n = new Set(o)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })

  // The canvas selection opens and scrolls to its first element's row.
  useEffect(() => {
    const first = selectedIds[0]
    const el = diagram?.elements.find(e => e.id === first)
    if (!el) return
    if (el.function) {
      setOpen(o => (o.has(`f${el.function}`) ? o : new Set(o).add(`f${el.function}`)))
    }
    requestAnimationFrame(() => box.current?.querySelector(`[data-element="${first}"]`)?.scrollIntoView({ block: 'nearest' }))
  }, [selectedIds, diagram])

  useEffect(() => {
    if (!menu) return
    const close = () => setMenu(null)
    window.addEventListener('click', close)
    window.addEventListener('keydown', close)
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', close)
    }
  }, [menu])

  if (!diagram) {
    return (
      <PanelShell title={t('hierarchy.title')} onClose={onClose} topic="hierarchy">
        <p className="text-gray-400">{t('hierarchy.noDiagram')}</p>
      </PanelShell>
    )
  }

  const matches = (e: DiagramElement) => !q || (e.name ?? '').toLowerCase().includes(q) || e.class.toLowerCase().includes(q)
  const connMatches = (c: ConnectionNode) => !q || c.designation.toLowerCase().includes(q) || c.elements.some(matches)
  const unitCode = (kind: ConnectionKind) => config?.designations?.units[UNIT_CONFIG_KEY[kind]]

  const pick = (e: DiagramElement, ev: React.MouseEvent) => {
    if (ev.shiftKey || ev.metaKey || ev.ctrlKey) toggleSelection(e.id, 'element')
    else selectMany(new Map([[e.id, 'element']]))
  }

  const pickConnection = (fn: DiagramFunction, elements: DiagramElement[]) => {
    setActive(fn.id)
    setNote(null)
    selectMany(new Map(elements.map(e => [e.id, 'element'])))
  }

  const moveTo = (ids: number[], target: number) => {
    setMenu(null)
    setNote(null)
    if (!diagram.elements.some(e => ids.includes(e.id) && (e.function ?? 0) !== target)) return
    const set = new Set(ids)
    // Into a connection or a level the elements are renamed by Designate; into none they keep their names.
    void run(d => diagramOps.moveElementsToFunction(d, set, target), target ? ids : [])
  }

  const dragIds = (e: DiagramElement) => (selection.get(e.id) === 'element' ? selectedIds : [e.id])
  const dropProps = (key: string, target: number) => ({
    onDragOver: (ev: React.DragEvent) => {
      if (ev.dataTransfer.types.includes(DRAG_TYPE)) {
        ev.preventDefault()
        setDropOn(key)
      }
    },
    onDragLeave: () => setDropOn(d => (d === key ? null : d)),
    onDrop: (ev: React.DragEvent) => {
      setDropOn(null)
      const raw = ev.dataTransfer.getData(DRAG_TYPE)
      if (!raw) return
      ev.preventDefault()
      moveTo(JSON.parse(raw) as number[], target)
    },
  })
  const dropClass = (key: string) => (dropOn === key ? 'bg-accent/30' : '')

  const refusal = (r: diagramOps.HierarchyRefusal) => t(`hierarchy.refused.${r}`)

  function merge() {
    const into = Number(mergeInto)
    if (!activeFn || !into) return
    const why = diagramOps.mergeRefusal(diagram!, activeFn.id, into)
    if (why) return setNote(refusal(why))
    setNote(null)
    const moved = diagram!.elements.filter(e => e.function === activeFn.id).map(e => e.id)
    void run(d => diagramOps.mergeFunctions(d, activeFn.id, into), moved)
    setActive(into)
    setMergeInto('')
  }

  function split() {
    if (!activeFn) return
    const chosen = new Set(selectedIds)
    const why = diagramOps.splitRefusal(diagram!, activeFn.id, chosen)
    if (why) return setNote(refusal(why))
    setNote(null)
    const moved = diagram!.elements.filter(e => e.function === activeFn.id && chosen.has(e.id)).map(e => e.id)
    void run(d => diagramOps.splitFunction(d, activeFn.id, chosen).diagram, moved)
  }

  function remove() {
    if (!activeFn) return
    const why = diagramOps.deleteRefusal(diagram!, activeFn.id)
    if (why) return setNote(refusal(why))
    setNote(null)
    updateDiagram(d => diagramOps.deleteFunction(d, activeFn.id))
    setActive(null)
  }

  function create() {
    const level = activeFn ? (activeFn.kind === 'voltageLevel' ? activeFn.id : (activeFn.parent ?? 0)) : 0
    const code = unitCode(newKind)
    const chosen = selectedIds.filter(id => diagram!.elements.some(e => e.id === id))
    setNote(null)
    if (chosen.length === 0) {
      updateDiagram(d => diagramOps.addFunction(d, level, newKind, code?.code ?? 'X', code?.digits ?? 0).diagram)
      return
    }
    void run(d => diagramOps.addFunction(d, level, newKind, code?.code ?? 'X', code?.digits ?? 0, chosen).diagram, chosen)
  }

  const confirm = (f: DiagramFunction) => updateDiagram(d => diagramOps.updateFunction(d, f.id, { guessed: undefined }))
  const flip = (f: DiagramFunction) => {
    const kind: ConnectionKind = f.kind === 'incomingFeeder' ? 'outgoingFeeder' : 'incomingFeeder'
    const code = unitCode(kind)
    void rename(f.id, { kind, ...(code ? { code: code.code, digits: code.digits || undefined } : {}) })
  }

  const elementRow = (e: DiagramElement) => {
    const want = nameMismatch(diagram, e)
    return (
      <div
        key={e.id}
        data-element={e.id}
        draggable
        tabIndex={0}
        onDragStart={ev => {
          ev.dataTransfer.setData(DRAG_TYPE, JSON.stringify(dragIds(e)))
          ev.dataTransfer.effectAllowed = 'move'
        }}
        onClick={ev => pick(e, ev)}
        onContextMenu={ev => {
          ev.preventDefault()
          setMenu({ x: ev.clientX, y: ev.clientY, ids: dragIds(e) })
        }}
        className={`flex items-center gap-1 pl-7 pr-1 py-0.5 cursor-pointer rounded ${selection.get(e.id) === 'element' ? 'bg-accent/40' : 'hover:bg-surface-600'}`}
      >
        <span className="truncate flex-1" title={e.name}>
          {e.name || <span className="text-gray-500">{e.class}</span>}
        </span>
        {e.pinned && <Pin size={10} className="text-gray-400 shrink-0" aria-label={t('hierarchy.pinned')} />}
        {want && (
          <span className="text-amber-300" title={t('hierarchy.mismatch', { name: want })}>
            ≠
          </span>
        )}
        <span className="text-gray-500 shrink-0">{e.class}</span>
      </div>
    )
  }

  const connectionRow = (c: ConnectionNode) => {
    const key = `f${c.fn.id}`
    const forced = !!q
    const isOpen = forced || open.has(key)
    const own = c.elements.filter(matches)
    return (
      <div key={key} data-function={c.fn.id}>
        <div
          className={`flex items-center gap-1 pl-3 pr-1 py-0.5 rounded cursor-pointer ${active === c.fn.id ? 'bg-surface-500' : 'hover:bg-surface-600'} ${dropClass(key)}`}
          onClick={() => pickConnection(c.fn, c.elements)}
          {...dropProps(key, c.fn.id)}
        >
          <button type="button" aria-label={t('hierarchy.toggle')} onClick={ev => { ev.stopPropagation(); toggleOpen(key) }}>
            {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
          <span className="truncate flex-1" title={c.designation}>
            {c.designation}
          </span>
          {(c.fn.pinned || c.elements.some(e => e.pinned)) && (
            <button
              type="button"
              className="text-gray-400 hover:text-white shrink-0"
              title={t('hierarchy.releaseAll')}
              aria-label={t('hierarchy.releaseAll')}
              onClick={ev => {
                ev.stopPropagation()
                updateDiagram(d => diagramOps.releasePins(d, new Set(c.elements.map(e => e.id)), new Set([c.fn.id])))
              }}
            >
              <Pin size={10} />
            </button>
          )}
          <span className="text-gray-500 shrink-0">{kindLabel(c.fn.kind)}</span>
          <span className="text-gray-500 tabular-nums shrink-0">{c.elements.length}</span>
        </div>
        {c.fn.guessed && (
          <div className="pl-7 pr-1 flex items-center gap-2 text-amber-300">
            <span className="flex-1">{t('hierarchy.guessed')}</span>
            <button type="button" className="underline" onClick={() => confirm(c.fn)}>
              {t('properties.functionConfirm')}
            </button>
            {(c.fn.kind === 'incomingFeeder' || c.fn.kind === 'outgoingFeeder') && (
              <button type="button" className="underline" onClick={() => flip(c.fn)}>
                {t('hierarchy.flip')}
              </button>
            )}
          </div>
        )}
        {c.other && (
          <button
            type="button"
            className="pl-7 pr-1 text-left text-gray-400 hover:text-white truncate w-full"
            title={t('hierarchy.otherSideHint')}
            onClick={() => pickConnection(c.other!.fn, c.other!.elements)}
          >
            ⇄ {c.other.designation}
            {c.other.level ? ` (${c.other.level})` : ''}
          </button>
        )}
        {isOpen && own.map(elementRow)}
        {isOpen && c.other && (
          <div className="pl-3 text-gray-500">
            <div className="pl-4 py-0.5">{t('hierarchy.otherSide', { name: c.other.designation })}</div>
            {c.other.elements.filter(matches).map(elementRow)}
          </div>
        )}
      </div>
    )
  }

  const levelBlock = (l: LevelNode) => {
    const key = l.fn ? `f${l.fn.id}` : 'none'
    const connections = l.connections.filter(connMatches)
    const busbars = l.busbars.filter(connMatches)
    const loose = l.loose.filter(matches)
    if (q && connections.length + busbars.length + loose.length === 0) return null
    const isOpen = !!q || !open.has(`L!${key}`)
    return (
      <div key={key} className="mb-1">
        <div
          className={`flex items-center gap-1 px-1 py-0.5 rounded cursor-pointer font-medium ${active === l.fn?.id ? 'bg-surface-500' : 'hover:bg-surface-600'} ${dropClass(`L${key}`)}`}
          onClick={() => {
            setActive(l.fn?.id ?? null)
            setNote(null)
          }}
          {...(l.fn ? dropProps(`L${key}`, l.fn.id) : dropProps(`L${key}`, 0))}
        >
          <button
            type="button"
            aria-label={t('hierarchy.toggle')}
            onClick={ev => {
              ev.stopPropagation()
              toggleOpen(`L!${key}`)
            }}
          >
            {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
          <span className="truncate flex-1">{l.fn ? `${l.designation} — ${kindLabel('voltageLevel')}` : t('hierarchy.noLevel')}</span>
        </div>
        {isOpen && (
          <>
            {busbars.length > 0 && (
              <>
                <div className="pl-3 text-[11px] uppercase tracking-wide text-gray-500">{t('hierarchy.busbars')}</div>
                {busbars.map(c => connectionRow(c))}
              </>
            )}
            {connections.length > 0 && (
              <>
                <div className="pl-3 text-[11px] uppercase tracking-wide text-gray-500">{t('hierarchy.connections')}</div>
                {connections.map(c => connectionRow(c))}
              </>
            )}
            {loose.length > 0 && (
              <>
                <div className="pl-3 text-[11px] uppercase tracking-wide text-gray-500">
                  {l.fn ? t('hierarchy.looseInLevel') : t('hierarchy.looseNowhere')} ({loose.length})
                </div>
                {loose.map(elementRow)}
              </>
            )}
          </>
        )}
      </div>
    )
  }

  const mergeable = activeFn && isConnection(activeFn) ? functions.filter(f => f.id !== activeFn.id && f.kind !== 'voltageLevel') : []
  const connectionsList = functions.filter(f => f.kind !== 'voltageLevel' && f.kind !== 'busbar')

  return (
    <PanelShell title={t('hierarchy.title')} onClose={onClose} topic="hierarchy" fill>
      <div className="p-2 space-y-2 border-b border-surface-600 text-xs">
        <input
          className="w-full bg-surface-800 border border-surface-600 rounded px-2 py-1"
          placeholder={t('hierarchy.search')}
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        <div className="flex gap-1">
          <select
            className="flex-1 min-w-0 bg-surface-800 border border-surface-600 rounded px-1 py-1"
            value={newKind}
            onChange={e => setNewKind(e.target.value as ConnectionKind)}
          >
            {CONNECTION_KINDS.map(k => (
              <option key={k} value={k}>
                {kindLabel(k)}
              </option>
            ))}
          </select>
          <button type="button" className="px-2 py-1 rounded border border-surface-600 hover:bg-surface-600" onClick={create} title={t('hierarchy.newHint')}>
            {t('hierarchy.new')}
          </button>
        </div>
        {activeFn && activeFn.kind !== 'voltageLevel' && (
          <ConnectionEditor
            key={`${activeFn.id}-${activeFn.kind}-${activeFn.code}-${activeFn.number}`}
            fn={activeFn}
            unitCode={unitCode}
            onChange={patch => void rename(activeFn.id, patch)}
          />
        )}
        {activeFn && activeFn.kind !== 'voltageLevel' && (
          <div className="flex flex-wrap gap-1">
            <select
              className="flex-1 min-w-0 bg-surface-800 border border-surface-600 rounded px-1 py-1"
              value={mergeInto}
              onChange={e => setMergeInto(e.target.value)}
              aria-label={t('hierarchy.mergeInto')}
            >
              <option value="">{t('hierarchy.mergeInto')}</option>
              {mergeable.map(f => (
                <option key={f.id} value={f.id}>
                  {diagramOps.functionDesignation(functions, f.id)} — {kindLabel(f.kind)}
                </option>
              ))}
            </select>
            <button type="button" disabled={!mergeInto} className="px-2 py-1 rounded border border-surface-600 hover:bg-surface-600 disabled:opacity-50" onClick={merge}>
              {t('hierarchy.merge')}
            </button>
            <button type="button" className="px-2 py-1 rounded border border-surface-600 hover:bg-surface-600" onClick={split} title={t('hierarchy.splitHint')}>
              {t('hierarchy.split')}
            </button>
            <button type="button" className="px-2 py-1 rounded border border-surface-600 hover:bg-surface-600" onClick={remove} title={t('hierarchy.deleteHint')}>
              {t('hierarchy.delete')}
            </button>
          </div>
        )}
        {(note || error) && <p className="text-amber-300">{note ?? error}</p>}
      </div>
      <div ref={box} className="flex-1 min-h-0 overflow-y-auto p-2 text-xs">
        {tree.length === 0 ? <p className="text-gray-400">{t('hierarchy.empty')}</p> : tree.map(levelBlock)}
      </div>
      {menu && (
        <div
          className="fixed z-50 max-h-72 overflow-auto rounded border border-surface-600 bg-surface-700 shadow-lg py-1 text-xs"
          style={{ left: menu.x, top: menu.y }}
        >
          <div className="px-3 py-1 text-gray-400">{t('hierarchy.moveTo')}</div>
          {connectionsList.map(f => (
            <button key={f.id} type="button" className="block w-full text-left px-3 py-1 hover:bg-surface-600" onClick={() => moveTo(menu.ids, f.id)}>
              {diagramOps.functionDesignation(functions, f.id)} — {kindLabel(f.kind)}
            </button>
          ))}
          {connectionsList.length === 0 && <div className="px-3 py-1 text-gray-500">{t('hierarchy.noConnections')}</div>}
          <button type="button" className="block w-full text-left px-3 py-1 hover:bg-surface-600 border-t border-surface-600" onClick={() => moveTo(menu.ids, 0)}>
            {t('hierarchy.moveToNone')}
          </button>
          {diagram.elements.some(e => menu.ids.includes(e.id) && e.pinned) && (
            <button
              type="button"
              className="block w-full text-left px-3 py-1 hover:bg-surface-600"
              onClick={() => {
                updateDiagram(d => diagramOps.releasePins(d, new Set(menu.ids), new Set()))
                setMenu(null)
              }}
            >
              {t('hierarchy.release')}
            </button>
          )}
        </div>
      )}
      {dialog}
    </PanelShell>
  )
}

/** The kind, code and number of the active connection; a change renames its elements (useRedesignation.rename). */
function ConnectionEditor({
  fn,
  unitCode,
  onChange,
}: {
  fn: DiagramFunction
  unitCode: (kind: ConnectionKind) => { code: string; digits: number } | undefined
  onChange: (patch: Partial<DiagramFunction>) => void
}) {
  const [code, setCode] = useState(fn.code)
  const [number, setNumber] = useState(String(fn.number))
  const kinds = fn.kind === 'busbar' ? (['busbar'] as ConnectionKind[]) : CONNECTION_KINDS
  const commitCode = () => (code !== fn.code && LETTER_CODE.test(code) ? onChange({ code }) : setCode(fn.code))
  const commitNumber = () => (number !== String(fn.number) && /^[1-9][0-9]*$/.test(number) ? onChange({ number: Number(number) }) : setNumber(String(fn.number)))
  return (
    <div className="grid grid-cols-3 gap-1">
      <select
        className="col-span-3 bg-surface-800 border border-surface-600 rounded px-1 py-1"
        value={fn.kind}
        onChange={e => {
          const kind = e.target.value as ConnectionKind
          const c = unitCode(kind)
          onChange({ kind, ...(c ? { code: c.code, digits: c.digits || undefined } : {}) })
        }}
      >
        {kinds.map(k => (
          <option key={k} value={k}>
            {kindLabel(k)}
          </option>
        ))}
      </select>
      <input
        className="bg-surface-800 border border-surface-600 rounded px-1 py-1 font-mono"
        value={code}
        aria-label={t('properties.functionCode')}
        onChange={e => setCode(e.target.value)}
        onBlur={commitCode}
        onKeyDown={e => e.key === 'Enter' && commitCode()}
      />
      <input
        className="bg-surface-800 border border-surface-600 rounded px-1 py-1 font-mono"
        value={number}
        aria-label={t('properties.functionNumber')}
        onChange={e => setNumber(e.target.value)}
        onBlur={commitNumber}
        onKeyDown={e => e.key === 'Enter' && commitNumber()}
      />
    </div>
  )
}
