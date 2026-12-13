# TODO

Open tasks only. Finished work is recorded in RELEASE.md.

## Editor features

- [ ] 45°/manual-bend-axis routing mode (the click-to-route tool is orthogonal-only today).
- [ ] Re-route attached connectors when a BusBarSection's single-endpoint drag handle moves (today only a
      whole-element drag re-routes, via `diagramOps.moveElements`).
- [ ] Light theme: a light UI (panels, dialogs, canvas chrome, the user guide window) alongside today's dark one,
      switched in Settings or following the OS (`prefers-color-scheme`). Needs the Tailwind `surface-*`/`gray-*`
      colours turned into theme tokens, and a decision on the diagram itself: keep each diagram's own background, or
      offer a light default for new ones.
- [x] Rotate and mirror shortcuts: `R` turns the selection 90°, `M` mirrors it (today only through Properties).
- [ ] Align and distribute a multi-selection: left/centre/right, top/middle/bottom, equal spacing (rows of feeder
      bays).
- [ ] Bulk edit a multi-selection: voltage class, state, size step (today only the layer can be set for several
      items at once).
- [ ] Rename in series: number selected devices automatically ("QS-1, QS-2, …"), and find-and-replace in names.
- [ ] CIM export: use the functional hierarchy (paired transformer units, bays as `Bay` containers).
- [ ] Status bar: selection count, zoom %, the armed tool, next to the cursor coordinates readout.
- [ ] Minimap in a canvas corner for large diagrams, showing and moving the visible area.
- [ ] Links between diagrams: Ctrl/Cmd-click on an Object link (28) or Connector arrow (83) opens the diagram it
      points to.
- [ ] Equipment type library: standard line, cable and transformer types (e.g. a conductor with r/x/b per km, a
      transformer with ratings, uk, pk, i0, p0, vector group) kept in a shared file; assigning a type to an item fills
      its electrical fields from the type (lines × length), and a later change of the type can be pushed to every
      item using it. Saves retyping data and keeps power-flow models consistent.

- [ ] Package for DMS: reuse `UnsavedChangesDialog` / `confirmLeave` for the unsaved-changes question instead of the
      inline "Save first" / Cancel prompt in `DiagramFileSection` (needs a "Save, then continue" mode: its "Don't save"
      discards edits, which a package can't use). Also consider whether `DmsWarnings` can share `CimWarnings`.

## Diagram checking

- [ ] Check diagram: one command listing problems as Find-style results that select and centre each item: free
      terminals and dangling wire ends (Find's "Not connected only" already has these), devices without a voltage
      class or with one differing from their wires, wires crossing a busbar or another wire without a junction,
      duplicate names, unnamed switching devices, zero-length or diagonal wires, labels linked to deleted elements.
- [ ] Power-flow readiness, as part of Check diagram: islands with no source or slack, equipment missing data a
      power flow needs (line r/x, transformer ratings and reactance, load P/Q, source voltage), a winding or load whose
      rated voltage is far from its bus's voltage class (an off-nominal winding within a set tolerance is fine), and
      zero-impedance branches between different voltage classes.


## Custom elements

Placing one from the palette works (see RELEASE.md, 2026-09-29). Still to do:

- [ ] Auto-connect a custom element's open wire ends when it's dropped with one on a terminal, busbar or connector.
- [ ] Show a live preview of the custom element under the cursor while it's armed.
- [ ] Optionally, live-linked instances that update when their definition changes.

## Ports and topology

- [ ] Joining on drop (`joinPortNodes`) only catches exact coincidence; a terminal dropped a few units off a wire
      still needs a wire drawn to it.
- [ ] A BusBarSection's ports still grow per tap (it has no fixed terminals); tapping the same point twice adds a
      second port.

## SVG import/export

- [ ] `Extract` doesn't read every Static-rendered shape back at its own anchor and orientation; the list (with the
      reason for each) is `extractRoundTripGaps` in `backend/internal/elements/static_render_test.go`. In the
      diagrams corpus the ones that actually show up are cable joint (32, 1 unit low), ground switch (54, 2/3 unit
      low) and package substation (385, 18 units up-left). `Extract` also reads Mirror for only a few shapes.
- [ ] `Extract` links a caption (`data-type="5"`) only to an element whose name matches its `data-name`, never to a
      connector, so a named line's or load link's caption imports unattached.
- [ ] A Container (310) in an xsde2svg export made before the `element_310.go` grouping patch imports only when it has
      a caption (its outline is then the bare `<path>` right after the caption group); an uncaptioned one carries no
      `data-type` there and stays unimported until the diagram is re-exported.
- [ ] PNG/PDF export of the page or the selection, for documentation.
- [ ] Re-import keeping edits: re-run `Extract` on a diagram's source .svg and carry over names, layers and manual
      changes, so diagrams imported before an import fix (T-taps, capacitor/starter/substation ports, half-chassis
      terminals) pick it up without losing work.
- [ ] Diagram compare: two versions of a diagram (or before/after a re-import) side by side, listing added, removed
      and moved items.
- [ ] Topology export (CIM/CGMES or JSON) for the downstream topology processor.
- [x] Import xsde diagrams


## PSCAD import

The `.pscx` import works (see RELEASE.md, 2026-12-03). Still to do (limits as stated in the user guide):

- [ ] Voltage Source Model 2: impedance types other than Resistive are not confirmed, so their impedance is left empty.
- [ ] Voltage Source Model 1: impedance entered as lumped R and L (meaning of the type unknown) is left empty.
- [ ] A star-delta transformer's clock number is left empty.
- [ ] Line data entered as Y and Z data files is not converted.
- [ ] CIM export of the power-flow fields (`sourceMode`, `uSet`, `uAngle`, `targetU`, source `p`/`q`, `r`/`x`/`r0`/`x0`,
      `ideal`, `b0PerSection`, load `pExponent`/`qExponent`, winding `tapRatio`, diagram `frequency`) and their read by
      CIM import; which CIM classes and attributes carry them is open (`docs/OPEN_QUESTIONS.md`).
- [ ] Optionally, one page per PSCAD module instead of flattening modules with equipment into one diagram (nothing
      links diagrams yet; `docs/OPEN_QUESTIONS.md`).
- [ ] Keep the PSCAD parameters (`sourceParams`) and the item's own fields in step: an edit of a rating in Properties
      does not touch the imported record, and the record's edit touches nothing else (today they are independent by
      design).
- [ ] More component types as samples arrive: breakers and switches (`breaker3`/`breaker1`, with their state as the
      switch state), 3-winding transformers, machines, PI sections. Each needs its ports in `pscx_ports.yaml` (learned
      from samples, as for the current six), a `pscx.import` row and a check against a technical note.
- [ ] Named connections on the main canvas (`xnode`, data labels joining points by name); today only module ports
      use them.
- [ ] Confirm assumption 7 (a module's inner `xnode` connects at its own position) on a real case with a module that
      holds equipment; it rests on a made-up test file.
- [ ] `docs/pscx/probe_topology.py` reads the technical-note PDFs, which aren't in the repository; make it read
      slddoc's `testdata/notes.json`, as the tests do, so it runs on a fresh clone.

## Power Grid Model

The diagrams feed the Power Grid Model fork (`PVKonovalov/power-grid-model`, input dataset JSON over its gRPC server).

- [ ] Export a diagram as a PGM input dataset (`node`, `line`, `transformer`, `source`, `sym_gen` +
      `voltage_regulator`, `sym_load`, `shunt`, `link` for closed switches), from the structured fields with the
      conversions in `docs/PSCX_FORMAT.md` §6: SI units, per-unit values with their own bases, generators negated from
      the editor's load sign convention, terminal-specified sources as `sym_gen` + `voltage_regulator` and only the
      slack as a `source`, winding `tapRatio` folded into the transformer voltages. Items it can't express listed in a
      report.
- [ ] Run a power flow from the editor through the gRPC server (address in the configuration, off when unset) and
      show the results on the diagram: bus voltages and angles, branch P/Q and loading, as an overlay that is never
      saved into the diagram.
- [ ] Comparison report for imported study cases: the PGM results next to reference values (e.g. the PSCAD and
      PSS/E columns of a PSCAD technical note's power-flow table), with the differences.

## CIM import - export

- [ ] CIM export: two diagrams of the local corpus fail PowSyBl's `cim-tools check` with "Fictitious voltage level
      without reference" (a derived `..._VL` voltage level no container refers to). Found when checking the mRID
      change; it predates it (same result with and without mRIDs). Find the diagrams by running `check` on the exports
      of `diagrams/`; fix in slddoc's CIM export.
- [x] Element Object link:28 should be used with CIM class EnergyConsumer or cim:EnergySource
- [x] CIM classes for elements should be configured in the yaml configuration file. Now its hardcoded.
- [ ] Keep everything a CIM model holds through import and export, not only what the editor draws (mRIDs of
      equipment, terminals, windings and connectivity nodes are kept already). Planned in steps:
  - [ ] Operational limits: `OperationalLimitSet` (on a Terminal, or on the equipment) with its `CurrentLimit`,
        `VoltageLimit`, `ActivePowerLimit`, `ApparentPowerLimit` and their shared `OperationalLimitType` (PATL/TATL,
        `acceptableDuration`, direction). A `<limits>` list per element and line (terminal, set, quantity, kind,
        duration, direction, value: EQ's `normalValue`, else `value`), an editable Limits section in Properties, and
        the export writing sets, limits and types back, the EQ header listing the Operation profile too.
  - [ ] Pass-through of the rest of EQ (including CGMES 3.0's OP and SC data in the same file): every attribute
        of a drawn equipment the import doesn't map (`normallyInService`, `aggregate`, `Switch.retained`, winding
        `connectionKind`, shunt `nomU`…) as a `<cim>` block of name=value or references by mRID; the objects attached
        to equipment but not drawn (tap changers and their tables, regulating and tap changer controls, generating
        units and fuels, reactive capability curves and points, nonlinear shunt points, load response
        characteristics, load groups and areas, regions, control areas, tie flows) kept per diagram as class + mRID +
        attributes. The export writes its own values first, then the kept attributes it didn't write, and a kept
        object only when everything it refers to is exported (noting the ones dropped). A "CIM attributes" section in
        Properties to view and edit them.
  - [ ] Containers: reuse the source's `Substation`, `VoltageLevel`, `Bay` and `Line` names and mRIDs (and
        `BaseVoltage`, `GeneratingUnit`) when what the export derives matches them.
  - [ ] A changeover knife switch keeping the mRIDs of its two Disconnectors.
  - [ ] Other profiles: record which profile each attribute came from; keep SSH (operating point: switch states,
        P/Q, set points, tap positions) and GL (coordinates) and write them as SSH and GL files on export. SV (power
        flow results) is left out: it is stale after any edit.

## Other import formats

- [ ] IEC 61850 SCL (`.ssd`, `.scd`): the `Substation` section (voltage levels, bays, conducting equipment,
      connectivity nodes, and coordinates where present) as a diagram, like CIM import with automatic layout when there
      are no coordinates; the functional hierarchy (voltage level → bay) maps onto the editor's functional units.
- [ ] PSS/E `.raw` (network data, no layout): buses, branches, transformers, loads, generators and shunts with
      automatic layout. Many study cases, including the IEEE benchmarks already imported from PSCAD, exist in this form,
      which gives a second source to check PGM results against.

## Shapes not yet ported

xsde2svg `ObjectType` codes still marked not done in `elements.md`. Each one needs a template in
`backend/assets/elements/base.xml`, `Extract` support in the sibling `slddoc` module, and a `palette` entry.

- [x] 6 Booster/voltage regulator (single-winding power transformer)
- [x] 10 Connector
- [x] 11 Backdrop, image file
- [x] 19 Metal anchor/angle pole
- [x] 38 Thermal power plant (pictogram)
- [x] 39 Synchronous motor
- [x] 44 Knife switch
- [x] 50 Withdrawable sectionalizer
- [x] 60 Zone division (inline on a wire, conducting; CIM pass-through)
- [x] 71 Railway connection, disconnector (drawn as 162)
- [x] 83 Connector arrow
- [x] 102 Display panel (Panel/board; Automation device's tile, gray by default)
- [x] 103 Automation device
- [x] 130 Device (an energy meter: square, line and "Wh")
- [x] 146 Power pole
- [x] 156 Resistor
- [x] 157 Thyristor
- [x] 163 Short-circuiter without ground
- [x] 166 Disconnector-fuse
- [x] 174 Synchronous compensator
- [x] 175 3-position knife switch
- [x] 302 Window icon
- [x] 310 Container
- [x] 319 Small window
- [!] 320 Custom element - it's a common group name for elements started from type id 320XXX
- [x] 360 Substation (pictogram)
- [x] 389 Blocking filter
- [x] 391 RTF text (imported as a plain Text label (5); not drawn or saved as 391)
- [x] 3206 Arc-extinguishing contact (written as `data-type="320006"`; a Disconnector, its two Modus names are its states)
- [x] 320002 Lamp on pole
- [x] 320007 LED


## Gaps in already-ported shapes

- [ ] Table 2 (313): per-cell Fill/TextColor overrides aren't editable in Properties yet (they are stored, rendered
      and extracted).
- [ ] Table 2 (313): cell merging and multi-paragraph cell text aren't modeled (merged cells render separately;
      text is reduced to one line).
- [ ] Cable joint (32): the alternate CustomView appearance and the optional phase-color triangle fill aren't
      modeled (no corpus instance found to confirm them).
- [ ] Junction point (7): its extracted label is a standalone Label (`For` = junction id) and doesn't move when the
      junction is dragged.

## Editing
- [x] Group/Ungroup elements

## Reducing frontend/backend traffic: a working copy on the server

Today every edit uploads the whole diagram (`/api/render/fragments` or `/api/render`, about 105 KB gzipped for a
2,500-element diagram), because the backend is stateless and the unsaved working copy lives only in the browser.
Opening is already one request (the server repairs and renders it). The goal: the server keeps each tab's working
copy and receives only what changed.

Server:

- [ ] `internal/workspace`: an in-memory registry, tab session → `{name, version, diagram}`, one per tab, guarded by
      a per-session lock. The session id is the one presence already sends (`PresenceBanner.tsx`), moved to a
      shared module (`lib/session.ts`).
- [ ] `GET /api/diagrams/open?name=&session=` also stores the repaired diagram as that tab's working copy and returns
      its `version`.
- [ ] `PUT /api/workspace?session=`: the whole diagram (New, import, draft restore, and the resend fallback). Returns
      the new `version` and the full SVG.
- [ ] `POST /api/workspace/apply?session=`: `{base, changes}`. `changes` holds upserted and deleted elements,
      connectors, labels, digital devices and nodes (whole items, by id), plus the small top-level fields when they
      changed (`width`, `height`, `lastId`, `editor`, `layers`, `voltageClasses`). The
      server applies them, decides patch vs full render itself (the rules of today's `diffDiagramForRender`), and
      returns `{version, fragments}` or `{version, svg}`.
- [ ] A `base` that isn't the server's current version, or an unknown session (server restart), answers 409
      `{resend: true}`; the frontend then sends the whole diagram once with `PUT /api/workspace`.
- [ ] Item order: an upserted existing item keeps its place, a new one is appended, as the frontend's arrays do. If
      the surviving ids of an array come in a different order (a reorder), the frontend sends the whole diagram.
- [ ] `PUT /api/diagrams/save?name=&session=&version=` writes the working copy (Save and Save As) instead of an
      uploaded body; a version mismatch answers 409 and the frontend resends, then saves.
- [ ] Export XML/SVG and "Save as custom element" for the whole diagram read the working copy too.
- [ ] Freeing memory: the presence `leave` (pagehide) drops the tab's copy; a copy not touched for the presence TTL
      is dropped as the fallback for a tab that vanished without notice. Optionally a cap on copies
      (`workspace.max_sessions`, documented in the guides' Configuration section).
- [ ] Pictures: the working copy keeps the image (`href`), so the Static .svg written on Save has it; an image goes
      up only when its Picture changes, so `lib/picture.ts`'s stripping is no longer needed for rendering.

Frontend:

- [ ] `lib/workspace.ts`: the last state the server acknowledged (`acked`, `version`) and `changesBetween(acked,
      current)`, by id and object reference (untouched items keep their reference, as `diffDiagramForRender`
      already relies on). Undo/redo needs nothing extra: it is just another current state.
- [ ] Event-driven sync, no timers (replaces the 150 ms render delay): at most one request in flight; a change
      while one is in flight is only noted, and when the response arrives one request goes out for the latest
      state. The response's fragments or SVG update the canvas as today.
- [ ] `commitDiagram` resets (open, New, import, restore) set `acked` from the open response or send the whole
      diagram with `PUT /api/workspace`.
- [ ] Save sends only `name` and `version`; on 409 it resends and retries once.
- [ ] Remove `/api/render`, `/api/render/fragments` and their callers once nothing uses them; keep
      `/api/diagrams/svg` (downloads).

Tests and checks:

- [ ] Go: applying changes (upsert, delete, top-level fields, order), version mismatch, unknown session, save from
      the working copy, memory release on leave.
- [ ] API: open → apply a move → fragments only; apply with a stale base → 409; save → file on disk equals the
      working copy.
- [ ] Measure a move on the 2,500-element diagram: request size (expected under 1 KB) and round trip.

Order: (1) workspace + open + apply + resend (edits stop uploading the diagram); (2) save and exports from the
working copy; (3) remove the old render endpoints.

## User can create new elements

A new element is a new template symbol (SVG with `{color}`/`{fill}`/`{state:…}`/`{stateAttr}` placeholders plus
`<terminals>`) kept in a library the editor writes itself. Canvas, ports, wiring, rotate and mirror then work
without code changes. Custom elements (`custom-elements/*.xsld`) stay as they are: reusable sets of existing parts,
not one device.

- [ ] User library: config key `elements.user_library` (e.g. `../user-elements.xml`), loaded after `base.xml`.
- [ ] `GET/PUT/DELETE /api/symbols`: write the library atomically, then reload the catalog and symbol library
      without restarting the server (both are loaded only at startup now).
- [ ] Palette: a final "User elements" group filled automatically, no `palette:` edit needed.
- [ ] Symbol editor dialog: name, category, class (an existing one, e.g. Breaker/Disconnector/Load; it decides
      states, voltage and topology export; a new class needs slddoc code).
- [ ] Symbol editor: SVG template in a text box, live preview on a grid around the anchor in states 0/1/2 and at
      0/90/180/-90.
- [ ] Symbol editor: terminals placed by clicking on the preview, snapped to the grid.
- [ ] "Duplicate as new" on a built-in shape: copies its template under a new code.
- [ ] Optional override of a built-in code (e.g. 41), behind an explicit warning: it changes every diagram and
      export using it, which then no longer match xsde2svg.
- [ ] `<symbols>` section in `.xsld` with copies of the user symbols a diagram uses, so it opens and imports
      correctly on another installation or after a symbol is deleted.
- [ ] Drawing tools in the symbol editor (line, rectangle, circle, arc, text) instead of raw SVG.

Open questions:

- Code range for user symbols, so they never clash with xsde2svg codes (`data-type` is numeric), e.g. 900001+.
- Whether to allow overriding built-in codes at all.

Notes:

- Importing a saved SVG with user symbols needs those symbols known (user library or the diagram's `<symbols>`).
- Two users editing the library at once: the later save wins, as for diagrams.
- Shapes drawn by Go code (Rectangle, Table, Substation…) can't be edited this way, only templates.

## Elements
- [x] A Rectangle With Rounded Corners
- [x] Two-poles element with shape likes "Static var compensator:330003" but two connectors located at the top and bottom or left/right

# Errors
- [x] Circle is invisible
- [x] Circle is not movable, only I can change it size