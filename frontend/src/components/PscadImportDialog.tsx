import { useEffect, useState, type ReactNode } from 'react'
import { useDiagramContext } from '../state/useDiagramContext'
import { t } from '../i18n'
import { GuideButton } from './GuideButton'
import type { PscadAnalysis, PscadAnswers } from '../types'

const SOURCE_SHAPES = ['173', '330002']
const SELECT = 'rounded border border-surface-600 bg-surface-800 px-1.5 py-0.5 text-gray-100 min-w-0'

interface Form {
  unknown: Record<string, string>
  remember: Record<string, boolean>
  sourceShape: string
  sources: Record<string, string>
  voltages: Record<string, string>
  follow: Record<string, boolean>
  scale: number
  notes: boolean
  showOpenEnds: boolean
}

const defaults = (): Form => ({
  unknown: {},
  remember: {},
  sourceShape: '',
  sources: {},
  voltages: {},
  follow: {},
  scale: 1,
  notes: true,
  showOpenEnds: true,
})

const parseKV = (value: string) => Number(value.trim().replace(',', '.'))

// Only what differs from the defaults is sent; null when a voltage is not a positive number.
function answersOf(a: PscadAnalysis, f: Form): PscadAnswers | null {
  const out: PscadAnswers = {}
  for (const u of a.unknown) {
    const shape = f.unknown[u.defn] ?? u.shape ?? ''
    if (shape !== (u.shape ?? '')) (out.unknown ??= {})[u.defn] = shape
    if (shape && f.remember[u.defn]) {
      ;(out.unknown ??= {})[u.defn] = shape
      ;(out.remember ??= []).push(u.defn)
    }
  }
  if (f.sourceShape) out.sourceShape = f.sourceShape
  for (const s of a.sources) {
    const shape = f.sources[s.key]
    if (shape && shape !== (f.sourceShape || s.shape)) (out.sources ??= {})[s.key] = shape
  }
  for (const [key, value] of Object.entries(f.voltages)) {
    if (!value.trim()) continue
    const kv = parseKV(value)
    if (!Number.isFinite(kv) || kv <= 0) return null
    ;(out.voltages ??= {})[key] = kv
  }
  const follow = a.conflicts.filter(c => f.follow[c.key]).map(c => c.key)
  if (follow.length > 0) out.followName = follow
  if (f.scale !== 1) out.scale = f.scale
  if (!f.notes) out.noNotes = true
  return out
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="uppercase tracking-wide text-gray-400">{title}</h3>
      {children}
    </section>
  )
}

/** The questions of a PSCAD case import (DiagramContext's pscadPrompt), each with its default preselected: Import
 * with nothing changed always works. Esc, Cancel or a backdrop click imports nothing. */
export function PscadImportDialog() {
  const { pscadPrompt, resolvePscadPrompt, elements } = useDiagramContext()
  const [form, setForm] = useState<Form>(defaults)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    if (!pscadPrompt) return
    setForm(defaults())
    setInvalid(false)
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') resolvePscadPrompt(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pscadPrompt, resolvePscadPrompt])

  if (!pscadPrompt) return null
  const { fileName, analysis } = pscadPrompt
  const set = (patch: Partial<Form>) => {
    setForm(f => ({ ...f, ...patch }))
    setInvalid(false)
  }
  const symbolName = (shape: string) => {
    const symbol = elements.find(e => e.shape === shape)
    return symbol ? `${symbol.name} (${shape})` : shape
  }
  const unclassed = analysis.buses.filter(b => !b.voltage)
  const found = [...new Set(analysis.buses.map(b => b.voltage).filter(v => v > 0))].sort((a, b) => a - b)
  const notDrawn = Object.entries(analysis.notDrawn)

  function apply() {
    const answers = answersOf(analysis, form)
    if (!answers) {
      setInvalid(true)
      return
    }
    resolvePscadPrompt({ answers, showOpenEnds: form.showOpenEnds })
  }

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50" onClick={() => resolvePscadPrompt(null)} />
      <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto w-[34rem] max-h-[85vh] overflow-y-auto rounded border border-surface-600 bg-surface-700 p-4 shadow-lg space-y-3 text-xs">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-100">
              {t('pscad.title')}
              <GuideButton topic="pscad-import" />
            </h2>
            <p className="text-[11px] text-gray-500 break-all">{fileName}</p>
            <p className="text-gray-400 mt-1">
              {t('pscad.summary', {
                buses: analysis.counts.buses ?? 0,
                lines: analysis.counts.lines ?? 0,
                transformers: analysis.counts.transformer ?? 0,
                sources: analysis.counts.source ?? 0,
                loads: analysis.counts.load ?? 0,
                capacitors: analysis.counts.capacitor ?? 0,
              })}
              {analysis.frequency ? ` ${t('pscad.frequency', { hz: analysis.frequency })}` : ''}
            </p>
          </div>

          {analysis.unknown.length > 0 && (
            <Section title={t('pscad.unknown')}>
              {analysis.unknown.map(u => {
                const shape = form.unknown[u.defn] ?? u.shape ?? ''
                return (
                  <div key={u.defn} className="flex items-center gap-2">
                    <span className="flex-1 text-gray-100 break-all">
                      {u.defn} × {u.count}
                    </span>
                    <select
                      className={`${SELECT} w-52`}
                      value={shape}
                      onChange={e => set({ unknown: { ...form.unknown, [u.defn]: e.target.value } })}
                    >
                      <option value="">{t('pscad.skip')}</option>
                      {[...new Set([...analysis.shapes, ...(u.shape ? [u.shape] : [])])].map(v => (
                        <option key={v} value={v}>
                          {symbolName(v)}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-gray-300">
                      <input
                        type="checkbox"
                        disabled={!shape}
                        checked={!!shape && !!form.remember[u.defn]}
                        onChange={e => set({ remember: { ...form.remember, [u.defn]: e.target.checked } })}
                      />
                      {t('pscad.remember')}
                    </label>
                  </div>
                )
              })}
              <p className="text-gray-500">{t('pscad.unknownHint')}</p>
            </Section>
          )}

          {analysis.sources.length > 0 && (
            <Section title={t('pscad.sources')}>
              <label className="flex items-center gap-2">
                <span className="flex-1 text-gray-300">{t('pscad.allSources', { count: analysis.sources.length })}</span>
                <select
                  className={`${SELECT} w-52`}
                  value={form.sourceShape}
                  onChange={e => set({ sourceShape: e.target.value, sources: {} })}
                >
                  <option value="">{t('pscad.asConfigured')}</option>
                  {SOURCE_SHAPES.map(s => (
                    <option key={s} value={s}>
                      {symbolName(s)}
                    </option>
                  ))}
                </select>
              </label>
              <details>
                <summary className="cursor-pointer text-gray-400">{t('pscad.oneByOne')}</summary>
                <div className="mt-1 max-h-40 overflow-y-auto space-y-1 pl-2">
                  {analysis.sources.map(s => {
                    const shape = form.sources[s.key] ?? (form.sourceShape || s.shape)
                    return (
                      <label key={s.key} className="flex items-center gap-2">
                        <span className="flex-1 text-gray-100">
                          {s.name} — {s.bus || t('pscad.noBus')}
                        </span>
                        <select
                          className={`${SELECT} w-52`}
                          value={shape}
                          onChange={e => set({ sources: { ...form.sources, [s.key]: e.target.value } })}
                        >
                          {[...new Set([...SOURCE_SHAPES, s.shape])].map(v => (
                            <option key={v} value={v}>
                              {symbolName(v)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )
                  })}
                </div>
              </details>
            </Section>
          )}

          <Section title={t('pscad.voltages')}>
            <p className="text-gray-100">{found.map(v => `${v} kV`).join(', ') || t('importLog.none')}</p>
            {unclassed.length > 0 && (
              <>
                <p className="text-gray-400">{t('pscad.unclassed')}</p>
                <div className="max-h-40 overflow-y-auto space-y-1 pl-2">
                  {unclassed.map(b => (
                    <label key={b.key} className="flex items-center gap-2">
                      <span className="flex-1 text-gray-100">{b.name}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder={t('pscad.kv')}
                        className={`${SELECT} w-24 text-right`}
                        value={form.voltages[b.key] ?? ''}
                        onChange={e => set({ voltages: { ...form.voltages, [b.key]: e.target.value } })}
                      />
                    </label>
                  ))}
                </div>
              </>
            )}
          </Section>

          {analysis.conflicts.length > 0 && (
            <Section title={t('pscad.conflicts')}>
              {analysis.conflicts.map(c => (
                <label key={c.key} className="flex items-center gap-2">
                  <span className="flex-1 text-gray-100">
                    {t('pscad.conflict', { line: c.line, drawn: c.drawnBuses.join('–'), named: c.nameBuses.join('–') })}
                  </span>
                  <select
                    className={SELECT}
                    disabled={!c.canFollow}
                    value={form.follow[c.key] ? 'name' : ''}
                    onChange={e => set({ follow: { ...form.follow, [c.key]: e.target.value === 'name' } })}
                  >
                    <option value="">{t('pscad.keepDrawing')}</option>
                    <option value="name">{t('pscad.followName')}</option>
                  </select>
                </label>
              ))}
            </Section>
          )}

          {analysis.openEnds.length > 0 && (
            <Section title={t('pscad.openEnds')}>
              <ul className="max-h-32 overflow-y-auto space-y-0.5 text-yellow-300">
                {analysis.openEnds.map(o => (
                  <li key={o.text}>{o.text}</li>
                ))}
              </ul>
              <label className="flex items-center gap-2 text-gray-300">
                <input type="checkbox" checked={form.showOpenEnds} onChange={e => set({ showOpenEnds: e.target.checked })} />
                {t('pscad.showOpenEnds')}
              </label>
            </Section>
          )}

          {analysis.modules.length > 0 && (
            <Section title={t('pscad.modules')}>
              <p className="text-gray-400">{t('pscad.modulesHint')}</p>
              <ul className="text-gray-100">
                {analysis.modules.map(m => (
                  <li key={m.key}>{m.defn}</li>
                ))}
              </ul>
            </Section>
          )}

          <Section title={t('pscad.scale')}>
            {analysis.sizes.map((size, i) => (
              <label key={i} className="flex items-center gap-2 text-gray-100">
                <input type="radio" name="pscad-scale" checked={form.scale === i + 1} onChange={() => set({ scale: i + 1 })} />
                {t('pscad.scaleOption', { steps: i + 1, width: size.width, height: size.height })}
              </label>
            ))}
          </Section>

          {(notDrawn.length > 0 || analysis.notes > 0) && (
            <Section title={t('pscad.notDrawn')}>
              {notDrawn.map(([defn, count]) => (
                <div key={defn} className="text-gray-400">
                  {defn} × {count}
                </div>
              ))}
              {analysis.notes > 0 && (
                <label className="flex items-center gap-2 text-gray-300">
                  <input type="checkbox" checked={form.notes} onChange={e => set({ notes: e.target.checked })} />
                  {t('pscad.notes', { count: analysis.notes })}
                </label>
              )}
            </Section>
          )}

          {invalid && <p className="text-red-300">{t('pscad.invalidVoltage')}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => resolvePscadPrompt(null)}
              className="px-3 py-1 rounded border border-surface-600 text-gray-100 hover:bg-surface-600"
            >
              {t('common.cancel')}
            </button>
            <button type="button" onClick={apply} className="px-3 py-1 rounded bg-accent hover:bg-accent-hover text-white">
              {t('pscad.import')}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
