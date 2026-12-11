import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { DiagramProvider } from './state/DiagramContext'
import { useDiagramContext } from './state/useDiagramContext'
import { Sidebar, type PanelId } from './components/Sidebar'
import { FilePanel } from './components/panels/FilePanel'
import { ElementsPanel } from './components/panels/ElementsPanel'
import { SettingsPanel } from './components/panels/SettingsPanel'
import { PropertiesPanel } from './components/panels/PropertiesPanel'
import { ObjectsPanel } from './components/panels/ObjectsPanel'
import { HierarchyPanel } from './components/panels/HierarchyPanel'
import { Canvas } from './components/Canvas'
import { BindingsOverview } from './components/BindingsOverview'
import { SchemeOfferBanner } from './components/SchemeOfferBanner'
import { ExportDialog } from './components/ExportDialog'
import { ExportNudgeBanner } from './components/ExportNudgeBanner'
import type { GapKind } from './lib/bindingOverview'
import { ImportLogDialog } from './components/ImportLogDialog'
import { ConfirmReloadDialog } from './components/ConfirmReloadDialog'
import { AboutDialog } from './components/AboutDialog'
import { GuideWindow } from './components/GuideWindow'
import { BatchImportDialog } from './components/BatchImportDialog'
import { DefaultVoltageDialog } from './components/DefaultVoltageDialog'
import { MisplacedPortsDialog } from './components/MisplacedPortsDialog'
import { DraftRecoveryDialog } from './components/DraftRecoveryDialog'
import { UnsavedChangesDialog } from './components/UnsavedChangesDialog'
import { VoltageMismatchDialog } from './components/VoltageMismatchDialog'
import { VoltageColorsDialog } from './components/VoltageColorsDialog'
import { CheckNamesDialog } from './components/CheckNamesDialog'
import { EnumerateDialog } from './components/EnumerateDialog'
import { CimLayoutDialog } from './components/CimLayoutDialog'
import { CimWindingsDialog } from './components/CimWindingsDialog'
import { PscadImportDialog } from './components/PscadImportDialog'
import { PscadCaseDialog } from './components/PscadCaseDialog'
import { diagramFileKind } from './lib/fileTransfer'
import { t } from './i18n'
import { GuideContext, type GuideApi } from './lib/guide'

type LeftPanelId = Exclude<PanelId, 'properties'>

function Shell() {
  // Properties docks on the opposite side of the canvas from File/Elements/
  // Settings (see PanelShell's side prop), and is meant to stay open while
  // browsing the Elements palette or placing things, so it's tracked
  // independently rather than sharing one "active panel" slot with them.
  const [activeLeftPanel, setActiveLeftPanel] = useState<LeftPanelId | null>('file')
  const [propertiesOpen, setPropertiesOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [overviewOpen, setOverviewOpen] = useState(false)
  const [gap, setGap] = useState<GapKind>('any')
  const [highlightUnbound, setHighlightUnbound] = useState(false)
  // The user guide window: null while closed. requestId changes on every
  // openGuide, so asking for the same topic again scrolls to it again.
  const [guide, setGuide] = useState<{ topic?: string; requestId: number } | null>(null)
  const guideApi = useMemo<GuideApi>(
    () => ({ openGuide: topic => setGuide(prev => ({ topic, requestId: (prev?.requestId ?? 0) + 1 })) }),
    [],
  )
  const {
    diagramName,
    selectedElementId,
    selectedConnectorId,
    selectedLabelId,
    selectedDigitalDeviceId,
    selectedBarInstrumentId,
    importDiagramFile,
    importDiagramFiles,
    batchImport,
    pendingImport,
    importLogOpen,
    defaultVoltagePromptOpen,
    misplacedPorts,
    recoverableDrafts,
    setImportLogOpen,
    findFocusSeq,
    config,
    bindingImport,
    enumeratePrompt,
    checkNamesPrompt,
  } = useDiagramContext()
  const bindingProvider = config?.bindings?.provider ?? ''
  // An import of bindings is compared in the overview.
  useEffect(() => {
    if (bindingImport) setOverviewOpen(true)
  }, [bindingImport])
  // The Objects panel is kept mounted once opened (hidden while another panel is shown), so its loaded trees,
  // selection and search survive switching panels.
  const [objectsMounted, setObjectsMounted] = useState(false)
  useEffect(() => {
    if (activeLeftPanel === 'objects') setObjectsMounted(true)
  }, [activeLeftPanel])
  const hadSelection = useRef(false)
  const hadDiagram = useRef(false)

  // A window-wide drop zone for loading a .xsld/.svg file from the user's own
  // machine (see FilePanel's own "Load from file…" button for the
  // file-picker equivalent) — dragCounter (not a plain boolean) is needed
  // because a dragenter/dragleave pair fires for every descendant element
  // the pointer crosses while dragging over this div, not just its own
  // boundary; the overlay should only hide once the count returns to zero.
  const [dragCounter, setDragCounter] = useState(0)
  const [dropError, setDropError] = useState<string | null>(null)

  function hasFiles(e: DragEvent) {
    return Array.from(e.dataTransfer.types).includes('Files')
  }

  function handleDragEnter(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault()
    setDragCounter(c => c + 1)
  }

  function handleDragOver(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault()
  }

  function handleDragLeave(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault()
    setDragCounter(c => Math.max(0, c - 1))
  }

  function handleDrop(e: DragEvent) {
    if (!hasFiles(e)) return
    e.preventDefault()
    setDragCounter(0)
    const files = Array.from(e.dataTransfer.files)
    if (files.length === 0) return
    setDropError(null)
    // Several files are saved straight into the File panel's current
    // folder (importDiagramFiles, which reports an unsupported file in its
    // own result dialog); a single one opens in the editor as before.
    if (files.length > 1) {
      importDiagramFiles(files).catch(err => setDropError((err as Error).message))
      return
    }
    const file = files[0]
    if (!diagramFileKind(file.name)) {
      setDropError(t('file.invalidDiagramFile', { name: file.name }))
      return
    }
    importDiagramFile(file).catch(err => setDropError((err as Error).message))
  }

  // Selecting something on the canvas brings the Properties panel forward
  // automatically, without fighting a panel the user deliberately closed:
  // this only fires on the null -> non-null transition, not on every
  // selection change.
  useEffect(() => {
    const hasSelection =
      selectedElementId !== null ||
      selectedConnectorId !== null ||
      selectedLabelId !== null ||
      selectedDigitalDeviceId !== null ||
      selectedBarInstrumentId !== null
    if (hasSelection && !hadSelection.current) {
      setPropertiesOpen(true)
    }
    hadSelection.current = hasSelection
  }, [selectedElementId, selectedConnectorId, selectedLabelId, selectedDigitalDeviceId, selectedBarInstrumentId])

  // Picking a diagram from the File panel (or creating one) surfaces its
  // own width/height in Properties the same way selecting something on the
  // canvas does, so opening one lands directly on editable diagram
  // properties instead of an empty "no selection" panel.
  // Before painting, so the canvas has its final width when it fits a newly opened diagram.
  useLayoutEffect(() => {
    const hasDiagram = diagramName !== null
    if (hasDiagram && !hadDiagram.current) {
      setPropertiesOpen(true)
    }
    hadDiagram.current = hasDiagram
  }, [diagramName])

  // Ctrl/Cmd+F (requestFind) shows Properties, where Find lives.
  useEffect(() => {
    if (findFocusSeq > 0) setPropertiesOpen(true)
  }, [findFocusSeq])

  function togglePanel(id: PanelId) {
    if (id === 'properties') {
      setPropertiesOpen(open => !open)
      return
    }
    setActiveLeftPanel(current => (current === id ? null : id))
  }

  return (
    <GuideContext.Provider value={guideApi}>
      <div
        className="relative flex h-full w-full overflow-hidden"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Sidebar
          activeLeftPanel={activeLeftPanel}
          propertiesOpen={propertiesOpen}
          onPanelToggle={togglePanel}
          onHelp={() => guideApi.openGuide()}
          onAbout={() => setAboutOpen(true)}
          showObjects={!!bindingProvider}
          overviewOpen={overviewOpen}
          onOverviewToggle={() => setOverviewOpen(open => !open)}
        />
        {activeLeftPanel === 'file' && <FilePanel onClose={() => setActiveLeftPanel(null)} />}
        {activeLeftPanel === 'elements' && <ElementsPanel onClose={() => setActiveLeftPanel(null)} />}
        {bindingProvider && objectsMounted && (
          <div className={activeLeftPanel === 'objects' ? 'contents' : 'hidden'}>
            <ObjectsPanel provider={bindingProvider} onClose={() => setActiveLeftPanel(null)} />
          </div>
        )}
        {activeLeftPanel === 'hierarchy' && <HierarchyPanel onClose={() => setActiveLeftPanel(null)} />}
        {activeLeftPanel === 'settings' && <SettingsPanel onClose={() => setActiveLeftPanel(null)} />}
        <div className="flex-1 min-w-0 flex flex-col">
          <Canvas unboundGap={bindingProvider && highlightUnbound ? gap : null} />
          {overviewOpen && (
            <BindingsOverview
              bindingsOn={!!bindingProvider}
              gap={gap}
              onGap={setGap}
              highlight={highlightUnbound}
              onHighlight={setHighlightUnbound}
              onClose={() => setOverviewOpen(false)}
            />
          )}
        </div>
        {propertiesOpen && <PropertiesPanel onClose={() => setPropertiesOpen(false)} />}
        {dragCounter > 0 && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 pointer-events-none">
            <p className="text-lg text-white border-2 border-dashed border-white rounded-lg px-6 py-4">
              {t('file.dropOverlay')}
            </p>
          </div>
        )}
        {pendingImport && <ConfirmReloadDialog />}
        {importLogOpen && <ImportLogDialog onClose={() => setImportLogOpen(false)} />}
        {defaultVoltagePromptOpen && !pendingImport && !importLogOpen && !batchImport && <DefaultVoltageDialog />}
        {misplacedPorts.length > 0 &&
          !pendingImport &&
          !importLogOpen &&
          !batchImport &&
          !defaultVoltagePromptOpen &&
          recoverableDrafts.length === 0 && <MisplacedPortsDialog />}
        {aboutOpen && <AboutDialog onClose={() => setAboutOpen(false)} />}
        {batchImport && <BatchImportDialog />}
        <DraftRecoveryDialog />
        <UnsavedChangesDialog />
        <VoltageMismatchDialog />
        <VoltageColorsDialog />
        {enumeratePrompt && <EnumerateDialog />}
        {checkNamesPrompt && <CheckNamesDialog />}
        <CimLayoutDialog />
        <CimWindingsDialog />
        <PscadCaseDialog />
        <PscadImportDialog />
        <SchemeOfferBanner />
        <ExportNudgeBanner />
        <ExportDialogHost />
        {guide && <GuideWindow topic={guide.topic} requestId={guide.requestId} onClose={() => setGuide(null)} />}
        {dropError && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-red-900/90 text-red-100 text-xs rounded px-3 py-2 shadow">
            <span>{dropError}</span>
            <button type="button" className="underline shrink-0" onClick={() => setDropError(null)}>
              {t('common.close')}
            </button>
          </div>
        )}
      </div>
    </GuideContext.Provider>
  )
}

export default function App() {
  return (
    <DiagramProvider>
      <Shell />
    </DiagramProvider>
  )
}

function ExportDialogHost() {
  const { exportOpen, setExportOpen, diagramName } = useDiagramContext()
  return exportOpen && diagramName ? <ExportDialog onClose={() => setExportOpen(false)} /> : null
}
