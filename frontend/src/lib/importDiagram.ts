// Turning a locally dropped/picked file into a Diagram — shared by the
// single-file import (DiagramContext.loadDiagramFromFile, which opens the
// result) and the multi-file batch import (importDiagramFiles, which saves
// each result straight to the server instead).
import * as api from './api'
import { joinDiagramPath, parentDir } from './diagramPath'
import { diagramFileKind, readFileAsText, zipHasPscadCase } from './fileTransfer'
import { t } from '../i18n'
import type {
  CimHeader,
  CimSameVoltageTransformer,
  ConverterMessage,
  Diagram,
  DuplicateMridGroup,
  ImportReport,
  MridConflict,
  PscadAnalysis,
  PscadAnswers,
  PscadCaseEntry,
  PscadOpenEnd,
  PscadReportItem,
  UnmatchedVoltage,
} from '../types'

/** The import log of a diagram that was not extracted from a picture: its item counts, and the mRIDs several items
 * held (the later holders got new ones). */
export function mridLogReport(diagram: Diagram, duplicates: DuplicateMridGroup[], conflicts: MridConflict[] = []): ImportReport {
  return {
    elements: diagram.elements.length,
    connectors: diagram.connectors.length,
    labels: diagram.labels.length,
    digitalDevices: diagram.digitalDevices.length,
    barInstruments: diagram.barInstruments.length,
    nodes: diagram.nodes.length,
    skipped: [],
    failed: [],
    duplicateMrids: duplicates,
    mridConflicts: conflicts,
  }
}

/** conflicts without the ones with the diagram target itself: an import over its own stored diagram (overwrite) holds
 * the same mRIDs by design. */
export function conflictsElsewhere(conflicts: MridConflict[] | undefined, target: string): MridConflict[] {
  return (conflicts ?? [])
    .map(c => ({ ...c, diagrams: c.diagrams.filter(d => d !== target) }))
    .filter(c => c.diagrams.length > 0)
}

export interface PreparedImport {
  diagram: Diagram
  // slddoc.Extract's own report, for an .svg, .xsde or CIM import only.
  report: ImportReport | null
  // Appended to the file's name: "" for the first page, "_N" for page N+1 of an .xsde (xsde2svg's own naming), and
  // "/<diagram name>" for each diagram of a CIM model with several (a folder named after the file).
  nameSuffix: string
  // xsde2svg's diagnostics, or the CIM import's notes, for this page.
  messages: ConverterMessage[] | null
  // A .pscx import's completeness report.
  completeness?: PscadReportItem[]
  // A .pscx import's open ends, when they are to be shown after it.
  openEnds?: PscadOpenEnd[]
  // For a case taken from a zip, its own file name, which names the diagram instead of the zip's.
  caseName?: string
}

export interface PreparedFile {
  pages: PreparedImport[]
  // A CIM import's voltage classes no server preset names, colored like the nearest one (empty otherwise).
  unmatchedVoltages: UnmatchedVoltage[]
}

/** Asked when a CIM model holds a diagram layout, this editor's (own) or another tool's (diagrams: how many pages it
 * draws; source: the layout document's header, null without one): follow it ('model') or lay each substation out
 * automatically ('auto'). */
export type ChooseCimLayout = (
  fileName: string,
  diagrams: number,
  own: boolean,
  source: CimHeader | null,
) => Promise<'model' | 'auto'>

/** Asked when a CIM model holds transformers whose windings all have one voltage: the voltage (kV) for each winding
 * by its end's mRID, only those to change ({} keeps the model's). */
export type ChooseCimWindings = (fileName: string, transformers: CimSameVoltageTransformer[]) => Promise<Record<string, number>>

/** Asked for a zip holding several PSCAD cases: the one to import, or null for none. */
export type ChoosePscadCase = (fileName: string, cases: PscadCaseEntry[]) => Promise<string | null>

/** Asked for every PSCAD case: its answers, or null to import nothing. */
export type ChoosePscad = (
  fileName: string,
  analysis: PscadAnalysis,
) => Promise<{ answers: PscadAnswers; showOpenEnds: boolean } | null>

/** Turns a picked/dropped file into one diagram per page: an .xsld as-is, an xsde2svg-style .svg through
 * slddoc.Extract, an .xsde through xsde2svg and then Extract, a CIM model through slddoc.ImportCIM (a page per DL
 * diagram, or per substation when chooseLayout picks the automatic layout over the file's own; transformers whose
 * windings all have one voltage are first put to chooseWindings, as layout depends on voltages). The server also repairs each diagram as opening one
 * does, and gives an extracted one its most-used voltage class as the default voltage and its size steps.
 * Rejects for an unsupported extension or a file the backend can't read. */
export async function prepareImport(
  file: File,
  chooseLayout?: ChooseCimLayout,
  chooseWindings?: ChooseCimWindings,
  choosePscad?: ChoosePscad,
  chooseCase?: ChoosePscadCase,
): Promise<PreparedFile> {
  const kind = diagramFileKind(file.name)
  if (!kind) throw new Error(t('file.invalidDiagramFile', { name: file.name }))
  if (kind === 'xsld') {
    const { diagram, mridDuplicates, mridConflicts } = await api.importDiagramXML(await readFileAsText(file))
    const report = mridDuplicates.length + mridConflicts.length > 0 ? mridLogReport(diagram, mridDuplicates, mridConflicts) : null
    return { pages: [{ diagram, report, nameSuffix: '', messages: null }], unmatchedVoltages: [] }
  }
  if (kind === 'svg') {
    const { diagram, report } = await api.importDiagramSVG(await readFileAsText(file))
    return { pages: [{ diagram, report, nameSuffix: '', messages: null }], unmatchedVoltages: [] }
  }
  const bytes = await file.arrayBuffer()
  if (kind === 'pscx' || (/\.zip$/i.test(file.name) && zipHasPscadCase(bytes))) {
    // Cancelled anywhere: no pages.
    const none = { pages: [], unmatchedVoltages: [] }
    let analysis = await api.analyseDiagramPSCAD(bytes)
    if ('cases' in analysis) {
      const picked = chooseCase ? await chooseCase(file.name, analysis.cases) : null
      if (!picked) return none
      analysis = await api.analyseDiagramPSCAD(bytes, picked)
      if ('cases' in analysis) return none
    }
    const entry = analysis.entry
    const name = entry ? `${file.name}: ${entry}` : file.name
    const choice = choosePscad ? await choosePscad(name, analysis) : { answers: {}, showOpenEnds: false }
    if (!choice) return none
    const { pages, messages, unmatchedVoltages, completeness, openEnds } = await api.importDiagramPSCAD(
      bytes,
      choice.answers,
      entry,
    )
    return {
      pages: pages.map(p => ({
        diagram: p.diagram,
        report: p.report,
        nameSuffix: '',
        messages,
        completeness,
        openEnds: choice.showOpenEnds ? openEnds : undefined,
        caseName: entry?.slice(entry.lastIndexOf('/') + 1),
      })),
      unmatchedVoltages,
    }
  }
  let answer =
    kind === 'xsde'
      ? { ...(await api.importDiagramXSDE(bytes)), unmatchedVoltages: [], layout: '' as const, source: null, sameVoltageTransformers: [] }
      : await api.importDiagramCIM(bytes)
  let windings: Record<string, number> | undefined
  if (answer.sameVoltageTransformers.length > 0) {
    windings = chooseWindings ? await chooseWindings(file.name, answer.sameVoltageTransformers) : {}
    answer = await api.importDiagramCIM(bytes, { windings })
  }
  if (
    answer.layout !== '' &&
    chooseLayout &&
    (await chooseLayout(file.name, answer.pages.length, answer.layout === 'own', answer.source)) === 'auto'
  ) {
    answer = await api.importDiagramCIM(bytes, { auto: true, windings })
  }
  const { pages, messages, unmatchedVoltages } = answer
  const imported = new Set(pages.map(p => p.page))
  const cimNames = kind !== 'xsde' && pages.length > 1 ? folderPageNames(pages.map(p => p.title)) : null
  return {
    pages: pages.map((p, i) => ({
      diagram: p.diagram,
      report: p.report,
      nameSuffix: cimNames ? `/${cimNames[i]}` : p.page > 1 ? `_${p.page - 1}` : '',
      // Whole-document messages, and those of a page that didn't extract, go with the first page.
      messages: messages.filter(m => m.page === p.page || (i === 0 && !imported.has(m.page))),
    })),
    unmatchedVoltages,
  }
}

/** folderPageNames turns diagram titles into diagram names: "/" and "\\" become "-", an empty one "page N", and a
 * repeated one gets " (2)", " (3)"… */
export function folderPageNames(titles: string[]): string[] {
  const used = new Set<string>()
  return titles.map((title, i) => {
    const base = title.replace(/[/\\]/g, '-').trim() || `page ${i + 1}`
    let name = base
    for (let k = 2; used.has(name.toLowerCase()); k++) name = `${base} (${k})`
    used.add(name.toLowerCase())
    return name
  })
}

/** ExistingNames tells which diagram paths already exist on the server, listing each folder once (none with
 * overwrite), and remembers the paths saved since. */
export class ExistingNames {
  private readonly names = new Set<string>()
  private readonly listed = new Set<string>()
  private readonly overwrite: boolean

  constructor(overwrite: boolean) {
    this.overwrite = overwrite
  }

  async has(path: string): Promise<boolean> {
    const dir = parentDir(path)
    if (!this.overwrite && !this.listed.has(dir)) {
      this.listed.add(dir)
      try {
        for (const e of await api.listDiagrams(dir)) if (!e.isDir) this.names.add(joinDiagramPath(dir, e.name))
      } catch {
        // A folder not created yet holds nothing.
      }
    }
    return this.names.has(path)
  }

  add(path: string) {
    this.names.add(path)
  }
}

/** pages with each voltage class named in colors given that color. */
export function recolorVoltageClasses(pages: PreparedImport[], colors: ReadonlyMap<string, string>): PreparedImport[] {
  if (colors.size === 0) return pages
  return pages.map(p => ({
    ...p,
    diagram: {
      ...p.diagram,
      voltageClasses: p.diagram.voltageClasses.map(vc => {
        const color = colors.get(vc.name)
        return color && color !== vc.color ? { ...vc, color } : vc
      }),
    },
  }))
}
