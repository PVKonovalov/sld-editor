# Release notes

- 2026-12-17: Makefile: `make release` tags and pushes the next vX.Y.Z; `make dist` builds and packages.
- 2026-12-16: AC/DC converter is a lead shape: Properties' lead distance puts its terminals on grid points.
- 2026-12-16: AC/DC converter: a DC half takes its terminal's voltage class colour too.
- 2026-12-16: AC/DC converter: honours the size step; a placed one is AC/DC (terminal 1 AC, 2 DC).
- 2026-12-16: AC/DC converter: no "=" in the middle; the diagonal is the DC link.
- 2026-12-16: AC/DC converter: horizontal (terminal 1 left), 1px strokes, a voltage class per terminal.
- 2026-12-16: A stored AC/DC converter with sides DC/DC opens as AC/AC with a warning and is saved normalized.
- 2026-12-16: AC/DC converter (330005): one pole of a back-to-back station, halves coloured by terminal; sides AC or DC.
- 2026-12-13: Build/Save hierarchy names saved levels and connections that have elements and no name; Check names lists them.
- 2026-12-13: Export "Package for DMS (.zip)": .xsld, static .svg and manifest with hashes; save first; checks listed.
- 2026-12-13: Check names: option "Check global names" compares each element type across the whole diagram.
- 2026-12-13: Check names: config name_check.skip_shapes lists symbol codes not checked; default 7 (junction point).
- 2026-12-13: Check names: a renamed row stays listed in place until the dialog closes; renaming updates the name label.
- 2026-12-13: Check names: each row link reads "Element type Element id" and selects the element on the diagram.
- 2026-12-11: New connection from selected never guesses the level; one level plus none preselects it; level check tested.
- 2026-12-11: Hierarchy tree: no New connection rows; New connection from element / level menus; drop on a level opens a menu.
- 2026-12-11: Hierarchy tree: helpers out of the pool (shown under the connection they touch); opening it edits nothing.
- 2026-12-11: Hierarchy: drawing helpers never belong to a connection; helper-only ones count as empty; Delete names blockers.
- 2026-12-11: Hierarchy tree: no editing strip; rename in the row (F2), row context menu, delete; empty unpinned connections dropped; drawing helpers make none.
- 2026-12-11: Unassigned pool per level replaces Needs a decision; own-branch elements go to their end; drag and drop to distribute; pins without function; splitters.
- 2026-12-11: Build hierarchy (levels, busbar systems, connections from the topology, no renames) split from Assign designations; one hierarchy tree in the Bindings overview replaces the Connections panel; connections get a name.
- 2026-11-26: Bar instrument DMS agent prompt: in rdss-dms the setpoints in force are the thresholds of the instrument's
  own measured point (read as the live value chart of a digital device 2 does, threshold types 1–4 mapped to HW, LW, HA,
  LA; a type the point lacks keeps the editor's setpoint), kept current on an open diagram, with no separate setpoint
  bindings; the prompt no longer mentions the other SCADA system. The zone is still computed from the value with the
  deadband; the quality limit bits keep driving the limit alert. Tests and first-reply sections updated.

- 2026-11-26: Canvas: **Duplicate** in the right-click menu (after Copy, when something is selected) and the hot key
  Ctrl/Cmd+D: Copy followed by Paste in one step. The selection replaces the clipboard, the copy is placed two grid
  steps
  down and to the right as with Ctrl/Cmd+V and becomes the selection, and a further Ctrl/Cmd+V continues the staircase;
  one undo step. User guides updated.

- 2026-11-26: Bar instrument agent prompts: the SCADA viewer prompt is now
  `docs/AGENT_PROMPT_BAR_INSTRUMENT_SCADA_DMS.md`
  (rdss-dms), and a new `docs/AGENT_PROMPT_BAR_INSTRUMENT_SCADA_RSDU.md` covers CtrlRoom (ctrlroom_backend +
  ctrlroom_frontend): what the editor writes to RSDU, how CtrlRoom links points today (setpoint regimes resolved by
  `DEFINE_ALIAS`, value vs setpoint and quality on the `c` message, routing by the element's own data-type), the update
  module, database prerequisites and tests. The shared SVG contract is identical in all three prompts; the DMS prompt
  now names the final setpoint binding kinds.

- 2026-11-26: Bar instrument: the value text's font size can be changed per instrument (Properties → Look → **Value font
  size**, stored as `valueSize` in the `.xsld`, XSLD_FORMAT §4.7.1); the new optional config key
  `bar_instrument.value_size` (default 12, must be positive) is copied into an instrument when it is placed, an
  instrument
  without one uses it. Rendered as the `bar-value` text's `font-size`, read back by SVG import; a negative size is a
  validation warning. The shared SVG contract changes: the value text's font size is no longer fixed at 12px and the
  SCADA
  viewer must keep it as rendered (both bar instrument agent prompts updated). User guides, README and example config
  updated.

- 2026-11-26: Bar instrument (type 320008, Indicators group): a bar showing one measurement against its range and
  setpoints. Model (slddoc `BarInstrument`, `<barInstruments>` in the `.xsld`, XSLD_FORMAT §4.7.1): position,
  orientation
  h/v, length, thickness, name, unit, min, max, optional origin and LA/LW/HW/HA setpoints, deadband, preview value, show
  value/scale/zones, colour overrides, precision, features, component type and bindings; `ValidateBarInstrument(s)`
  (min <
  max, setpoints and origin in range, LA ≤ LW ≤ HW ≤ HA, deadband ≥ 0, sizes > 0), whose warnings come with the diagram
  on
  open. Rendering follows the SVG contract shared with the SCADA viewer (`data-type="320008"` root with the data-*
  values,
  `bar-axis`, `bar-track`, `bar-zones`, `bar-limits`, `bar-origin`, `bar-fill`, `bar-over-max/min`, `bar-scale`,
  `bar-value`); SVG import reads it back, keeping only colours that differ from the configured ones. Recovery drafts are
  normalized when read, so restoring a draft written before bar instruments existed no longer breaks the Properties
  panel.
  New config key `bar_instrument` (length, thickness, show_value/scale/zones, colours), checked at startup and returned
  by
  `/api/config`. Canvas: a click places the defaults (0…100, value 50), press-and-drag sets length and orientation; a
  square handle at the max end of a selected instrument drags its length along the axis (grid-snapped, at least two grid
  steps, min end fixed, live redraw, one undo step via a new gesture mode of the undo history); R toggles orientation,
  mirror doesn't apply; select, move, copy/paste, groups, layers, delete, Find and name labels work as for other items.
  Properties: range, setpoints each with its own binding row, deadband, current value (under its own heading, the field
  without a repeated label) with a live slider (min − 5 % to max + 5 %), look with colour overrides and reset, name,
  unit,
  decimal places, layer and bindings (Parameters binds the value); an invalid entry is refused with a translated reason
  under the field. Bindings: new setpoint kinds `setpointLA/LW/HW/HA` (bar instruments only), mapped to the RSDU regimes
  `VS_REGIM.DEFINE_ALIAS` `SETPOINT_LA/LW/HW/HA` and offered only when those rows exist; the RSDU export writes bar
  instruments like other bound items and, without a component type, skips them with a warning. User guides, README and
  SCADA_BINDING updated.

- 2026-11-26: Device (meter, shape 130): the text inside is editable as its Label text in Properties (`{text:Wh}`, `Wh`
  when empty), and the symbol has one terminal at the end of a 5 px lead whose side is a separate **Terminal position**
  property (top by default, right, bottom, left, as seen on the diagram, stored in `Element.terminal`); Orientation
  turns
  only the square, and the text stays upright. slddoc: `{terminalSide:top|right|bottom|left}` template placeholder,
  `UprightTerminal`/`TerminalAngle`, `repair.SymbolTerminals` places the terminal ignoring Orient and Mirror; the
  frontend's `symbolTerminals` does the same, so wires follow a side change. Mirror is not offered for a meter. Existing
  meters keep rendering and gain a connectable top terminal. User guides and XSLD_FORMAT updated.

- 2026-11-26: Objects panel: the `SYS_TREE21` tree may be limited to chosen branches with the new optional key
  `bindings.rsdu.sections`, a list of paths of node ids from a top node down. Paths with a common beginning merge into
  one
  tree in the usual order; a path's last node is shown with its whole subtree (a shorter prefix path wins), a node on
  the
  way only with its children on a listed path. Startup rejects an empty path, a non-positive id, an id repeated in a
  path
  and a path listed twice. A path that does not match the database (a missing id, a top node expected, or not a child of
  the node before) is shown up to the break without its subtree, and a warning is logged once per process; no valid path
  gives an empty tree. Absent or empty: the tree from node 1, unchanged. Catalogs, lists, search and every ref-based
  route
  are not limited; the API and frontend are unchanged. A local, git-ignored `backend/config/sections.yaml` lists every
  node of the database as a path to copy from. Example config, README, SCADA_BINDING and user guides updated.

- 2026-11-26: RSDU provider refactor: every SQL statement of `internal/rsdu` now lives in `internal/rsdu/query.go`, each
  with a comment on what it returns or changes, its parameters and its `fmt` fills. This covers the fixed queries, the
  templates for the dynamically joined browse/search/lookup queries, the export's IN-list statements and the dialect's
  Oracle/PostgreSQL SQL. The generated SQL is unchanged.

- 2026-11-25: Bindings overview tree: units not applied yet are shown in italics only, without the "(proposed)" note.
  User
  guides updated.

- 2026-11-25: Objects panel search: each match shows its real type, as the tree and list do (a catalog node's type name,
  a
  list object's type alias), instead of the hit kind "catalog"/"object", which remains only for untyped matches. The
  RSDU
  search joins the types tables (LEFT JOIN, only when the table has ID_TYPE); `binding.Hit` gains `typeName`. Dragging a
  list match carries its type. User guides updated.

- 2026-11-25: Bindings overview tree: a voltage level's row also shows its voltage class name (e.g. "=E1 Voltage level,
  110 kV"). User guides updated.

- 2026-11-25: Bindings overview tree: the hierarchy is now worked out from the topology, as Enumerate elements does
  (POST
  /api/designations, only-missing mode), so diagrams named by hand get a tree too; units not applied yet are shown in
  italics as proposed. slddoc's designation plan gains `levels` (elements in no unit, such as busbars without a letter
  code, and their voltage level), so they sit under their voltage level. One request at a time, repeated once after an
  edit made meanwhile; table view sends none. User guides updated.

- 2026-11-25: Bindings overview: always available on the left rail, also with bindings off (then only id, name and type,
  without the binding columns and the gap/remove controls). A Table / Tree switch: the tree groups the items by the
  reference-designation hierarchy (voltage level, then unit; items in no unit under "Not designated"), with
  expand/collapse per group and for all; clicking a group selects every item in it, Ctrl/Cmd-click adds them. Filter,
  sorting and "Unbound only" work within groups; the view is remembered per browser. User guides updated.

- 2026-11-24: Link to object (28): an "Add name label" button beside its Name in Properties, as for devices: a label
  with
  its name, For the link, placed beside its route. A label's For may now name a link to object (the For dropdown lists
  them): deleting the link deletes its labels, copy/paste keeps the link, and selecting either one marks the other with
  a
  dashed box. User guides updated.

- 2026-11-24: New symbol Two-terminal box (330004, Other equipment): a generic box between two terminals. Its Terminal
  position in Properties is Top and bottom (default) or Left and right (`terminal="left"`); the box never turns (no
  Orientation), and the wires on the terminals follow them. Its Label text is empty by default. slddoc gains a
  `{terminalAxis:vertical|horizontal}` symbol-template placeholder and `SideTerminals` (the library terminals taken with
  x
  and y swapped, in `repair.SymbolTerminals` and `diagramOps.symbolTerminals`). It stands for no CIM equipment (slddoc
  `ClassTwoTerminalBox`, a pass-through in the CIM export) and expects no binding. Reading a saved `.svg` takes it back
  with its terminal position and label. rdss-dms-nca gets the element type row (schema, migration and patch). User
  guides
  and `XSLD_FORMAT.md` updated.

- 2026-11-23: Selecting a single text label marks the element named in its "For" property with a thin dashed box, and
  selecting a single element marks every text label linked to it the same way (hidden layers and drags excepted). User
  guides updated.

- 2026-11-23: Enumerate elements: clicking a row selects its element and centres the canvas on it, Ctrl/Cmd-click adds
  it
  to the selection, and selected rows are highlighted, as in the bindings overview (the checkbox only checks the row).
  User guides updated.

- 2026-11-23: Enumerate elements floats over the diagram instead of dimming it, and moves by dragging its title, so an
  element clicked in its table can be seen on the canvas. User guides updated.

- 2026-11-23: Enumerate elements: with the short format the preview has a **Label** column (the old label's text → the
  short text it will show); the full name stays beside it. Elements whose unit reaches no busbar, in a diagram that has
  busbars, are warned of as "not connected to a busbar" (slddoc `DesignationRow.Isolated`): usually a wire end not
  joined
  to a terminal, which also makes the piece a voltage level of its own. User guides updated.

- 2026-11-23: Designation labels in the short format show the product part without its dash (`QA1`, was `-QA1`), and the
  short format numbers each letter code across the whole diagram instead of per unit (`=E1=H01-QB1`, `=E1=H02-QB2`), so
  a
  short label names one element: slddoc `DesignateOptions.UniqueNumbers`, set by `POST /api/designations`'s new
  `format`.
  Switching the format in the dialog re-runs the preview; an element whose kept number would repeat its letter code is
  renumbered, and the table warns of short labels that still repeat. User guides updated.

- 2026-11-23: Automatic enumeration with IEC 81346 reference designations (`=E1=T1-QA1`). **Enumerate elements…** (the
  diagram's Properties, and the canvas context menu) asks the server (`POST /api/designations`, slddoc `Designate`) for
  designations built from the topology: voltage levels from the switchgear joined without transformers or lines, units
  traced from each busbar connection (transformer, generator, bus section/coupler, measuring bay, incoming/outgoing
  feeder, other; a line feeder is a *guessed* incoming one on its network's highest voltage level, outgoing below),
  busbar
  systems of collinear sections, a transformer in its higher-voltage side's unit with a same-numbered, paired unit on
  the
  lower side; elements numbered per letter code within their unit along the energy flow, then in reading order. The
  dialog
  sets scope (diagram / selection), mode (only missing / renumber all) and label format (full / short, stored as the
  diagram's `designationFormat`), and previews old → new names with warnings: elements with SCADA bindings, a CIM mRID
  or
  exported bindings start unchecked; duplicates, labels that overlap and elements without a unit are listed; guessed
  feeders can be confirmed or flipped. Applying is one undo step: names, `functions`, element `function`, and labels on
  a
  new "Designations" layer above the others (`lib/designationLabels.ts` `designationLabelPlacement`: right of the
  element,
  else above, else sliding up to 5 steps, inside the diagram and clear of elements, wires, labels and digital devices;
  an
  existing label For the element is updated instead). Numbers are stable: existing units and numbers are kept, new ones
  take the next free number. Properties → Functional unit moves an element to another unit, edits a unit's kind, code
  and
  number (renaming its elements), confirms a guessed feeder and makes a new unit from the selection. New `designations`
  configuration section (voltage level letters by `max_kv`, `fallback_voltage_code`, every unit kind's `code` and
  `digits`; validated at startup, returned by `GET /api/config`); the shipped letters are a project convention (incoming
  `N`, outgoing `H`, generator `G`, transformer `T`, coupler `Z`, busbar `W`, measuring `Y`, other `X`). Copies, pastes
  and custom elements drop `function`. User guides (`#designations`, configuration) and README updated.

- 2026-11-23: New `letter_codes` configuration section: an equipment shape code → its IEC 81346-2 letter code for
  reference designations (breakers `QA`, disconnectors and load-break switches `QB`, ground switches and
  short-circuiters
  `QC`, transformers `TA`, CTs `BC`, VTs `BA`, surge arresters `FA`, fuses `FC`, reactors `RA`, capacitors `CA`,
  generators `GA`, motors `MA`, busbars `WC`). Checked at startup (`elements.Library.ValidateLetterCodes`: a shape in
  the
  loaded libraries, 1 to 3 capital letters other than I and O) and returned by `GET /api/config` as `letterCodes`;
  nothing
  uses it yet. User guides updated.

- 2026-11-21: The canvas takes its zoom/pan controls from `TransformWrapper`'s `onInit` instead of a `ref`, so React 18
  no
  longer warns in development that "`ref` is not a prop" (react-zoom-pan-pinch 4.2 reads `props.ref`, React 19 style).
  No
  change in behavior.

- 2026-11-21: README's "Behind nginx": redirecting `http://` to `https://` — a redirect `server` block for separate
  ports,
  `error_page 497 =301 https://$host:$server_port$request_uri;` for HTTP and HTTPS on one port, testing with 302 first,
  and HSTS.

- 2026-11-21: README's "Behind nginx": serve the editor over HTTPS — Safari runs Web Workers about ten times slower on a
  plain-HTTP page from any address other than localhost (not a secure context), so Find similar on tracing image took
  minutes instead of seconds; an nginx TLS example, a self-signed certificate recipe and how Macs trust it,
  `client_max_body_size 64m` for tracing image uploads, and the forwarded headers (`X-Forwarded-For` trusted only from
  loopback).

- 2026-11-21: Tracing images may be SVG again (`<diagram>.tracing.svg`, recognized by its `<svg` root, served with a
  sandboxing Content-Security-Policy and `nosniff`). To keep that name free, a diagram name ending in `.tracing` (any
  case) is refused on create, save, Save As and rename (`ErrInvalidName`, 400); the files of such a diagram saved
  earlier
  are never taken for a tracing image. User guides updated.

- 2026-11-21: The tracing image is stored on the server, so a diagram can be traced from any place: loading one uploads
  it
  next to the diagram as `<diagram>.tracing.<ext>` (`PUT/GET /api/diagrams/tracing-image?name=`, PNG/JPEG/GIF/WebP/BMP,
  up
  to 64 MB), and the `.xsld` records it in a new `<tracingImage file x y width height opacity hidden>` (slddoc
  `Diagram.TracingImage`; never rendered or exported). Placing, opacity, show/hide and Remove are now undoable diagram
  edits saved with the diagram. The store keeps the file in step: a save names the stored file or drops a reference to a
  missing one, and deletes the file when the diagram has none; Save As (`from=` on `/diagrams/save`) copies it,
  rename/move moves it (rewriting the `.xsld` with its modification time kept), delete deletes it. Refetching a linked
  scheme keeps it. A tracing image the browser kept (IndexedDB) is uploaded when its diagram opens and forgotten once
  the
  diagram is opened with it saved. User guides and `XSLD_FORMAT.md` updated.

- 2026-11-21: Static var compensator (330003): **Terminal orientation** in Properties, Top (default) or Bottom
  (`terminal`
  on the element). Bottom draws the box above the terminal with its text upright; the terminal (the anchor) stays put,
  so
  its wire stays connected. slddoc gains a `{terminal:top|bottom}` symbol-template placeholder, and reading a saved
  `.svg`
  takes the side back from where the box is drawn. User guides and `XSLD_FORMAT.md` updated.

- 2026-11-21: Rectangle (3): its border takes a **Line style** in Properties (`lineStyle`), as a Container's outline:
  Solid (default), Dotted (`3,2`) or Dashed (`6,5`) (slddoc `writeRect`). Reading an `.svg` takes the border dash back,
  xsde2svg's own Rectangle dashes included (`6,8` as Dotted, `9 2 2 2` as Dashed). User guides and `XSLD_FORMAT.md`
  updated.

- 2026-11-21: Static var compensator (330003): the text inside its box is editable as **Label text** in Properties
  (`propertyText`), `SVC` when empty. slddoc gains a general `{text:default}` symbol-template placeholder (the element's
  `propertyText`, escaped, else `default`), and reading a saved `.svg` takes a custom SVC label back into
  `propertyText`.
  Properties shows the field for any symbol whose template has the placeholder; the palette icon shows the default. User
  guides and `XSLD_FORMAT.md` updated.

- 2026-11-20: Ground switch (54): the blade is centered between the two bars in every state, with equal gaps to both
  (closed -2..-12, open at -7, intermediate centered on -7); before, it sat 1 higher and, closed, reached 2 closer to
  the
  top bar. Its ground mark is drawn as the Surge arrester's (168): three lines 16, 10 and 4 wide, 3 apart (was 16, 12
  and
  8). xsde2svg 1.4.30 draws both the same way, so imported and saved SVGs match.

- 2026-11-20: A wire drawn, or whose path changes (end or bend dragged, wire moved, merged), over a device terminal is
  split there and connected to it, and one drawn through a two-terminal device is cut out between its terminals, the
  same
  as a device dropped onto a wire (`diagramOps` `joinTerminalsOnChangedWires`, run on every edit in `updateDiagram`;
  `joinPortNodes` takes the wires it may join). Before, a buswork drawn from a disconnector to a breaker past a ground
  switch's terminal left that switch unconnected. Wires not touched by an edit are never connected to terminals already
  on
  them; busbars are left as before. User guides updated.

- 2026-11-20: Palette icons fill in every placeholder of the symbol library: the Junction point (7) icon, empty before
  (its `{junctionRadius}`/`{junctionFill}` were left raw), is a solid dot; the Fault passage indicator shows "FPI" in
  its
  color instead of the raw `{fpiText}`; withdrawable devices' `{positionOffset}` and the attribute placeholders no
  longer
  stay in the icon markup.

- 2026-11-20: **Find similar on tracing image** (element context menu): with one device placed over a symbol of the
  tracing image, the editor finds the other copies of that symbol in the picture and, after a review (green boxes with
  the
  device as it would be placed, **Similarity** slider, click to reject), places the same device on each in one undoable
  edit, turned and mirrored as drawn there, skipping every match where a device of any type already stands (its box
  overlaps the would-be device's by more than a quarter; busbars and drawn shapes don't count). The picture is read as
  ink
  and paper and matched by chamfer distance in all rotation/mirror variants, in a Web Worker (`lib/symbolSearch.ts`,
  `symbolSearch.worker.ts`, `symbolSearchClient.ts`, `SymbolSearchBar`, `diagramOps.placeFoundElements`). Same scale as
  the sample only, one device type per search, wires by hand. User guides updated.

- 2026-11-20: Frontend build: the app's pure logic (`src/lib`) goes to its own `lib-[hash].js` chunk beside `vendor`, so
  no chunk is over Vite's 500 kB warning any more (the app chunk had grown to 503 kB).

- 2026-11-20: **Add name label** places the label where it stays inside the diagram: to the element's right as before,
  else to its left (right-aligned), else above its left edge (`diagramOps` `nameLabelPlacement`). Before, an element
  near
  the right edge got its label outside the diagram, where it couldn't be seen. User guides updated.

- 2026-11-20: **Tracing image** (diagram Properties): a picture shown under the diagram on the canvas to draw it over,
  with **Opacity**, **Show**, **X**/**Y**/**Width** (proportions kept), **Fit to diagram**, **Replace…** and **Remove**.
  It never takes clicks and is not part of the diagram (not saved, rendered, exported or undone); this browser keeps it
  per diagram in IndexedDB (`lib/tracingImage.ts`), following the diagram's rename, move and delete. User guides
  updated.

- 2026-11-20: **Connect different voltage classes?** has **Connect and set class**: it makes the connections and gives
  the
  class chosen in the dialog (one of those in conflict) to everything joined at those connection points, as **Fix
  voltage
  class** does (through every switch, up to the transformers' facing windings), in one undoable edit (`diagramOps`
  `setMismatchVoltageClass`). **Connect** is no longer the highlighted button. User guides updated.

- 2026-11-20: **Merge buswork…** in the context menu of a selection of buswork wires merges them into one wire with the
  ID
  chosen in a dialog (`MergeBusworkDialog`, `diagramOps` `busworkChain`/`mergeBusworkChain`). The wires must join end to
  end in one line, of one voltage class, with nothing else on the joints; otherwise the item is disabled. The kept wire
  keeps its attributes and bindings, connects the chain's two outer ends and runs in its own direction; the others and
  the
  joint nodes are removed. The two-wire **Merge buswork** on a joint now uses the same merge. User guides updated.

- 2026-11-20: Moving selected wires whose ends sit on terminals of devices that stay put now moves them: each such end
  is
  detached from the terminal and a buswork wire joins the terminal to the moved wires (`diagramOps` `detachWireEnds`).
  Before, those ends stayed on the terminals, so a buswork line running through a row of devices could not be moved.
  User
  guides updated. A moved wire end that lands exactly on another node joins it, and a wire left as an exact copy of
  another is removed, so wires moved off the same terminal in several drags no longer overlap unconnected
  (`joinMovedWireEnds`).

- 2026-11-19: A Button (113) has its own text size (**Text size** in Properties; unset = 23px, as before), kept on
  import
  from the drawn `font-size`; its text sits 2px below the box's center, as xsde2svg draws it. xsde2svg 1.4.29 draws a
  button's own font size (before, only with one set on its type too), so buttons of different text sizes import as
  drawn.

- 2026-11-19: Import: a Chassis (51) keeps its racking position (Service/Normal) and, racked out, the side it moves to
  (mirrored): before, every one came in at Normal and unmirrored. Read from `data-trolley` and xsde2svg 1.4.28's
  `data-mirror`, or, in an older xsde2svg's SVG, from the side its body is shifted to. `position_states` docs (README,
  example config) list shape 51.

- 2026-11-19: Import reads a device's size step and mirroring from xsde2svg 1.4.28's `data-scale` and `data-mirror`:
  every
  scaled device keeps its size, also one with a single connection point (a Capacitor bank, 172, came in at size 0
  before).
  Mirroring is taken for the shapes whose **Mirror** matches xsde2svg's (checked against its drawing), now also 32, 34,
  43, 168 and 398. Sizes go up to 5 (the **Size** list too). The Capacitor bank symbol (172) is xsde2svg's: stem 11,
  bars
  at 27 and 31 (was 8, 23, 27). An `.svg` of an older xsde2svg is read as before. User guides updated.

- 2026-11-19: Import: a Power transformer (47) keeps its size step, its mirroring (`xMirror`), the side each winding is
  led from (**Terminal orientation**, e.g. down with `chassis`) and its regulated winding (the regulation arrow);
  before,
  every one came in at size 0, unmirrored, with default lead sides and without the arrow, its leads short of the wires.
  A
  transformer now has a **Size** in Properties; its terminals follow the size step (`diagramOps`
  `transformerLocalTerminals`). Read from xsde2svg 1.4.27's `data-tap-changer`, or from an older xsde2svg's arrow drawn
  after the group. User guides updated.

- 2026-11-19: Import: a Sectionalizer (164) keeps its mirroring (xsde2svg's `xMirror`, also when set on the whole type)
  and its leads (`distance` over 2): before, every one came in unmirrored, with the arrow pointing the other way, and
  without leads, its terminals short of the wires.

- 2026-11-19: Import: a Fuse (withdrawable) (154) keeps its trolley position (Service/Normal/Test) and its size step;
  before, every one came in as Normal at size 0, drawn away from its connection points when scaled. Read from xsde2svg
  1.4.26's `data-trolley` (which now draws 154 like the breaker 43), or from the drawing in SVGs of an older xsde2svg.
  `position_states` docs (README, example config) list shape 154.

- 2026-11-19: Table (312) and Table 2 (313) no longer write `data-voltage` on their `<g>` in the canvas or the saved
  `.svg`: a table has no voltage. Their cells had none already.

- 2026-11-19: Table 2 (313): cells keep bold/italic/underline, font size, horizontal and vertical alignment, several
  text
  lines and merged cells (rowSpan/colSpan), on the canvas, in the saved `.svg` (as xsde2svg draws them) and on `.xsde`/
  `.svg` import; before, all text was a centered 11px single line and a merged cell was drawn as one grid cell with
  holes
  beside it. The table's Properties are rebuilt (`Table2Editor`): a to-scale map of the cells; a cell is picked there or
  by clicking it on the canvas (Shift-click picks a range, outlined on the canvas); the picked cells get row height,
  column width, text, B/I/U, size, alignment, text color, background, and Merge/Unmerge, which follow Modus (merge: the
  top-left cell keeps its look and gets all the text joined column by column; unmerge: the text stays in the top-left
  cell, the rest are empty). Resizing the grid keeps merged cells, cutting them back at the new edge. User guide (en,
  ru)
  updated.

- 2026-11-19: Import: an Arrow (2) drawn double-headed (`.xsde` `fDouble="1"`, or an editor-saved `.svg`) now imports as
  Double-headed instead of single-headed (slddoc `parseArrow`).

- 2026-11-18: User guide (en, ru): a new section, "How to: work with RSDU" (`#rsdu-howto`), with step-by-step examples:

- `#howto-new-scheme`: a new diagram registered in RSDU with its bindings;
- `#howto-picture`: changing only the picture of a scheme already in RSDU;
- `#howto-bindings`: changing the bindings of a registered scheme;
- `#howto-take-over`: taking over an RSDU scheme with its bindings;
- `#howto-link`: linking a diagram you already have to an existing scheme;
- `#howto-compare`: after the scheme was changed in RSDU;
- `#howto-rename`: renaming or moving a diagram, or renaming its scheme;
- `#howto-restore-picture`: going back to RSDU's original picture;
- `#howto-delete`: deleting a diagram.

It opens with a table of what Save, Export, Export diagram only and Compare write. Linked from the guide's
introduction and from "RSDU schemes".

- 2026-11-18: Short-circuiter (398) is drawn exactly as xsde2svg writes it, on the canvas and in the saved `.svg`: both
  states, each in its own `<g data-state>`, with only the current one visible. The editor's own look (a rod and arrow
  like the Sectionalizer's) is gone. The editor's earlier drawing wasn't xsde2svg's, so its saved SVGs failed to import
  (
  "Missing: Short-circuiter"). A saved `.svg` gets the new markup on its next save. The lead starts 11 below the
  anchor as in xsde2svg; the terminal stays on the grid at 10. A new test renders 398 in both states, rotated and
  not, compares it with xsde2svg's markup and imports it back.

- 2026-11-18: Export to RSDU: **Export diagram only** delivers just the diagram's picture (SVG) to its linked scheme.
  It is in the "Nothing to export" window and next to **Export**, and is served by the new `POST
/api/bindings/export/svg`. Nothing is written to the RSDU database and the binding marks stay. The diagram is saved
  with that time as its export time, so every later save delivers the picture too. "Nothing to export" no longer
  claims the picture is delivered on every save when the diagram has never been exported (for example, linked through
  **Edit from RSDU…**). In the export window the spinner shows on the button of the action that is running; all
  buttons stay off meanwhile.

- 2026-11-18: Export to RSDU acts only on flags. The export writes just the bindings the editor marked, one row each:
  `new` is inserted (or updated when RSDU has the row), `edited` is updated, a deleted binding (`deletedBindings`, which
  now stores its `ref`) is deleted by component, regime and table, and `componentEdited` updates `VS_COMP`. A component
  is deleted only when its deleted bindings leave it with nothing. Unflagged rows are never read, compared or deleted,
  and nothing is done when nothing is flagged, even on the first export. The automatic first-export comparison, the
  `synced` scheme attribute and the export's compare mode are removed. A binding removed and added again is `deleted` +
  `new`, never `edited`, and a ref change is `deleted` + `new`. Tracking is always on. Bindings applied from the
  bindings
  overview are an untracked edit and clear the applied items' marks. **Compare with RSDU** in the export window now
  opens the bindings overview, which shows the differences and writes nothing.

- 2026-11-18: Export to RSDU asks before writing: **Export** first runs a preview (`preview` in the export request;
  the provider reads and rolls back, counting the rows without using sequence values) and shows how many rows the export
  will add, change and delete, in red when it deletes any; **Confirm export** writes. Prompted by an export that deleted
  a scheme's 799 rows because the diagram's bindings had not been added from the bindings overview.

- 2026-11-18: Export to RSDU: another scheme whose SVG is the same file (`svgClash`) is now a warning instead of an
  error;
  the export runs and the SVG is delivered to that file, so the other scheme shows this picture too.

- 2026-11-18: Export to RSDU writes only what changed. The editor marks, while a diagram's scheme is `synced`, every
  binding an edit adds or changes (`status` new/edited, shown in Properties), every item whose precision, features or
  component type changes (`componentEdited`) and every removed binding or bound item (`deletedBindings`); undo takes the
  marks back. Export then reads only the marked items' `VS_COMP`/`VS_REGIM_TUNE` rows and deletes, updates in place or
  inserts just the differences (row ids kept, `VS_FORM` written only when something changed); with nothing marked it
  reads and writes nothing ("nothing to export"). The first export of a diagram to a scheme and the new "Compare with
  RSDU" check box compare the whole scheme the same way (extra components and duplicates removed) instead of the former
  delete-all-and-insert. Inserts go in batches of 100 rows (PostgreSQL multi-row `VALUES`, Oracle `INSERT ALL`), so a
  first export takes a few round trips instead of one per row: the former export made one statement per row (~0.3 s
  each to a remote database) and could pass its 2-minute limit and roll back. The result shows rows added, changed and
  deleted; the export nudge appears only when something is marked (a save already delivers the picture).

- 2026-11-18: Import (slddoc): a Sectionalizer (164) in an SVG from an older xsde2svg, drawn as flat paths of only its
  current state, now imports with its state and position instead of failing. Such SVGs' wires still have no type and are
  not imported.

- 2026-11-18: Edit from RSDU (SCADA bindings step 15). A scheme without a diagram in the RSDU schemes view gets **Edit
  from RSDU…**: the scheme's SVG is read where ctrlroom reads it (Minio bucket first, then `svg.dir`; new
  `POST /api/bindings/schemes/fetch`, optional provider capability `SVGFetcher`, `/api/config` `bindings.fetch`) and
  imported as an `.svg` import; a form shows what was recognised and lost and proposes the folder (`FILE_NAME`'s with
  `full_path: true`) and name; the diagram is saved linked from RSDU (not registered), opened with its import log, and
  the scheme's bindings are read into the bindings overview. **Re-fetch from RSDU** in the scheme link replaces a linked
  diagram after a confirmation. Before the first delivery to a scheme the editor did not register, the SVG there is
  copied once to `<name>.orig.svg` (folder and Minio). After a save of an exported diagram a non-modal note offers
  **Export to RSDU…**. Guides (new section "Editing a scheme from RSDU") and README updated. Pictures made by an older
  xsde2svg (untyped wire polylines) import without wires; the guide says so.

- 2026-11-18: User guide, Placing elements: a note on which palette button replaces the look-alike types the import
  rewrites (71, 320006, 103, 12), with a link to Importing.

- 2026-11-18: `.svg`/`.xsde` import turns shapes drawn like another into that one: 71 (Railway connection) and 320006
  (arc-extinguishing contact) into Disconnector 162, the latter with its terminals kept through Leads (span), and 103
  (Automation device) into Display panel 102; 12 was already read as 11. 71, 320006 and 103 left the palette; their
  symbols stay so diagrams saved with them still open, and saved diagrams aren't rewritten.

- 2026-11-18: Arc-extinguishing contact (xsde2svg 3206, written as `data-type="320006"`) is ported as a Disconnector:
  the disconnector's body and blade with fixed legs (terminals at ±21), closed or open by its state (Modus's two names
  "Контакт размык./замык. дугогасит."), in the Switching devices palette after 71, exported to CIM as `Disconnector`.
  No real export has one yet; the import was checked on the source's output format.

- 2026-11-18: Shape 60 (Zone division, "Деление зон" in xsde2svg) is ported: the boundary of two zones on a wire, a
  10-long stroke in the voltage color under a magenta "Z", with terminals at both ends, in the Wiring palette. Real
  exports place it inline on a buswork wire; the import connects the wires on both ends. The CIM export passes through
  it (one node, no equipment), like a cable joint.

- 2026-11-18: Shape 130 (Device, "Устройство" in xsde2svg) is ported: an energy meter, a 30x30 square with a line
  and an upright "Wh" in its voltage color, no terminals, in the Measurement palette. Real exports write it as a bare
  `<path>` followed by an untyped `<text>Wh</text>`; the import reads that text as part of the meter instead of a free
  label. The saved SVG wraps path and text in one `<g>` like every symbol.

- 2026-11-18: Shape 102 (Display panel, "Табло" in xsde2svg) is ported: Automation device's two-state tile (two corners,
  On/Off fill, text and text color) with xsde2svg's gray fill and border by default, in the Indicators palette after

103. Real exports import with their fill, text and colors as the Off look; the label is written in Arial like 103's.
     Placement, resizing and Properties are shared with the Automation device.

- 2026-11-18: Shape 71 (Railway connection, disconnector) is its own element type: a Disconnector drawn exactly as 162
  (as
  xsde2svg draws both), in the Switching devices palette after 162, exported to CIM as `Disconnector`. Imported 71s stay
  71 on save and reopen (slddoc's `Load` no longer rewrites them to 162); elements already saved as 162 by that rewrite
  stay 162.

- 2026-11-18: Planned "Edit from RSDU" (fetch a scheme's SVG from ctrlroom's storage, import, link, import its
  bindings, keep the original SVG); its undecided points (concurrent edits, SVGs not made by xsde2svg, folder of the
  fetched diagram) added to `docs/OPEN_QUESTIONS.md`.

- 2026-11-18: README: new "RSDU clients after export" section. Export to RSDU publishes no `SchemeEvent(SAVE)` (no MQ
  connection): RSDU clients reopen the scheme, ctrlroom needs a restart after a registered scheme's file name changes,
  new schemes need `US_MENU` entries. New `docs/OPEN_QUESTIONS.md` lists undecided questions: SCADA bindings' jumps to
  other editor diagrams, registering a scheme without export, and the default RSDU group per folder.

- 2026-11-18: README: new Configuration section, a full reference of `sld-editor.yaml` — how it is read (YAML, then
  `.env`, then the environment; variable naming, list appending, path resolution, reload, startup validation) and every
  key with its type, environment override, default and meaning, including `bindings.rsdu` with its `dsn` and MinIO
  fields. Port references in README, both user guides and the `server.bind` doc comment now follow the shipped config
  (`:8099`); CLAUDE.md keeps README in step with the guides' configuration section.

- 2026-11-17: Component types: every bindable item can carry the provider's component type (`componentType`, RSDU
  `VS_TCOMP.ID`). The RSDU import reads each component's type and Apply stores it, Properties lists the scheme type's
  types to choose from (default: by shape), and export uses the item's own type when the scheme type has it (else
  `badComponentType` and the shape decides), then the shape's `MODUS_TYPE`, then the new
  `bindings.rsdu.component_types` (shape → `VS_TCOMP.ID`), then `wire_types`. Elements RSDU types without a Modus shape
  (kiosk substations, cable joints, points, …) now export with RSDU's own type.

- 2026-11-17: Text labels and wires can be bound like elements and digital devices: Properties shows their Bindings
  group, Objects can be dropped on them on the canvas, the Bindings overview lists them once bound, Refresh and the RSDU
  import cover them, and export to RSDU writes their components (a label as shape 5's component type, a wire as its
  kind's `bindings.rsdu.wire_types` entry, defaults BusWork 1489, OverheadLine 112, CableLine 115, LinkToObject 1014,
  BusbarWire 113). A split wire keeps its bindings on both pieces; custom elements drop them.

- 2026-11-17: Refresh bindings no longer hangs on large diagrams: RSDU objects are resolved table by table in chunked
  `IN` queries with each measurement type's option read once (891 refs: from 8.5 minutes to about 20 seconds), for every
  caller of `ResolveAll` (refresh, export check). `POST /api/bindings/objects` has a two-minute watchdog that answers

504. New `GET /api/bindings/path?ref=` returns an object's path from its tree's root; a tree icon on every binding in
     Properties shows it.

- 2026-11-17: SCADA bindings, step 14: import of bindings from RSDU. `POST /api/bindings/import?name=` reads the
  bindings of the scheme the saved diagram is linked to (VS_COMP name → item id, VS_TCOMP.MODUS_TYPE → shape,
  VS_REGIM.DEFINE_ALIAS → kind, a complex parameter binding to a scheme/frame/panel/report → jump, option, scale,
  precision, FEATURE bits → feature aliases, VS_OBJ_TUNE → diagram object, object names/types/GUIDs re-read per table);
  rows that can't be read are skipped and listed. "Import bindings from RSDU…" opens the result in the Bindings
  overview,
  which previews RSDU's bindings for every differing item (differences highlighted); Apply makes the diagram's
  provider bindings (with precision, features and the diagram object) those of RSDU as one undoable edit, removing those
  of items RSDU has no component for. While an import is open, Properties of the selected item shows what RSDU holds
  for it ("In RSDU (import)"), differing values highlighted; for text labels and wires RSDU binds, read-only. Guide
  section
  "Import bindings from RSDU".

- 2026-11-17: SCADA bindings, step 13: SVG delivery to ctrlroom. The export, and every later save of a diagram exported
  to the provider (with `bindings.rsdu.export: true`), delivers the saved Static SVG where ctrlroom's `PathToSld` looks
  for the scheme's `VS_FORM.FILE_NAME` (`\` as `/`, extension `.svg`, the whole path or the base name by
  `svg.full_path`): into `bindings.rsdu.svg.dir` (subfolders created, temp file + rename) and into the Minio bucket of
  `bindings.rsdu.svg.object_storage` when `bindings.rsdu.svg.use_object_storage: minio` (ctrlroom's own
  `use_object_storage` / `object_storage.minio` lines, copied as they are: `secure` as y/n, `bucket.sld`, the first
  `endpoint`, `user` or `username`; the keys from `.env`, `BINDINGS_RSDU_SVG_OBJECT_STORAGE_MINIO_*`), whichever are set
  (`binding.SVGDeliverer`, `rsdu.DeliverSVG`, minio-go v7; one PUT with an unsigned payload, since the S3-like store
  ctrlroom reads from refuses aws-chunked uploads). Delivery refuses a file another scheme resolves to as well (letter
  case ignored), so a save never replaces another scheme's picture. A save whose delivery fails is kept and says why;
  the
  export result and window list where the SVG went. Bindings in RSDU still change only on Export. Tests: delivery in
  both `full_path` modes (including two schemes with one file name in different folders) and to a fake S3 server, the
  save and export hooks, and an SVG contract test (numeric `id`, `data-type`, `data-name` for every shape RSDU has a
  component type for). Guide `#rsdu-svg` and the `svg.use_object_storage` / `svg.object_storage` keys in
  `#configuration-bindings` (en, ru).

- 2026-11-17: SCADA bindings, step 12: export to RSDU. `POST /api/bindings/export?name=` (only with
  `bindings.rsdu.export: true`, one export at a time) exports the saved diagram as `binding.ExportRequest` asks: to the
  linked scheme, or registering a new one (name, alias, group). `rsdu.Export` writes in one transaction, as RSDU's
  scheme
  editor saves: `VS_FORM` inserted or updated, the scheme's `VS_OBJ_TUNE`, `VS_REGIM_TUNE` and `VS_COMP` deleted and
  inserted again (a component per bound item with a component type, `FEATURE` from the item's features, a jump as
  `ADJUST_REGIM` with `GLT_OBJECT_OPT_COMPLEX`); bindings it can't write are skipped and listed. The diagram is then
  saved with its scheme link (`registered` for a scheme the editor registered, whose file name follows the diagram's
  path) and export time, and the `.xsld`'s mtime set to it (`Store.SaveExported`). The export check gained
  `?register=true`, the errors `fileOfDiagram` and `schemeExists`, and the scheme's alias. The export window offers
  "Register a new scheme" / "Use an existing scheme", edits a linked scheme's name, alias and group, exports and shows
  what was written and skipped. No MQ notification: RSDU clients must reopen the scheme. Tests: the SQL sequence per
  dialect with a fake transaction (including rollback), the API route, and an integration test on Oracle and PostgreSQL
  inside a transaction that is always rolled back, read back with the scheme editor's and ctrlroom's queries. Guide
  `#rsdu-export` updated (en, ru).

- 2026-11-17: One RSDU connection. `bindings.rsdu.read` and `bindings.rsdu.write` are replaced by `bindings.rsdu.dsn`
  (the
  same keys as an entry of ctrlroom's `database.dsn`; environment `BINDINGS_RSDU_DSN_*`), used for reading and for
  export, and export is enabled by `bindings.rsdu.export: true` (default false; `binding.CanExport`). A config still
  holding `read:` or `write:` stops the editor at startup with a message naming the new keys. Updated the example
  config, both guides' `#configuration-bindings` section, the export window's message and tests.

- 2026-11-17: SCADA bindings, step 11: pre-export check and export dialog (nothing is written to RSDU). New optional
  provider interface `binding.ExportChecker` (`internal/binding/export.go`), implemented by RSDU
  (`internal/rsdu/export_check.go`), and routes `GET /api/bindings/export/check?name=`, `/scheme-groups` and
  `/scheme-types` (`SYS_OTYP` joined with `VS_TYPE_V`); `/api/config` `bindings.exportCheck`. The check of the saved
  diagram
  reports: the scheme type `bindings.rsdu.scheme_type` not set or not a scheme type; the linked scheme missing, held by
  another diagram, of another provider or of another type; per item bound to RSDU, a shape without a `VS_TCOMP` row of
  the
  scheme type (`MODUS_TYPE`, a digital device as 134; skipped) and an id that is not a positive integer; bindings of
  other
  sources (skipped); the SVG target from `FILE_NAME` (new scheme: the diagram path with `.svg`), `svg.dir` and
  `svg.full_path` as ctrlroom's `PathToSld` resolves it, refusing another extension than .svg/.xsde, a path leaving the
  folder, and another scheme resolving to the same file (base name or full path, letter case ignored). A new scheme is
  proposed the group of the scheme exported last (from the link index, `Store.LastExported`). `binding.Scheme` gets
  `typeId`. Frontend: "Export to RSDU..." in the diagram's Bindings group opens `ExportDialog.tsx` (scheme or new scheme
  name and group, type, file, SVG target, errors and warnings with a click selecting the item, save-and-check for
  unsaved changes, the `US_MENU` note, Export disabled with the reason). New `useEscapeKey` hook (also used by the
  scheme
  picker): a dialog re-adding its Escape listener on every render missed an Escape that the canvas's listener had
  re-rendered it with. The example config sets `scheme_type: 518`. Guide section `#rsdu-export`.

- 2026-11-17: SCADA bindings, step 10: diagram <-> RSDU scheme link. The store keeps an in-memory index scheme ->
  diagram (`internal/storage/index.go`), built at startup from the `<scheme>` header of every `.xsld`
  (`slddoc.ReadScheme`) and
  kept current by save, rename, folder rename/move and delete; a save that would link a scheme another diagram holds is
  refused with 409 `{error, linkedTo}`. The diagram list carries each diagram's scheme and status (`linked`, `exported`,
  `changed`); the File panel adds `missing`/`unknown` with a lazy `POST /api/bindings/schemes/exist` and shows a status
  icon per diagram. New read-only routes (`internal/api/schemes.go`, only for a provider implementing
  `binding.Linker`; RSDU reads `VS_GROUP`/`VS_FORM`): scheme tree with linked diagrams, one scheme, candidates ranked by
  `FILE_NAME` (path match first, backslash read as `/`, then same-name matches) and existence. Frontend: Link/Change/
  Unlink in the diagram's Bindings group via a scheme picker (`SchemePicker.tsx`, undoable `setDiagramScheme`), an
  "RSDU schemes" tab in the File panel (filter, open the linked diagram, create a new diagram linked to a scheme), an
  offer to link after an `.xsde` import, and a delete warning for linked diagrams. Registering a new scheme comes with
  export (step 12). Guide section `#rsdu-schemes`.

- 2026-11-17: SCADA bindings, step 9: bindings overview. A new left-rail button (only when bindings are on) opens a
  resizable table docked under the canvas (`components/BindingsOverview.tsx`), which stays open together with Objects
  and Properties. It lists every element expected to be bound and every digital device: id, name, type and the bound
  object's name per binding kind.

- Drawing shapes and connection helpers are not expected to be bound (`lib/bindingOverview.ts`), and are listed only
  when they carry a binding.
- Sortable columns, a text filter, and "Unbound only" by gap: no binding at all, or none of one kind.
- A click selects the item and centres the canvas on it; Ctrl/Cmd-click toggles it in the selection.
- "Highlight unbound" draws dashed amber frames around the visible items with the gap in the canvas overlay (not in
  the server markup).
- "Remove … from selected" drops the ticked kinds from all selected items in one undo step
  (`diagramOps.removeBindingKinds`).
- CSV export of the rows as shown (UTF-8 with a byte-order mark).

Frontend only, no API change. User guides: new **Bindings overview** (`#bindings-overview`); **The window** mentions
the dock.

- 2026-11-17: SCADA bindings, step 8: automatic binding. The **Bind object** window opened by dropping an object on an
  element or digital device has a new **Auto** choice, chosen when the system proposes anything. It lists every binding
  proposed for the object, each with a checkbox, and **Bind** writes the ticked ones in one undo step, each replacing
  the item's binding of its kind (`diagramOps.setItemBindings`). When nothing is proposed (for example for a data
  acquisition parameter), Auto is disabled with a note and the window starts with the suggested kind. New
  `POST /api/bindings/suggest` (`{ref, element: {shape, class}}` → `{bindings}`); the provider's `Suggest` takes a
  `binding.Element`. RSDU (`internal/rsdu/suggest.go`) ports `SchemeTuneService.GetTunesAsync`:

- a device panel, or a descendant of `OTYP_INFORMATION_VIEW`, → jump;
- other equipment → equipment; for a switch (`OTYP_SWITCH` or a descendant) also its position → Parameters and its
  withdrawable part's position → Additional parameters;
- a measurement → Parameters (option by its global type); for a switch position also its device → equipment and,
  for a `*_WITHDRAWABLE` device, the other position (a dropped drawer position becomes Additional parameters).

What RSDU takes from its model cache is read from the database once and kept until Refresh:

- type ancestors (`SYS_OTYP.ID_PARENT`);
- measurement global types (`SYS_MEAS_TYPES` → `SYS_PTYP` → `SYS_GTYP`);
- the measurement list tables (`SYS_TBLREF` `ID_LINK = 5` to `MEAS_LIST_GEN`), queried in one `UNION ALL`;
- the equipment table: alias `OBJ_TREE_GEN`, else the table named `OBJ_TREE` (PostgreSQL has only `OBJ_TREE_DIR`).

Two deliberate differences from RSDU's code. A measurement in several lists takes the first by table id, where
RSDU's unordered query keeps the last; real schemes store switch positions only with `PSWT_LIST_V`, never its
archive. And a dropped drawer position is paired with the `MEAS_SWITCH_STATE` measurement, where RSDU's prefix
search can find the drawer itself or nothing. Checked on the PostgreSQL and the Oracle RSDU with real objects: power
switch, withdrawable switch, its position, its drawer position, device panel, scheme, transformer, voltage,
data acquisition parameter. On both databases, 150 components of real schemes bound to a switch were compared:
none stores a binding other than the proposed one; 133 store exactly the proposal; 17 store only the equipment (bound by
hand). RSDU's own scheme editor was not run. In the browser: Auto on a withdrawable switch with one binding
unticked, Auto disabled for a parameter, a drawer position on a digital device, save, undo. User guides: **Binding an
object** (`#binding-objects`) gains Auto; new **Automatic binding** (`#binding-auto`) with the rules. - **Tests:**
`TestSuggest`, `TestSuggestErrors`, `TestBindingSuggest`, `TestIntegrationSuggest` (both databases).

- 2026-11-17: SCADA bindings, step 7: binding objects by hand. Dropping an object from the **Objects** panel on an
  element or digital device opens **Bind object** (`BindChooser.tsx`): the object's name and type, the binding kind and
  the option, preset as RSDU's scheme editor does. **Bind** writes the binding, replacing one of the same kind, and says
  so first. Properties → **Bindings** is now editable for bindings of the active provider: the option (combo grouped by
  global type), the scale (a non-zero whole number), remove one, **Remove all** (asks once more), the precision (0–10)
  and the features (checkboxes). Dropping an object on a kind's row binds it directly. With nothing selected, an object
  dropped on the diagram's **Object** row binds the whole diagram. **Refresh bindings** re-reads every bound object in
  one request, updates the cached name, type and identifier in one undo step, and lists the bindings whose object is
  gone, each with **Select**. Every edit is a pure `diagramOps` function (`setItemBinding`, `updateItemBinding`,
  `removeItemBinding`, `removeAllItemBindings`, `setItemBindingExtras`, `setDiagramObject`, `refreshBindings`) run
  through `updateDiagram`; untouched items keep their objects. Backend: `GET /api/bindings/object?ref=` resolves a ref
  into `{ref, name, type, typeName, uid, parentRef, kind, option}`, and `POST /api/bindings/objects` (`{refs}`) answers
  `{objects, missing}`. The provider's `Resolve` returns the new `binding.Resolved`; `binding.ResolveAll` serves the
  batch. RSDU (`internal/rsdu/resolve.go`) reads the object as RSDU's object information service does: the table's kind
  (LST or DIR, `SYS_OTYP`) and types table, then the name, type, GUID (only when the column exists) and the parent
  (`ID_NODE` or `ID_PARENT`). Table information is cached until Refresh. The suggestion:

- jump for `VS_FORM_LST`, `R_KADR_LST`, `VP_PANEL_LST` and `RPT_LST_LST`;
- equipment for objects typed by `SYS_OTYP`;
- else Parameters, with `GLT_BOOL_OPT_INSTANT` when the measurement's global type is bool or enumeration (through
  `SYS_DTYP.ID_GTYPE` for data acquisition types, else `SYS_MEAS_TYPES` → `SYS_PTYP.ID_GTYP`) and
  `GLT_ANALOG_OPT_INSTANT` otherwise.

A section of the object tree answers 400 (can't be bound), a missing object 404. The dictionaries' kinds now carry
`defaultOption`. Checked in a browser on the PostgreSQL and the Oracle RSDU: all four kinds on an element, a digital
device bound by dropping on its row, option, scale, precision and features edits, removing one binding, the diagram
object, a section refused, refresh with an outdated name and a missing object, save, reopen, and undo/redo. User
guides: **Bindings** (`#properties-bindings`) rewritten, new **Binding an object** (`#binding-objects`) and **Refreshing
bindings** (`#bindings-refresh`). - **Tests:** `TestResolve`, `TestResolveErrors`, `TestResolveAll`,
`TestIntegrationResolve` (both databases), `TestBindingObject`, `TestBindingObjects`.

- 2026-11-17: RSDU bindings on PostgreSQL connect to the database named in `sid` when `database` is empty. Before, such
  a connection had no database name, so PostgreSQL used the user name instead (for example "database rsduadmin does
  not exist"), while the error message showed the `sid`. `database` still wins when both are set. The example config and
  the user guides now say what each key means: `schema` is the schema (owner) of the RSDU tables, `sid`/`database`
  name the database to connect to (Oracle SID or service name; PostgreSQL database). Both have an Oracle and a
  PostgreSQL example. - **Test:** `TestPostgresURLDatabase`.

- 2026-11-17: SCADA bindings, step 6: **Objects** panel, the editor's own object browser (RSDU's Adjust inside the
  editor). With bindings on, the left rail has an **Objects** button (`ObjectsPanel.tsx`): the provider's sections as a
  tree, each section's catalog loaded when first expanded, and the objects of the selected catalog node below, sortable
  by name, type and class. Tree and list render only their visible rows (`lib/virtualRows.ts`), so a 22,000-object list
  scrolls smoothly. Search runs in the selected section; clicking a match expands the way to it, selects it, loads its
  list and scrolls to the object. Sections, catalog nodes, objects and matches are draggable with a
  `{source, ref, name, type}` payload (`application/x-sld-object`, `OBJECT_DRAG_TYPE`); dropping them comes in step 7.
  Load errors are shown in place with **Retry**; **Reload** re-reads everything. The panel keeps its state while another
  panel is open (also its scroll position). `PanelShell` takes `wide` and `fill`. `lib/api.ts` has
  `getBindingDictionaries`, `getBindingSections`, `getBindingCatalog`, `getBindingList`, `searchBindings`;
  `types/index.ts`
  mirrors their responses. Checked in a browser against the PostgreSQL and the Oracle RSDU: sections in about 1 s, the
  electrical-mode catalog in 2–4 s, a search match in a 22,000-object node revealed and selected in about 6 s with 34
  rendered rows, sorting, the drag payload, error with Retry, and the tree's scroll and state after switching panels.
  User guides: **Objects** (`#objects`).

- 2026-11-17: The editor's configuration `backend/config/sld-editor.yaml` is now local and not in git; the tracked
  `backend/config/sld-editor.example.yaml` (bindings off) is the shipped one. `make package` puts a copy of the example
  into the archive as `config/sld-editor.yaml`, so a developer's local settings (e.g. an RSDU database host) are never
  shipped; checked: the archive's config has `provider: ""` and no `.env`. `TestShippedLineHalos` and the CIM tests read
  the example, so they pass on a fresh clone. README, CLAUDE.md and the user guides' Configuration section say to copy
  the example to `sld-editor.yaml` once, and to keep database credentials in `backend/.env`.

- 2026-11-17: SCADA bindings, step 5: object browser API of the RSDU provider, Adjust's tree and lists on Oracle and
  PostgreSQL. `GET /api/bindings/sections` is the `SYS_TREE21` tree from node 1 (each node with its section id and a
  `ref` of its own, so a section node can be bound); `GET /api/bindings/catalog?section=` the section's catalog (its
  `SYS_TABL_V` DIR table joined with the types table, `alias` when the column exists) as a whole tree;
  `GET /api/bindings/list?section=&node=` the objects under a catalog node, with their type alias (types table from
  `SYS_TBLREF`, else chosen by the list's name as Adjust does), class (`SYS_UCLS`) and, for `DA*` lists, `cvalif` and
  `scale`; `GET /api/bindings/search?section=&q=&limit=` the catalog nodes and objects whose name contains `q`
  (case-insensitive, at least 2 characters, at most 100 by default and 500 in all, shared half and half between catalog
  and list, `truncated` when more matched). Trees are built in Go from flat queries and sorted by name; nodes whose
  parent is missing go to the top. Optional columns are found in the column dictionary; table names read from the
  database are validated before use. Unknown section or node answers 404, a malformed one 400. `DA*` lists use
  `LEFT JOIN`s where Adjust's inner join dropped rows of lists that are not parameters. Oracle fetches 1000 rows per
  round trip (go-ora's 25 made the largest list take 22 s; now 6 s). Checked on a PostgreSQL and an Oracle RSDU: the
  largest catalog (14,500 nodes) is 2.3 MB of JSON, about 190 KB gzipped, in 2–4 s; the largest list (22,000 objects)
  3.6 MB, about 220 KB gzipped, in 4–6 s. - **Tests:** `TestForest`, `TestSections`, `TestCatalog`,
  `TestCatalogErrors`, `TestList`, `TestListErrors`, `TestLikePattern`, `TestSearch`; `TestIntegrationBrowse` with
  `RSDU_TEST_ORACLE` / `RSDU_TEST_POSTGRES`.

- 2026-11-17: SCADA bindings, step 4: the RSDU provider reads an RSDU database, Oracle or PostgreSQL
  (`bindings.rsdu.driver`), with the pure-Go drivers ctrlroom uses (`go-ora/v2`, `lib/pq`), so the release builds for
  every platform still compile. The connection is opened on the first binding request (never at startup), keeps at most
  4 connections, is dropped after a connection failure so the next request reconnects, and each query fails after 30 s
  (a
  watchdog). SQL is written once; `rsdu.Dialect` gives the schema prefix (`bindings.rsdu.schema`, default
  `rsduadmin`, checked at startup), bind parameters (`:pr1` / `$1`), sequence calls, the column dictionary
  (`ALL_TAB_COLUMNS` / `information_schema.columns`, cached per table), GUID and flag decoding. A table name read from
  the database is put into SQL only if it is a plain identifier and exists. `GET /api/bindings/dictionaries` returns the
  binding kinds (`VS_REGIM`: equipment, parameters, additional parameters, plus the virtual jumps), value options
  (`SYS_GTOPT` with their `SYS_GTYP` group) and display features (`VS_COMP_FEATURE` with their mask), named as in the
  database; they are cached until `?refresh=1`. Checked on a PostgreSQL and an Oracle RSDU: same tables, columns and
  sequences, and identical dictionaries JSON. User guides: `#configuration-bindings` (schema rule, connection use,
  reference lists). - **Tests:** `TestDialectSQL`, `TestDialectNextValAndColumns`, `TestNewDialectRejects`,
  `TestGUIDAndBool`, `TestTableValidation`, `TestDictionaries`, `TestDictionariesError`, `TestBindingsDataSourceDown`,
  `TestBindingDictionariesRefresh`; `TestIntegrationDictionaries` runs when `RSDU_TEST_ORACLE` / `RSDU_TEST_POSTGRES`
  hold a DSN URL.

- 2026-11-17: SCADA bindings, step 3: `sld-editor.yaml` → `bindings` turns bindings on and selects the provider
  (`provider`: `""` = off, shipped; `rsdu`). The `rsdu` section has `driver` (`oracle`/`postgres`), `schema`, `read` and
  optional `write` connections with the field names of ctrlroom's `database.dsn` (export needs `write`), `scheme_type`
  and `svg.dir`/`full_path`. `Config.ValidateBindings` checks it at startup without contacting the database. Database
  credentials go in `.env` (or the environment): every connection key has a variable
  (`BINDINGS_RSDU_{READ|WRITE}_{HOST|PORT|USER|PASSWORD|SID|DATABASE|ENGINE}`), since nested config keys now get
  variables named after their full path; existing names are unchanged. New package `internal/binding`: the
  source-neutral
  `Provider` interface (`Dictionaries`, `Sections`,
  `Catalog`, `List`, `Resolve`, `Suggest`, optional `Exporter`/`Importer`) and a provider registry; `internal/rsdu`
  registers a stub answering 501. `/api/config` returns `bindings: {provider, canExport}`; `/api/bindings/*` (so far
  `GET /api/bindings/dictionaries`) exists only with a provider configured. The frontend hides the Bindings groups when
  bindings are off (stored bindings are still saved) and marks bindings of another provider with a lock, read-only.
  User guides: **Bindings (bindings)** (`#configuration-bindings`). - **Tests:** `TestValidateBindings`,
  `TestConfigBindings`, `TestBindingsNotImplemented`, `TestReadFromEnv_NestedNamesUseFullPath`,
  `TestBindingsCredentialsFromDotEnv`.

- 2026-11-17: SCADA bindings, step 2: Properties shows a diagram's bindings, read-only. A selected device or digital
  device with a binding, precision or features gets a collapsible **Bindings** group (`BindingsSection.tsx`): rows
  Equipment, Parameters, Additional parameters and Jumps, each with the bound object's cached name (else its key), type,
  option, scale (1 when unset) and source tag, "—" when empty, then precision and features. With nothing selected, the
  group shows the diagram's scheme and bound object. Copy, paste and Alt-drag keep bindings, precision and features;
  "Save as custom element" (`extractSelection(..., forCustomElement)`) and placing a custom element from the palette
  (`placeCustomElement(..., dropBindings)`) drop them. User guides: **Bindings** (`#properties-bindings`). Checked in
  the
  browser on a hand-written test diagram: element, digital device and diagram views, a paste keeping its bindings
  through save, a saved custom element without them, and a hand-edited custom element with bindings placed without them.

- 2026-11-17: SCADA bindings, step 1: the diagram model can hold bindings of elements and
  digital devices to SCADA objects (slddoc `Binding`, `Element`/`DigitalDevice` `Bindings`/`Precision`/`Features`,
  `Diagram.Scheme`/`Object`; `.xsld` format in slddoc's `XSLD_FORMAT.md` §4.10). Saving a diagram rejects invalid
  bindings with 400 (`slddoc.ValidateBindings`: unknown kind, empty source/ref, two bindings of one kind on an item).
  `types/index.ts` mirrors the new fields (`Binding`, `BindingKind`, `SchemeRef`). No UI yet; diagrams without bindings
  are saved unchanged: loading and saving every `.xsld` under `diagrams/` and `custom-elements/` gives the same bytes as
  before (a `<digitalDevice>` without bindings was briefly written as an open/close pair; fixed in slddoc's `Save`).

- **Test:** `TestSaveBindings`.

- 2026-11-11: CIM import takes voltage classes from the model even when its BaseVoltage objects are missing (CGMES
  keeps them in a boundary set that often isn't sent along). Before, every device whose BaseVoltage could not be found
  fell back to the voltage class chosen in the import dialog. Now each referenced BaseVoltage without a nominal voltage
  takes the most common rated voltage (`PowerTransformerEnd.ratedU`) of the transformer windings on it, else the median
  measured voltage (`SvVoltage.v`) of its topological nodes, rounded to a class already found within 15% or to the
  nearest IEC 60038 voltage; each inferred value is noted in the import log. Checked on a test CGMES model with 10
  missing base voltages: all 10 were inferred, and no device fell back to the dialog's class. The user guides
  describe the rule. - **Test:** `TestCIMInferredVoltage` (slddoc).

- 2026-11-10: User guides: new section **Line halos (line_halos)** (`#configuration-line-halos`) in Configuration, with
  each key (`style`, `color`, `gap`), the halo widths and drawing order, the shipped value, what adding, removing or
  recolouring a style does, what a line stores (`haloColors`), the startup errors and that it is read only at startup.
  The `sld-editor.yaml` table row and the Properties Lines entry link to it.

- 2026-11-10: Line halo colours are configured in `sld-editor.yaml` → `line_halos` (`style`, `color`, `gap`), shipped
  with the six styles xsde2svg draws, in its colours; any other Modus style can be added. The list is checked at startup
  (`Config.ValidateLineHalos`: style and colour required, no duplicates, no `,`/`:` in a style), passed to slddoc's
  renderer (`SymbolLibrary.SetLineHalos`, `api.LineHaloTable`) and returned by `/api/config` as `lineHalos`; Properties'
  **Add style…** and the halo swatches' defaults come from it, replacing the frontend's hardcoded table. On `.xsde`/
  `.svg`
  import a line's halo colours equal to the configured defaults are not stored (`prepareDiagram`). Blinking of the alarm
  and unacknowledged styles is removed (it did not work); those styles are kept but not drawn, and sibling xsde2svg no
  longer draws them either. - **Tests:** `TestValidateLineHalos`, `TestShippedLineHalos`. - **User guides:** the
  Properties list (Lines) and `#configuration` (`line_halos`).

- 2026-11-10: Composite styles can be given to any line, including one drawn in the editor. Properties → **Composite
  styles** is shown for every line: **Add style…** lists the eight styles the editor draws (six halos, two blinking)
  that
  the line doesn't have yet, and **×** removes a style together with its changed halo colour (`lib/lineStyles.ts`
  `LINE_DRAWN_STYLES`, `withLineStyle`). - **User guides:** the Properties list (Lines).

- 2026-11-10: A line's halo colours can be changed per line. In Properties → **Composite styles** each halo style has a
  colour swatch and a reset button; blinking and undrawn styles are marked as such. Changed colours are saved as
  `<element haloColors="BadQuality:#ff0000">` (sibling `slddoc` `Element.HaloColors`), drawn on the canvas and in the
  saved `.svg`, and read back from it. A colour equal to the default is not stored (`lib/lineStyles.ts`, a mirror of
  slddoc's halo table). - **Test:** `TestRender_LineStyles` (slddoc). - **User guides:** the Properties list (Lines).

- 2026-11-10: Lines (type 1) keep their Modus composite styles on `.xsde`/`.svg` import, saved as `<element
styles="...">` (sibling `slddoc` `Element.Styles`). Six styles that xsde2svg draws as a colored halo under the line
  (`BadQuality`, `linked`, `not_linked`, `NotNormal`, selection, overload) were dropped on import and are now drawn
  again,
  on the canvas and in the saved `.svg`. The alarm and unacknowledged styles now make the line blink in the saved `.svg`
  (red/black and yellow/green, an SVG `<animate>`); on the canvas the line shows the first color without blinking. The
  other styles are kept but not drawn yet. Properties shows a line's **Composite styles** read-only. A styled line is
  one
  `<g>` on the canvas, and dragging it moves all its polylines (`Canvas.dragElementsInDom`). Sibling xsde2svg 1.4.24
  writes
  `data-styles` on a line and draws the two blinking styles. Checked on a test `.xsde` with 37 styled lines: all keep
  their styles, and the saved `.svg` has the halos and both blinking lines. - **Tests:** `TestExtract_LineStyles`,
  `TestRender_LineStyles` (slddoc). - **User guides:** the Properties list (Lines).

- 2026-11-10: An `.xsde`/`.svg` import no longer drops short-circuiters (398) drawn at orientation 0. xsde2svg writes
  no `rotate()` for them, and the sibling `slddoc` `Extract` failed on each one, leaving a red "Missing: Short-circuiter
  (398)" label in its place. The anchor now comes from the shape's own geometry. Checked on a test `.xsde` with 43
  short-circuiters: 9 were missing before, none now. - **Test:** `TestParseShortCircuiter_Unrotated` (slddoc).

- 2026-10-30: Text labels (element 5) get **Italic** and **Underline** next to **Bold** in Properties, as one **Font
  style** row of three icon toggle buttons (lucide `Bold`/`Italic`/`Underline`, lit when on, with tooltips) in place of
  the Bold checkbox, saved as `<label italic="true" underline="true">` (sibling `slddoc` `Label.Italic`/`Underline`) and
  drawn as xsde2svg draws Modus `fontStyle` `ITALIC`/`UNDERLINE` (`font-style:italic`, `text-decoration: underline`). An
  `.xsde`/`.svg` import now keeps them; before, only bold came through. Checked on a two-page `.xsde`: its 3 bold
  underlined headings and 7 italic captions come back, and the canvas draws them underlined. Italic text inside a table
  keeps being read with the table. - Dropping or picking a single multi-page `.xsde` saved its pages and opened none, so
  nothing seemed to happen. Now the first saved page opens (after the unsaved-changes check), and the import summary
  says,
  in amber, that the file holds several diagrams and which one is open (`DiagramContext.importDiagramFile`,
  `BatchImportDialog`, `BatchImport.opened`). The default-voltage and connection-point dialogs of the opened diagram
  wait
  until the summary is closed. - **Test:** `TestExtract_LabelUnderlineItalic` (slddoc). - **User guides:** the
  Properties
  label line and the `.xsde` import paragraph.

- 2026-10-30: Voltage lists are sorted by voltage, not as text or in creation order. A class name is read as kV, the
  same
  way slddoc's `ParseVoltage` reads it ("110 kV", "6,3 kV", "400 V", "1 MV", Cyrillic units, a bare number as kV; new
  `frontend/src/lib/voltage.ts` `parseVoltageKV`/`sortByVoltage`), and a name that isn't a voltage (e.g. a color left by
  an import) comes last in its own order. Sorted: Properties **Voltage** and Settings **Default voltage**
  (`diagramOps.voltageClassOptions`, now with the diagram's classes and the not-yet-added presets in one list), the New
  diagram and Default voltage dialogs, the import log's class list and picker, and the voltage colors dialog of a CIM
  import. The editable **Voltage classes** list keeps the diagram's order, so a row doesn't jump while its name is
  typed.
  The stored order of classes and of `voltage_colors` is unchanged. New setting `editor.voltage_order` (`ascending`, the
  default, or `descending`; anything else stops the editor at startup, `Config.ValidateVoltageOrder`), served by
  `GET /api/config` as `editor.voltageOrder` (callers updated: `types/index.ts` `EditorDefaults`, `TestGetConfig`). -
  **Tests:** `TestValidateVoltageOrder`, `TestGetConfig`. - **User guides:** the Properties voltage paragraph and the
  `#configuration` table.

- 2026-10-30: The sibling `slddoc` was split into internal packages (`internal/model`, `svgtree`, `render`, `extract`,
  `repair`, `cim`) behind an unchanged public API: the root package re-exports it (`slddoc.go`), so no code changes were
  needed here; build, vet and tests pass as before. Comments that pointed at slddoc files or identifiers, many still by
  the old in-repo path `backend/internal/slddoc`, are repointed (`slddoc.X` for the public API, e.g.
  `slddoc internal/render/render.go` for its unexported helpers), in Go, TS/TSX, `base.xml` and `sld-editor.yaml`;
  several
  that were already stale are fixed (`writeOverheadLine` → `writeNamedLine`, `writeTable2` → `WriteTable2`,
  `slddoc/FORMAT.md` → `XSLD_FORMAT.md`, `transformerLeadLength` → `TransformerLeadLength`, and `diagramOps.ts`'s
  transformer constants now name their Go counterparts instead of "constants of the same name"); a comment that named a
  real diagram file is made generic. CLAUDE.md: the slddoc row says the API is re-exported from internal packages, and
  the
  `Repair` rule names its file.

- 2026-09-13: Stage 1 — backend core. Go 1.26 module (`backend/go.mod`) with
  a Gin HTTP API. Ported `internal/slddoc` from sld-svg's XML/SVG diagram
  format (Diagram/Layer/VoltageClass/Node/Element/Connector/Label, XML
  Load/Save, SVG Render), adding JSON tags and an optional per-diagram
  `Editor` settings block (grid spacing/snap/background). Added
  `internal/elements`, a config-driven element-library loader that merges
  one or more shape/class/name/category XML files (bundled default at
  `backend/assets/elements/base.xml`, ported from sld-svg's symbols.xml)
  into the Elements palette and a render-ready symbol library — a site adds
  equipment by writing its own library file and listing it in
  `elements.libraries`, no code change required. Added `internal/storage`
  (filesystem-backed diagram CRUD: List/Create/Load/Save, each Save writing
  both the `.xml` source of truth and a rendered `.svg`). Added
  `internal/config` (YAML configuration, read via the existing
  `pkg/configuration`) covering server bind address, log level, diagrams
  directory, element-library paths, editor defaults, and a default
  voltage-level-to-color palette. Wired it all together in
  `internal/api` (diagram list/create/get/save/render endpoints, elements
  catalog endpoint, config endpoint) and `cmd/sld-editor/main.go`.

- 2026-09-13: Stage 2 — frontend shell. Vite + React 18 + TypeScript +
  Tailwind + lucide-react (matching sld-viewer's stack), with an i18n
  scaffold (`en.ts` dictionary + `t()`) and a `DiagramContext` holding the
  open diagram, dirty flag, diagrams list, elements catalog, and config
  defaults, backed by an `api.ts` client that normalizes the backend's
  nil-slice-as-null JSON into always-arrays. Built the icon-rail `Sidebar`
  and its four docked panels: File (New/Open/Save/Save As, wired to the
  Stage 1 API), Elements (read-only palette catalog grouped by category),
  Settings (grid spacing/snap/background, stored on the diagram's own
  `editor` block), and Properties (element name/voltage class/orientation
  editing; shows a "no selection" placeholder until Stage 3 wires up
  canvas selection). Built `Canvas`, which live-renders the current
  in-memory diagram via `POST /api/render` and displays it through
  `react-zoom-pan-pinch` for pan/zoom — no selection/drag/connect
  interactivity yet, that's Stage 3. Fixed a backend bug found while
  testing this in a browser: `GET /api/diagrams` returned JSON `null`
  (a Go nil slice) instead of `[]` for an empty diagrams directory, which
  crashed the frontend's diagram list.

- 2026-09-13: Stage 3 — canvas interactivity. Backend: `internal/slddoc.Render`
  now writes a stable `id="el-<elementId>"`/`id="conn-<connectorId>"` on every
  element/busbar/connector (previously busbars and connectors had no id at
  all), plus a wider invisible hit-target (a circle around small symbols, a
  thicker transparent line under thin polylines) so the editor can reliably
  hit-test and select them by clicking the rendered SVG. Frontend: `Canvas`
  hit-tests clicks against those ids to support select (click; highlighted
  with a dashed/solid overlay drawn from diagram state, not the DOM), drag-move (grid-snapped, with an instant local
  "ghost" overlay so dragging doesn't wait
  on the debounced server re-render), click-to-place from the Elements palette (click a palette entry to "arm" it, then
  click the canvas — drag instead for
  a busbar, which has no single anchor), click-to-connect (Ctrl/Cmd-click a
  second element while one is selected, wiring up a new Node/Ports/Connector
  between them — a simplified stand-in for real port geometry, which the
  symbol library doesn't record), and delete (Delete/Backspace, or a button in
  Properties; removing an element also drops any connector left dangling on
  one of its now-unused nodes). Elements panel shows an arm/place hint;
  Properties panel gained a connector view (kind, voltage, delete) alongside
  the existing element view, and a delete button for both. Moved the
  Properties panel to dock on the right side of the canvas (an inspector,
  Figma/Illustrator-style) instead of sharing the left File/Elements/Settings
  slot, so it can stay open at the same time as the palette while placing and
  wiring up elements.

- 2026-09-13: Autoincrement element/node/connector ids. Added `Diagram.LastID`
  (backend/internal/slddoc, XML attribute `lastId`) — the highest integer id
  this editor has ever assigned in that diagram, persisted so a reopened
  diagram keeps handing out fresh ids rather than restarting from 1 and
  risking a collision. The frontend (`lib/diagramOps.ts`'s new `IdSequence`)
  is still the only thing that actually assigns an id (the backend never
  does), now as a plain incrementing integer shared across
  elements/nodes/connectors instead of the previous session-local
  timestamp-ish string; `ensureLastId` backfills a sensible starting value (the highest existing numeric id already in
  the
  file) for a diagram saved
  before this existed, so opening one of those never reuses or collides with
  an id already on disk. Also exposed each element library symbol's SVG
  `template` through `/api/elements` and used it in the Elements panel to
  render each palette button's actual symbol shape as a small icon (`lib/elementIcon.ts` substitutes placeholder values
  sensible for a
  static, state-less preview) instead of text-only buttons.

- 2026-09-13: Canvas alignment grid. `Canvas` now draws a subtle grid overlay
  at the diagram's own (or config-default) grid spacing, live-updating as
  the Settings panel's Grid spacing field changes. Drawn as an SVG `<pattern>`
  layered *above* the server-rendered content rather than behind it — the
  backend's rendered SVG paints its own opaque background rect (`Diagram.Editor.Background`), which would otherwise hide
  a
  grid placed
  underneath it entirely.

- 2026-09-13: Busbar rendering matches real xsde2svg conventions. A rendered
  busbar polyline now draws at 4px (was 1px, same as an ordinary wire) and
  carries `data-name` (its own Name), `data-voltage` (its resolved color —
  this schema has no separate id for one on a bare polyline), and `data-type`
  (its shape code), matching what a real xsde2svg-exported busbar carries.
  `writePolyline` (`internal/slddoc/render.go`) gained `strokeWidth`/`dataAttrs`
  parameters for this; connectors keep the previous 1px/no-extra-attrs
  behavior.

- 2026-09-13: Voltage-class management, default element names, and ids
  matching real xsde2svg conventions.

Settings panel gained a "Voltage classes" section: a diagram starts with
none (there was previously no way to add one at all, so the Properties
panel's voltage dropdown always had nothing to select), and this lets you
pick from the server's default voltage-color presets or edit/delete a
diagram's own classes (`diagramOps.addVoltageClass`/`updateVoltageClass`/
`removeVoltageClass`). Newly placed elements now default their name to
"<type>-<id>" (e.g. "Breaker-3") instead of the bare symbol name, so
placing several of the same type doesn't leave them all identically
labeled.

Every id (Element/Node/Connector/VoltageClass/Layer, and every field that
references one) is now a plain integer end to end — Go `int`, TypeScript
`number`, XML/JSON accordingly — instead of a string. `Diagram.LastID`
continues to persist the high-water mark; `lib/diagramOps.ts`'s
`IdSequence` (unchanged in spirit, now returns `number`) is still the only
place that assigns one, and `ensureLastId` still backfills a diagram saved
before ids existed. `BaseLayer` is now the untyped int `0`. Every id's
zero value doubles as "unset" for an optional reference (`voltage`, `for`)
since a real id is never 0. One legacy file with non-numeric string ids
from before the earlier autoincrement change (`diagrams/Test44.xml`) was
migrated to sequential integers so it keeps loading.

Rendering also dropped the synthetic `el-`/`conn-` DOM-id prefixing and
the wrapping `<g>` + duplicate invisible hit-target polyline around a
busbar/connector — a real xsde2svg busbar is a single flat `<polyline>`
with its own bare id, so ours is now too. The frontend's canvas hit-testing
no longer depends on that prefix scheme; every selectable element now
carries a `data-editor-kind="element"` or `"connector"` attribute instead (this editor's own addition, not part of the
xsde2svg format), and
`Canvas.tsx` reads the plain `id` attribute as the bare integer id
directly. A symbol element's outer `<g>` also gained `data-voltage`/
`data-type` (alongside the existing `data-name`), matching a real
xsde2svg element's own outer `<g>` — confirmed against a real corpus file,
`sld-viewer/assets/sld/PS_110kV_Example.svg`.

- 2026-09-13: Split rendering (Static vs Interactive), and busbar point
  editing.

`internal/slddoc.Render` now takes a `RenderMode` (`Static` or
`Interactive`): `Static` renders a clean, xsde2svg-faithful document — no
`data-editor-kind`, no invisible hit-target circle around a symbol's
geometry — while `Interactive` adds both, as before. `data-voltage`/
`data-type`/`data-name` and a bare integer `id` are unaffected by mode,
since a real xsde2svg document carries those regardless. `Store.Save`
(the on-disk `.svg`) and `GET /diagrams/:name/svg` (a direct download of
that same artifact) now render `Static`; `POST /render` (what the live
canvas actually displays) renders `Interactive`. This closes a gap: the
`data-editor-kind` marker (added earlier this session, purely for the
frontend's own click-to-select) was leaking into the saved `.svg` file,
which is meant to be a faithful export.

Properties panel: a selected BusBarSection now shows its two Points as
editable X/Y number fields (replacing the Orientation field, which doesn't
apply to a busbar) instead of only being movable as a whole by dragging —
answers "how do I change an individual busbar endpoint". New
`diagramOps.updateBusbarPoint` updates one point in place and recomputes
the element's anchor (X/Y) as the new midpoint, the same convention
`placeBusbar` establishes when first drawing one.

- 2026-09-13: Properties' voltage-class dropdown seeded with the server's
  default presets, and draggable busbar endpoint handles.

Previously the only way to get a voltage class into a diagram's dropdown
was a separate trip to Settings to "Add" it first — a diagram starts with
none, so a freshly opened one always showed only "— none —". Now
Properties' Voltage class `<select>` (`diagramOps.voltageClassOptions`)
lists every one of the server's default `voltage_colors` presets directly,
alongside whatever's already on the diagram; picking a preset not yet
present (`diagramOps.resolveVoltageSelection`) creates it on the fly and
assigns it in the same action — one click instead of two steps. Settings'
own "Voltage classes" section is unchanged (still how you rename/recolor/
delete one, or pre-add several before assigning any).

`Canvas` now draws each of a selected busbar's Points as a draggable,
unfilled red square handle (plus a larger invisible circle around it for
an easier grab target), independent of the whole-element drag — dragging
one moves just that endpoint (via `diagramOps.updateBusbarPoint`, live-
previewed with a dashed line while dragging, same pattern as the existing
whole-element ghost) instead of requiring the Properties panel's numeric
X/Y fields for that.

- 2026-09-13: `data-type="21"` on an ObjectLink connector.

`internal/slddoc.Render` now writes `data-type="21"` on a `KindObjectLink`
connector's `<polyline>` (a new `connectorTypeCode` map, mirroring how an
Element's Shape already doubles as its own `data-type`) — 21 is the real
xsde2svg type code for a generic object-to-object connection, matching two
real corpus examples the user supplied. `diagramOps.connectElements` (what
Ctrl/Cmd-click-to-connect creates) is currently the only thing that
produces a `KindObjectLink` connector, so every connector drawn through the
canvas now carries this attribute; any other `ConnectorKind` still renders
with no `data-type`, same as before this existed.

- 2026-09-13: Right-click context menu with Copy/Delete/Paste.

New `components/ContextMenu.tsx` (generic, reusable) and `Canvas`'s own
`onContextMenu` handler: right-clicking an element or connector selects it (same as a left click) and opens a menu
positioned at the cursor; right-
clicking empty canvas leaves the current selection alone. `diagramOps`
gained `copyElement`/`pasteElement`: Copy captures an element's own data
minus its `id` and `Ports` (a pasted copy starts unconnected — its old
Ports referenced Node ids a copy has no claim to); Paste places it at the
right-clicked point (translating a BusBarSection's whole shape to preserve
its length/angle, the same start/end -> anchor convention `placeBusbar`
already uses) and names it like any other new element — `"<type>-<id>"`
(e.g. `"Busbar-5"`) — rather than `"<original name> copy"`, so repeated
pastes don't accumulate "copy" suffixes.

- 2026-09-13: New elements/busbars default to the last-picked voltage class;
  paste snaps to grid even when its anchor wasn't itself on-grid.

`DiagramContext` gained `defaultVoltage`, updated whenever Properties'
Voltage class `<select>` assigns one to an element, and read by
`placeElement`/`placeBusbar` to seed a freshly placed element's own
voltage — placing several elements in a row no longer requires
re-assigning the same voltage to each one. This is session-only UI state,
never persisted with the diagram.

Separately: `pasteElement` now takes an optional `snap` function, applied
to a pasted BusBarSection's translated endpoints (its anchor is then
re-derived as their midpoint, mirroring `updateBusbarPoint`'s own
convention) — without it, a busbar whose original anchor wasn't itself
exactly on-grid (two on-grid endpoints spaced an odd multiple of the grid
apart have a midpoint that isn't itself a grid point) carried that same
off-grid remainder into the pasted copy's endpoints even though the paste
target itself was on-grid, making Paste look like it ignored Snap to grid.
`Canvas` passes its own `snapPoint` in.

- 2026-09-13: Real xsde2svg `data-fill`/`data-state` attributes on switching
  devices, and a configurable, install-wide state->color legend.

A real xsde2svg breaker/switch carries two attributes this editor's
templates didn't: `data-fill="0:red,1:lawngreen,2:yellow"` on its
state-driven fill path (a fixed legend of what the three colors mean) and
`data-state="<value>"` on its state-indicator path (the element's own raw
`State`) — confirmed against a real corpus example. `base.xml`'s templates
for shapes 41/43/42 (Breaker, Breaker withdrawable, Load-break switch) and
71/162 (Disconnector) now reference two new placeholders, `{fillAttr}` and
`{stateAttr}`, that `internal/slddoc.Render` expands from a new
`stateColorSet` built once per render call.

The state->color legend itself is no longer hardcoded — `config.Config`
gained `StateColors` (`state_colors` in `sld-editor.yaml`, seeded with the
same Open/0/red, Close/1/lawngreen, Intermediate/2/yellow triple), threaded
through `storage.Store` into every `slddoc.Render` call. It's global for
the whole install, not per-diagram (unlike voltage classes): an element
only ever records a raw `State` value, never a color, so there's nothing
for a diagram to have "already saved" here to fall back to. `GET
/api/config` now also serves it as `stateColors`, and Properties shows a
State dropdown (Open/Close/Intermediate, built from that same config) for
every switching-device class (Breaker, Disconnector, LoadBreakSwitch,
GroundSwitch) — the first way to set an element's State from the UI at
all.

- 2026-09-13: Multi-select (shift-click), and drag-move shows the real
  symbol instead of an abstract ghost.

`DiagramContext` gained `selectedElementIds` (a `Set<number>`, always a
superset of `selectedElementId`) and `toggleElementSelection` — shift-click
an element to add/remove it from the selection instead of replacing it (Ctrl/Cmd-click stays reserved for
click-to-connect). Dragging any element
already part of a multi-selection moves the whole set together;
right-clicking one preserves the set (so Copy/Delete act on all of it)
unless the click lands outside it. New `diagramOps.copyElements`/
`pasteElements` capture/place a whole selection as a rigid group — point
becomes where the group's own centroid lands, and each entry keeps its
original offset from it (each entry's own target point is snapped
individually for the same reason a single busbar paste needs it: the
centroid of two or more on-grid anchors isn't necessarily itself on-grid).
Properties shows "N elements selected" plus a bulk delete instead of any
per-field editor once the set holds more than one id; everything that only
makes sense for one element (the full field editor, a busbar's point
handles, the connect anchor) keys off `selectedElementId` and ignores the
set once it's grown past one.

Separately, dragging an element (or a multi-selected group) no longer
shows a dashed abstract circle/polyline while moving — `Canvas` now
mutates the real backend-rendered symbol's own `transform` (or a busbar's
`points`) directly in the DOM as the cursor moves, so what's visibly
dragged is the actual placed element, snapping into its real final
position exactly where the debounced re-render will confirm it.

- 2026-09-13: Settings gained a "Show grid" toggle; selection markers thinned
  to 1px.

`EditorSettings`/`config.Config.Editor` gained `showGrid` (`show_grid` in
`sld-editor.yaml`, default `true`), the same diagram-overrides-config
pattern as `snap`/`gridSpacing` — `Canvas`'s alignment-grid overlay now
only renders when it's on. Also: the busbar endpoint handle's red square
and the single-element selection circle both went from a 2-2.5px stroke to
1px, a lighter-weight highlight less likely to be mistaken for diagram
content.

- 2026-09-13: Real per-shape terminal geometry, starting with the Breaker.

A symbol can now declare its own real electrical connection points — a new
optional `<terminals><terminal x="…" y="…"/>…</terminals>` block per
`<symbol>` in a library XML file (local, unrotated coordinates, same
convention as `<template>`). `elements.Symbol` gained `Terminals
[]slddoc.Point`, parsed from that block and included in `/api/elements`'s
response like `Template` already was. The Breaker (shape 41) is the first
shape to define any: `(0,-10)` and `(0,10)`, the outer ends of its two stem
strokes — where a real wire actually meets the symbol.

`diagramOps.connectElements` now takes the elements catalog and, for each
side of a new connection, uses its shape's own terminals (rotated by the
element's `orient`, translated by its `x`/`y`) instead of always its bare
anchor — falling back to that same anchor for every shape without
`Terminals` defined yet, so nothing else changed behavior. When a shape has
more than one terminal, it picks whichever pair (one per element) ends up
closest together, rather than an arbitrary one. `Canvas` also draws a red
1px "X" at every element's own real terminal positions (hidden on whichever
element is mid-drag, since `dragElementsInDom` moves the real symbol
directly in the DOM without touching this state-derived overlay) — a
visible answer to "where can I actually connect to this thing", not just
internal bookkeeping.

Still a simplified stand-in for full port geometry (see
`diagramOps.connectElements`'s own doc comment): a shape's terminal
positions are fixed regardless of which one two particular elements would
most naturally join, and moving or rotating an element afterward doesn't
drag its already-connected wire's endpoint along with it. Disconnector,
Breaker (withdrawable), Load-break switch, Ground switch, and Power
transformer are reasonable next candidates for their own `<terminals>`,
using the same mechanism.

- 2026-09-13: Terminal markers shrunk and now only shown on the current
  selection.

The red "X" at each of a shape's own terminal positions is now a third its
original size and drawn at 0.5px instead of 1px, and — rather than every
element in the diagram all the time — only for whichever element (s) are
currently selected, matching what "am I about to Ctrl/Cmd-click-connect
this thing" actually needs: you always have something selected first, so
this loses no information for that flow while cutting a lot of clutter
from an otherwise-busy diagram.

- 2026-09-13: Reverted per-shape terminal geometry — didn't connect
  correctly, removed at the user's request.

Everything from the two "terminal" entries above is reverted:
`elements.Symbol.Terminals`/`base.xml`'s `<terminals>` block (the Breaker's
own `(0,-10)`/`(0,10)`), `ElementSymbol.terminals`, `diagramOps`'s
`symbolTerminals`/nearest-terminal-pair logic, and `Canvas`'s red "X"
markers are all gone. `connectElements` is back to its original signature
and behavior — anchor-to-anchor, no elements-catalog parameter — matching
what shipped before those two entries. Real per-shape terminal geometry
remains on the "not yet built" list.

- 2026-09-13: Terminals brought back as a visual-only aid; connecting two
  elements is unchanged.

Clarified after the revert above: the actual complaint was the *connect*
behavior (Ctrl/Cmd-click picking a terminal, not always the two elements'
bare anchors), not the terminals themselves. So `elements.Symbol.Terminals`/
`base.xml`'s `<terminals>` (the Breaker's `(0,-10)`/`(0,10)`),
`ElementSymbol.terminals`, and `diagramOps.symbolTerminals` (rotates each
by the element's own `orient`, translates by its `x`/`y`) are all back, and
`Canvas` again draws a small red 0.5px "X" at each one for the current
selection. `connectElements` itself is untouched from the revert above —
still its original signature and behavior, anchor-to-anchor, no
elements-catalog parameter, no per-shape terminal involved in picking a
connection point. Terminals are now purely informational: a visual answer
to "where could a real connection go here", decoupled from what
Ctrl/Cmd-click actually does.

- 2026-09-13: Click-to-route wiring tool (Phase 1) — orthogonal routing,
  click-to-bend, busbar-as-continuous-terminal, double-click to end in
  mid-air.

A plain click on an element's own terminal (or a shape with none, its
bare anchor — busbars excluded, see below) now starts a proper routing
mode instead of the instant anchor-to-anchor Ctrl/Cmd-click-connect (unchanged, still available): the cursor shows a
live orthogonal
rubber-band preview (`Canvas`'s `appendOrthogonalPoint`, auto-picking
H-then-V or V-then-H by whichever axis moves further, no manual toggle
yet) from the last anchored point to the grid-snapped cursor; a further
click anchors a bend and keeps routing; clicking a valid target — another
element's terminal, or (per explicit request) any point along a busbar's
own drawn length, not just its two endpoints (`nearestPointOnPolyline`,
new in `lib/geometry.ts`) — completes it as a real, possibly multi-segment
Connector (new `diagramOps.drawConnectorPath`, `connectElements`'s
counterpart for an explicit path rather than a straight two-point line).
Double-click ends the route "in mid-air" instead, even with nothing
nearby to attach to (new `diagramOps.drawDanglingConnectorPath` — a Node
still anchors that end, just with no Port/element referencing it). Esc
cancels the whole in-progress route.

A green "X" marks a valid completion target while routing; the same X in
blue marks a start/target candidate under the cursor even at rest, so a
pin is discoverable by hovering alone, not just once its element is
selected (`Canvas`'s new `connectTarget` state, tracked on every
mousemove via `findConnectionTarget`). `TERMINAL_HIT_RADIUS` (5 diagram
units) keeps this tight enough that it doesn't swallow the rest of an
element's body — clicking anywhere else on it still selects/drags exactly
as before.

Not yet built (see CLAUDE.md's Project state): re-routing a connector's
segments when either endpoint's element later moves or rotates, a 45°
routing mode, a manual bend-axis toggle, and editing an already-drawn
connector's own geometry (dragging a vertex/segment, adding/removing a
bend point, deleting one segment vs. the whole wire).

- 2026-09-13: Fixed — a wire drawn with the new routing tool rendered with no
  color at all once completed.

`diagramOps.drawConnectorPath`/`drawDanglingConnectorPath` never set the
new Connector's own `voltage`, so it stayed unset — `Render` falls back to
a bare, uncolored stroke for that case, same as any other connector
without one. Both now take an optional `voltage` param, and `Canvas`
passes `defaultVoltage` (the same last-picked-voltage-class value
`placeElement`/`placeBusbar` already seed a new element/busbar from) —
matching the fact that the in-progress preview line was never actually
showing a voltage color to begin with (it's a fixed UI highlight color,
unrelated to any voltage), so this is what makes a drawn wire keep a
color after finishing at all, not just an appearance carried over from
the preview.

- 2026-09-13: "Piece A" — editing an already-drawn connector's own geometry (vertex/midpoint handles, add/remove a bend
  point).

Selecting a connector now shows a filled square handle at each of its
interior bend points and a smaller semi-transparent circle at each
segment's own midpoint, on top of the existing highlight. New
`diagramOps` functions:

- `moveConnectorVertex` drags an interior vertex while keeping both
  segments meeting there orthogonal — a "projection-lock" rule (each
  movable neighbor slides along whichever single axis keeps its own
  segment parallel to what it always was; a neighbor that's a fixed
  endpoint instead gets a new Z/U-shaped bend inserted next to it, since
  it can't move itself) — the standard local-adjustment-with-collapse
  approach real schematic/PCB routers use, confirmed against a detailed
  reference the user provided rather than guessed at.
- `insertConnectorVertex` adds a raw new point between two existing ones —
  double-clicking a connector's line adds a bend directly there (projected
  onto the exact segment clicked); dragging a midpoint handle does the
  same then immediately runs the new point through `moveConnectorVertex`,
  so a live drag reshapes it in place rather than just planting a static
  point.
- `removeConnectorVertex` deletes one selected interior vertex outright,
  connecting its former neighbors directly (matching the user's own spec:
  "removes only that angle, connecting the adjacent points directly" — if
  the two neighbors don't happen to already share an axis, the resulting
  direct join is a diagonal segment, which is the intended behavior for
  this specific removal method, not a bug).
- `simplifyOrthogonalPath` collapses a "straight-through" point (its two
  neighbors already share its X or Y, so it contributes no real bend) or
  an exact duplicate — run after every move/removal to clean up whatever
  they leave behind.

A connector's own two true endpoints are never touched by any of this —
they're what its Nodes/Ports actually point at (re-routing them when their
element moves is the deferred "Piece C"). Clicking a vertex without
dragging selects just that one bend point (`Canvas`'s new `selectedVertex`
state) so Delete/Backspace removes it specifically instead of the whole
wire; Escape (or clicking anywhere else) deselects it the same way the
rest of the selection model already works.

Also fixed along the way: `internal/slddoc.Render`'s type-comment for an
ObjectLink connector read `<!-- Object link -->` with no code, unlike an
element's own `<!-- Breaker:41 -->` convention — it's now `<!-- Buswork:21
-->`, matching both the requested name and the existing name:code pattern (`connectorTypeCode`'s "21" was already
computed for the `data-type`
attribute but never passed into the comment). And: `Canvas`'s
`appendOrthogonalPoint` now treats a delta under `ALIGNMENT_EPSILON` (1
diagram unit) as exactly zero — a route completed onto a busbar lands via
floating-point projection (`nearestPointOnPolyline`), which essentially
never produces a clean whole number, so without this almost every
busbar-attached wire grew an invisible sub-unit "spur" segment at its very
end (confirmed and cleaned up in the user's own `test 7.xml` — six
connectors each had exactly this artifact, both in their own `points` and
in the fractional coordinate baked into the busbar Node they attached to).

- 2026-09-13: "Piece B" — per-segment wire deletion, and a one-click cleanup
  for dangling connectors.

Right-clicking a connector's line now offers two distinct deletions
instead of one: "Delete segment" removes just the segment under the
cursor (new `diagramOps.deleteConnectorSegment` — the side before the cut
keeps the connector's original `from` end and gets a fresh, unreferenced
Node at the cut; the side after mirrors this with the original `to` end;
either side is dropped outright if the cut leaves it a single point, e.g.
deleting the first/last segment, or both segments of a straight two-point
wire, which is equivalent to just deleting the whole thing), while "Delete
wire" is the existing whole-connector removal, now labeled to disambiguate
it from the new option.

A connector left with an end nothing's actually attached to — either from
"Delete segment" or from the routing tool's own double-click-to-end-in-
mid-air — is no longer just invisible bookkeeping: `Canvas` now draws a
thin dashed red outline along its whole length and a small filled red
circle right at each dangling end (new `diagramOps.usedNodeIds`/
`danglingConnectorEnds`, computed once per render — a Node counts as
attached the same way `removeElement`'s own orphan check already does, by
whether some element's Port references it), and clicking that circle
removes the whole connector in one step — a direct answer to "I have a
stray half-wire, how do I get rid of it" without needing to first select
it precisely enough to trigger Delete/Backspace.

Deferred (see CLAUDE.md's Project state): re-routing when an element
moves, a 45°/manual-bend-axis mode.

- 2026-09-13: "Piece C" — a connector re-routes to follow whichever
  element (s) it's attached to when they're dragged, endpoint-follows-only (the simplest useful version, approved over
  full accordion re-layout).

New `diagramOps.moveElements(diagram, ids, dx, dy)` replaces the plain
per-id `moveElement` reduce Canvas's own element-drag mouseup handler used
to call. Beyond translating the moved element (s) themselves exactly as
before, it now also re-routes every connector with a Port on one of them:
if *both* its ends belong to elements moving together in the same drag (e.g. two elements in a multi-selection joined by
a wire), the whole
connector translates as a rigid whole — every point keeps the same
relative position, so nothing about its shape needs to change; if only
one end is attached to a moving element, just that end is dragged to its
new position and the segment touching it is kept orthogonal the same way
an interior vertex drag already is (Piece A's `moveConnectorVertex`): an
ordinary interior neighbor slides along whichever axis preserves that
segment's own orientation, while a neighbor that's actually the
connector's other (unmoving) true endpoint — a plain two-point wire, most
commonly — instead gets a new bend inserted next to it, leaving that
still-attached end's own approach direction undisturbed. A connector
dangling at its far end (from ending a route in mid-air, or a Piece B
segment cut) follows this same rule with no special-casing: its dangling
node was never a Port's node, so it's simply never in the moving set,
exactly like a real unmoving attachment.

Applies to a plain whole-element drag only — a BusBarSection's own single-
endpoint drag handle (`updateBusbarPoint`) isn't rerouted; there's no
single (dx, dy) for the rest of that shape to hand a reroute the way a
whole-element move can, and reworking that is out of scope for now.

Verified live: a bent multi-segment wire between two breakers correctly
kept its middle unchanged and only re-angled the segment touching whichever
breaker moved; dragging both breakers together as a multi-selection
translated the whole wire rigidly with no new bends; a plain straight
two-point wire correctly grew a new bend at the still-fixed end when its
other end's breaker was dragged diagonally.

- 2026-09-13: Fixed a wire connecting a breaker to a busbar sometimes
  rendering black instead of the voltage color both were already carrying (reported directly: a breaker-to-busbar jumper
  drawn with the routing tool
  showed "Voltage class — none —" in Properties even though both endpoints
  already had one), and renamed the connector kind the routing tool and
  Ctrl/Cmd-click-connect both produce from `ObjectLink` to `BusWork`.

The voltage bug: `drawConnectorPath`/`drawDanglingConnectorPath` colored a
newly finished wire from `defaultVoltage` alone — a purely session-level
"last voltage class picked in Properties" value (see `DiagramContext`) —
never from what the wire was actually connecting. A wire drawn before
touching Properties this session (or right after reopening a diagram, when
nothing's been picked yet) came out with no voltage at all, even joining
two elements that already plainly shared one. Both functions (and
`connectElements`, which never set a connector's voltage to begin with)
now take it from whichever of the wire's own `from`/`to` elements already
has one, falling back to `defaultVoltage` only when neither end does.

The rename: `kind="ObjectLink"` was the one thing left still saying
"Object link" rather than "Buswork" — the SVG type-comment (`<!--
Buswork:21 -->`) was already fixed to read that way earlier, but the
underlying stored value the frontend/backend/XML file itself all still
used was untouched. `ConnectorKind`'s `KindObjectLink = "ObjectLink"` is
now `KindBusWork = "BusWork"` (`backend/internal/slddoc/model.go`, mirrored
in `frontend/src/types/index.ts`), and every place that creates one (`drawConnectorPath`, `drawDanglingConnectorPath`,
`connectElements`) was
updated to match. This changes what's actually persisted in a saved
diagram's XML, so `slddoc.Load` now transparently rewrites any connector
still carrying the old `"ObjectLink"` value to `"BusWork"` the moment it's
read from disk — every diagram already saved with the old value keeps
loading and rendering correctly, and simply picks up the new value for
real the next time it's saved.

- 2026-09-16: Grid dots instead of grid lines, and the click-to-route tool
  can now tap a new wire straight into an already-drawn connector's own
  line, not just onto a real BusBarSection.

The grid overlay (`Canvas`'s `<pattern id="grid">`) now tiles a single
0.25px-radius dot at each grid intersection instead of the previous
crosshatched lines — a subtler alignment guide.

Previously, finishing a route (`Canvas.findConnectionTarget`) only
recognized another element's own terminal or any point along a real
BusBarSection as a valid endpoint; an ordinary drawn connector (e.g. a
buswork jumper already running to the bus) had no way to accept a new
wire joining it partway along its length. `findConnectionTarget` now also
searches every connector's own points polyline (`nearestSegmentOnPolyline`)
when `includeBusbars` is set, reported as a new `ConnectTarget` variant (`kind: 'connector'`, carrying the target
connector's id and the segment
index the tap point falls on) alongside the existing `'element'` variant.
Completing a route onto one now calls a new
`diagramOps.drawConnectorPathToConnector`: it splits the target connector
into up to two new ones at the tap point (mirroring
`deleteConnectorSegment`'s own split, just inserting a junction instead of
cutting one out) and gives all three connectors — both new halves and the
freshly drawn tap wire — a shared Node there, so it's a real electrical
junction rather than a merely-visual touch. `usedNodeIds` was updated to
match: a Node referenced by two-or-more connector ends now counts as
"attached" even with no element Port on it at all, so a tap's own junction
node doesn't spuriously get flagged with the dangling-end marker.

Verified via a backend `/api/render` smoke test (browser automation
wasn't available in this environment): a hand-built diagram with the
exact three-connectors-sharing-one-node shape this produces rendered
cleanly with no warning, all three segments meeting at the junction point
in the shared voltage color.

- 2026-09-16: The click-to-route tool can now also *start* a route from a
  point along a busbar or an already-drawn connector, not just finish one
  there — closing the other half of the tap-into-buswork feature above (reported directly: a route could tap into an
  existing wire to finish,
  but couldn't be drawn starting from the bus/wire itself).

A plain click on a busbar or connector still means select/drag or
select/reshape, same as always — a busbar/connector has no discrete pin
of its own, so treating every click along its length as a route start
would swallow the ordinary interaction entirely. Holding Ctrl/Cmd is what
disambiguates "start a route from this exact point" (`Canvas.
handleMouseDown`'s `startTarget` check now passes `e.ctrlKey || e.metaKey`
as `findConnectionTarget`'s `includeBusbars` flag, instead of always
`false`); the live hover indicator (`connectTarget`) follows the same
rule outside of an active route, so holding Ctrl/Cmd previews a valid
start point before you click.

`Routing` (`Canvas`) now stores its start as a full anchor (`from:
ConnectTarget`, the same element-or-connector-tap union the finish target
already used) instead of a bare element id, and `diagramOps` grew the two
missing route-creator combinations to match: `drawConnectorPathFromConnector`
(a connector-tap start, element finish — the mirror of the already-existing
`drawConnectorPathToConnector`) and `drawConnectorBetweenConnectors` (both
ends are taps into two different — guarded against the same one —
connectors). Both are built on a new shared private helper,
`spliceConnectorAt`, pulled out of `drawConnectorPathToConnector`'s own
splitting logic so all three (plus the existing one, now rewritten against
it) share one implementation of "cut a connector at a point and give the
new junction Node to whoever needs it." A route that starts on a tap and
still ends in mid-air (double-click) gets its own
`drawDanglingConnectorPathFromConnector`, the connector-start counterpart
of `drawDanglingConnectorPath`.

One behavior change: Ctrl/Cmd-clicking a busbar while something else is
selected previously ran the older instant `connectElements` (anchor-to-
anchor); it now starts a route from that exact clicked point instead,
which takes priority since the check runs first. `connectElements` itself
is unchanged and still reachable for two ordinary elements.

Verified via two backend `/api/render` smoke tests (browser automation
still unavailable in this environment): one hand-built diagram matching
`drawConnectorPathFromConnector`'s output (an element tied into a tap on
an existing run), and one matching `drawConnectorBetweenConnectors`'s —
two independent buswork runs joined by a new wire tapping into both, no
elements involved at either end at all. Both rendered cleanly with every
segment meeting exactly at its shared junction node.

- 2026-09-16: A route's tap point onto a busbar or an existing connector is
  now grid-aligned when snapping is on, at both its start and its finish (reported directly: the very first point of a
  route tapped from the bus
  wasn't landing on the grid).

Previously `Canvas.findConnectionTarget`'s busbar/connector branches used
the cursor's raw projection onto the line (`nearestPointOnPolyline`/
`nearestSegmentOnPolyline`) unchanged — essentially never a whole number —
for both the finish-side tap (already the case before today) and the
new start-side tap (added earlier today). New `geometry.snapPointOnSegment`
snaps that projected point to the grid along whichever axis the tapped
segment runs freely on (a horizontal segment snaps x and keeps y fixed at
the segment's own y-coordinate; vertical is the reverse), re-clamping to
the segment afterward so the point can't be snapped past whichever
endpoint it was nearest to. A diagonal segment can't be grid-aligned while
staying exactly on the line in general, so it's left as the raw
projection — matching how the rest of the app already only grid-snaps
orthogonal geometry. An element's own terminal is unaffected either way —
it has to land exactly on the real pin, not wherever the nearest grid
line happens to be.

- 2026-09-16: Removed a duplicate "Disconnector" palette entry, and gave the
  remaining one real `<terminals>` matching the Breaker's own convention (reported directly: two identical-looking
  "Disconnector" buttons in the
  Elements palette, and separately, a Disconnector's terminal not lining up
  with its actual drawn pins).

`backend/assets/elements/base.xml` had two shapes — `71` and `162` —
both `class="Disconnector"`, both `name="Disconnector"`, both rendering
byte-for-byte the same template; this was inherited as-is from
`sld-svg/symbols.xml` (its own comment reads "71 / 162: Disconnector"),
which the palette showed as two indistinguishable buttons. Shape `71` is
now removed from `base.xml` at the user's direction (keeping only `162`)
— its `shapeName` entry in `internal/slddoc/render.go` (used for the
render-time type-comment/legend, not the palette) is deliberately left in
place, so a diagram that already has an element on shape `71` — from
before this change, or loaded from an external source — still renders
with the right label.

Shape `162`'s own template draws its stems ending at exactly `(0,-10)`/
`(0,10)` in local coordinates — the same two points the Breaker (shape
`41`) already declares as its own `<terminals>` — but had no `<terminals>`
block of its own, so it fell back to a single terminal at its bare anchor (its own center) rather than its two real
drawn pins. It now declares the
same `<terminals>` pair the Breaker does, so routing/connecting to a
Disconnector snaps to its actual pins instead of its center.

Verified by loading `base.xml` directly in a scratch Go test (not
`/api/elements` — the user's own already-running dev server has the old
library cached in memory from before this change, and re-loading it
myself would have collided with their listening port): shape `71` is gone,
and shape `162` now parses `Terminals: [{0 -10} {0 10}]`, matching shape
`41`'s own. The user needs to restart their backend dev server to pick
this up, same as the earlier Disconnector-duplicate fix.

- 2026-09-16: Fixed `slddoc: symbol library missing shape(s): 71`, hit after
  the shape-71 removal above — an already-saved diagram (`diagrams/test
7.xml`, element id 61) still had a Disconnector on shape `71`, and once
  `base.xml` no longer carried that shape, every render of that diagram (the debounced `POST /api/render` the live
  canvas
  depends on) failed with
  this error.

`slddoc.Load` already had exactly this kind of fixup for a renamed stored
value — `kindObjectLinkLegacy`, rewriting a Connector's old `"ObjectLink"`
Kind to `"BusWork"` on the way in. Added the same pattern for the shape
removal: two new constants, `shapeDisconnector = "162"` and
`shapeDisconnectorLegacy = "71"` (`internal/slddoc/model.go`), and `Load`
now rewrites any Element still carrying the legacy shape to the current
one, transparently, the moment a diagram is read from disk — an
already-saved diagram keeps loading and rendering correctly, and picks up
the new shape for real the next time it's saved (also matching the
`ObjectLink` precedent exactly). This only fires on `Load` (i.e.
`storage.Load`, opening a saved diagram) — the live canvas's own
`POST /api/render` binds JSON straight into a `slddoc.Diagram` and never
goes through `Load`, so a diagram already open in the browser with a
stale shape `71` still needs reopening (or the backend restarting and the
diagram being reopened) to pick this up, not just a backend restart alone.

Verified against the real file: loading `diagrams/test 7.xml` in a
scratch Go test now reports element 61 as `shape="162"` instead of `"71"`.

- 2026-09-16: Removed the "dangling connector end" indicator entirely (reported directly: double-clicking to end a route
  in mid-air produced a
  jarring red dashed outline down the whole wire plus a big red dot at the
  end, and clicking that dot to "clean it up" felt like it deleted more
  than intended). Leaving a wire's end unconnected — to finish routing it
  later, or simply on purpose — turned out to be a normal, intentional
  thing to do in this editor's actual use, not something that needed a
  warning treatment at all.

Removed `Canvas`'s whole dangling-marker render block (the dashed
`<polyline>` plus the red-dot `onMouseDown` that called
`removeConnector`) and the `usedNodes` computation feeding it, along with
the two `diagramOps` functions that only existed to support it,
`usedNodeIds` and `danglingConnectorEnds`. An unconnected connector end
now looks exactly like any other — no outline, no dot — and is deleted
the same ordinary way as always: select it and press Delete/Backspace, or
right-click it for "Delete wire". Every connector-tap function added
earlier today (`drawConnectorPathToConnector` and friends) is unaffected
— the shared junction Node they give a tap is still correct data, just no
longer double-duty as this now-removed indicator's own "is this attached"
check.

- 2026-09-16: A diagram now has its own persisted default voltage level,
  used to seed newly placed elements/wires instead of leaving them
  unassigned ("— none —"), and File > New is now a proper dialog asking for
  size and this default voltage up front, instead of just a name.

`slddoc.EditorSettings` (`backend/internal/slddoc/model.go`) gained a
`DefaultVoltage int` field (XML `defaultVoltage` attribute, JSON
`defaultVoltage`) — a `VoltageClass.ID` reference, round-tripped exactly
like `Diagram.LastID` (never assigned or interpreted by the backend
itself). Mirrored on the frontend's own `EditorSettings` type.

New `frontend/src/components/NewDiagramDialog.tsx` — a centered modal (File panel's "New" button now opens it instead of
a bare name field)
collecting name, width, height, and a default voltage picked from the
server's voltage-color presets (`config.voltageColors`, the same list
Settings' "Voltage classes" section already offers). `DiagramProvider`'s
`newDiagram` (`state/DiagramContext.tsx`) grew an optional
`defaultVoltageName` param: when given, it turns the chosen preset into
the new diagram's first `VoltageClass` and its own `editor.defaultVoltage`
— then, since the user asked for this to be "written while creating"
rather than left dirty for a later Save, immediately does a second save
call so the very first `.xml` written to disk already has it, not just an
in-memory value waiting on the next explicit Save.

The default voltage is also editable after creation — Settings gained its
own "Default voltage" `<select>` (reusing `diagramOps.voltageClassOptions`/
`resolveVoltageSelection`, the exact same preset-or-existing-class pattern
Properties' own voltage select already uses), right above the existing
"Voltage classes" section.

To actually apply it to newly placed elements: `DiagramContext`'s
`defaultVoltage` (the *session*-only "last voltage class picked" value
`placeElement`/`placeBusbar`/`drawConnectorPath`/etc. already read from)
is now seeded from the diagram's own persisted `editor.defaultVoltage`
whenever a diagram is opened or created (`openDiagram`/`newDiagram`), so
a fresh diagram's very first placed element already gets a real voltage
instead of needing a trip to Properties/Settings first — while the
session value it's seeding remains the one source of truth for what a
placement actually uses, so a mid-session pick in Properties/Settings
still overrides it exactly as before.

Verified: a Go round-trip test (JSON → `Diagram` → XML `Save` → XML
`Load`) confirms `defaultVoltage="1"` survives the full path unchanged.

- 2026-09-16: Added a "Show nodes" toggle to Settings (a small red X, 0.25
  stroke width, at every `Diagram.Node`'s own position, regardless of
  selection) — a debug overlay showing the diagram's real electrical graph (wherever a connector end or an element's
  Port
  actually lands) rather
  than just a symbol's own drawn geometry or declared Terminals.

`slddoc.EditorSettings` gained `ShowNodes bool` (XML/JSON `showNodes`,
persisted per diagram, defaulting to off — no server-level default the
way grid spacing/snap/etc. have, since this is a debug aid rather than an
installation preference). While in that struct: also added `ShowGrid
bool`, fixing a pre-existing bug spotted while adding `DefaultVoltage`
earlier today — the Settings panel's "Show grid" checkbox has always
written to `diagram.editor.showGrid`, but the Go struct had no matching
field, so a diagram's own explicit "Show grid" choice was silently
dropped on every save/reload (falling back to the server's config
default instead). Both are now real, round-tripped fields.

`Canvas` renders the new overlay unconditionally over every node when the
setting's on (`diagram.nodes.map(...)`, the same red-X path shape the
selected-terminal marks already use, just a thinner 0.25 stroke instead
of 0.5, and with no selection/ghost-drag exclusion — a node's own
position doesn't change mid-drag the way a symbol's drawn terminal would,
so there's nothing here that could visibly lag behind a live drag the way
the selected-terminal marks' own doc comment explains for themselves).

Also, per a follow-up request mid-session: the grid-dot radius from
earlier today's "dots instead of lines" change went from 0.25 to 0.5.

Verified: a Go round-trip test confirms `showNodes="true"` survives
JSON → XML `Save` → XML `Load` unchanged, the same way `defaultVoltage`
was verified earlier.

- 2026-09-16: Added a Russian UI locale, picked at build time (no runtime
  language switcher) — the same architecture a sibling project already uses
  for this, adapted to this app's existing `i18n/en.ts`+`i18n/index.ts`
  setup.

New `frontend/src/i18n/ru.ts`: a full Russian translation, typed
`Record<keyof Dictionary, string>` against `en.ts`'s own `Dictionary`
type (not `Dictionary` itself — `en.ts`'s dictionary is `as const`, so its
values are literal English strings a translation obviously can't reuse;
only the key set needs to match) — every key `en.ts` currently has is
translated, and a future key added there and left untranslated here is
now a compile error (verified directly: temporarily deleting one
translation from `ru.ts` and running `tsc --noEmit` fails with "Property
... is missing", confirmed, then restored).

New `frontend/scripts/generate-active-locale.mjs <locale>`: writes
`src/i18n/active.ts` to re-export the requested locale's `dictionary`
(always alongside `Dictionary`'s type from `en.ts`, the canonical
source, regardless of which locale). `i18n/index.ts` now imports from
`./active` instead of `./en` directly, so `TranslationKey` and the
runtime `t()` lookup both follow whichever locale was last generated —
the app never imports a specific locale file itself, so an unselected
locale's strings never even reach the bundle (confirmed: a `build:ru`
bundle greps for a Russian string but not the English one, and vice versa
for `build:en`).

`package.json` gained `dev:en`/`dev:ru` and `build:en`/`build:ru`
alongside the existing bare `dev`/`build` (which stay English-only,
unchanged in behavior/output path — `dist/`): each variant runs the
generator for its own locale first. `build:en`/`build:ru` additionally
write to their own `dist-en`/`dist-ru` output directories (`vite build
--outDir`) rather than the shared `dist/`, so building both locales back
to back for a dual-locale deployment doesn't have one overwrite the
other — this detail, and the exact script names, came from a README.md
edit the user made directly while this was in progress, which I
reconciled the implementation against rather than my own initial (simpler,
single-`dist/`) version.

`active.ts` is committed with English as its checked-in default (the
state left by the last `npm run build`), so the repo type-checks/builds
even before anyone runs a locale-specific script first; both `dist-en/`
and `dist-ru/` were added to `.gitignore` alongside the existing
`frontend/dist/`.

- 2026-09-16: Added real support for `KindOverheadLine` ("Overhead line"),
  a `ConnectorKind` the model already declared but never fully wired up —
  prompted by the user supplying a real xsde2svg snippet (`<!-- Overhead line:22 --><g id="302" data-type="22" data-name="Line2"
data-voltage="#962896"><polyline .../></g>`) and clarifying it should
  draw like buswork, but only accept a connection at its own begin/end.

Backend (`internal/slddoc`): `connectorTypeCode` gained `KindOverheadLine:
"22"` (confirmed against both the user's snippet and a real corpus file,
`sld-viewer/assets/sld/IEEE9bus.svg`'s own xsde2svg-catalog-code
documentation — previously only `KindBusWork` had a code at all). New
`writeOverheadLine` renders this kind with a `<g id data-type data-name
data-voltage>` wrapper around its polyline — unlike every other connector
kind (and a busbar), which stays a single flat `<polyline>`, no `<g>` —
at a fixed 1.5 stroke width (`overheadLineStrokeWidth`), matching the real
convention exactly (verified: rendering the user's own example
reproduces their snippet byte-for-byte). `Connector` gained an optional
`Name` field (mirroring `Element.Name`) since the real format's
`data-name="Line2"` needed somewhere to come from — every other connector
kind still renders with no `data-name` at all.
`TestRender_AnnotatesTypeGroups` updated for the type-comment format
change this implies (`<!-- Overhead line -->` → `<!-- Overhead line:22
-->`, now that a code exists to append).

Frontend: a connector's Kind is now an actual editable `<select>` in
Properties (BusWork/Overhead line/Cable line/Busbar wire, plus a new
Name field above it) instead of read-only text — draw it with the
routing tool as usual (still creates `BusWork` by default; there's no
separate "draw an overhead line" tool/mode), then switch its kind
afterward.

The "begin/end only" restriction: `Canvas.findConnectionTarget` now
special-cases `'OverheadLine'` connectors — instead of
`nearestSegmentOnPolyline`'s "anywhere along the line" search every other
connector kind gets, it only offers the connector's own two true
endpoints, within the same tight `TERMINAL_HIT_RADIUS` an element's own
terminal uses. This applies uniformly to both ends of a route (starting *or* finishing on an overhead line), since both
funnel through the same
function. Landing exactly on an endpoint this way is also, correctly, not
really a "tap" at all: `diagramOps.spliceConnectorAt` gained a
short-circuit — tapPoint landing exactly on a connector's own from/to
Node position now reuses that already-existing Node directly (and leaves
the connector itself untouched) instead of spawning a redundant junction
Node plus a zero-length duplicate connector, which is what the general
mid-span-tap path would otherwise have produced for this exact-endpoint
case. This is a correctness improvement for *any* connector kind, not
overhead-line-specific — it just happens to be the only path an overhead
line's own restricted target-set can ever reach.

Verified: a Go test builds a breaker tapped onto an overhead line's own
begin point (node id reused directly, no extra node/connector) and
confirms the rendered SVG — both wires meet exactly at the shared
coordinate, the overhead line as its own `<g>`-wrapped block, the tap as
an ordinary flat `Buswork:21` polyline.

- 2026-09-16: Replaced the just-added Properties Kind dropdown with an
  up-front palette choice instead (reported directly: a connector's type
  shouldn't be changeable after the fact, same as an element's own
  shape/class can't be — it should be picked before drawing, like an
  equipment symbol, from its own icon in the palette).

Removed: Properties' connector Kind `<select>` and the now-dead
`properties.kind`/`connectorKind.*` (Properties-only) i18n keys and
`CONNECTOR_KIND_LABELS` map added earlier today.

Added instead: a "Wires" section at the top of the Elements palette with
three entries — Overhead line, Cable line, Busbar wire (`BusWork` itself
needs no button, since it's already the routing tool's own default with
nothing armed) — each with its own small icon (new
`lib/wireKindIcon.ts`), styled to hint at how each kind differs: Overhead
line's icon has tower-like tick marks at both ends (matching its real
heavier `<g>`-wrapped render), Cable line's is dashed (the conventional
SLD symbol for an underground cable), Busbar wire's is a thicker line
with a small dot at each end.

New `armedWireKind` state (`DiagramContext`, mutually exclusive with
`armedSymbol`/selection, exactly like arming an equipment symbol —
clicking a palette wire-kind button, selecting anything, or Esc all
clear it) — a *single-shot* arm: the routing tool's next completed route
uses it, then `Canvas` clears it back to `null` itself once that route
finishes (on-target completion or double-click-to-end-in-mid-air alike),
so arming applies to exactly one wire, not every subsequent one.

Every `diagramOps` route-creator (`drawConnectorPath`,
`drawConnectorPathToConnector`, `drawConnectorPathFromConnector`,
`drawConnectorBetweenConnectors`, `drawDanglingConnectorPath`,
`drawDanglingConnectorPathFromConnector`) grew a trailing `kind:
ConnectorKind = 'BusWork'` parameter — appended after the existing
`defaultVoltage` param specifically so no existing call site needed
updating, only `Canvas`'s own six call sites, which now pass `armedWireKind
?? 'BusWork'`. `connectElements` (the older, separate instant
Ctrl/Cmd-click-connect) is deliberately untouched and still always
produces `BusWork`, unaffected by any armed wire kind — it was never part
of the routing tool this applies to.

- 2026-09-16: Fixed "impossible to draw new wires — canvas is moving",
  introduced by the wire-kind-arming feature just above. `TransformWrapper`'s
  own `disabled` prop (which locks `react-zoom-pan-pinch`'s pan/zoom while
  `armedSymbol`/`routing`/etc. are active, so a click-to-place or an
  in-progress route doesn't fight the canvas panning under it) never got
  `armedWireKind` added alongside `armedSymbol` — so with a wire kind armed
  but the route not yet started (the moment between clicking a palette
  Wires button and clicking a terminal to begin), panning stayed active,
  and any incidental mouse movement during that first click got grabbed as
  a pan instead of registering as the route's start. Added `armedWireKind`
  to that condition, matching `armedSymbol`.

- 2026-09-16: The user reported "the same bug" after the fix above, so
  this time verified directly in a real browser (Claude in Chrome, against
  the actual running dev servers) instead of reasoning about it — and it
  wasn't panning at all. `armedWireKind` was correctly locking pan/zoom the
  whole time; the real problem was that arming a wire kind was far too
  fragile to use in the first place.

Starting a route is a tight-radius hit on a terminal specifically (`findConnectionTarget`, `TERMINAL_HIT_RADIUS`), much
smaller than an
element's own wider click target — so a click meant to start a route very
commonly lands a few pixels off the terminal and instead selects the
whole element, exactly as a plain click would. `selectElement`/
`selectConnector`/`toggleElementSelection` all cleared `armedWireKind` as
a side effect of that selection (mirroring how they already clear
`armedSymbol`) — so *every* near-miss silently cancelled the armed wire
kind, forcing a trip back to the palette to re-arm before trying again.
Reproduced directly: with "Overhead line" armed, a click 6 screenshot
pixels off the breaker's own terminal selected the breaker (Properties
opened on it) and un-highlighted the Overhead line button.

Fix: `selectElement`/`selectConnector`/`toggleElementSelection` no longer
touch `armedWireKind` at all — it now only ever clears via `armSymbol`
(genuine mutual exclusion between the two "arm" mechanisms), `armWireKind`
itself, `Canvas`'s own Esc handler, or a route actually completing. A
near-miss now just selects the element under the cursor, same as always,
while leaving the armed kind intact to simply try again.

Verified the full corrected flow live: armed "Overhead line", a
deliberate near-miss click selected the breaker without losing the arm,
then a precise click on the same terminal started a route (dashed preview
tracked the cursor, canvas didn't move), and double-click-to-end-in-mid-
air produced a real `<g data-type="22">` element in the rendered SVG at
stroke-width 1.5 — confirming the whole path end-to-end, not just the
one symptom originally reported.

- 2026-09-16: A batch of smaller requests, all implemented and verified in
  the same session:

**The routing tool can now start in mid-air too**, not just end there —
double-clicking empty canvas (not already routing, and not on an existing
connector's own line, which still means "add a bend point" as before)
starts a brand new route from a bare point with nothing attached, the
same way double-click-to-end already works. `RouteStart` (`Canvas.tsx`)
adds a third `'point'` kind alongside `ConnectTarget`'s existing
`'element'`/`'connector'`; three new `diagramOps` creators —
`drawConnectorPathFromPoint`, `drawConnectorPathFromPointToConnector`,
`drawDanglingConnectorPathFromPoint` — cover every combination this
implies. `react-zoom-pan-pinch`'s own default double-click-to-zoom is now
explicitly disabled (`doubleClick={{disabled: true}}`), since empty-canvas
double-click has real meaning now and the two would otherwise fight.
Verified live: double-click, drag, double-click again produced a
two-segment wire with both ends genuinely unattached (no element, no
Port) — exactly what a hand-built "just a wire" diagram like
`overhead-line-only` already looked like, now reachable from the UI
itself.

**Deleting a connector now prunes its own now-orphaned nodes.**
`removeConnector` previously only filtered the connector itself, leaving
any endpoint Node nothing else referenced (no element Port, no other
connector's from/to) to accumulate as dead `<node>` cruft in the saved
XML forever. It now prunes exactly those — never a node still shared by
another connector or an element, which is a normal, intentional dangling
end, not orphaned. `deleteConnectorSegment` deliberately keeps using a
plain filter instead of the updated `removeConnector`, since it reuses
the same connector's own from/to for whichever side keeps the original
endpoint — pruning first would leave that side pointing at a node that no
longer exists. Verified live: drew a mid-air-to-mid-air wire, saved (`<nodes>` had both), deleted it, saved again
(`<nodes/>` empty).

**The browser tab title now follows the open diagram** — `${name}${dirty
? ' *' : ''} — SLD Editor`, the same "*" convention FilePanel's own Save
button already uses, via a `document.title` effect in `DiagramProvider`
keyed on `diagramName`/`dirty`. Verified live (tab title updated on
create and again once a wire was drawn, dirtying it).

**Breaker/Disconnector now default to Close (state 1)** when placed,
instead of starting unset — `placeElement`'s own `DEFAULT_CLOSED_CLASSES`
set, checked against the element's Class (covers both the fixed and
withdrawable shape of either, since they share a Class). LoadBreakSwitch/
GroundSwitch — Properties' other two switching-device classes with a
State dropdown — deliberately keep starting unset; only breakers/
disconnectors were asked for. Verified live: a freshly placed breaker
rendered lawngreen (Close) immediately, no separate trip to Properties.

**Cable line gained its own xsde2svg code, 23** (`connectorTypeCode`),
alongside Overhead line's 22 and Buswork's 21. `writeOverheadLine` was
generalized to `writeNamedLine` and now also handles `KindCableLine` —
the same `<g id data-type data-name data-voltage>` wrapper Overhead line
already got, rather than the flat, name-less polyline every other
connector kind still renders as. `TestRender_AnnotatesTypeGroups` updated
for the resulting type-comment change (`<!-- Cable line -->` → `<!-- Cable
line:23 -->`).

**A newly drawn Overhead line/Cable line connector now gets an
auto-generated Name** ("Overhead line-12"), the same "`<kind label>-<id>`"
convention `placeElement` already uses for equipment ("Breaker-3") — this
is what actually makes `writeNamedLine`'s own `data-name` attribute
non-empty by default, matching a real xsde2svg-exported line's own
data-name (e.g. the `sld-viewer` corpus's "Line2"). New
`defaultConnectorName`/`NAMED_CONNECTOR_KIND_LABEL` in `diagramOps.ts`,
threaded through all 8 `kind`-parameterized route-creator functions (every
one except `connectElements`, which is always `BusWork` and never took a
`kind` param). BusWork/BusbarWire connectors stay unnamed, same as
before. Verified live: a Cable line drawn from a breaker's terminal to
mid-air came back from Properties as "Cable line-7"; a matching Go-level
render of that same connector reproduced `data-name="Cable line-7"`
byte-for-byte (the live session's own backend process hadn't been
restarted yet to pick up the Go-side changes, so this was confirmed via a
direct render call rather than the live SVG, which was still on the old
binary).

**"Busbar wire" removed from the Wires palette** — it had no rendering (or other) distinction from an ordinary `BusWork`
wire to justify its own
button, unlike Overhead line/Cable line, which now have real
xsde2svg-catalog identity (kind, data-type code, auto-name). Removed from
`wireKindIcon.ts`'s `WIRE_KIND_ICONS`/`WIRE_KINDS` and
`ElementsPanel.tsx`'s `WIRE_KIND_LABELS`, plus the now-dead
`connectorKind.BusbarWire` i18n key. `ConnectorKind.BusbarWire` itself is
untouched in the model (`types/index.ts`) — an existing diagram already
using it still loads/renders/saves correctly, it's just no longer
offered as a fresh choice. Verified live: the Wires section now shows
only two buttons.

**"Show nodes" now defaults to on** — `Canvas`/`SettingsPanel`'s own
fallback changed from `?? false` to `?? true` wherever
`diagram.editor?.showNodes` is read. Verified live: a freshly placed
breaker's own terminal node showed its red X mark immediately, with
Settings never opened.

**Properties now prints an element's own type name** ("Breaker",
"Breaker (withdrawable)") above its Name field — the same label its own
Elements-panel palette button shows (looked up from the `elements`
catalog by the element's own `shape`, not just its `class`, since the
latter doesn't distinguish a fixed shape from a withdrawable one sharing
it), falling back to the bare `class` for an element whose shape isn't in
the current library. Verified live: selecting a placed breaker now shows
"Breaker" at the top of Properties.

- 2026-09-16: The click-to-route tool's default behavior is now select, not
  draw — a plain click, even one landing squarely on a terminal, only
  starts a route while a wire kind is armed from the Elements palette's own
  "Wires" section (shown pressed/highlighted while active); with nothing
  armed, it's always select/drag, exactly like clicking anywhere else on
  the element. Previously, being *near* a terminal was enough on its own to
  start drawing regardless of any armed state, which is what made it so
  easy to accidentally start (or fail to start) a route while just trying
  to select something.

New "Wire" button added to the Wires palette section (`wireKindIcon.ts`'s
`WIRE_KIND_ICONS`/`WIRE_KINDS` gained `'BusWork'`, listed first) — since
drawing at all now requires an explicit arm, there needed to be one for
the plain/default kind too, not just Overhead line/Cable line.
`handleMouseDown`'s plain-click terminal-start check, `handleWrapperDoubleClick`'s
empty-canvas mid-air-start check, and `handleWrapperMouseMove`'s hover
target-highlight (`connectTarget`) are all now gated behind `armedWireKind`
when not already routing — the hover highlight in particular no longer
shows a "you could connect here" indicator with nothing armed, since it
would be misleading now that nothing happens if you click it.
Ctrl/Cmd-click-instant-connect (`connectElements`) and reshaping an
already-selected connector's own geometry are both untouched — neither
was ever part of the routing tool this gate applies to.

Verified live: with nothing armed, clicking directly on a breaker
terminal already wired to a connector selected that connector instead of
starting a route (previously this would have started one); arming "Wire"
and clicking the same terminal correctly started a route (dashed preview
appeared).

- 2026-09-16: Text/label element, with all its real parameters (Text, Size,
  Anchor, Bold, For), editable through Properties the same way an
  element's fields are. `Label` gained its own `ID` (backend `model.go`,
  frontend `types/index.ts`) so one specific label can be individually
  selected/dragged/deleted, the same as an Element/Connector already could
  be — previously a Label only ever round-tripped through the XML, with no
  editor support at all. `writeLabel` (`render.go`) now takes the same
  `RenderMode` every other selectable node does, always emitting the
  label's own `id` and, in `Interactive` mode only, `data-editor-kind="label"`
  on its `<text>` (its `<tspan>` continuation lines aren't separately
  marked — `closest()` hit-testing against the ancestor `<text>` already
  covers a click landing on one).

Frontend: a new "Text" section in the Elements palette (armed the same
click-to-arm way a wire kind is — `armedLabel`/`armLabel`, mutually
exclusive with `armedSymbol`/`armedWireKind`/selection); clicking the
canvas places a standalone `"Label"` text at that point (`diagramOps.placeLabel`). Clicking an existing label selects it
(`selectedLabelId`/`selectLabel`) — Properties auto-opens the same way it
already does for a first element/connector selection — and dragging it
moves its own anchor (`diagramOps.moveLabel`), following the same
instant-DOM-first, commit-on-mouseup pattern `dragElementsInDom` already
uses for an element (`dragLabelInDom` sets the live `<text>`'s own `x`/`y`,
plus each `<tspan>`'s `x`, directly). A selected label gets a simple
circle drawn at its own anchor point, not a measured text bounding box —
the same minimal-marker convention a connector/busbar's own highlight
already uses. Delete/Backspace and Properties' own delete button both
remove it (`diagramOps.removeLabel`). Properties' new label section:
a multi-line Text field, numeric Size, an Anchor dropdown (start/middle/end), a Bold checkbox, and a For dropdown
listing every
element in the diagram (default "— none —") — For is saved as a plain
reference (`Label.for`, an element id), not a live link: dragging the
referenced element does not move the label along with it, and this is
deliberately out of scope for now.

Also: a freshly placed Lamp now starts with real defaults (`state: 0`,
`fillOff: 'none'`, `fillOn: 'red'`, `radius: 11`) instead of all three
left unset, which previously rendered as an invisible `r="0"` circle
until a trip to Properties (`diagramOps.placeElement`'s `LAMP_DEFAULTS`);
a Lamp also no longer inherits `defaultVoltage` the way every other
placed symbol does — it's a plain indicator read by its own fixed
FillOff/FillOn colors, not something with a primary voltage of its own.

Verified live: placed a Lamp (rendered as an unlit slategray-stroked
circle, radius 11, no voltage assigned) and a Text label; edited the
label's Text (multi-line), Size, Anchor (start -> middle, recentered
live), and Bold (live bold) in Properties; set For to the placed Lamp;
dragged the label to a new position; deleted it via Properties' own
Delete button. Saved and reloaded the diagram from disk — the label's
`id`/`for` and the Lamp's `state`/`fillOff`/`fillOn`/`radius` (and
absent `voltage`) all round-tripped correctly through the `.xml`.

- 2026-09-16: A selected Lamp now gets its own Properties section instead
  of the ordinary element fields it made no sense for: no Voltage class
  `<select>` (a Lamp reads its own fixed Off/On colors, not a voltage
  class color) and no Orientation `<select>` (its own template is a plain
  circle — rotating it changes nothing visually) — both skipped the same
  way via `PropertiesPanel`'s `isLamp` check — and in their place a State
  dropdown (Off/On, plain text labels rather than reusing the
  switching-device Open/Close/Intermediate legend, since a lamp isn't
  one), an Off color/On color picker pair (`<input type="color">`, bound
  to `FillOff`/`FillOn`), and a numeric Radius, all three previously only
  ever set once, at placement, with no way to change them afterward. The
  color pickers fall back to a plain black/red swatch (`swatchColor`) when
  the stored value isn't a `#rrggbb` hex — covers `LAMP_DEFAULTS`' own
  `fillOff: 'none'`, which a color picker can't represent directly, or any
  older diagram carrying a plain CSS color name; picking a color always
  commits a real hex regardless of what was there before.

Verified live: placed a Lamp, confirmed Properties showed State/Off
color/On color/Radius with no Voltage class or Orientation field;
switched State to On and set On color via the picker to `#00ff00` — the
lamp rendered solid green live.

- 2026-09-16: A label's own text can now be colored and vertically
  anchored, not just white with a fixed baseline. `Label` gained `Color`
  (`FillOff`/`FillOn`-style, empty means the original hardcoded white, so
  an already-saved label with no `color` attribute keeps rendering exactly
  as before) and `VAlign` (`"top"`/`"middle"`, empty means the original
  baseline-at-Y behavior, i.e. "bottom" — `writeLabel` maps this to a
  `dominant-baseline` style, `hanging`/`middle`, added only when set).
  Properties' Label section gained a Color picker (`<input type="color">`,
  same `swatchColor` black/red-style fallback the Lamp's own pickers use —
  here falling back to white for an already-white/legacy label) and a
  Vertical anchor dropdown (Top/Middle/Bottom) alongside the existing
  horizontal Anchor.

While verifying this, found the backend dev server had silently stayed
on stale code through an earlier restart attempt (`kill` matched the
wrong process name, the new `go run` then failed on "address already in
use" and was never checked) — its still-running old binary predated
even the earlier Color/`swatchColor` work, so a save through it silently
dropped both new fields entirely (JSON unmarshaling ignores keys a
struct doesn't have). Fixed by killing whatever's actually bound to
:8090 (`lsof -ti:8090`) rather than trying to match the process by name,
and confirming the fix with a direct `curl -X POST /api/render` round
trip before touching the browser again.

Verified live: opened a saved diagram's existing label, set Color to
`#00ccff` via the picker and Vertical anchor to Middle — text recolored
live; saved and confirmed the `.xml` on disk now reads
`color="#00ccff" valign="middle"`.

- 2026-09-16: A label's own font-family is now editable too. `Label`
  gained `Font` (empty means the original hardcoded Arial, same
  already-saved-label-keeps-rendering-as-before convention `Color`/
  `VAlign` already use); Properties' Label section gained a Font dropdown (`LABEL_FONTS`: Arial/Times New Roman/Courier
  New/Verdana/Georgia — a
  handful of common web-safe SVG fonts, Arial first so it maps back to
  "unset" the same way Vertical anchor's own "Bottom" does).

Verified live: set a label's Font to Courier New and Size to 32 —
rendered in the picked monospace-serif font live; saved and confirmed
the `.xml` reads `font="Courier New"`.

- 2026-09-16: Fixed every label in a diagram saved before Label had its
  own `id` (any diagram from before this session's Label feature work —
  `diagrams/PS_110kV_Example.xml`, 303 of them) all silently sharing id 0,
  which made per-label select/drag/edit/delete break in a hard-to-spot
  way: clicking any one of them showed the right text in Properties but
  `ID: 0`, and `diagramOps.updateLabel`/`removeLabel` (which key off
  `l.id === id`) would have applied to *every* label sharing that id at
  once. `ensureLastId` now always backfills a fresh, real id for any label
  still at 0 via `IdSequence`, independent of whether the diagram's own
  `lastId` needed backfilling too (this diagram already had one, from its
  elements/connectors, which is exactly why the label gap went unnoticed
  — `ensureLastId`'s old single early-return skipped everything once
  `lastId` was already set). `DiagramContext.openDiagram` now also flags
  the diagram dirty when `ensureLastId` actually changed anything (it
  returns the same object reference otherwise, so `d !== raw` is enough
  to tell) — without this, the fix only fixed a diagram for the current
  browser session; it was never re-saved to disk, so reopening it
  reintroduced the same shared id 0.

Verified live: opened `PS_110kV_Example`, confirmed via a DOM query that
all 303 `data-editor-kind="label"` elements now carry distinct ids (no
longer all 0); clicked the "1СР-110" label specifically and confirmed
Properties showed a real, single `ID` matching only that one; the title
bar and Save button both picked up the dirty flag on open, without any
further edit; saved, and confirmed the `.xml` on disk now carries a
unique `id="…"` on every one of its 303 `<label>` elements, with
`lastId` bumped to cover them.

- 2026-09-17: The right Properties panel now shows and lets you edit a
  diagram's own Width/Height (plus its read-only file name) whenever a
  diagram is open and nothing else is selected — before this, those two
  fields could only ever be set once, at creation time, in the New Diagram
  dialog. Selecting/opening a diagram from the File panel now also brings
  the Properties panel forward automatically, the same null -> non-null
  transition trick already used for canvas selection (`App.tsx`'s
  `hadDiagram` ref), so the fields are visible immediately without an extra
  click.

- 2026-09-17: A `KindCableLine` connector ("Cable line", data-type 23) now
  renders dashed by default (`stroke-dasharray: 6,5`, `render.go`'s new
  `cableLineDash`), matching the real xsde2svg cable-line renderer (`xsde2svg/internal/modus/element_23.go`'s own
  "штриховая" dash pattern)
  instead of the plain solid stroke it shared with `KindOverheadLine`
  before this — overhead line itself is untouched and still renders solid
  unless the general `Connector.Dashed` flag is set. The Elements panel's
  own "Cable line" wire-kind icon (`wireKindIcon.ts`) is updated to the
  same `6 5` dasharray so the palette preview now matches the real render
  exactly, rather than a placeholder dash pattern.

- 2026-09-17: A `KindCableLine` connector's dash pattern is now a real,
  per-instance choice instead of the single hardcoded default from
  earlier today. Added `Connector.LineStyle` (`ConnectorLineStyle`: empty/
  unset, `solid`, `dashed`, `dashDot`, `dotted`), mirroring xsde2svg's own
  line-style switch (`xsde2svg/internal/modus/element_23.go`) exactly —
  `render.go`'s `resolveCableLineDash` maps it to the real
  stroke-dasharray value, with unset/unrecognized falling back to
  `dashed` (6,5) so an already-saved diagram keeps rendering the same way
  it did before this field existed. Meaningless for every other
  `ConnectorKind`, which keeps its old behavior untouched (the legacy
  `Dashed` boolean still governs `KindOverheadLine`/`KindBusWork`, exactly
  as before). The Properties panel now shows a "Line style" dropdown for
  a selected connector, but only when its Kind is Cable line — the four
  choices carry plain English labels (Solid/Dashed/Dash-dot/Dotted), not
  the Russian names the reference implementation itself uses internally.
  `diagramOps.ts`'s two connector-splitting functions (`spliceConnectorAt`,
  `deleteConnectorSegment`) now carry `lineStyle` over to each half, the
  same way they already do for `dashed`.

- 2026-09-17: The Elements panel's own equipment/wire/text palette buttons
  now use a 10%-tighter padding around each preview icon (`p-1` → the
  Tailwind arbitrary value `p-[3.6px]`) so the icon sits a little closer
  to its button's border.

- 2026-09-17: A selected element's own type line in Properties (`PropertiesPanel.tsx`) now reads "Name:shape" (e.g.
  "Breaker:41",
  "Load-break switch:42") for every element, not just the ones — Breaker,
  Disconnector — whose palette name already happened to distinguish a
  withdrawable variant from a plain one. Matches render.go's own
  `typeComment`/`shapeName` "Breaker:41"-style SVG comment convention
  exactly, just surfaced in the UI too.

- 2026-09-17: The Elements panel's "Wires" section renames its plain/
  default `KindBusWork` button from "Wire" to "Buswork" (English locale
  only, `connectorKind.BusWork` in `en.ts`) — matching the name
  `render.go`'s own `connectorKindName` map has always used for this kind
  internally (its SVG comment already reads `<!-- Buswork:21 -->`).

- 2026-09-17: A selected connector's own two true endpoints can now be
  dragged directly — but only when genuinely dangling (not an element's
  own Port, and not shared with another connector as a junction; see
  `diagramOps.isConnectorEndpointDangling`) — closing a real gap where a
  wire's length/position could previously only change by moving whatever
  it was attached to, or by deleting and redrawing it. New
  `diagramOps.moveConnectorEndpoint` keeps the touching segment orthogonal
  via the same projection-lock rule `moveConnectorVertex` already uses for
  an interior vertex, just with a single neighbor: that neighbor slides to
  match when it's itself free to move, or gets a new bend inserted next to
  it when it's the connector's other true endpoint (a straight two-point
  wire) and can't. Canvas shows the new handle as an unfilled square (`handleEndpointMouseDown`), distinct from an
  interior vertex's filled
  one and a segment midpoint's translucent circle, appearing only on a
  dangling end.

- 2026-09-17: Added zoom in/zoom out/fit-to-view buttons overlaid on the
  canvas, bottom-right (`Canvas.tsx`'s new `ZoomControls`), matching
  sld-viewer's own control layout and styling. "Fit to view" scales and
  centers the whole diagram to the wrapper's current size (a "contain" fit
  computed from `diagram.width`/`height`, with `animationTime: 0` on the
  underlying `setTransform` call to avoid `react-zoom-pan-pinch`'s default
  rAF-driven animation getting stuck on a backgrounded tab) rather than
  resetting to a fixed scale.

- 2026-09-17: Ground switch (shape 54) read backwards at its raw, unrotated
  default — earth/ground plates at the top, switch stub at the bottom —
  confirmed by comparing byte-for-byte against a real xsde2svg corpus
  export (`sld-viewer/assets/sld/*.svg`, 497 occurrences), which always
  places this shape pre-rotated (orient 90/180, never 0); the template
  geometry itself is correct and was left untouched. Fixed two things that
  sat on top of it instead: the Elements panel's own preview icon for
  Ground switch is now spun 180° just for display (`elementIcon.ts`'s new
  `ICON_ROTATION`, keyed by shape, wraps the icon body in a `rotate(180)`
  group — doesn't touch the real render template), and a freshly placed
  Ground switch now defaults to `orient: 180` instead of unset/0 (`diagramOps.placeElement`), so it already reads the
  conventional way —
  stub up toward whatever it taps off of, earth symbol dangling below —
  without a separate trip to Properties' Orientation field.

- 2026-09-17: Ground switch's own State is no longer inert — Properties
  already offered a State dropdown for it, but `base.xml`'s shape-54
  template never consumed the value, so nothing visually changed when it
  was set. Its moving-blade path now uses the same `{state:a|b|c}`/
  `{stateAttr}` mechanism Breaker/Disconnector already use, reusing
  Disconnector's own Close (vertical)/Open (horizontal)/Intermediate (diagonal)
  convention — Open is the template's own existing fixed line (`M 6 -8 h -12`), Close (`M 0 -2 v -12`) was cross-checked
  byte-for-byte
  against real corpus exports actually carrying `data-state="1"` for this
  shape (`PS_110kV_Lubnisa.svg`, `Shema PO VES.svg`), and Intermediate (`M -4.6 -12.6 l 9.2 9.2`) borrows Disconnector's
  own diagonal
  proportions, recentered to Ground switch's blade pivot, since no real
  corpus example of that state exists for this shape. Since an unset State
  now renders as Close (`applyStateLine`'s own nil-maps-to-first-option
  rule), `placeElement` also gives a freshly placed Ground switch a default
  State of 0/Open (`GROUND_SWITCH_DEFAULT_STATE`) — matching both the real
  corpus (~92% of a real substation export's own Ground switch elements are
  Open) and the template's own pre-existing fixed appearance, so nothing
  about a freshly placed one's default look actually changes. Every existing
  saved Ground switch already carries an explicit `state="0"` (confirmed:
  all local diagrams, and 92% of the reference corpus), so this is a pure
  render-side addition with no visual regression for anything already
  saved.

Ground switch also gained a real `<terminals>` entry — `<terminal x="0"
y="10"/>` — the first it's ever had; previously the click-to-route tool
and Ctrl/Cmd-click-to-connect could only fall back to its bare anchor (`el.x`/`el.y`), which sits in the middle of the
switch mechanism, not
where a wire actually belongs. Only one terminal, not two like Breaker/
Disconnector: a real xsde2svg corpus diagram's own Ground switch elements
each carry exactly one `<port>`, since the symbol's other end is the
earth/ground-plate symbol — a dead end representing "connected to the
physical earth", not a node anything else can attach to. The terminal is
placed at the grid-aligned y=10 rather than the drawn stub's own true tip (y=12), so a wire landing on it stays exactly
on a 10-unit grid, matching
Breaker/Disconnector's own ±10 terminals.

- 2026-09-17: The default grid spacing is now 10 units (was 20) — the
  server config default (`grid_spacing` in `sld-editor.yaml`) and both
  frontend fallback constants (`Canvas.tsx`, `SettingsPanel.tsx`) that apply
  before a diagram's own `editor.gridSpacing` or the server config loads.

- 2026-09-17: Ground switch's own stub is now shortened to end exactly at
  its terminal (y=10) instead of overshooting 2 units past it to the real
  corpus's own y=12 tip — visible on selection as the drawn line sticking
  out past the terminal's own red "X" marker (a deliberate, minor deviation
  from that byte-for-byte corpus match, this time on purpose, since the
  terminal itself is already grid-aligned to y=10 rather than the corpus's
  y=12). Every downstream coordinate (contact bars, ground plates) is
  unchanged, since they're all relative moves from the same point the stub
  still ends at.

- 2026-09-17: Load-break switch (shape 42) now defaults to State Close on
  placement, same as Breaker/Disconnector (`diagramOps`'s
  `DEFAULT_CLOSED_CLASSES` now includes it), and gained a real `<terminals>`
  entry — `<terminal x="0" y="-10"/>`/`<terminal x="0" y="10"/>` — matching
  Breaker/Disconnector's own convention exactly, since its template's stem
  already ends at precisely those two points (no geometry change needed,
  unlike Ground switch). Previously Canvas's click-to-route tool and
  Ctrl/Cmd-click-to-connect could only fall back to its bare anchor for a
  Load-break switch; now both real terminals show as selection markers and
  are proper wiring targets.

- 2026-09-17: Breaker/Disconnector (withdrawable) — shapes 43/49 — gained a
  second, independent status axis: Position status (Service/Normal/Test),
  their own racking position, alongside their existing Operational Status (open/closed/intermediate — the Properties
  State
  dropdown, now relabeled
  "Operational Status" for these two shapes specifically so it isn't
  confused with the new field). Modeled on `sld-viewer`'s own Pattern D (`applyTrolleyState`/`data-trolley`), not the
  real
  xsde2svg exporter's own
  per-shape behavior — a deliberate choice: the real source only offsets the
  body for "Service" and leaves "Test" at the same x-origin (a per-element
  `xMirror`-aware nuance), where this editor (and sld-viewer's own live
  telemetry handler) offsets both the same simple way, since there's no
  per-instance mirroring concept here.

New `Element.Position *int` (`model.go`, mirrors `State` exactly), a new
`config.PositionStates`/`position_states` legend (Service/Normal/Test —
no color, since Position drives a geometric offset, not a fill), and two
new `render.go` placeholders, `{positionAttr}` (a live `data-trolley="N"`
on the movable body's own wrapping `<g>`) and `{positionOffset}` (the
x-shift applied via that `<g>`'s own `transform`). `base.xml`'s shape
43/49 templates now wrap everything except their own fixed far
isolating-throw chevrons in that `<g>` — those chevrons stay in place
outside it, matching both a real xsde2svg export's own fixed disconnect-
contact stubs and sld-viewer's own Pattern D DOM shape. Both shapes also
gained real `<terminals>` for the first time — `(0,-30)`/`(0,30)`, the far
chevron tips, which the file's own preexisting comment already identified
as the true connection points (the gap out to them is "the isolating
throw distance," not a missing connector) — previously neither had any
terminals at all. Shape 49's own `{state:...}` blade options were
re-derived from the real xsde2svg source (`xsde2svg/internal/modus/element_49.go`): the symbol's pre-existing
geometry turned out to already be that source's exact "Normal position,
Closed" output, confirmed byte-for-byte by re-deriving the formula from
the source's own constants; Open was derived the same way, and
Intermediate (which the real exporter doesn't model for this shape at
all) was invented for consistency with every other switching device's own
3-way State — the same kind of deliberate deviation Ground switch's own
Intermediate option already is. Existing saved diagrams are unaffected:
every already-placed shape-43/49 element carries no Position, which
renders as offset 0 with no `data-trolley` attribute — visually identical
to before this change (confirmed against `PS_110kV_Example.xml`'s own 30
such elements).

- 2026-09-17: Breaker/Disconnector (withdrawable) — shapes 43/49 — now
  default to Position status Normal on placement (`diagramOps.placeElement`'s
  new `WITHDRAWABLE_SHAPES`/`POSITION_NORMAL`), the same racked-in/connected
  position every such device starts service in. Doesn't change how a freshly
  placed one renders (base.xml's `{positionOffset}` already treats nil the
  same as 1/Normal), just gives Properties' own Position status dropdown a
  real starting value instead of "— none —".

- 2026-09-17: Disconnector (withdrawable):49's own invented Intermediate
  Operational Status animation is now the plain Disconnector's (162) own
  diagonal, verbatim — `l 9.2 9.2`, the exact same segment 162 itself uses —
  instead of a separately-invented diagonal shape. The surrounding
  "m -8.6 5.4"/"m -8.6 5.4" stubs are shape 49's own (its contact gap is
  bigger than 162's), chosen so that diagonal still runs from (-4.6,-4.6) to (4.6,4.6) relative to the switch's own gap
  center, exactly like 162's own
  diagonal does relative to its center, while still meeting the fixed
  contact bars on either side.

- 2026-09-17: Ground terminal (shape 31) gained a real `<terminals>` entry —
  a single `<terminal x="0" y="-10"/>` — its stem's own far tip, which was
  already exactly grid-aligned (unlike Ground switch's own stub, this needed
  no shortening). Only one terminal, same reasoning as Ground switch: the
  plate fan below is a dead end representing the physical earth, not a node
  anything else attaches to.

- 2026-09-17: Current transformer (shape 34) shortened from height 22 (its
  primary-conductor line spanning ±11) to height 20 (±10), so it's
  grid-aligned, and gained two real `<terminals>` — `(0,-10)`/`(0,10)`, the
  line's own new tips — its coil-loop geometry (already ±8, height 16) was
  left as-is.

- 2026-09-17: Choke coil (shape 33) and Capacitor (shape 388) each gained
  two real `<terminals>` at their own stem's two ends — `(0,-20)`/`(0,20)`
  for Choke coil, `(0,-10)`/`(0,10)` for Capacitor — both already exactly
  grid-aligned, so no geometry change was needed for either.

- 2026-09-17: Fuse (shape 203) and Surge arrester (shape 35) each gained two
  real `<terminals>` at `(0,-10)`/`(0,10)` — both symbols' own stems already
  ended exactly there, so no geometry change was needed for either.

- 2026-09-17: Fault passage indicator (shape 320003) — its own circle+"FPI"
  text template already existed, but its ring/text color now tracks State
  via a brand new, separate config legend, `fpi_state_colors`
  (`config.Config.FPIStateColors`, served as `GET /api/config`'s
  `fpiStateColors`) — deliberately its own legend rather than reusing
  `state_colors`, since an FPI's Open/Close meaning is inverted from a
  switching device's own (Open/lawngreen = no fault, Close/red = fault
  passed, vs. a breaker's Open/red, Close/lawngreen). New `render.go`
  placeholder `{fpiColor}` (a `stateColorSet.fpiColor` method, defaulting an
  unrecorded State to 0/Open rather than the generic `{fill}`'s "none",
  since the ring is always colored) replaces the template's own previously
  hardcoded `stroke:lime`/`fill:lime`. `slddoc.Render`'s own signature grew
  a new `fpiStateColorLegend []StateColor` parameter (before the existing
  variadic `stateColorLegend`), threaded through `storage.Store` the same
  way the switching-device legend already was. Gained two real `<terminals>`
  at `(0,-10)`/`(0,10)` and, in Properties, its own State dropdown (sourced
  from `fpiStateColors`, not `stateColors`) — previously not shown at all,
  since FaultPassageIndicator wasn't in `SWITCHING_DEVICE_CLASSES`. A
  freshly placed one now also defaults to State 0 (Open) and Radius 10 (`diagramOps`'s `FPI_DEFAULTS`, matching the
  terminals above and the
  default 10-unit grid) instead of leaving both unset — an unset Radius
  rendered as an invisible `r="0"` circle, the same gap Lamp had before its
  own defaults were added; existing saved diagrams with an already-placed,
  radius-less FaultPassageIndicator are unaffected by this (their own
  circle stays invisible, only their "FPI" text — never radius-dependent —
  picks up the new default-Open color). The template's own "FPI" text also
  shrank from 13px to 8px, so it fits inside a ring this size. Also stopped
  offering a Voltage class field for it in Properties, matching Lamp's own
  treatment (neither reads a voltage color) — but, unlike Lamp, it keeps
  Orientation: Lamp's template has no terminals at all, so rotating it does
  nothing either way, while a FaultPassageIndicator's own two real terminals (top/bottom by default) do need Orientation
  to land on a horizontal wire
  instead of only ever a vertical one. Rotating it would have carried its
  own "FPI" text sideways too, so that text is now wrapped in its own `<g
transform="rotate({counterRotate})">` — a new `render.go` placeholder,
  the negated Orient, that cancels the outer element-level rotation for
  just that one fragment — keeping the label upright at any Orientation
  while the ring and its terminals still rotate normally.

- 2026-09-17: Canvas's own grid-dot overlay (`Canvas.tsx`) now batches
  `GRID_TILE_FACTOR` (10) grid cells per side into one SVG `<pattern>` tile
  instead of one dot per tile — same dots, same spacing, identical static
  appearance, just ~100x fewer pattern-tile boundaries for a diagram at the
  default 10-unit spacing. A single-dot-per-tile pattern this densely tiled (tens of thousands of tiles for a diagram
  thousands of units across) hit a
  real Chromium rendering quirk: stray hairline seams at scattered tile
  boundaries while the whole canvas is under a live CSS scale (`react-zoom-pan-pinch`'s own zoom mechanism), worst while
  actively
  zooming since the scale changes every frame. Batching dots into fewer,
  bigger tiles doesn't eliminate the underlying quirk, but cuts how often a
  seam has a boundary to appear on by roughly `GRID_TILE_FACTOR²`.

- 2026-09-17: `backend/internal/slddoc` is no longer this editor's own
  package — it's replaced by a new standalone Go module,
  `github.com/PVKonovalov/slddoc` (sibling repo at `../slddoc`, required
  via a local `replace` in `backend/go.mod` for now), shared with `sld-svg`
  (which owns `Extract`, reconstructing a `Diagram` from a real
  xsde2svg-exported SVG). This editor's own model/render code — JSON tags,
  `Diagram.LastID`/`Editor`, `Element.Position`, `Connector.Name`/
  `LineStyle`, `Label.ID`/`Color`/`VAlign`/`Font`, the `RenderMode`
  (Static/Interactive) mechanism, the configurable `StateColor`/`fpiColor`
  legends, `positionAttr`/`positionOffset`/`{counterRotate}`, and
  `writeNamedLine` for `OverheadLine`/`CableLine` — became the shared
  module's own model/render code verbatim, since it was already a strict
  superset of `sld-svg`'s simpler, corpus-fidelity-only version; `sld-svg`'s
  own `extract.go` picked up the one real rename this required (`KindObjectLink` → `KindBusWork`) and its CLI
  (`cmd/svg-sld`) now passes
  an explicit `RenderMode`/`StateColor` legend to `Render` instead of
  relying on that behavior being hardcoded in the package. Nothing about
  this editor's own behavior changes — every caller (`internal/storage`,
  `internal/api`, `internal/elements`, `cmd/sld-editor`) just imports the
  new module path instead; `go build`/`vet`/`test` all pass unchanged, and
  several already-saved diagrams (`test1`, `test 11-`,
  `overhead-line-demo`) render byte-identical SVG through the API before
  and after the switch (two other saved diagrams did come back different,
  but only because their own on-disk `.svg` predates later feature commits
  — the Fault Passage Indicator's counter-rotate wrapper, the
  shape-71-to-162 disconnector migration — unrelated to this module
  switch).

- 2026-09-17: Added two new equipment shapes to the palette, both
  stateless (no `{fill}`/`{state:...}`, unlike the switching devices):
  Reactor (37) and Reactor (shunt) (397), ported from xsde2svg's own
  `element_37.go`/`element_397.go`. Reactor's own template (`M 0 -20 v 9 a
11 11 0 1 1 -11 11 h 11 v 20`, terminals at ±20) is confirmed
  byte-for-byte against a real corpus instance's own drawn path once
  re-centered on the coil's own midpoint the way every other two-port
  symbol here is (xsde2svg's own anchor for this shape is its top
  terminal, not the center). Reactor (shunt) only exists here in its
  grounded form (`FReactorShuntType != "NoGround"` in the source; this
  schema doesn't model that type switch or the source's own mirroring flag
  as per-instance fields, and a shunt reactor is, in practice, essentially
  always earthed on one side) — its own earth symbol reuses the exact same
  three-bar (16/12/8-wide) fan Ground terminal (31) and Ground switch (54)
  already draw, so it gets only one real terminal (top, ±20), the earthed
  side being a dead end the same way theirs is. Both added under the
  existing "Other equipment" category, next to Choke coil (33).

- 2026-09-17: `Extract` (the shared `slddoc` module, sld-svg's own
  side) now also recognizes Reactor (37) and Reactor (shunt) (397) — they
  were previously silently counted in `Report.Skipped`, which is why
  `svg-sld extract` never picked them up from a real corpus SVG even
  though `sld-editor` could already draw them. Reactor drops straight
  into the existing generic `parseTwoPortDevice` (its two ports are just
  the extremes along its own dominant axis, same as Choke coil); Reactor (shunt) got its own new one-port parser,
  `parseReactorShunt`, mirroring
  `parseGround`'s own fallback convention (rotate () center when present,
  else the combined path's own first point) since real instances appear
  both rotated and unrotated. That surfaced a real anchor mismatch in
  `base.xml`'s own Reactor (shunt) template, fixed here: it had been
  centered on the coil's own midpoint like Reactor (37) is, but
  `parseReactorShunt` reports the coil's own *top* as the anchor (matching
  where the real source's combined path starts drawing) — so the
  template's local origin (0,0) is now that top terminal itself, not a
  centered point 20 units below it; its one `<terminal>` moved from
  `(0,-20)` to `(0,0)` to match. Verified with a real extract→render round
  trip against `sld-svg/examples/sld/Examples.svg`: the re-rendered
  Reactor's path lands byte-for-byte on the same absolute coordinates as
  the original corpus instance's own drawn path. `sld-svg`'s own
  `symbols.xml` (its independent, simpler reference library) picked up
  matching templates for both shapes too, so `svg-sld render` doesn't
  regress against a diagram containing either.

- 2026-09-17: Added 7 more equipment shapes to the palette, all stateless
  except Starter — Surge arrester (29, a body-box-with-diagonal variant of
  35), Starter (76, uses the existing `{state:...}` mechanism for its own
  moving contact, no `{fill}`/data-fill legend of its own), Fuse (withdrawable) (154, reuses the existing
  Service/Normal/Test Position
  mechanism built for Breaker (43)/Disconnector (49) — `WITHDRAWABLE_SHAPES`
  in both `PropertiesPanel.tsx` and `diagramOps.ts` now include it), Surge
  arrester (grounded) (168, a one-port variant of 29/35 with the same
  three-bar earth fan as Ground terminal/Ground switch/Reactor shunt),
  Capacitor bank (172, one-port, the "БСК" default-CustomView geometry only
  — this schema doesn't model that per-instance variant switch), Generator (173, one-port, a circle-and-sine-wave
  symbol),
  and Non-intersection /
  "Wire jump" (14, a purely decorative wire-crossing hop mark — modeled with
  two real ports anyway, one on each side, since each is still a genuine
  node a wire can land on). All of them also picked up `Extract` support in
  the shared `slddoc` module (previously only Reactor/Reactor shunt had
  it) — Surge arrester/Starter/Fuse/Wire jump reuse the existing
  `parseTwoPortDevice`; Surge arrester (grounded)/Capacitor bank/Generator
  share a new `parseOnePortDevice`, alongside Reactor shunt (whose own
  dedicated parser was folded into it).

Fixed a real anchor bug this surfaced: `parseOnePortDevice` (and Reactor
shunt's own prior parser) used to treat a found `rotate()` transform's own
center *as* the anchor directly — correct for Ground (31), where the
transform's center and the path's own first point are always the same
value, but wrong for these four shapes, whose real source rotates around
a different reference point than the drawn terminal (confirmed against a
real corpus instance, `vres.svg` id 148791225: a Generator's own
`rotate(-270,3630,600)` pivots on its circle's center, 25 units from its
own terminal at `M 3630 575`). Fixed by always reading the path's own
first point first, then rotating *that* through the found transform — the
same thing `parseTwoPortDevice` already does for its own two ports —
rather than substituting the transform's center in its place.

Chasing that fix down also exposed a real gap in `parseSubpaths` (the
shared module's own minimal SVG path parser): it didn't understand SVG's
own shorthand repeated-parameter convention (e.g. `h -15 0` is two
implicit horizontal linetos, not one command followed by a stray `0`),
which several real Reactor shunt (`397`) instances use for their own
earth-fan geometry — previously this either raised a "no <path> geometry"
tokenizing error or, worse, corrupted the anchor computation, since it
silently misinterpreted the parser's own internal state instead. Fixed
generally (any command's parameters now repeat for as long as another
group follows without a fresh command letter — not just `397`'s own case)
rather than special-cased; also had to teach the tokenizer to recognize
curve commands (C/S/Q/T) explicitly as unsupported, so the new
repeat-until-next-command-letter logic doesn't silently swallow one's own
numeric arguments as extra points instead of raising the same
"unsupported command" error it always has.

Verified all of this against the full `sld-svg/examples/sld` corpus (145
files): every one of the 7 new shapes' data-type codes is gone from
`Report.Skipped`, `Report.Failed`'s own total count went *down* (from 362
before this session's reactor work to 359 now — the anchor/parser fixes
above resolved 3 pre-existing failures along the way, after briefly
regressing to 367 mid-fix), and a full extract-then-render round trip
produces no missing-shape errors anywhere in the corpus. Spot-checked
several real rotated instances (a Generator, a Reactor shunt) by hand
against the fixed anchor math and confirmed exact agreement.

- 2026-09-18: Digital device (shape 134) — a live SCADA-style analog readout,
  distinct from both a plain equipment symbol and a Label. Backend (`slddoc` module): a new `DigitalDevice` entity
  (`Diagram.DigitalDevices`)
  shares Label's own text-styling fields (Anchor/Bold/Color/VAlign/Font/Size)
  but adds `Name` (the SCADA tag, written as `data-name`), `Value` (a
  placeholder/default display value, e.g. `"0.00"` — this editor has no live
  data source, only the layout), and an optional `Unit` (`data-unit`, plus
  its own inline `<tspan>` right after Value on the same line — unlike
  Label's own tspans, which each start a new stacked line). `writeDigitalDevice`
  renders it as a bare `<text data-type="134" ...>`, no wrapping `<g>` or
  transform, matching a real xsde2svg-exported one exactly; the unit
  attribute/tspan are omitted entirely when Unit is empty. Also added
  `parseDigitalDevice`/`Report.DigitalDevices` to the shared module's
  `Extract` (SVG import) path for `data-type="134"`, mirroring `parseLabel`'s
  own scope, so a real xsde2svg file's digital-device readouts round-trip
  instead of landing in `Report.Skipped`. Frontend: a `DigitalDevice` type,
  `placeDigitalDevice`/`moveDigitalDevice`/`updateDigitalDevice`/
  `removeDigitalDevice` in `diagramOps.ts`, a new mutually-exclusive
  selection/arm pair (`selectedDigitalDeviceId`/`armedDigitalDevice`) in
  `DiagramContext` alongside the existing element/connector/label/symbol/
  wire-kind ones, a "Digital device" click-to-place button in the Elements
  panel's own "Text" section (next to "Text"/Label), full hit-test/select/
  drag support in `Canvas.tsx` (`data-editor-kind="digitaldevice"`, following
  the same DOM-first-move pattern as a Label's own `dragLabelInDom`), and a
  Properties editor (SCADA tag name/Default value/Unit/Size/Anchor/Vertical
  anchor/Bold/Color/Font/delete). New i18n keys added to both `en.ts`/`ru.ts`.

- 2026-09-18: Two `slddoc` (shared module) fixes surfaced by inspecting
  `sld-svg/cmd/svg-sld`'s own `extract` output on real corpus files. (1)
  `Extract`'s `parseLabel`/`parseDigitalDevice` never parsed a real source
  `id="..."` attribute at all, so every extracted Label/DigitalDevice always
  carried `id="0"` (only the frontend's own client-side `ensureLastId`
  backfill masked this for a diagram opened through the editor UI — the
  standalone `svg-sld` CLI, which saves `Extract`'s output directly with no
  such fixup, wrote `id="0"` for all of them). Added `parseOptionalID`
  (lenient — 0 only when the source truly has no numeric id, unlike
  `parseElementID`'s hard error for an Element/Connector/Node) and wired it
  into both; confirmed against a real corpus file that every extracted label
  now keeps its own real source id (e.g. `id="2674"`), matching how an
  Element/Connector already did. (2) `Diagram.Save` was writing a
  meaningless empty wrapper tag (e.g. `<geometry/>` for any non-BusBarSection
  Element, since only a busbar populates `Points`) for every "parent>child"
  xml-tagged slice field whenever it was empty — a long-standing
  `encoding/xml` limitation where `omitempty` is silently ignored for such
  chained tags (Go issue #4256), affecting `Element.Points`
  ("geometry>point") and every one of `Diagram`'s own list wrappers (`layers`/`voltageClasses`/`nodes`/`elements`/
  `connectors`/`labels`/
  `digitalDevices`). Added `emptyPathWrapperLine`, a second regex pass in
  `Save` (before the existing empty-tag-to-self-closing collapse) that
  strips these specific always-attribute-less wrapper lines entirely when
  they have no children, rather than merely collapsing them to self-closing
  — confirmed against the same real corpus file (no more `<geometry/>` on
  any non-busbar element) and covered by new round-trip tests, including
  one confirming a genuinely populated `<geometry>` (a real busbar's own
  points) still round-trips untouched.

- 2026-09-18: `Extract`'s `parseLabel`/`parseDigitalDevice` (`slddoc` module)
  never read a source `<text>`'s own `fill`/`font-family`/`dominant-baseline`
  style properties at all, so every extracted Label/DigitalDevice silently
  lost its own real color/font/vertical-alignment and rendered with
  `writeLabel`/`writeDigitalDevice`'s own hardcoded defaults instead (white/
  Arial/baseline) — caught on a real digital device (`id="148701988"`,
  `U 2СШ 35`) that's `fill:yellow;dominant-baseline:middle` in the source
  SVG but came out white/baseline in the extracted XML, which matters a lot
  more for a DigitalDevice than a Label since its whole point is a
  per-instance status color. Added `parseVAlign` (reverses
  `dominant-baseline` back into the model's own "top"/"middle"/""
  convention) and wired `Color`/`Font`/`VAlign` extraction into both
  functions via the existing `styleProp` helper. Verified against the real
  source (`sld-svg/examples/sld/Examples.svg`) that `id="148701988"` now
  extracts as `color="yellow" valign="middle" font="Arial"`, and added
  corresponding assertions to `TestExtract_EndToEnd`.

- 2026-09-18: `PropertiesPanel`'s `swatchColor` (the Label/DigitalDevice/Lamp
  color-picker fallback) only recognized an already-`#rrggbb` value —
  anything else, including a real CSS named color like `"yellow"` or
  `"darkturquoise"` (exactly what the previous fix now correctly extracts
  from a real xsde2svg source), fell back to a plain white/black swatch,
  misrepresenting the stored color as unset even though rendering it was
  already correct. Added `resolveCssColor`, which normalizes any
  browser-parseable CSS color into its `#rrggbb` form via a detached
  `<canvas>`'s 2D context (whose `fillStyle` getter always serializes a
  fully-opaque color that way) rather than hardcoding the 147 CSS named
  colors; a genuinely invalid value (e.g. `LAMP_DEFAULTS`' own `fillOff:
'none'`) still falls back to the plain swatch as before. Verified live
  against `diagrams/Examples.xml`'s own `id="148701988"` digital device: the
  color picker now shows yellow instead of white.

- 2026-09-18: Voltage transformer (shape 55) added to the palette —
  `ClassVoltageTransformer` (`slddoc` module). Ported from xsde2svg's own
  `element_55.go`, 2-winding case only: a real instance's own winding count (2, 3, or 4 circles) is a source-config
  detail
  the rendered SVG doesn't
  otherwise distinguish by shape/data-type code, so this picks the classic
  2-circle look (user's own choice over the 3-circle alternative), the same
  simplification already made for Power transformer's own 2-winding-only
  case. A one-port "drop" device (single terminal at its own stub's free
  end, `(0,0)`) hanging off a bus, same convention as Capacitor bank's
  single terminal; the primary winding (top circle) takes the element's
  voltage color, the secondary (bottom circle) a fixed `#D2D2D2` gray,
  matching a real corpus instance exactly (`sld-viewer/assets/sld/
PS_110kV_Example.svg`, `id="4473"`) — verified live via `/api/render`.
  Also wired into the shared module's `Extract` (SVG import) path the same
  way every prior shape addition was (`elementDataTypes`, a `parseOnePortDevice`
  case, `shapeName`'s own `<!-- Name:code -->` comment entry): verified
  against the real source (`sld-svg/examples/sld/Examples.svg`) that all 10
  of its own Voltage transformers now extract as real elements instead of
  landing in `Report.Skipped["55"]`.

- 2026-09-18: Replaced element selection/click-tolerance's fixed-radius-circle
  approach with each element's own real computed bounding box — surfaced by
  the new Voltage transformer (whose anchor sits at its own terminal, far
  from where its actual body is drawn) but a real gap for any shape that's
  large, small, or off-center from its own anchor, since a single global
  circle radius can't fit all of them. Backend (`slddoc`): removed the
  invisible `<circle r="18">` `Render` used to add around every symbol
  element in Interactive mode as a click-target workaround. Frontend (`Canvas.tsx`): after each render, computes and
  caches a real diagram-space
  bounding box per symbol element from the backend-rendered `<g>`'s own
  `getBBox()` (local, pre-transform geometry) pushed through
  `diagramOps.placeLocalPoint`'s existing rotate-then-translate math (now
  exported — the same math a shape's own declared `Terminals` already use);
  BusBarSection is skipped since it already has its own points-based
  highlight. This real box now drives both the selection-highlight rect (replacing the old fixed `r=24` circle centered
  on
  the raw anchor) and a
  click-tolerance fallback (`findElementBoxHit`, smallest-box-wins on
  overlap, both `handleMouseDown` and the right-click context menu) for a
  plain click that lands within a shape's own real footprint but not on any
  actually-drawn geometry (e.g. the empty interior of an unfilled stroke-only
  shape). Verified live: Voltage transformer's own highlight now tightly
  wraps its real two-circle body instead of floating near its anchor, an
  existing shape (Breaker) still highlights/selects/drags correctly, and
  clicking dead-center in an unfilled circle's own empty interior (no real
  geometry there) now correctly selects it via the new fallback.

- 2026-09-18: Selection marker styling tweaks (`Canvas.tsx`). A selected
  symbol element's own real-bounding-box highlight rect is now a thin dashed
  red line (0.5px, `stroke-dasharray: 4 2`) instead of the previous solid
  blue — the fixed-radius fallback circle (for the brief window before an
  element's own box has been computed) matches. A selected Label/
  DigitalDevice's own anchor-point marker is now a red "X" (the same shape
  convention `TERMINAL_MARK_SIZE` already uses for a terminal/node mark, at
  its own larger `SELECTION_MARK_SIZE`) instead of a plain blue circle.

- 2026-09-18: Fixed Voltage transformer (shape 55)'s own voltage color never
  extracting — every real instance came out gray regardless of its true
  color. `Extract`'s shape-55 case reused the shared `parseOnePortDevice`,
  which reads voltage from a `data-voltage` attribute — but confirmed against
  the full `sld-svg/examples/sld` corpus, a real shape-55 instance never
  carries one anywhere on its own `<g>` or descendants (unlike every other
  one-port device, e.g. Capacitor bank's own `data-voltage` directly on its
  `<path>`); its true color only ever lives in the primary winding's own
  `style="stroke:..."`. Added a dedicated `parseVoltageTransformer` that
  reads voltage from that same first `<path>`'s own stroke instead (the
  same path whose first point already served as the anchor), covered by a
  new `TestParseVoltageTransformer` using the exact real markup that
  surfaced this. Re-extracted `diagrams/Examples.xml`/`.svg` from the real
  source (`sld-svg/examples/sld/Examples.svg`) to pick up the fix: all 10 of
  its own Voltage transformers now resolve to their real voltage class (previously all unset) and render in their true
  color instead of gray.

- 2026-09-18: Half-chassis (shape 52) added to the palette —
  `ClassHalfChassis` (`slddoc` module). Ported from xsde2svg's own
  `element_52.go`: a withdrawable device's own racking indicator, a short
  stem topped by an arrow-chevron at its own free end (the real electrical
  connection point, and this shape's own single terminal, at local `(0,0)`
  — same one-port convention as Capacitor bank's own terminal), plus a
  second chevron floating disconnected further down with no drawn line
  reaching it, representing the coupling's other half now racked out.
  Unlike Voltage transformer, a real instance does carry a normal
  `data-voltage` attribute, so `Extract`'s shape-52 case reuses the shared
  `parseOnePortDevice` unchanged. Verified against the real corpus (`sld-svg/examples/sld/PS_110kV_Valdai.svg`): the
  anchor `parseOnePortDevice`
  computes for a real rotated instance (`id="4346"`, `x="782" y="1340"
orient="180"`) was hand-derived and confirmed to exactly match this
  symbol's own local template coordinates before choosing them, and a full
  extract-then-render round trip on that file reproduces all 3 of its own
  instances with no missing-shape errors.

- 2026-09-18: Upgraded `react-zoom-pan-pinch` from `^3.4.4` (installed 3.7.0)
  to `^4.2.0`, to fix an intermittent bug where ordinary zoom/pan/select
  interaction could suddenly push the whole diagram far off-screen (a wildly
  wrong `translate()`, appearing as a black/blank canvas — Reset View
  recovers it, confirming nothing was actually lost). Root cause: a known
  class of gesture/position bug in the pre-4.x library — GitHub issue #408 ("rapid interaction causes the element to pan
  to a random position",
  closed as Released) and the v4.0.x changelog's own "prevented NaN
  propagation from invalid mouse/touch positions" among 30+ other
  gesture/bounds/pointer fixes. `Canvas.tsx`'s own usage (`useControls()`'s `zoomIn`/`zoomOut`/`setTransform`/`instance.
wrapperComponent`, `TransformWrapper`'s `disabled`/`doubleClick={{disabled:
true}}`) needed no changes — it already type-checked and built cleanly
  against v4's only named breaking change (a `wheel` options restructuring
  this app doesn't use). Smoke-tested zoom/pan/drag/select in the browser
  post-upgrade with sane transform values throughout; the bug's own
  intermittent nature means it can't be proven fully gone in one session, but
  this upgrades past the versions containing the matching fixes. The same
  upgrade (plus one required source fix — see `sld-viewer`'s own RELEASE.md)
  was applied to the sibling `sld-viewer` project, which shares this same
  pre-4.x version.

- 2026-09-18: Chassis (shape 51) added to the palette — `ClassChassis`
  (`slddoc` module), Half-chassis's (52) own full-sized sibling: both ends of
  the same withdrawable racking-carriage symbol connected by a continuous
  stem, instead of one end left disconnected. Own two terminals sit at ±30 (confirmed against two real corpus instances,
  one rotated one not — the
  true anchor always lands exactly at the midpoint between the two outer
  marker chevrons), matching Breaker (withdrawable)/Disconnector (withdrawable)'s own convention exactly. Reuses the
  same
  `{positionOffset}`/`{positionAttr}` withdrawable-racking mechanism those
  two shapes already have (the real xsde2svg source's own "trolley" concept
  these placeholders were originally named after) — the movable body (the
  inner chevron-stem-chevron path, carrying the real source's own
  `data-trolley` attribute) slides sideways while the two outer marker
  chevrons stay fixed. Added `'51'` to `WITHDRAWABLE_SHAPES` in both
  `PropertiesPanel.tsx` (shows "Position status", no State — matching Fuse (withdrawable)'s (154) own precedent, since a
  real instance never carries
  `data-state`) and `diagramOps.ts` (defaults a freshly placed one to
  Position "Normal"). Wired into `Extract` via the shared `parseTwoPortDevice`
  the same way as every other two-port withdrawable shape. Verified live:
  placing one from the palette shows Position status defaulting to Normal;
  switching it to Service visibly shifts the inner body sideways relative to
  the fixed outer terminals; a full extract-then-render round trip on the
  real corpus reproduces the source geometry with byte-exact math (confirmed
  by hand) and no missing-shape errors.

- 2026-09-18: Object link (shape 28, "Связь с объектом" in the xsde2svg
  catalog) added as a placeable connector kind — full scope (backend render
  fix plus frontend palette placement), per the user's own request after
  describing it as "just line with an arrow" and supplying a real xsde2svg
  instance to match. New `KindLinkToObject` `ConnectorKind` (`slddoc` module)
  — deliberately *not* reusing the string `"ObjectLink"`, since that value is
  already `kindObjectLinkLegacy`, silently rewritten to `KindBusWork` on
  every `Load()` for backward compatibility with diagrams saved before this
  editor's own Connector.Kind convention existed; reusing it here would have
  made every freshly drawn Object link connector revert itself to a plain
  Buswork the next time its diagram loaded. `connectorKindByType["28"]` fixed
  to map to the new kind instead of `KindBusWork` (`elements.go`), so
  `Extract`ing a real xsde2svg document now correctly classifies this shape
  rather than silently downgrading it. Renders (`render.go`'s new
  `writeObjectLink`) as the same flat, un-wrapped `<polyline>` convention as
  Buswork, just at a heavier 2px stroke, plus a separate triangular arrowhead
  `<path>` at the connector's own final point, rotated to continue pointing
  in the direction its last segment was travelling (`atan2(from.X-to.X, dy)`, reverse-engineered from the real
  instance's
  own
  effective angle — computed as `from.X-to.X` rather than the more obvious
  `-(to.X-from.X)` specifically so IEEE754's sign-of-zero doesn't flip a
  straight run into the wrong 180° twin of the correct angle). The arrowhead
  is placed via this codebase's own `translate(x,y) rotate(angle)` local-
  origin convention (matching every symbol template's own transform, the one
  `renderElement` already uses everywhere else) rather than literally
  reproducing the real source's own single `rotate(angle,cx,cy)` around an
  absolute-coordinate path — those two aren't interchangeable once the path
  data itself is local rather than pre-rotation-absolute, and an earlier
  version of this function, written to match the real markup literally, was
  caught rendering the arrowhead thousands of units away from its own wire; a
  regression test (`TestRender_ObjectLinkMatchesXsde2svgFormat`) now
  independently recomputes the arrowhead's own on-screen corner positions
  from its rendered transform and checks them against the real instance's
  own known screen coordinates, rather than trusting a hand-derived expected
  string the way an earlier, passing-but-wrong version of this same test did.
  Frontend: `LinkToObject` added to `ConnectorKind` (`types/index.ts`), a new
  palette icon (`wireKindIcon.ts`, a short line plus a filled triangle
  arrowhead) and `WIRE_KIND_LABELS` entry (`ElementsPanel.tsx`) put an
  "Object link" button in the Elements panel's own "Wires" section alongside
  Buswork/Overhead line/Cable line — arming it and drawing a route with the
  click-to-route tool now produces a real `LinkToObject` connector the same
  way the other three kinds already work, with no special-casing needed
  elsewhere (it taps/targets/reroutes exactly like an ordinary Buswork
  connector; only its own rendering differs). i18n keys added to both
  `en.ts` ("Object link") and `ru.ts` ("Связь с объектом"). Verified live in
  an isolated instance (backend :8099, frontend :5183 — the user's own
  :8090/:5173 dev servers were left untouched throughout): placed two
  Breakers, armed Object link, drew a route from one's terminal to the
  other's — the heavy black line and its arrowhead rendered with the
  arrowhead's apex landing exactly on the target terminal, pointing in the
  direction of the route; selecting the connector highlighted it and showed
  the expected Properties fields (Name/Voltage class/ID/Delete, no Kind
  field, matching every other connector kind); saved and reopened the
  diagram to confirm the XML round-trip persists `kind="LinkToObject"`
  verbatim rather than falling into the legacy `"ObjectLink"`-rewrite path.

- 2026-09-18: A freshly drawn Object link connector now gets an
  auto-generated Name ("Object link-12"), matching Overhead line/Cable
  line's own existing convention — added `LinkToObject: 'Object link'` to
  `diagramOps.ts`'s `NAMED_CONNECTOR_KIND_LABEL`. Unlike Overhead line/Cable
  line, this Name is editor-only bookkeeping: a real xsde2svg Object link
  instance (`element_28.go`) never carries a `data-name` attribute the way
  an Overhead/Cable line does (`writeNamedLine`'s own `<g id data-type
data-name data-voltage>` wrapper), so `writeObjectLink` still never reads
  `Connector.Name` back out — it only shows up in Properties and round-trips
  through the saved XML.

- 2026-09-18: Power transformer (shape 47) rebuilt into a full nameplate/
  winding properties model, at the user's own request quoting a detailed
  real-world requirements list (designation, autotransformer flag,
  2/3/4-winding, per-winding voltage/connection scheme/neutral grounding/
  regulation/terminal orientation, vector-group label) and asking that it
  "use all from element_47.go" — the real xsde2svg source, ~835 lines of
  procedural geometry. Read that source end to end and cross-checked it
  against 105 real Power transformer instances across 9 `sld-viewer` corpus
  files, plus a dedicated `xsde2svg/examples/test/{xsde,svg}` test suite
  covering autotransformer/4-winding/connection-scheme/size variants with
  real input-XML/output-SVG pairs — this is what made confidently
  implementing the autotransformer and 4-winding cases possible at all (0 of the 105 corpus instances were
  autotransformers, so without that
  second test suite they'd have shipped unverified). Old v1 support (a
  single hardcoded 2-winding wye/wye base.xml template, `parsePowerTransformer`
  capped at exactly 2 leads) is replaced by a fully procedural renderer,
  matching how `writeObjectLink`/connector kinds already work rather than
  template substitution — `renderElement` now special-cases
  `ClassPowerTransformer` the same way it already does `ClassBusBarSection`,
  bypassing the template lookup entirely (base.xml's own shape-47 template
  is kept, but only for the Elements panel's own static preview icon).

New `slddoc` types: `WindingScheme` (wye/wyeN/delta — the three real
`TransformerWinding.WindingType` values with an actual connection glyph in
element_47.go; rarer ones like zigzag/open_delta aren't offered),
`NeutralGrounding` (solid/isolated/resistor), `TerminalDirection`
(top/bottom/left/right), and `TransformerWinding` (voltage/scheme/
grounding/tapChanger/terminal) — `Element.Windings []TransformerWinding`
(length = winding count), `Element.Autotransformer bool`, and
`Element.VectorGroupLabel string` round out `Element`. Several of these
are this editor's own deliberate simplifications over the real source,
each a considered tradeoff rather than an oversight:

- `TerminalDirection` replaces real xsde2svg's own opaque `Chassis` 1-7
  switch (leg direction tied combinatorially to winding index/count/
  mirroring) with a clean per-winding "pick a side" control — every leg
  now draws at one consistent length (13 units) regardless of direction,
  rather than porting the real source's differing h/hLegs/hLegsTop
  constants per position.
- The real `Size` 11-24 magic lookup table (named presets silently
  overriding baseRadius/hLegs/hLegsTop) isn't ported at all — every
  transformer always uses the true `sde.Size==0` default geometry (confirmed against the source directly, since most of
  the real corpus
  turned out to use non-default Size presets and so couldn't serve as a
  default-path reference — one corpus instance was traced to Size 24's own
  override to explain why its own hLegs/hLegsTop didn't match the naive
  default assumption at first).
- A 2-real-winding autotransformer needs only 2 `Windings` entries here,
  each with a real circle — real xsde2svg's own convention is 3
  `TransformerWinding` entries for a WindingNo=3 autotransformer, the
  first never drawn as a circle at all (only supplying the tap
  decoration's own color). Reusing that would force this editor's own
  Properties UI to always show one more winding than physically exists.
  `writeAutotransformerTap` instead draws a simplified tap stub+arc
  directly on `Windings[0]`'s own real circle.
- The real source's regulation arrow is drawn with a literal no-op
  `translate(0,0)`, so it never actually rotates with its own transformer
  even when Orient is 90/180/270 (confirmed by reading the source — this
  reads as an unintentional quirk, not deliberate). This editor's own
  arrow is drawn inside the same rotated `<g>` as everything else, so it
  rotates naturally with the symbol — a deliberate improvement over the
  source, not a byte-for-byte port.
- `GroundingIsolated`/`GroundingResistor` get invented marks (a small ring;
  a resistor zigzag) next to the wye-with-neutral glyph's own neutral
  spoke — real xsde2svg has no glyph for either state at all, only for
  `GroundingSolid` (its own "neutral_ground" WindingType, its own separate
  ground-hatch marks, approximated here with a plain IEC earth pictogram
  rather than ported stroke-for-stroke). The choice to invent marks for
  all three rather than leave two of them visually identical was the
  user's own, after being told the real source draws no distinction.
- "Show connection diagram label" is a plain freeform text field, not an
  auto-computed string — real xsde2svg never computes a vector-group
  label like "Yn/Δ-11" anywhere, and the schema's own `<TransformerWinding>`
  elements carry no phase-displacement/clock-hour data to compute one
  from even in principle (confirmed by reading the real `.xsde` test
  files directly), so there's nothing to derive it from.

A real regression was caught during live verification and fixed before
this shipped: `Windings`' own `xml:"windings>winding,omitempty"` tag hit
the same long-standing `encoding/xml` limitation `Element.Points`
("geometry>point") was already worked around for (golang/go#4256 —
omitempty is silently ignored for a chained "parent>child" tag) — every *non*-transformer element was briefly saving a
meaningless empty
`<windings></windings>` wrapper (caught by opening a saved diagram's own
XML and finding it on a plain `Breaker`). Fixed by adding `windings` to
`model.go`'s existing `emptyPathWrapperLine` regex (the same mechanism
`geometry` already used), with a new assertion added to
`TestSave_OmitsEmptyPathWrapperTags` guarding against a repeat.

Frontend: `frontend/src/types/index.ts` mirrors the new slddoc types;
`diagramOps.ts` gets `powerTransformerDefaults` (a freshly placed
transformer starts 2-winding wye/wye, matching the palette icon's own
static preview) and a from-scratch TypeScript port of the backend's own
winding-offset/default-terminal/leg-endpoint math (`transformerWindingOffset`/`defaultTransformerTerminal`/
`transformerLegEndpoint`, hand-kept in sync with render.go's own constants
of the same name) — `symbolTerminals` now special-cases
`ClassPowerTransformer` to compute its own per-instance terminal positions
this way instead of the static per-shape `Symbol.Terminals` every other
class uses, since a transformer's own terminal count/positions depend on
its own Windings, not anything base.xml can declare once per shape;
without this, the click-to-route tool would only ever find a
transformer's own bare center anchor as a connection target. The
Properties panel gets a full winding editor (Autotransformer checkbox,
Number-of-windings selector that grows/shrinks the Windings array, one
`WindingEditor` block per winding with Voltage class/Connection scheme/ (wyeN-only) Neutral grounding/Terminal
orientation/Regulation checkbox,
and the vector-group checkbox+text field) plus matching i18n keys in both
`en.ts` and `ru.ts`.

Verified live in an isolated instance (backend :8099, frontend :5183 —
the user's own :8090/:5173 dev servers were left untouched throughout, as
in every prior shape's own verification this session): placed a
transformer (2-winding wye/wye default), confirmed its own terminal
markers render at the correct dynamic positions and a Buswork route drawn
from one to a nearby Breaker created a real Port/Node/Connector, correct
in the saved XML down to the exact expected coordinates; grew it to 3
windings live and confirmed the new top/right/left circles and their own
default terminals render correctly; enabled Autotransformer and a
winding's own Regulation checkbox and confirmed the tap decoration and a
single centered regulation arrow both rendered; set a winding to
Star-with-neutral plus Isolated grounding and confirmed the invented ring
mark rendered next to the wye-with-neutral glyph; checked "Show connection
diagram label," typed "Yn/Δ-11," and confirmed it rendered as a text label
under the symbol; saved, reloaded the diagram fresh, and confirmed every
field (Autotransformer, all three Windings' own Scheme/Grounding/
TapChanger, VectorGroupLabel, the drawn connector) round-tripped exactly,
and that the Breaker element's own saved XML carried no `<windings/>`
regression.

- 2026-09-18: Power transformer extraction/Properties bug fixes, reported by
  the user against a real corpus diagram (`diagrams/PS_110kV_Valdai.xml`,
  whose own already-extracted `PowerTransformer` elements carry 2 or 3
  `<port>` entries each but no `<windings>` tag at all — exactly what these
  fixes address):

- **`parsePowerTransformer` never populated `Element.Windings` at all**,
  only `Ports` — and `writePowerTransformer` derives its own drawn circle
  count from `len(Windings)`, not `len(Ports)`, defaulting to 2 whenever
  it's empty. A real 3-winding transformer therefore silently re-rendered
  as 2-winding after every import, regardless of how many real leads
  extraction had actually found. Fixed: `Windings` now always has one
  entry per real lead.
- **Per-winding voltage color was never resolved into a `VoltageClass`
  id.** Each real xsde2svg winding circle already carries its own
  `data-voltage` color (confirmed straight from `element_47.go`'s own
  `canvas.Circle(..., dataVoltage)` call) — `extract.go` gets a new
  `windingColors` side-channel (parallel to the existing
  `elementVoltage`/`connectorVoltage` one) so each winding's own raw color
  now participates in `buildVoltageClasses` and resolves to its own real
  class id, the same as every other shape's single color already did.
- **Connection scheme (wye/wyeN/delta) is now recovered from the glyph
  geometry** already present in real markup — matched structurally (three
  2-point subpaths / four 2-point subpaths / one closed 4-point subpath),
  not by exact coordinates, since a real instance's own shift constant can
  vary with its `Size` preset. Only the one path slot immediately
  following a winding's own lead is ever inspected, which is what keeps a
  regulation arrow's own closed-triangle arrowhead — the same "one
  subpath, four points, closed" shape a delta glyph has — from being
  misread as the last winding's own delta scheme.
- **Autotransformer is now recovered too**, from the one reliable signal
  real xsde2svg's own markup gives without a dedicated attribute: its tap
  arc+stub for the (uncircled) first winding entry is drawn *before* the
  transformer's first `<circle>` at all.
- **A transformer at 0° (no `rotate()` transform at all — real xsde2svg
  omits it, same as every other shape)** previously failed extraction
  outright (`parsePowerTransformer` required a `rotate()` match
  unconditionally, unlike `parseTwoPortDevice`/`parseOnePortDevice`, which
  already handle a missing one). Fixed the same way those two do: when no
  `rotate()` is present, the untransformed anchor is now recovered by
  reversing `transformerWindingOffset` against the first circle's own
  absolute center once the real winding count is known.
- **Properties' own per-winding Voltage class `<select>` was silently
  broken** for any option that was a server preset not yet on the diagram (`voltageClassOptions`' own `"preset:<name>"`
  values) — `WindingEditor`
  called `Number(e.target.value)` directly instead of going through
  `diagramOps.resolveVoltageSelection` the way the plain Element/Connector
  Voltage class selects already do, so picking a preset silently stored
  `NaN` and the field appeared to do nothing. `WindingEditor` now takes a
  separate `onVoltageChange(rawValue)` prop wired through
  `resolveVoltageSelection`, same pattern as everywhere else.

New regression tests: `TestExtract_PowerTransformerAutotransformerAndVoltages`
(real `xsde2svg/examples/test/svg/Test_47_AutoTransformer2-1.svg` markup,
run through the full `Extract()` pipeline — checks winding count,
Autotransformer, and that each winding's own distinct color resolves to
its own distinct voltage class) and
`TestParsePowerTransformer_SkipsTrailingDecoration`'s own assertions
extended to cover scheme detection; `TestParsePowerTransformer` extended
to check colors/schemes/Autotransformer on its own existing fixture.

Known remaining gap, not fixable by better geometry-matching alone (see
`parsePowerTransformer`'s own doc comment): which winding has TapChanger
set, and a wye-with-neutral winding's own NeutralGrounding, aren't
recovered from rendered markup at all — genuinely closing these would mean
adding dedicated `data-*` attributes to xsde2svg's own SVG output (`data-autotransformer`, `data-tap-changer`,
`data-winding-type`), a
cross-repo change discussed but not yet started.

- 2026-09-18: `parsePowerTransformer` extraction made robust against real
  document-order quirks, found by the user comparing a real xsde2svg
  rendering byte-for-byte against this package's own extract-then-render
  round trip on the same source file (`xsde2svg/examples/test/svg/Test_47_AutoTransformer3Text.svg`) and
  noticing a visibly different third winding:

- **A strict "circle, then its own trailing lead" document-order grouping
  was wrong.** Real xsde2svg's own `element_47.go` (its case-3 branch, the
  last real winding of a `WindingNo==4` autotransformer) draws that one
  winding's own leg *before* its own `<circle>`, unlike every other
  winding of every other shape. The previous grouping silently
  under-counted that winding's own real lead entirely and misread the
  next real lead as a (non-matching, discarded) connection-scheme glyph
  instead — exactly the "different autowinding curve" the user spotted.
  Replaced with a two-pass, distance-based match instead: every
  lead-shaped candidate `<path>` in the whole element is collected first,
  then assigned to whichever `<circle>` its own start point is closest to (a lead always starts within about one radius
  of its own circle's own
  edge) — correct regardless of document order, not just for this one
  known quirk.
- That same distance-based matcher initially mis-bound leads on some real
  instances by including an autotransformer's own tap arc+stub as a lead
  candidate too (its own endpoint can land closer to a winding's circle
  than that winding's real lead does) — fixed by excluding every
  candidate before the transformer's first `<circle>` (already the same
  signal Autotransformer detection uses) from lead-candidate
  consideration entirely.
- The lead-to-circle distance threshold was also hardcoded to this
  package's own default `transformerRadius` (22), rejecting a real
  instance found using a much larger real `Size` preset (radius 62,
  nearly 3× the default) as "too far to be a real lead." Now scales with
  each candidate circle's own real `r` attribute instead of a fixed
  constant.
- Verified by running `Extract` against every real corpus `.svg` file
  under both `sld-viewer/assets/sld` and `xsde2svg/examples/test/svg`
  (105+ real Power transformer instances, including the file that
  surfaced this bug — all 51 of its own 3-real-winding autotransformers
  now extract with the correct winding count and no `report.Failed`
  entries). Two categories of real corpus instance remain genuinely
  unsupported, both pre-existing limitations rather than new regressions:
  a real single-winding transformer (`WindingNo==1` — this package, like
  its own v1 predecessor, only ever supported 2-4), and a handful of
  extreme-miniature-icon test instances whose own circles (radius 2-4
  units) sit so close together that "nearest circle" genuinely can't
  disambiguate which lead belongs to which winding.

Also, at the user's own request ("fit/align transformer nodes/connectors
to the grid 10x10"): a transformer's own extracted anchor and each
winding's own extracted lead tip are now snapped to this editor's own
10-unit default grid (`EditorSettings.GridSpacing`'s own default).
Real xsde2svg source diagrams place an element's own anchor on a grid
this fine almost universally already, but a lead tip's own position is
derived from that anchor by fixed, non-grid-multiple internal offsets (`transformerRadius`, the leg-length/shift
constants, ...), so it
essentially never lands on the grid on its own even when the anchor does.
The resulting shift (at most half the grid spacing, so ≤5 units here) is
well within `topology.go`'s own existing `snapTolerance` — its own doc
comment already specifically cites "observed on a PowerTransformer's
leads" as the reason that 5-unit connectivity tolerance exists at all —
so this doesn't risk a wire failing to bind to its own newly-snapped
port.

New regression tests: `TestExtract_PowerTransformerLeadBeforeCircle` (the
real lead-before-circle markup, checking the third winding's own lead
lands on the third winding, not discarded as a false glyph on the
second); manual, ad hoc full-corpus verification runs (not checked in as
tests, since they read real files from sibling repos outside this
module) confirmed the fix and the grid-snap change against every real
`.svg` file in both corpora.

- 2026-09-18: A *freshly placed* (not just extracted) PowerTransformer's own
  lead tips now land on the 10-unit grid too — the user's own screenshot
  showed a hand-placed transformer connected to a Breaker producing a short
  non-orthogonal jog right at the transformer's own terminal, since its
  anchor was grid-snapped (the editor's own generic click-to-place snap,
  same as every other shape) but the lead tip itself wasn't: it's computed
  as anchor + a fixed offset (transformerXShift/TopShift/SideShift/
  VertShift) + transformerRadius (22) + one shared leg length (13), and
  none of that combination was a multiple of 10.

`transformerLegLength` (`render.go`) replaces the old flat 13-unit
constant with a value chosen *per winding position* (8, 9, 10, or 13,
depending on winding count and index) so that
offset+transformerRadius+length is always an exact multiple of 10 for
that winding's own default TerminalDirection — e.g. a 2-winding
transformer's own legs now measure 10 units (18+22+10=50) instead of 13 (18+22+13=53); a 3-winding one's own top winding
still measures 13 (25+22+13=60, already a coincidental multiple of 10) while its own
side windings drop to 10; a 4-winding one uses 8/10/9/9 for its own
top/bottom/left/right windings. `diagramOps.ts`'s own TypeScript mirror (`transformerLegLength`) was updated to match by
hand, the same way its
sibling functions already are. A winding whose own Terminal is
explicitly overridden away from its own default direction can still land
off-grid on the axis perpendicular to its own chosen direction (that axis
inherits the winding's own raw, non-grid-multiple position offset
instead) — a real but narrower residual gap than the one this fixes,
matching the same caveat already noted for extraction's own grid-snap.

While auditing every shape's own base.xml `<terminals>` for the user's
own broader "every element's connectors, regardless of source, should
land on the grid" request, found that every other shape's own declared
terminal offsets already are exact multiples of 10 — except Fuse (withdrawable, shape 154), whose own terminals sit at
y=±31 to match a
real xsde2svg chevron-tip position exactly (documented in base.xml's own
comment there). Left as-is rather than rounding to ±30, since unlike
PowerTransformer's own from-scratch geometry, base.xml's declared value
is a deliberate real-source match, not an accidental one — flagged here
rather than silently changed, in case the 1-unit-off grid alignment
still matters enough to trade that fidelity away.

Verified live in an isolated instance (backend :8099, frontend :5183 —
the user's own :8090/:5173 dev servers were left untouched throughout):
placed a fresh 2-winding transformer and a Breaker from the palette,
drew a Buswork route between them, and confirmed the routed wire is
fully orthogonal with no jog at either end — the saved XML's own Node
for the transformer's own lead landed at exactly anchor+50 on both axes,
an exact multiple of the diagram's own 10-unit grid.

Updated regression tests (`TestRender_PowerTransformer2Winding`,
`...3WindingAutotransformer`, `...4Winding`) to assert the new
per-position leg lengths directly, rather than only checking circle
positions.

- 2026-09-18: An autotransformer's own tap arc now ends in a real,
  connectable terminal — the user pointed out (with a real xsde2svg
  reference image and a genuine source snippet, `<path d="M 450 80 a 40 40
0 0 1 41 40" .../><path d="M 450 68 v 12" .../>`) that the arc must end
  with a connector; until now `writeAutotransformerTap`'s own stub+arc was
  pure decoration with no terminal at all, so a wire could never actually
  be drawn to it, even though a real autotransformer's own tap point is a
  genuine, separate electrical connection (real xsde2svg source models it
  as its own `TransformerWinding` entry, distinct from every circle-drawing
  one — see `writeAutotransformerTap`'s own doc comment, already updated
  for this shape's earlier work, for why this package still doesn't add a
  matching extra `Windings` entry for it).

New `transformerTapOffsetY` (`render.go`, `-50`): the tap's own real
terminal, always directly above the transformer's own *anchor* (local
x=0) — not `Windings[0]`'s own circle position, which the real source's
own tap isn't anchored to either (confirmed by reading `element_47.go`'s
own `isAutoTrans` `i==0` branch: its own `dX`/`dY` default to 0 regardless
of which real winding ends up at `Windings[0]`). Anchoring the terminal to
the anchor rather than the circle is also what keeps it grid-aligned by
construction for every winding count, including a 2-winding
transformer's own `Windings[0]` (`dX=18` — not itself grid-safe on its
own). `writeAutotransformerTap` now draws a short stub down to the
terminal's own connection point, then a real SVG elliptical arc curving
from there to `Windings[0]`'s own circle edge — radius derived from the
horizontal distance to that circle (floored at 20 so a directly-below
target, e.g. a 3/4-winding transformer's own top-positioned `Windings[0]`,
doesn't collapse into a degenerate zero-width arc), sweep direction
mirroring which side the circle sits on.

`diagramOps.ts`'s `transformerLocalTerminals` gets a matching
`TRANSFORMER_TAP_OFFSET_Y` and appends this same point (only when
`el.autotransformer` is set) after the per-winding leads — without this,
the click-to-route tool would still never find the tap as a valid
target, even with the backend now drawing it correctly, since terminal
hit-testing is computed independently on the frontend.

New test `TestRender_PowerTransformer2WindingAutotransformerTap` checks
the terminal's own exact position and the arc's own endpoint/sweep for
the 2-winding (off-center `Windings[0]`) case specifically, since that's
the one that actually exercises the anchor-vs-circle distinction; the
existing 3-winding autotransformer test's own assertions were updated to
match the new stub+arc shape.

Verified live in an isolated instance (backend :8099, frontend :5183 —
the user's own :8090/:5173 dev servers were left untouched): enabled
Autotransformer on a fresh 2-winding transformer, confirmed a real red
terminal marker now renders at the tap's own stub tip (matching the
reference screenshot's own convention), drew a Buswork route from it,
and confirmed the saved XML carries a real `<port>`/`<node>` at exactly
anchor+ (0,-50) with a real `<connector>` attached — not just a
decoration.

- 2026-09-18: Tap arc visual polish, from the user's own hand-annotated
  screenshot of the previous version's own tight, awkward loop: drawn at
  `stroke-width:1` (thinner than every regular winding lead's own `2`,
  making it read as a lesser/decorative line rather than a real electrical
  one) and landing dead-center on `Windings[0]`'s own circle top via a
  small, distance-floored radius that produced a cramped loop rather than a
  smooth curve, especially for an off-center winding (the 2-winding
  default, `dX=18`).

Fixed both in `writeAutotransformerTap`: the stub+arc now draws at
`stroke-width:2`, matching every regular lead; and the arc's own radius
is now a fixed, generous 40 units (matching real xsde2svg's own `r3`
constant for this same decoration, rather than this package's own
ad hoc distance-based floor), landing on a point 50° around
`Windings[0]`'s own circle rim — offset toward whichever side the circle
sits on, not dead-center-top — for a broad, natural-reading sweep instead
of a tight loop, closer to both the user's own hand-drawn reference curve
and real xsde2svg's own visual style. New/updated assertions in
`TestRender_PowerTransformer2WindingAutotransformerTap` and
`...3WindingAutotransformer` check the new stroke-width and the arc's own
exact landing coordinates for both the off-center (2-winding) and
directly-above (3-winding top winding) cases. Verified live in an
isolated instance (:8099/:5183, the user's own :8090/:5173 dev servers
untouched) that the new curve reads as a smooth, natural sweep rather
than the earlier version's own cramped loop.

- 2026-09-18: A winding's own connection-scheme glyph (and its grounding
  mark) no longer rotates along with the rest of the transformer when its
  own Orientation is changed, at the user's own request. Real electrical
  leads/circles still rotate normally — only the Y/Δ/Yn glyph itself now
  stays visually upright, the same `{counterRotate}` idea already used
  elsewhere in this codebase (a FaultPassageIndicator's own "FPI" label
  inside its base.xml template), reimplemented directly in `writePowerTransformer`
  since a transformer has no template to add a placeholder to: the glyph (plus its own grounding mark, when present) is
  now wrapped in a
  `<g transform="rotate(-Orient,cx,cy)">`, canceling the outer `<g>`'s own
  `rotate(Orient)` for anything drawn at an offset from the winding's own
  circle center, while the center itself — the rotation's own pivot — is
  untouched and still moves with the winding exactly as before. Omitted
  entirely (no wrapper `<g>` at all) when Orient is 0, so the common case
  emits no extra markup.

New `TestRender_PowerTransformerGlyphStaysUprightWhenRotated` checks the
wrapper's own exact transform string, and — rather than trusting that
string is correct by construction, the same lesson learned from an
earlier bug in this shape's own regulation-arrow rendering — independently
recomputes a wye glyph's own first spoke tip through both composed
rotations by hand and confirms it lands exactly on the winding's own
global circle center plus its own *unrotated* local offset. Verified
directly against the render API (`POST /api/render`) with a 90°-rotated
2-winding transformer: the circles/legs rotate with the transformer as
expected, while each winding's own Y/Δ glyph renders inside its own
counter-rotating `<g>`, keeping the glyph itself upright.

- 2026-09-18: Production build — a single self-contained binary per (OS/
  arch, locale) combination, with the frontend's own already-built
  production bundle embedded directly into the Go binary via `go:embed`,
  so a deployment needs no separate static file host, reverse proxy, or
  Node runtime at all — just the one binary and a config file. Day-to-day
  development is untouched: `npm run dev`/`dev:ru` from `frontend/` and
  `go run ./cmd/sld-editor` from `backend/` work exactly as before.

New `backend/internal/webui` package: `//go:embed all:dist` embeds
whatever's currently in its own `dist/` directory. Since `go:embed`
can't pick a directory at build time based on which locale is wanted,
the build script instead copies the desired locale's already-built
frontend (`frontend/dist-en`/`dist-ru`) into this fixed `dist/` path
immediately before invoking `go build` — this package always embeds
"whatever's currently there." A committed placeholder `dist/index.html`
keeps `go build`/`go vet`/`go test` (and a plain `go run`) working
outside that build script, where `dist/` was never populated with a real
frontend at all — confirmed live: a plain `go run` still starts and
serves the placeholder, `/api/*` routes unaffected.

`internal/api/server.go` wires the embedded filesystem in via
`router.NoRoute`, not a Gin route pattern, since Gin's own routing tree
doesn't cleanly let a wildcard static mount coexist with the sibling
`/api` route group registered above; NoRoute still returns a JSON 404 for
an unmatched `/api/*` path specifically, rather than silently falling
through to the frontend's own `index.html` for a broken API call. No SPA
fallback routing was needed — the frontend has no client-side router of
its own (confirmed by checking for one), so a plain `http.FileServer`
already serves `index.html` correctly for `/` and the JS/CSS asset paths
correctly for everything else.

New root `Makefile`: `make linux`/`make windows`/`make macos` (or
`make all` for all three), each producing both an `-en` and `-ru`
binary; `make macos` builds both `arm64` and `amd64`. sld-editor has no
cgo dependencies, so every target cross-compiles natively via
`GOOS`/`GOARCH` — no Docker required for that part, though `docker-build`
(Linux/Windows targets only — a Linux container's own Go toolchain can't
codesign a macOS binary) runs the same Makefile inside a pinned
Go+Node container via `Dockerfile.build`, for anyone who'd rather not
install either locally. Every native target's own recipe also mounts
the sibling `../../slddoc` checkout `backend/go.mod`'s own `replace`
directive already requires for ordinary development — `docker-build`
bind-mounts this repo's own *parent* directory specifically so that
relative path still resolves correctly inside the container.

A real bug was caught and fixed while building this Makefile itself:
GNU Make only runs a given `.PHONY` target's own recipe once per
top-level `make` invocation, even when several sibling targets list it
as a prerequisite — so `make all`'s own `windows-en` target silently
ended up embedding whichever locale's frontend build had run *last*
(Russian, from `linux-ru`) instead of its own English one, since its own
`frontend-en` prerequisite was considered "already satisfied" from
`linux-en`'s earlier run in the same invocation. Caught by grepping the
compiled binaries for a locale-exclusive UI string and finding English
and Russian text in the *same* binary — first with a flawed check (`strings`, which doesn't reliably extract multi-byte
UTF-8 like
Cyrillic, and an English marker that turned out to also appear in the
Russian bundle), then confirmed properly with a byte-safe `grep -a`
against a marker independently verified absent from the *other* locale's
own real build output first. Fixed by having every locale/OS/arch
target's own recipe invoke `$(MAKE) frontend-en`/`frontend-ru` as its own
first step — a recursive `$(MAKE)` call is its own fresh invocation with
its own once-per-target bookkeeping, so it reliably reruns every time,
rather than listing the frontend target as an ordinary shared
prerequisite. Verified by rebuilding all 8 binaries (2 locales × 4
platforms) from scratch and confirming each one's own locale-exclusive
marker is present and the *other* locale's own marker is absent, and by
actually running the native `macos-arm64-en` binary end to end (isolated
port, the user's own dev servers untouched) — API calls, and the real
UI loading in a browser — from that one binary alone.

- 2026-09-18: Save/load a diagram directly to/from the user's own machine,
  independent of the server's own diagrams directory. Backend: three new
  endpoints alongside the existing `/api/render` (all operate on the posted
  diagram JSON directly, not a name in server storage, so they work on the
  current in-memory — possibly unsaved — diagram): `POST /api/export/xml`
  (raw XML via `slddoc.Diagram.Save`), `POST /api/export/svg` (raw
  Static-mode SVG, the same xsde2svg-faithful rendering the on-disk `.svg`
  gets, not the canvas's own Interactive markup), and `POST /api/import/xml`
  (raw XML body -> parsed diagram JSON via `slddoc.Load`, 400 on malformed
  XML). Frontend: `FilePanel`'s new "Export" section (Download XML/Download
  SVG — a client-side blob download, no navigation away from the app) and
  "Import" section (a "Load from file…" picker restricted to `.xml`), plus a
  window-wide drag-and-drop zone (`App.tsx`'s `Shell`, with a visual overlay
  while dragging) so a `.xml` file can be dropped anywhere in the app, not
  just onto a specific control. Both routes into the app funnel through one
  new `DiagramContext` action, `loadDiagramFromXML` — parses via the new
  import endpoint, runs the result through the same `ensureLastId` backfill
  `openDiagram` already applies, and makes it the working diagram (named
  after the source file, marked dirty so Save persists it server-side under
  that name — the same upsert semantics Save As already has, not a separate
  "import" concept the rest of the app needs to know about). New i18n keys
  in both `en.ts`/`ru.ts`. Verified: a Go test round-trips export XML ->
  import XML end to end and checks both export content types; live browser
  verification against an isolated instance (the user's own dev servers
  untouched) confirmed the File panel's buttons render/enable correctly,
  Download XML/SVG each fire their own request and return 200 with no
  console errors, and picking a file through the hidden file input (drag-and-drop's own event simulation isn't reachable
  through the
  available browser automation tools, but it shares the same
  `loadDiagramFromXML` code path the file-picker button already exercised)
  correctly loads it as a new, dirty, correctly-named working diagram with
  its element rendered on canvas.

- 2026-09-18: Graceful shutdown for the backend, since it's a long-running
  service (systemd unit, Docker container, etc.), not a one-shot script —
  being killed mid-request previously just dropped the connection.
  `api.Server.Run` now takes a `context.Context` and builds its own
  `*http.Server` (instead of Gin's own `router.Run`, which blocks on
  `http.ListenAndServe` directly with no way to call `Shutdown`): on context
  cancellation it calls `Shutdown`, letting any in-flight request finish (up
  to a 10s `shutdownTimeout`) before returning, rather than aborting it.
  `main.go` derives that context with `signal.NotifyContext(...,
os.Interrupt, syscall.SIGTERM)`, so both Ctrl-C and a `kill`/systemd
  stop (SIGTERM) now shut the process down cleanly instead of the OS just
  tearing down open connections. `Run` had exactly one caller (`main.go`),
  so this was a contained signature change. New test:
  `TestRun_GracefulShutdown` starts the real server on a free port, confirms
  a request succeeds, cancels the context, and asserts `Run` returns (without error) within the shutdown timeout and the
  port stops accepting
  new connections afterward. Also manually verified against a real built
  binary: sent it a real `SIGTERM` and confirmed the "sld-editor shut down"
  log line and a clean process exit, on an isolated port, the user's own dev
  server untouched.

- 2026-09-18: Elements palette category headings and per-element names are
  now translated in the Russian build — previously they were the bundled
  `backend/assets/elements/base.xml` catalog's own raw English `name`/
  `category` XML attributes, shown as-is regardless of locale, since they
  come from the backend's `/api/elements` response rather than through the
  frontend's own build-time i18n dictionary at all. New dictionary keys,
  `elementCatalog.name.<shape>` (per-symbol; two shapes can share a `class`
  but never a `shape`, so this is a safe stable key — e.g. `Breaker` (41) vs
  `Breaker (withdrawable)` (43) both being `class="Breaker"`) and
  `elementCatalog.category.<category>` (there are 10, e.g. `Switching
devices` -> `Коммутационные аппараты`), added for all 29 bundled shapes in
  both `en.ts`/`ru.ts` — `ru.ts`'s own `Record<keyof Dictionary, string>`
  typing means a 30th bundled shape added later without its own Russian
  translation is a compile error, same guarantee every other UI string
  already has. A new `lib/elementCatalogI18n.ts`
  (`elementDisplayName`/`categoryDisplayName`) and `i18n/index.ts`'s new
  `tOrFallback` helper look these up by a runtime-built key (not a literal
  `TranslationKey`, since the shape comes from server data) and fall back to
  the server's own raw string unchanged when no key matches — which is what
  happens for anything from a site's own config-added element library file (`elements.libraries` in config): this app's
  own translations were only
  ever going to cover the bundled default catalog, and a site adding its own
  equipment shapes gets its own raw label rather than a build error. Wired
  into `ElementsPanel.tsx` (category headings, each palette button's own
  label/tooltip, and the "click the canvas to place a {{name}}" armed hint)
  and `PropertiesPanel.tsx` (the "TypeName:shape" label shown above a
  selected element's own editable Name field) — deliberately *not* into
  `diagramOps.placeElement`'s own default-name generator (`` `${symbol.name}-${id}` ``, which stays the raw English
  catalog name),
  since that becomes the persisted `Element.Name` written to the diagram's
  own XML, and a diagram saved under one locale's build should read
  identically when later opened under the other's, not have its actual data
  follow whichever locale happened to place it. Verified: both `build:en`
  and `build:ru` type-check clean (confirming `ru.ts`'s exhaustiveness
  check), and a live browser pass against an isolated Russian-locale
  instance (the user's own dev servers untouched) confirmed every one of
  the 10 category headings and all ~29 element labels render in Russian
  with no leftover English, the armed-hint interpolates the Russian name
  correctly, the Properties type label shows the Russian name while the
  underlying persisted `Name` field correctly stays the raw English
  `"Breaker-1"`-style default, and no console errors.

- 2026-09-21: Sectionalizer (shape 164) added to the Switching
  devices palette — a two-terminal device drawn as a fixed pivot rod plus a
  small pointer arm+arrowhead that swings between Open and Close, geometry
  initially reverse-derived from the real xsde2svg source (`internal/modus/element_164.go`) and cross-checked against a
  real
  corpus-rendered instance, but Open's own final look was changed at the
  user's own explicit request/reference icons: the real source's own rod
  replaced by a short stub near the top terminal (rather than the same
  full-length rod merely tilted) reads wrong for this device, so Open
  instead tilts the same full-length rod to a diagonal, pivoting at the
  bottom terminal — this template's own original Intermediate option, before
  the device was found to have no real Intermediate state at all (below).
  The bottom terminal's own fixed tick — present for Closed — is replaced by
  a small circle marking that pivot point for Open, since the blade
  physically rotates around it; this part *is* kept from the real source (top tick unaffected either way). The real
  source's Closed/Open toggle is a pair of visibility-swapped `<g>` groups, a
  mechanism this project doesn't use elsewhere — folded instead into the
  existing single-path `{state:closed|open|other}` convention every other
  switching device here already uses; unlike every other switching device
  here, this one has no real Intermediate position at all, so its own
  "other" option is deliberately just a copy of "open" (an Intermediate
  State value reads as Open, not as some invented third position) and
  Properties' own State dropdown (`PropertiesPanel.tsx`'s new
  `TWO_STATE_CLASSES`) offers only Open/Close for this class, not the
  Open/Close/Intermediate every other switching device gets. The real
  source's xMirror flag
  and its `sde.Distance`-driven leg extension (external busbar-spacing
  dependent) were both dropped — this schema has no equivalent for either,
  the same simplification every other ported shape already makes; terminals
  sit at (0,±10), matching where that leg would have attached anyway.
  `Extract` support was added too (`parseSectionalizer`, shared `slddoc`
  module): State is read from whichever of the real source's two
  visibility-swapped `<g data-state="0|1">` child groups is actually
  visible. The two terminal points are derived as fixed (0,∓10) local
  offsets from the element's own anchor rather than from raw path-point
  extremes, since this shape's two states draw too differently from each
  other (a full-length rod vs. a short swung-open stub plus an
  open-contact circle) for a reliable "extreme points" source the way most
  other two-port shapes get one — when a rotate () transform is present (Orient != 0) its own center is that anchor,
  same
  as every other two-port
  shape; when it's absent (Orient 0 — confirmed to be the common real-world
  case, both of `PS_110kV_Lubnisa.svg`'s own Sectionalizer instances are
  unrotated) a first attempt punted on this the same way Ground switch (54)'s own `Extract` support does, but that
  turned
  out to drop both real
  instances entirely (`Report.Failed`) — so `sectionalizerAnchorFromTick`
  was added instead, deriving the anchor from the shape's own "top tick", a
  fixed 10-unit segment identical in both states and always the topmost
  point in whichever one's active. Regenerated `sld-svg/xml/
PS_110kV_Lubnisa.xml` and its `sld-editor/diagrams/` copy (both untracked/
  gitignored, `svg-sld extract` re-run against the same source SVG) —
  confirmed both Sectionalizer instances now extract as fully-connected
  elements instead of being silently dropped. New `ClassSectionalizer`
  constant (shared `slddoc` module, a separate sibling repo) plus a
  `shapeName["164"]` entry for the rendered SVG's own comment; frontend
  `ElementClass`/`SWITCHING_DEVICE_CLASSES`/`DEFAULT_CLOSED_CLASSES` updated
  so it gets a State dropdown in Properties and defaults to Closed on
  placement, like Breaker/Disconnector; i18n label added for both locales.
  Verified live in the browser (placed from the palette, defaulted to Close,
  Open/Close render distinctly correct, Intermediate now correctly renders
  identical to Open) and via a direct `Extract` test against the real
  corpus-example markup (both a Closed and an Open instance correctly
  recover State and identical (1560,505)/ (1560,525) terminal Nodes).

- 2026-09-21: A new `Mirror` property (shared `slddoc` module, a separate
  sibling repo) — every ordinary templated element (everything `internal/
elements`' library covers, including the freshly-added Sectionalizer) can
  now be flipped horizontally in its own local frame, independent of its own
  Orient rotation, matching real xsde2svg's own xMirror concept (see
  render.go's own `mirrorScale`: an extra ` scale(-1,1)` in the outer `<g
transform="translate(x,y) rotate(orient)...">`, applied before Orient's
  own rotation via ordinary SVG transform composition order, the same way
  real xsde2svg's own xMirror flips local x before its own Orient-driven
  rotate ()). `PowerTransformer` (shape 47), which renders through its own
  separate path (`writePowerTransformer`) rather than template substitution,
  gets the same `scale(-1,1)` on its own outer `<g>` too — mirroring the
  whole transformer including its per-winding connection-scheme glyphs (Y/Δ/Yn), a deliberate choice (simpler than
  preserving glyph orientation
  under mirroring the way they already stay upright under rotation) rather
  than an oversight. `BusBarSection` (shape 24) has no template of its own (its geometry is its own drawn Points,
  already
  absolute) — Mirror is a
  no-op there, same as Orient already is. Unlike Orient, `Extract` never
  sets Mirror: a real xsde2svg-exported SVG bakes xMirror straight into
  absolute path coordinates with no attribute of its own preserved in the
  output (confirmed while investigating why `PS_110kV_Lubnisa.svg`'s own two
  Sectionalizer instances render mirrored — xMirror there traces back to
  either the equipment type's own catalog default or a per-instance
  override in the original `.xsde` source, neither reconstructable from the
  exported SVG alone) — so every already-extracted element simply defaults
  to false/unmirrored, same as before this existed. Frontend:
  `DiagramElement.mirror`, and `diagramOps.placeLocalPoint` (the shared
  local-point-to-diagram-space math terminal markers/connection targets/
  `elementBoxes` all go through) now flips local X before rotating when
  `el.mirror` is set, matching the backend's own transform order exactly —
  without this, a mirrored element's own terminal markers/hit-targets would
  stay at their unmirrored positions while the rendered geometry itself
  moved. A "Mirror" checkbox was added to Properties right below
  Orientation, shown under the exact same condition (skipped for
  BusBarSection, which shows its own Points editor instead, and for Lamp,
  whose plain-circle template looks identical either way — same reasoning
  Orientation itself already uses); i18n label added for both locales.
  Verified live in the browser: a mirrored Sectionalizer's arm/arrowhead
  correctly flip to the opposite side while its terminal markers stay
  exactly on the (unmoved) rod; a 2-winding PowerTransformer with
  Δ (winding 1) / Y (winding 2) correctly swaps which side each winding (and
  its own glyph) renders on when mirrored, terminals included.

- 2026-09-21: `scripts/deploy.sh` — builds (`make linux-ru`) and deploys the
  Russian-locale Linux build to the ctrlroom server (`root@192.168.20.23`,
  key `~/.ssh/id_rsa_ctrlroom`): stops the `sld-editor` systemd service over
  ssh, scp's `build/sld-editor-linux-ru` and `backend/assets/elements/
base.xml` into `/usr/lib/sld-editor/`, restores the executable bit scp
  doesn't preserve, then restarts the service. `set -euo pipefail` so a
  failed build or copy stops the script before touching the remote
  service — a failed build in particular never gets as far as stopping it.
  Host/key (`DEPLOY_HOST`/`DEPLOY_SSH_KEY`) name this specific deployment
  target, so they're no longer hardcoded in the script at all — they live in
  `scripts/.env` instead (gitignored, sourced automatically; `scripts/
.env.example` is the tracked template) and the script fails with a clear
  message if neither `.env` nor the environment sets them.
  `DEPLOY_REMOTE_DIR` stays an optional override with its own built-in
  default (`/usr/lib/sld-editor`), same as before.

- 2026-09-21: Upgraded `vite` (`^5.4.21` -> `^8.3.0`) and `@vitejs/plugin-
react` (`^4.3.3` -> `^6.1.1`, the version that supports vite 8) in
  `frontend/package.json`, fixing the two `npm audit` findings (both the
  same underlying esbuild advisory, GHSA-67mh-4wv8-2f99 — dev-server-only,
  not present in the production build's own output — that `vite@5.4.21`,
  itself already the newest 5.x release, had no non-breaking fix for).
  `npm audit` now reports 0 vulnerabilities. `vite.config.ts` needed no
  changes (a plain plugin+server/proxy config, nothing version-specific).
  Verified: `tsc --noEmit` clean, both `build:en`/`build:ru` succeed with no
  new warnings, `npm run dev` starts cleanly and the app loads/renders/opens
  a real diagram correctly against the live backend through Vite 8's own dev
  server + proxy, no console errors.

- 2026-09-21: Every group in the Elements palette (`ElementsPanel.tsx`) is
  now collapsible — the fixed Wires/Text sections and every dynamic
  equipment category (Switching devices, Transformers, ...) alike, via a
  shared `GroupHeader` (a clickable heading with a chevron that swaps
  open/closed, `lucide-react`'s `ChevronDown`/`ChevronRight`) replacing each
  section's own plain `<h3>`. Every group starts collapsed by default — the
  component tracks which groups are *expanded* (`expandedGroups`, a
  `Set<string>` keyed by 'wires'/'text'/the raw category string, starting
  empty) rather than which are collapsed, so a freshly opened/loaded diagram
  doesn't need to know the full list of category keys up front (they only
  exist once `elements` has loaded from the backend) to default every one of
  them closed. Not persisted anywhere — it resets to all-collapsed again the
  next time the panel itself mounts, a deliberate simplification (a
  session-only UI convenience doesn't need its own storage). Collapsing a
  group doesn't touch
  armedSymbol/armedWireKind/etc. — an element already armed from a group
  that then gets collapsed stays armed, same as any other panel state.
  Verified live in the browser: each group toggles independently, collapsing
  one doesn't affect its neighbors, no console errors.

- 2026-09-21: `Extract` (shared `slddoc` module) no longer silently drops an
  xsde2svg element it can't turn into a real Element/Connector — both an
  unrecognized data-type (a `Report.Skipped` call site) and a recognized
  data-type whose own specific instance failed to parse (a `Report.Failed`
  one) now also get a red diagnostic `Label` in the extracted diagram, at
  the user's own request, reading "Missing: `<name>` (`<code>`) #`<id>`" —
  so a diagram author sees exactly where and what wasn't carried over
  instead of an unexplained topology gap. New `missingElementAnchor` makes a
  best-effort guess at the element's own position (its `rotate()`
  transform's own center, then a descendant `<path>`'s own first point, a
  `<circle>`'s own cx/cy, or a `<rect>`'s own center — checking the node
  itself too, not just its descendants, since an untyped Rectangle/Circle
  primitive isn't wrapped in its own outer `<g>` the way a real equipment
  shape is) — no Label is added when none of these apply, though
  Report.Skipped/Failed still record it either way. `<name>` comes from
  `shapeName` (every code this package already renders) or else the new
  `unrecognizedShapeName` (English names for the codes it doesn't, sourced
  from the xsde2svg catalog's own object-type list), falling back to the
  bare code when neither has it. Caught and fixed a real bug surfaced while
  building this: `Extract` unconditionally did `d.Labels = matchLabels(...)`
  near the end, which would have silently clobbered every diagnostic Label
  just added — changed to append. Regenerated `sld-svg/xml/
PS_110kV_Lubnisa.xml` and its `sld-editor/diagrams/` copy again (both
  untracked/gitignored) — verified live in the browser: all 7 of that
  diagram's own skipped elements (2 Short-circuiter, 2 Arrow, 1 Cable
  connector, 1 Rectangle, 1 3D button) now show a correctly positioned red
  "Missing: ..." label, no console errors.

- 2026-09-21: Rectangle (shape 3) implemented full-scope, at
  the user's own request — a purely decorative annotation box, unlike every
  other shape here not real electrical equipment at all: new
  `ClassRectangle` (shared `slddoc` module) never gets a Voltage/State/
  Orientation/Ports, and is never a valid `connectElements` or routing-tool
  target (both now explicitly guard against/skip it — Canvas.tsx's own
  `findConnectionTarget` and diagramOps' `connectElements`). Its size varies
  per instance and it isn't part of the electrical network, so like
  `BusBarSection` it's drawn from its own two `Points` (opposite corners,
  order-independent) rather than a fixed local-coordinate template — new
  `Element.Fill`/`Stroke` fields hold its own literal CSS colors (free text,
  not a `VoltageClass` reference, the same pattern a Lamp's own FillOff/
  FillOn already uses; empty falls back to "none"/"white"). `Extract`'s new
  `parseRectangle` reads a real xsde2svg `<rect x y width height style>`
  (confirmed against `internal/modus/element_3.go`) — Rectangle (shape 3) no
  longer shows up as a red "Missing: ..." placeholder, it's a real element
  now. Frontend: `placeRectangle` (drag-to-draw, same as `placeBusbar`);
  `diagramOps.POINTS_BASED_CLASSES` new shared constant generalizing every
  BusBarSection-specific points-editing helper (`moveElement`,
  `pasteElement`, `updateBusbarPoint`) to cover Rectangle too, so dragging a
  corner handle resizes it the same way it repositions a busbar endpoint;
  Canvas.tsx's own drag-to-draw dispatch, live corner-drag preview (an actual rect outline, not a diagonal line),
  selection highlight, and
  DOM-direct drag-move all got a Rectangle-specific branch alongside their
  existing BusBarSection one. New "Annotations" palette category (not forced
  into an electrical one); Properties gets fill/border color pickers + a
  points editor, no Voltage/State/Orientation shown. Caught and fixed a real
  hit-testing bug while testing this live: a `fill:none` (the freshly-placed
  default) SVG shape receives no pointer events at all over its own
  interior, only its stroke — a click anywhere but the exact 1px border
  silently missed it; fixed by giving Rectangle a real entry in Canvas.tsx's
  own `elementBoxes` (computed from its diagram-state Points directly,
  unlike every other shape's DOM-`getBBox()`-derived one), which the
  existing click-tolerance fallback (`findElementBoxHit`) already knew how
  to use. Verified live in the browser end to end: drag-place, select (inside the shape, not just its border), resize
  via
  corner handle, move
  the whole shape, recolor both fill and border, Ctrl/Cmd-click-to-connect
  correctly refuses to wire it to a Breaker, right-click Copy/Delete, and
  Paste — all correct, no console errors.

- 2026-09-21: Rectangle (shape 3) gets a real, editable border width — new
  `Element.StrokeWidth` (shared `slddoc` module), 0/unset falling back to 1 (the fixed value every other shape's own
  template hardcodes, and the real
  xsde2svg source's own minimum), same convention Radius already uses for a
  Lamp/FaultPassageIndicator. `writeRectangle` now emits the resolved value
  instead of a hardcoded `stroke-width:1`; `Extract`'s `parseRectangle` reads
  it from a real `<rect>`'s own style. Frontend: `strokeWidth` added to
  `DiagramElement` and `RECTANGLE_DEFAULTS` (1, so Properties' own new
  number field — "Border width", alongside the existing fill/border color
  pickers — shows a real value immediately); no Canvas.tsx changes needed (its own
  selection-highlight/corner-drag-preview
  strokes are a fixed UI
  convention, unrelated to the element's own real one). Verified live: the
  field defaults to 1, and setting it to 8 visibly thickens the rendered
  border; a direct `/api/render` check confirmed both the explicit value and
  the unset-falls-back-to-1 case.

- 2026-09-21: Rectangle's own Properties Fill color picker gets a
  "Transparent" button next to its label — `type="color"` only ever
  produces a real #rrggbb value, so once any color's been picked there was
  no way back to the "none" default through the picker itself. New
  `properties.transparent` i18n key, reusable for any future free-text
  color field with the same gap (e.g. Lamp's own FillOff/FillOn have it
  too, not addressed here).

- 2026-09-21: Arrow (shape 2, Стрелка) implemented full-scope, the same way
  Rectangle was — a decorative annotation line, not real electrical
  equipment (new `ClassArrow`, shared `slddoc` module; no Voltage/State/
  Orientation/Ports, `connectElements`/`findConnectionTarget` both refuse it
  as an endpoint the same way they already refuse Rectangle). Reuses
  Rectangle's own `Stroke`/`StrokeWidth` fields (no `Fill` — an arrow has no
  interior) plus a new `DoubleHeaded` bool. `writeArrow` draws it as a
  single flat `<path>`, local-frame `M 0 0 h length` plus new
  `arrowChevron`'s own open two-stroke chevron at the end (and, when
  DoubleHeaded, a mirrored one at the start), wrapped in
  `transform="translate(x0,y0) rotate(angle)"` — matching the real xsde2svg
  source (`element_2.go`) exactly, confirmed against a real corpus instance
  byte-for-byte, but collapsing that source's own five separate draw
  branches (four axis-aligned special cases plus one generic/rotated one)
  into this one local-frame formula, since a horizontal chevron rotated
  0°/180° by the wrapping transform is pixel-identical to what those special
  cases compute directly. Dashed/dash-dot line styles and StrokeWidth-scaled
  arrowhead size were both left unported (documented simplifications).
  `Extract`'s new `parseArrow` recovers the two true endpoints via a
  "farthest two points in the path" heuristic (every arrowhead wing sits
  only a few units from the tip, nowhere near as far as the arrow's own
  real length) rather than replicating the real source's own five draw
  branches — verified against the real corpus (`PS_110kV_Lubnisa.svg`, a
  diagonal instance drawn via the generic/rotated branch, `rotate(-45,...)`)
  by hand-computing the expected rotated endpoint and confirming it matched
  exactly; can't reliably tell a double-headed instance apart from a
  single-headed one from geometry alone, so `DoubleHeaded` always comes back
  false from `Extract` (documented limitation). Frontend: reuses
  `diagramOps.POINTS_BASED_CLASSES`/`placeArrow` (mirroring `placeRectangle`)
  end to end — Canvas.tsx's drag-to-draw dispatch, `elementBoxes`
  click-tolerance box, DOM-direct whole-shape drag (recomputing the
  transform's own rotate angle from the two Points, since the local path
  itself doesn't change), polyline selection-highlight (shared with
  BusBarSection), and the same generic corner-handle reshape/resize
  Rectangle already gets, no Arrow-specific Canvas.tsx branch needed beyond
  the drag-to-draw dispatch and box computation. New "Annotations"-category
  palette entry (alongside Rectangle) with its own diagonal-chevron icon;
  Properties gets line color/width fields plus a Double-headed checkbox, no
  Voltage/State/Orientation. Caught and fixed a real bug while testing this
  live: `arrowChevron`'s own start-chevron formula string-concatenated a
  literal "-" with an already-negative value, producing invalid SVG path
  syntax ("l --7 -3") whenever DoubleHeaded was set — the whole element
  silently failed to render (no console error). Fixed by computing the
  signed x-delta as a real number before formatting, not string-level sign
  juggling. Verified live in the browser end to end: drag-place, select (inside/near the thin line, via the
  click-tolerance box — the exact
  click-tolerance gap Rectangle's own fill:none fix already addressed
  applies even more to a stroke-only shape), single- and double-headed
  render correctly, corner-drag reshape keeps both arrowheads correct, no
  console errors after the fix.

- 2026-09-21: Circle (shape 4) implemented full-scope, the same way
  Rectangle and Arrow were before it — backend `slddoc` module (new
  `ClassCircle`, `writeCircle` drawing a bare `<ellipse cx cy rx ry>` from
  the element's own two opposite-corner `Points` exactly like Rectangle's
  own convention — order-independent, unlike Arrow's — reusing Rectangle's
  own `Fill`/`Stroke`/`StrokeWidth` fields rather than adding new ones;
  `Extract`'s own `parseCircle` reads `cx`/`cy`/`rx`/`ry` straight off the
  bare tag, the same direct-attribute approach `parseRectangle` uses, no
  "farthest two points" heuristic needed the way Arrow's own `parseArrow`
  required), a new "Circle" entry in `base.xml`'s own "Annotations"
  category (template-less, like Rectangle/Arrow — its size varies per
  instance and it isn't real electrical equipment, so `Render` draws it
  straight from `Points` instead of template substitution). Frontend:
  widened `POINTS_BASED_CLASSES`/`connectElements`'s decorative-shape guard
  to include Circle, new `placeCircle` (mirrors `placeRectangle` exactly,
  same `RECTANGLE_DEFAULTS`); Canvas.tsx gets a `CIRCLE_SHAPE` drag-to-draw
  entry, an ellipse drag-preview, an ellipse `elementBoxes` click-tolerance
  box (a Circle's own box is its bounding box, not a true ellipse hit-test —
  close enough for the fallback), a `cx`/`cy`-based `dragElementsInDom`
  branch (unlike Rectangle's own `x`/`y`, since `writeCircle` renders a
  center-based `<ellipse>` rather than a corner-based `<rect>`), an ellipse
  selection-highlight and reshape-preview (rather than falling back to
  Rectangle's generic box highlight, so a Circle's own selection marker
  reads as a real ellipse outline, not a bounding rectangle), and the same
  corner-handle drag-to-resize Rectangle already gets. New "Annotations"
  palette entry with its own dashed-ellipse icon (`elementIcon.ts`);
  Properties gets the same Fill/Border color/Border width fields as
  Rectangle, reusing its exact `properties.rectangleFill`/`rectangleStroke`/
  `rectangleStrokeWidth` i18n keys rather than duplicating "circle"-prefixed
  ones, since the semantics are identical — including the same "Transparent"
  fill-reset button. Also fixed the same gap on Lamp's own FillOff/FillOn
  color pickers while addressing it for Circle, at the user's own request:
  `type="color"` can't represent LAMP_DEFAULTS' own `fillOff: 'none'` once a
  real color's been picked, so both pickers get their own "Transparent"
  button too. Verified live in the browser end to end: drag-place, select
  via interior click on the `fill:none` shape (the `elementBoxes`
  click-tolerance fallback), whole-shape drag, corner-drag resize, Fill
  color change plus the Transparent button resetting it back to a hollow
  outline, copy/paste via the right-click menu, delete — all against a
  disposable scratch diagram, cleaned up afterward; a stale `go run`
  backend process left over from before this session's backend changes was
  caught (it reported a false "symbol library missing shape (s): 4" render
  warning) and restarted.

- 2026-09-21: Cable connector (shape 56) implemented. Unlike
  Rectangle/Arrow/Circle, this is a real two-terminal electrical device (a
  cable termination/splice symbol), decoded from the real xsde2svg source (`element_56.go`)'s own relative-path formula
  into an open two-line
  chevron flaring outward from each end of a fixed vertical stem — visually
  similar to Arrow's own open chevron, just unconditionally at both ends
  rather than gated by DoubleHeaded. Implemented as a plain fixed-geometry
  template symbol, the same pattern Junction point (7)/Wire jump (14)
  already use: new `ClassCableConnector` (shared `slddoc` module),
  `shapeName["56"]`, a new `base.xml` entry in the "Wiring" category with
  real terminals at (0,-10)/ (0,10) (same convention as Breaker/
  Disconnector), and `Extract` support wired straight into the existing
  `parseTwoPortDevice` helper (`elementDataTypes`/`twoPortShapes`) — no new
  parse function needed, since its own geometry's dominant-axis extremes
  land exactly on its two terminals. No frontend code changes were needed
  at all: Properties' generic Voltage/Orientation/Mirror fields, the
  palette's generic template-preview icon, and Canvas's generic symbol
  placement/rotation/rerouting all already handle a plain no-State/
  no-Points/no-Fill symbol like this one, the same way they already handle
  Junction point/Wire jump — only `ElementClass` (frontend types) and the
  `elementCatalog.name.56` i18n key needed adding. Verified live in the
  browser end to end, against a disposable scratch diagram: placed via the
  Wiring palette (icon renders the chevron-flare geometry correctly),
  selected (real terminal markers at both ends), rotated 90° (terminals
  follow), assigned a voltage class (color updates), dragged, and
  Ctrl/Cmd-click-connected to a nearby Breaker — confirming it behaves as a
  genuine electrical endpoint, unlike the three prior decorative shapes —
  cleaned up afterward; a stale `go run` backend process left over from
  before this session's own backend changes was again caught and restarted.

- 2026-09-21: Short-circuiter (shape 398) implemented. Decoded from the real
  xsde2svg source (element_398.go)'s own relative-path formulas: a
  single-terminal grounding-type switching device, structurally close to
  Ground switch (54) — a fixed tapered earth symbol at the top, one real
  electrical terminal at the bottom, and a State-driven pivot rod bridging
  the gap between them. Closed draws the rod as a straight bar bridging the
  terminal to the earth symbol above it (an intentional short to ground);
  Open pivots the rod away at the top, marked with a small circle at the
  pivot, the same convention Sectionalizer (164) already uses for its own
  open contact. Both states also draw a small filled arrowhead next to the
  rod, matching the real source. Only two real states exist (the real
  source's own state field is a plain boolean, no Intermediate), so its
  State dropdown offers only Open/Close, the same treatment Sectionalizer
  already gets. The real source's own mirror flag, with its own separate
  geometry formulas for the mirrored case, was not ported — this schema's
  generic Mirror property already flips any symbol's template the same way,
  making a second explicit geometry unnecessary. Backend: new
  ClassShortCircuiter (shared slddoc module), shapeName entry, a new
  base.xml symbol in the Switching devices category with one terminal at (0,10) (grid-aligned the same way Ground
  switch's
  own terminal is, with
  the lead stub shortened to match), and Extract support via a new
  parseShortCircuiter mirroring parseGroundSwitch exactly (same known gap:
  an unrotated instance is not yet supported). Frontend: added to
  SWITCHING_DEVICE_CLASSES and TWO_STATE_CLASSES, and given the same
  default-Open-state plus default-180-degree-orientation treatment Ground
  switch already gets, generalized from a GroundSwitch-only condition to
  cover both classes (renamed GROUND_SWITCH_DEFAULT_ORIENT/STATE to
  GROUND_TYPE_DEFAULT_ORIENT/STATE) — so a freshly placed one does not read
  as already shorted to ground. Verified live in the browser end to end,
  against a disposable scratch diagram: placed via the Switching devices
  palette (icon renders correctly), open state shows the pivoted rod with
  the ground symbol dangling below (matching the default 180-degree
  orientation), toggled to Close in Properties and confirmed the rod
  becomes a straight bridging bar, and Ctrl/Cmd-click-connected to a nearby
  Breaker — confirming it behaves as a genuine electrical endpoint — cleaned
  up afterward.

- 2026-09-21: Short-circuiter (shape 398)'s Open/Closed state geometry
  corrected, at the user's own explicit request: rather than the real
  source's own literal pivot geometry (pivoting near the top, next to the
  ground symbol), the state-driven tick/circle, pivot rod, arm, and
  arrowhead are now reused verbatim from Sectionalizer (164)'s own
  template, so the two shapes render identically for both states apart
  from the top structure — Sectionalizer has a second real terminal with
  its own fixed tick there, Short-circuiter has the fixed tapered ground
  symbol instead. Verified live in the browser by placing both shapes side
  by side at the same orientation and state and confirming the rod/circle/
  arrow geometry lines up exactly.

- 2026-09-21: Short-circuiter (shape 398)'s Open/Closed state geometry
  corrected again, reverting the previous entry above: the user clarified
  the pivot circle belongs on the ground-symbol side, not the terminal
  side, matching the real source's own pivot direction after all (a real
  short-circuiter's blade is permanently hinged next to the grounded
  structure, not the live conductor). Rather than re-deriving the geometry
  by hand a second time, this was instead confirmed directly against a
  real xsde2svg corpus export (element id 1015 in PS_110kV_Lubnisa.svg,
  data-name "KZ-110 T-2 f.A" — the same device the user's own reference
  screenshots showed) and against element_398.go's own partClosed/
  arrowClosed formulas for the Closed state, then translated byte-for-byte
  into this editor's own local coordinate frame. Verified live in the
  browser at both orient 0 and 90 degrees against the user's own reference
  images: Open shows the terminal cap, diagonal pivoting rod with its
  circle marker next to the ground symbol, and filled arrowhead; Closed
  shows a straight bar with the arrowhead, matching exactly.

- 2026-09-21: Short-circuiter (shape 398) two further corrections, both at
  the user's own explicit request. First, the Open-state blade now swings
  counter-clockwise instead of clockwise — this template's default now
  uses element_398.go's own xMirror==1 geometry (the mirrored branch)
  rather than its xMirror==0 one, since this editor's own generic Mirror
  property already covers the un-mirrored look for whichever placed
  instance needs it, the same way every other symbol here handles mirroring.
  Second, the Closed state gets a new fixed-contact tick ("M -5 -18 h 10")
  right where the rod meets the earth symbol, matching Sectionalizer's own
  convention of a tick for Closed where Open shows a circle at that same
  spot — previously Closed showed nothing there at all. Also fixed a real
  Extract bug caught by the user from a corrected real corpus sample: unlike
  most switching devices, this shape's own State isn't a plain data-state
  attribute on a path — the real source wraps its two alternate geometries
  in their own sibling <g data-state="0|1" visibility="visible|hidden">
  groups, the same convention parseSectionalizer already handles, and the
  previous parseShortCircuiter used the generic parseState helper, which
  only looks at path-level data-state attributes and would have silently
  returned no State at all for every real extracted instance. parseState
  was replaced with the same visible-group-scanning logic
  parseSectionalizer already uses. Verified live in the browser (both
  state/orientation changes) and via a scratch Extract test against the
  user's own corrected real corpus markup, confirming State comes back as
  0 from the visible group instead of nil.

- 2026-09-21: Short-circuiter (shape 398) two more corrections to its own
  arrowhead, both at the user's own explicit request, comparing directly
  against Sectionalizer (164) placed side by side in the browser. First,
  the arrowhead's own direction was flipped back to element_398.go's
  xMirror==0 orientation (the rod above it stays on xMirror==1, from the
  previous entry) — the previous fix only got this half right, since the
  default 180-degree placement orientation flips which way an xMirror==0
  arrowhead reads, and that flip hadn't been accounted for. Second, the
  arrowhead's own position was moved off the rod itself onto a short arm (matching Sectionalizer's own
  arm+arrowhead-at-the-tip composition — see
  that symbol's own template), replacing the small tick that used to sit
  directly on the rod; this is a deliberate departure from
  element_398.go's own compact arrowhead-near-the-rod placement, at the
  user's request, for visual consistency with Sectionalizer. Also updated
  the palette icon: Short-circuiter (398) now gets the same cosmetic 180
  degree ICON_ROTATION spin Ground switch (54) already has, since its own
  raw, unrotated template also reads backwards in a preview with no orient
  of its own to lean on (earth symbol at the top instead of the bottom,
  matching the shape's own GROUND_TYPE_DEFAULT_ORIENT placement default).
  Verified live in the browser: the palette icon now shows the earth
  symbol at the bottom, and a fresh instance placed side by side with
  Sectionalizer, both in Open state, shows matching rod/circle/arm/
  arrowhead composition and arrowhead direction.

- 2026-09-21: Short-circuiter (shape 398)'s Open rod deflection angle
  corrected, at the user's own explicit request, to match Sectionalizer (164)'s own deflection exactly: dx:dy of 6:18
  (from Sectionalizer's own
  "M -6 -9 l 6 18"), replacing element_398.go's own h2:y6 constants (7:16) — the real source's own angle read too steep
  next to
  Sectionalizer's shallower one. The rod's own overall length also grew to
  match (both Closed and Open now span the full 18 units from the pivot
  circle at the earth-symbol end down to the terminal-adjacent end,
  instead of 16), so the arm (still off the rod's own midpoint) and its
  own arrowhead shifted from y=-8 to y=-9 to stay centered on the new,
  slightly longer rod. Verified live in the browser: a fresh instance
  placed at 90 degrees next to a fresh Sectionalizer, both in Open state,
  now shows a visually matching shallow diagonal.

- 2026-09-21: Package substation (shape 385, KTP) implemented, at the
  user's own request, reversing an earlier decision that had marked shapes
  385/386 out of scope for this editor's "equipment with terminals" model.
  It is a facility-level pictogram, not switchgear in the usual sense, but
  the real xsde2svg source still gives it a genuine voltage-driven color
  and exactly one real electrical terminal, so it was implemented as real
  equipment with a single Port. It has two real appearance variants (NType): 0 draws a 36-unit outer square, an 18-unit
  inner rectangle, and
  a short lead stub above the top edge (the terminal's own position); 1
  draws a plain downward-pointing triangle instead. Since NType leaves no
  other trace in a real export, an explicit data-ntype attribute was added
  to the real xsde2svg converter's own source (element_385.go, a separate
  sibling repo) so it can be recovered on Extract; while implementing this
  a real corpus file with a newer xsde2svg version already carrying this
  same attribute was found, confirming the chosen attribute name
  independently matched an already-deployed convention, and also revealing
  a transcription error in an initial hand-derived reading of the
  triangle's own real path formula (its apex sits at local (0,18), not at
  the anchor) — corrected before shipping. Backend: new
  ClassPackageSubstation and a new NType field (shared slddoc module,
  reused generically enough that any future shape needing a similar
  "real appearance variant" flag can use the same field), a bespoke
  writePackageSubstation render function (its own two variants are
  structurally different XML, not something a static {state:...} template
  could express, same reasoning PowerTransformer's own bypass uses), and
  Extract support via parsePackageSubstation. Abonent (fills the inner
  shape solid) and Tech.Closed (dashes the outline) reuse the existing
  Fill/State fields rather than adding dedicated ones. Frontend: Properties
  gets an Appearance (Box/Triangle) dropdown, a State (Solid/Dashed)
  dropdown, and a Fill color picker with the same Transparent-reset button
  Rectangle/Circle already have; a new palette icon at the shape's own real
  local proportions. Also fixed a real hit-testing gap found while testing
  this shape's own triangle variant: Canvas.tsx's own click-tolerance
  `elementBoxes` fallback only looked for a wrapping `<g>` element, so any
  bypass-template shape that renders as a bare tag instead (this shape's
  own NType 1, joining Rectangle/Circle/Arrow) never got a box and was
  unclickable except by hitting its own thin 1px stroke exactly — the
  lookup no longer restricts by tag. Verified live in the browser: both
  variants render correctly, the interior-click fix works for both, the
  Fill/State/Appearance controls all work (including the Transparent
  button), and Ctrl/Cmd-click-connecting to a nearby Breaker confirms the
  terminal behaves as a genuine electrical endpoint.

- 2026-09-21: Fixed a real Extract bug for Package substation (385),
  reported directly against a real production element (Distributed
  grid.svg, element id 148790560) that Extract failed to recognize.
  `parsePackageSubstation` required the real source's own `rotate()`
  transform to recover the element's anchor, but xsde2svg only emits
  `rotate()` when the angle is non-zero — a real unrotated instance has no
  transform at all. Added `substationAnchorFromGeometry` (shared slddoc
  module): recovers the anchor from the outer `<rect>`'s own center for
  the box variant, or the bare `<path>`'s own first "M x y" point for the
  triangle variant, whenever no `rotate()` is present. Verified against the
  user's exact reported element.

- 2026-09-21: Implemented Enclosed transformer substation (ZTP, shape

386) — the same facility-level-pictogram family as Package substation (385), a fixed 36-unit outer square around an
     always-drawn downward
     triangle (apex at local (0,18), the same corrected formula 385's own
     triangle variant uses), but with only one appearance (no NType) and no
     drawn lead stub (confirmed against the real source, element_id386.go: no
     `canvas.Line` call anywhere). Reuses Fill (the triangle's own interior)
     and State (dashes the outline) identically to 385, and the same
     `substationAnchorFromGeometry` unrotated-instance fallback added above.
     Backend: new ClassEnclosedSubstation and a bespoke
     writeEnclosedSubstation render function, Extract support via
     parseEnclosedSubstation. Frontend: Properties gets the same State (Solid/Dashed) dropdown and Fill color picker 385
     has, but no Appearance
     dropdown (there's no variant to pick); a new palette icon (outer square
     plus the same triangle). Terminal placed at local (0,-20), confirmed by
     direct user answer (one real electrical terminal, same as 385). Verified
     live in the browser: placement, interior-click selection (confirming the
     385 elementBoxes fix also covers this shape's own `<g>`-wrapped
     rendering), all Properties controls, and Ctrl/Cmd-click-connecting to a
     nearby Breaker.

- 2026-09-21: Added an optional overlay label (Element.PropertyText) to
  Package substation (385) and Enclosed substation (386), matching a real
  source update the user made to xsde2svg (element_385.go/element_id386.go):
  every real instance can carry a short centered text label (e.g. a
  transformer's own power rating, "160") drawn in white/17px/Arial, staying
  upright and centered on the shape regardless of its own Orientation/
  Mirror — confirmed against real corpus instances carrying both a
  non-zero rotation and a label at once. This editor's own Render keeps
  every symbol element's translate+rotate+mirror as one combined transform (relied on by Canvas.tsx's own
  click-tolerance
  box and drag-in-DOM logic)
  rather than splitting it into nested groups the way the real source now
  does, so the label is instead given its own local counter-transform that
  cancels the parent's rotation/mirror to the same visual effect. Also fixed
  a real Extract bug uncovered while wiring this up: `parsePackageSubstation`/
  `parseEnclosedSubstation` only checked the outer node's own `transform`
  attribute for Orientation, but the real source now nests its rotate ()
  transform one level inside (matching how `parseTwoPortDevice` already
  handles other shapes that can do the same) — every real rotated instance
  was silently losing its Orientation. Fixed by searching descendants for
  the transform (`firstAttrDescendant`) and always deriving the anchor from
  geometry (rotate-invariant) rather than the previous two-branch fallback.
  Frontend: both shapes' Properties get a new "Label text" field. Verified
  live in the browser: text renders correctly at 0°, and stays upright
  after setting Orientation to 90° and enabling Mirror together, for both
  the box and triangle (NType 1) variants of 385 and for 386; dragging a
  labeled element keeps the label attached and upright throughout.

- 2026-09-21: Implemented Cable joint/coupling (shape 32) — a real
  two-terminal electrical device marking where two cable segments are
  spliced. Checked 500+ real corpus instances across 17 files before
  implementing: every single one uses the same plain geometry (a vertical
  stem split by a gap, with an unfilled triangle mark in the gap, no text),
  so only that confirmed look was ported — the real source's own alternate
  CustomView appearance and optional phase-color fill on the triangle have
  no real corpus instance to confirm against and were left unmodeled, a
  real instance using either extracts with this same plain look instead.
  Drawn from a plain fixed local-coordinate template, the same way Cable
  connector (56) already is; terminals sit at (0,-12)/ (0,14), asymmetric
  around the anchor by design, matching the real source's own geometry
  exactly (its own default branch shifts its drawn geometry one unit below
  the element's true anchor before drawing). Fits the shared `slddoc`
  module's existing `parseTwoPortDevice` Extract helper exactly, so no new
  parse function was needed — verified against both a rotated and an
  unrotated real corpus instance. Verified live in the browser: palette
  icon, placement, selection, Orientation/Mirror, and Ctrl/Cmd-click
  connecting to a nearby Breaker (the terminal behaves as a genuine
  electrical endpoint, and the connector follows correctly when rotated
  after the fact).

- 2026-09-21: Junction point (7) gained real per-instance Radius and Fill,
  after the user asked to check a real corpus instance with a filled dot
  and a non-default radius. Checked 9895 real corpus instances across
  every example file: ~65% draw a dot filled with their own voltage color,
  ~35% draw a "hollow" one instead (filled with the page's own background
  color — the real source's own `bussed_link` case), and the radius varies
  meaningfully (2/3/4/5/8/11 all seen) — none of which this project's own
  long-standing hardcoded r=3/unfilled template captured. Both are now real
  Element fields, editable in Properties, with that same hardcoded look
  kept as the *default* (so an already-placed/-saved junction point's own
  look doesn't change) — Extract now sets both explicitly from a real
  instance's own r/fill instead of discarding them. Also gained an
  attached text label: some real instances carry a ParamText/SubscriptName
  `<text>` beside the dot, in 9 distinct real position/alignment combos —
  rather than a bespoke position-matrix field (the approach already used
  for Package/Enclosed substation's own simpler, single-position label),
  Extract now synthesizes an ordinary standalone Label from it (`For` set
  to the junction's own id), reusing this schema's already-built Label
  editing wholesale, at the user's own explicit choice between the two
  approaches. Doing so needed a real source change: every real xsde2svg
  export found still draws a junction point as a bare
  `<circle data-type="7">` with its own optional `<text>` as a separate,
  unlinked sibling, giving Extract no reliable way to associate the two —
  `element_7.go` was restructured (at the user's own request) to wrap both
  in a shared `<g id data-type="7">`, the same fix already made for
  Package/Enclosed substation (385/386); `parseJunctionPoint` supports both
  the older bare-circle form (every real corpus instance currently on
  disk) and the new wrapped one. Verified live in the browser: a custom
  Fill color and Radius render correctly, and the Transparent button
  correctly clears back to a hollow look.

- 2026-09-21: Fixed two real Extract bugs on Package/Enclosed substation (385/386), reported directly against real
  production elements. First:
  Fill (the real source's own Abonent flag, filling the inner rectangle/
  triangle solid) was wired into rendering from the start but never
  actually recovered by Extract, so a real filled instance (id 148788827)
  silently lost its own fill on extraction — fixed via a new
  `substationFill`, reading it back from the inner rect's/triangle path's
  own drawn fill. Second, per the user's own explicit request: replaced
  385's own single-purpose `data-ntype` export attribute with a generic
  `data-property="key:value;..."` one (`internal/modus/element_385.go`/
  `element_id386.go`, the same lightweight grammar `style="..."` already
  uses) that now also carries Tech.Closed (the dashed-outline state) for
  both shapes — previously unrecoverable on Extract at all despite already
  being wired into rendering. The older, single-purpose `data-ntype` is
  still read as a fallback, since a real, independently-generated xsde2svg
  v1.4.12 corpus export was found to already carry it before this change.

- 2026-09-21: Gave Lamp (106) the same attached-label fix Junction point (7) got earlier today, for the identical
  reason —
  the user pointed out a
  real corpus instance with a `<circle data-type="106">` followed by an
  unlinked `<text>` sibling Extract couldn't associate with it.
  `internal/modus/element_106.go` got the same shared-`<g>` restructuring
  already made for Junction point, and `parseLamp` now supports both the
  older bare-circle form (every real corpus instance currently on disk)
  and the new wrapped one — the actual lookup logic (`firstCircleChild`)
  and the label synthesis (`parseAttachedLabel`) are shared helpers, not
  duplicated, since both shapes' own fix is identical. Verified against
  scratch tests covering both the bare and grouped forms.

- 2026-09-21: Made FaultPassageIndicator's (320003) own centered "FPI"
  label editable — it was a fixed literal directly in base.xml's own
  template, and unlike Junction point's/Lamp's own labels this shape has
  no real source counterpart to recover at all (element_320.go's own
  custom-element case for this shape draws no text of any kind — "FPI" was
  always purely this project's own convention). Backed by
  Element.PropertyText, the same field 385/386 already use, with a new
  admin-configured default instead of a hardcoded literal:
  `config.Config.Indicators.DefaultFPIText` (`indicators.default_fpi_text`
  in `config/sld-editor.yaml`, "FPI" out of the box), exposed via
  `GET /api/config` as `defaultFpiText` and threaded through
  `internal/slddoc.Render`'s new `defaultFPIText` parameter. A freshly
  placed instance's own PropertyText is now seeded from that server value
  explicitly (`diagramOps.placeElement`'s own `fpiDefaults`) rather than
  left unset to rely on Render's own fallback silently. Considered making
  the default locale-aware (an i18n dictionary entry) instead, but this
  project's other config-driven legends (state_colors, position_states,
  ...) are already single, non-locale-aware install-wide values, so kept
  this consistent with that precedent rather than introducing a new one.
  Verified live in the browser: a freshly placed instance's own Properties
  panel already shows the configured "FPI" as a real (not placeholder)
  value, and editing it re-renders correctly.

- 2026-09-21: Added gzip response compression (`internal/api/server.go`,
  `github.com/gin-contrib/gzip`, pinned to v1.0.1 — the latest version
  forces a Gin upgrade that transitively pulls in unrelated, heavy
  dependencies like a QUIC implementation and a MongoDB driver, so stayed
  on the older one that doesn't) — the first step toward reducing the
  frontend/backend traffic a big diagram over a slow connection generates,
  per the user's own report of long delays adding/editing elements in a
  large diagram. Every browser already sends `Accept-Encoding: gzip` and
  decompresses transparently, so this needed no frontend change at all.
  Verified against a real 2530×1610 diagram from this project's own
  `diagrams/` directory:
  its own `/api/render` response shrank from 33,940 bytes to 3,571 bytes
  actually transferred (~89% smaller), via the Performance API's own
  `encodedBodySize`/`decodedBodySize`. Only compresses the response
  direction (backend to frontend) — the diagram JSON the frontend posts up
  on each edit is untouched, since that would need the frontend to
  compress it itself; a bigger, separate change (see TODO.md's own
  "Reducing frontend/backend traffic" section for that and the other,
  higher-effort option considered: incremental/patch-based re-rendering
  instead of a full diagram+full SVG round trip on every edit).

- 2026-09-22: Added an `-open-browser` CLI flag (`cmd/sld-editor/main.go`,
  default off) that, once the server starts listening, opens the editor's
  URL in the user's default browser via `github.com/pkg/browser`
  (`http://localhost:<port>`, the port parsed from `server.bind`) after a
  1-second delay to give the HTTP listener time to come up. Convenience
  for local/desktop use (`go run ./cmd/sld-editor -open-browser`, or a
  built binary run the same way) so the app doesn't have to be manually
  opened in a browser tab every time it's started; has no effect on a
  headless/server deployment that doesn't pass the flag.

- 2026-09-22: Added shape 113 (Объемная кнопка/3D button) — a purely
  decorative annotation widget (no Voltage/Ports/State, never a
  connectElements/routing endpoint, same as Rectangle/Circle/Arrow), drawn
  from its own two Points the same drag-two-corners way as those three, but
  `<g>`-wrapped with an attached centered label (reuses `Element.PropertyText`
  for the text, plus two new fields, `TextColor`/`Bold`, since real corpus
  shows both genuinely varying per instance — a dark box with plain white
  text vs. a light box with bold dark text — confirmed against two real
  corpus instances, "Журнал событий"/Event log and "События по фидеру"/Feeder
  events). Real corpus never shows a `data-state`/real voltage on one despite
  `element_113.go` computing both, and every instance found uses one fixed
  look rather than a Closed-driven toggle, confirming it's a static
  navigation/action button, not anything reflecting live switching state —
  State/data-fill/data-voltage were deliberately not modeled.
  `slddoc`: `ClassButton`, `writeButton` (bypass render function, matching
  real xsde2svg's own `<g data-type="113"><rect/><text/></g>` markup exactly,
  fixed 23px Arial matching every real corpus instance), `parseButton` for
  `Extract`. Frontend: `placeButton`/`BUTTON_DEFAULTS` (transparent fill by
  default, matching Rectangle/Circle's own convention — not corpus's usual
  solid background), added to `POINTS_BASED_CLASSES` and every Canvas
  drag-to-draw/reshape/highlight/hit-test spot Rectangle already had, a
  `base.xml` palette entry ("3D button", Annotations category) with a new
  `elementIcon.ts` preview, a Properties panel section (Text/Fill/Stroke/
  Stroke width/Text color/Bold — reusing Rectangle's own Fill/Stroke i18n
  keys and "Transparent" reset button, and Label's own Bold key), and new
  i18n keys (`elementCatalog.name.113`, `properties.buttonText`,
  `properties.buttonTextColor`) in both `en.ts`/`ru.ts`. Verified with
  `go build`/`vet`/`test` (`slddoc` + `backend`), `npx tsc --noEmit`, and a
  full round trip via the live app (placed, saved, reloaded) plus a
  standalone `Extract` check against both the app's own saved output and the
  two real corpus files — all extract back byte-for-byte matching Fill/
  Stroke/TextColor/Bold/text, no skipped/failed shapes.

Also fixed an unrelated stale build in the sibling `sld-svg` repo (`cmd/svg-sld/svg-sld.go`), discovered while testing:
its own call to
`slddoc.Render` hadn't been updated for the `defaultFPIText`/
`fpiStateColorLegend` parameters the shape-320003/FPI work added — see that
repo's own `RELEASE.md`.

- 2026-09-22: Fixed `Extract`'s own `parseGroundSwitch` (`slddoc` module):
  it unconditionally required a real GroundSwitch (shape 54) instance to
  carry a `rotate()` transform, so a real instance placed at the default (unrotated) orientation — a completely normal
  case, not an edge case —
  silently failed to extract (`no rotate() transform (unrotated ground
switches are not yet supported)`), reported by the user against two real
  instances (ids 2509/2550, "2ЗР СВ-35"/"1ЗР СВ-35") in
  `sld-svg/examples/sld/PS_110kV_Krestsci.svg`. When no transform is found,
  the anchor is now instead recovered from the drawn path's own geometry:
  `element_54.go`'s own first path always starts at a fixed offset from the
  true anchor (`M x y+yx v -tail ...`), and — since `yx`/`tail` are both the
  same `Scale(scaleChosed, ...)` factor of fixed source constants (12/9) —
  their ratio (0.75) holds regardless of a given diagram's own scale, so
  `yx` is recovered from the path's own drawn `tail` segment length without
  needing to know that scale factor. Verified the ratio holds byte-for-byte
  against all 2856 real corpus instances found carrying a `rotate()` (whose
  true anchor is independently knowable from that transform's own center),
  confirming no real instance uses the source's other two draw variants (ShortDraw/CustomView "ЗОН-10_7", whose own
  yx/tail ratios differ) instead
  of the modeled plain one; re-extracting the full ~4200-instance corpus now
  shows zero failed shape-54 extractions (previously 7 silently unrecovered
  unrotated instances across it), and the two ids the user reported now
  extract at (738,781)/ (821,778) — matching by hand-derivation from their
  own state-indicator sub-path too.

- 2026-09-22: Added shape 335 (Road) — a purely decorative geographic
  background line (no Voltage/Ports/State, never a connectElements/routing
  endpoint, same as Rectangle/Circle/Arrow/Button). Unlike those four's own
  fixed-two-point conventions, a Road's geometry is an arbitrary multi-vertex
  `Points` polyline, the same convention `BusBarSection` already uses —
  real corpus shows real instances genuinely bending through several points.
  Reuses the existing `Stroke`/`StrokeWidth` fields (both vary per real
  instance — orangered/blue/royalblue/white, widths 8/10/12 — confirmed
  against real corpus), no new fields needed at all. `slddoc`: `ClassRoad`,
  `writeRoad`/`parseRoad` reuse the existing `writePolyline`/`parsePointList`
  helpers directly (a real instance is a bare `<polyline>`, no wrapping `<g>`
  and — unlike a real busbar's own bare polyline — no `data-name` either,
  matching `element_335.go` exactly). Frontend: `placeRoad`/`ROAD_DEFAULTS`
  (white stroke, width 8 — a real instance is never actually drawn as thin
  as the generic width-1 fallback), added to `POINTS_BASED_CLASSES` and
  every Canvas drag-to-draw/reshape/highlight/hit-test spot `BusBarSection`
  already had (the selection highlight/drag-in-DOM/corner-handle code, not
  Rectangle/Button's own bounding-box code — a Road is a genuine polyline,
  not a box), a `base.xml` palette entry ("Road", Annotations category) with
  a new `elementIcon.ts` preview, a Properties panel section (Stroke color +
  width, reusing Arrow's own i18n keys), and a new `elementCatalog.name.335`
  i18n key in both `en.ts`/`ru.ts`. This editor can only draw a *fresh* Road
  as a straight two-point line (the same limitation a fresh Busbar section
  already has); while fixing this, noticed and fixed a real gap in the
  Button (113) work from earlier today — its own points weren't shown in
  Properties' numeric point-editing list at all, drag handles on canvas
  only — fixed by adding both Button and Road to that list. Verified with
  `go build`/`vet`/`test` (`slddoc` + `backend`), `npx tsc --noEmit`, a
  standalone `Extract` check against 153 real corpus Road instances (zero
  failures, geometry/stroke/width all matching), and a full round trip via
  the live app (drawn, saved, reloaded, dragged — the dragged polyline's
  own points shifted by exactly the drag delta) plus an `Extract` check
  against the app's own saved output.

- 2026-09-22: Made the Elements panel's own layout (which groups exist, in
  what order, and what's in each) fully config-driven, replacing three
  different mechanisms that used to determine it (a per-symbol `category`
  attribute in `base.xml`, plus the "Wires" and "Text" sections' own
  hardcoded position/contents in `ElementsPanel.tsx`) with one: a new
  `palette:` section in `config/sld-editor.yaml`. `internal/elements.Symbol`
  no longer carries `category` at all — a Symbol is now a pure shape/class/
  name/template/terminals definition. `config.Config.Palette` is an ordered
  list of `PaletteGroup` (`name` + `items`), covering every kind of palette
  button, not just equipment — "Wires"/"Text" are ordinary groups now, not a
  special case. Every item is a bare xsde2svg `ObjectType` code — one single
  vocabulary, not a mix of codes and human-readable names: a real element
  shape, one of 4 fixed connector-kind codes (`"21"`/`"22"`/`"23"`/`"28"` for
  BusWork/OverheadLine/CableLine/LinkToObject — the same codes
  `internal/slddoc.Render` already uses for a rendered connector's own
  `data-type`), or Label's/DigitalDevice's own codes (`"5"`/`"134"`).
  `elements.Library.ValidatePalette` checks every item against those fixed
  codes or the loaded Symbols, called from `main.go` right after loading the
  element libraries — a typo in `palette:` fails loud at startup, the same
  way an unresolvable `elements.libraries` path already does. `/api/config`
  now also returns `palette`. Frontend: `ElementsPanel.tsx` renders
  `config.palette` as one generic list of collapsible groups instead of a
  hardcoded "Wires" section, hardcoded "Text" section, then category-grouped
  equipment — a new `lib/paletteItem.ts` (`classifyPaletteItem`) mirrors the
  backend's own code-based classification exactly. The default
  `config/sld-editor.yaml` (and the untracked local `sld-editor-debug.yaml`)
  reproduce today's exact layout, so this is a pure refactor, not a visible
  change — reordering the palette going forward is just editing that YAML
  file's own `palette:` list, no code change. Verified with `go build`/
  `vet`/`test` (all three `ValidatePalette` cases plus the existing
  `elements`/`api` suites), `npx tsc --noEmit`, a startup smoke test
  confirming `ValidatePalette` accepts the real config, and a live browser
  check confirming the rendered group/item order and every button's own
  label match byte-for-byte before and after the refactor — plus a live
  reorder test (moving "Indicators" to the front of `palette:` and
  restarting) confirming the panel actually reflects a config change with
  no code touched.

- 2026-09-22: Added shape 292 (Post-type pole) — a purely
  decorative structural marker on a pole-by-pole layout diagram, not real
  electrical equipment (no Ports/Voltage/State, never a connectElements/
  routing endpoint — same as Rectangle/Circle/Arrow/Button/Road). Unlike
  those five, it's a single anchor+orient shape (click-to-place, like Lamp/
  JunctionPoint), not Points-based, drawn as a bare `<rect>` or `<circle>`
  (`Element.Square` selects which — the real source's own three-way
  Material/StyleTow/FillTow branching always collapses to just those two
  visual outcomes either way) with no wrapping `<g>` and no `data-name`
  (same gap Road's own source has). Reuses `Radius` (doubling as the square
  variant's own half-width — the real source's own Radius/w constants
  always share one value) and `Fill`/`Stroke` (unset falls back to "none"/
  "gray", the real corpus's own dominant look); `StrokeWidth` isn't
  modeled — the real source hardcodes 1, no per-instance variance to
  justify a field. `Orient` still round-trips a real instance's own
  `rotate(angle,x,y)` for fidelity, but is visually inert either way (a
  circle has no orientation; an axis-aligned square is 4-fold symmetric,
  and this editor only ever places one at 0/90/180/-90) — Properties hides
  both Orientation and Mirror entirely, the same treatment Lamp's own
  equally-inert Orientation already gets. `slddoc`: `ClassPostPole`,
  `writePole`/`parsePole`. Frontend: `placeElement`'s own defaultVoltage
  seeding excludes PostPole (matching Lamp/FaultPassageIndicator's own
  exclusion — not real electrical equipment), `POLE_DEFAULTS` (visible
  gray/transparent marker instead of blank), a dedicated click-tolerance
  box in Canvas's own `elementBoxes` (computed directly from X/Y/Radius,
  not Points, since PostPole is a single anchor — needed because its own
  Fill is very often "none", same reasoning Rectangle/Circle/Button already
  have one for) and a matching bare-tag branch in `dragElementsInDom`, a
  `base.xml` palette entry ("Post-type pole", added to the Annotations
  group in both `config/sld-editor.yaml` and the untracked local
  `sld-editor-debug.yaml`) with a new `elementIcon.ts` preview, a Properties
  panel section (Fill + Transparent reset/Border color/Radius/Square marker
  checkbox), and new `elementCatalog.name.292`/`properties.poleSquare` i18n
  keys in both `en.ts`/`ru.ts`. Verified with `go build`/`vet`/`test`
  (`slddoc` + `backend`), `npx tsc --noEmit`, a standalone `Extract` check
  against 2961 real corpus Post-type pole instances (zero shape-292
  failures; the 4 total failures found in that same run were pre-existing
  PowerTransformer edge cases, unrelated), and a full round trip via the
  live app (placed, selected, toggled Square live in the DOM, saved,
  reloaded) plus an `Extract` check against the app's own saved output.

- 2026-09-22: Properties' own "Name:shape" type line (e.g. "Power
  transformer:47" — the same xsde2svg `ObjectType`-code convention
  `render.go`'s own `typeComment` annotates the rendered SVG with) was only
  ever shown for an Element; a Connector, Label, or DigitalDevice showed no
  type at all, just a bare "ID: N" further down. Added the identical
  convention to all three: a Connector now shows its own Kind name plus the
  real xsde2svg connector-type code (e.g. "Overhead line:22" — the same
  code `internal/slddoc.Render`'s own `data-type` uses; falls back to just
  the bare name with no code for `BusbarWire`, which has none, having been
  removed as a palette choice), a Label shows "Text:5", and a DigitalDevice
  shows "Digital device:134" (both fixed codes — neither has real
  per-instance variants). New `PropertiesPanel.tsx` helper `typeCodeLabel`
  (`name` + optional `code`) used by all four kinds now, including the
  pre-existing Element case (refactored onto it, unchanged output); new
  `CONNECTOR_KIND_CODES`/`LABEL_SHAPE`/`DIGITAL_DEVICE_SHAPE` exports added
  to `lib/paletteItem.ts` (the same codes that module's own
  `classifyPaletteItem` already used internally, reused here rather than
  duplicated) and a new `connectorKind.BusbarWire` i18n key (en/ru) for the
  one connector kind that had no display name at all yet. The existing
  "ID: N" line stays unchanged for all four — a different number (the
  object's own real id) from the new type line's code, not a duplicate.
  Verified with `npx tsc --noEmit` and live against two real diagrams:
  every kind (Element, a `BusbarWire`/`OverheadLine` Connector, a Label, a
  DigitalDevice) showing its own correct "Type:ID" line, `BusbarWire`
  correctly falling back to no code.

- 2026-09-22: Added shape 1 (Line) — the very first xsde2svg
  `ObjectType` code, and until now the textbook example of a "generic draw
  primitive" `TODO.md` explicitly excluded by name (same "earlier judgment
  was wrong" pattern as 113/335/292 before it). A purely decorative generic
  line, not real electrical equipment (no Ports/Voltage/State, never a
  connectElements/routing endpoint — same as Rectangle/Road). Its own
  geometry is an arbitrary multi-vertex `Points` polyline (`BusBarSection`'s/
  Road's own convention), reusing `Stroke`/`StrokeWidth` (both genuinely
  vary per real instance — real corpus shows black/gray/white/red/yellow/hex
  colors, widths 1-10) with no `Fill` of its own. Unlike Road, its own color
  is never even loosely voltage-like in the real source — it comes purely
  from a line-style table. Also gained a new `Element.LineStyle` field,
  reusing `ConnectorLineStyle` (the same solid/dashed/dashDot choice a
  `CableLine` connector's own `lineStyle` already offers) but resolved
  through its own real dash values (`"6,5"`/`"9 2 2 2"` — different literal
  numbers than `CableLine`'s own `"70 20 25 20"`, confirmed genuinely used
  in ~10% of real corpus instances found; `LineStyleDotted` has no real
  source counterpart for this shape). `slddoc`: `ClassLine`, `writeLine`/
  `parseLine` (no wrapping `<g>`, no `data-name` — same gap Road's own
  source has; doesn't reuse `writePolyline` for the dash portion, the same
  "resolve the real dash string first" approach `writeNamedLine` already
  uses for a `CableLine` connector's own dash). A pre-existing test (`extract_test.go`) that used shape 1 as its own
  example of "a recognized
  shape v1 doesn't understand electrically, must be skipped" needed
  updating to reflect the new reality (extracted as a real `ClassLine`
  element now, not skipped) — its own fixture also had a non-numeric
  `id="border"` that had never mattered before since Extract never actually
  parsed that id, now fixed to a real numeric one. Frontend: `placeLine`/
  `LINE_DEFAULTS` (black/1, matching the real source's own defaults), added
  to `POINTS_BASED_CLASSES` and every Canvas drag-to-draw/reshape/highlight/
  hit-test spot `Road` already had, a `base.xml` palette entry ("Line",
  Annotations group) with a new `elementIcon.ts` preview (a plain diagonal
  thin line, distinguishing it from `BusBarSection`'s own thicker horizontal
  one), and a Properties panel section (Stroke/Stroke width, reusing Arrow's
  own i18n keys, plus a new Line style dropdown reusing `CableLine`'s own
  i18n labels but its own smaller 2-real-variant option list — `''`/Solid
  is Line's own real default, unlike `CableLine`'s own "empty means dashed"
  convention). Verified with `go build`/`vet`/`test` (`slddoc` + `backend`,
  including the updated `extract_test.go`), `npx tsc --noEmit`, a standalone
  `Extract` check against both real corpus directories found on disk (`sld`/`sld1`, ~25,900 real Line instances
  combined:
  zero shape-1
  extraction failures, dash breakdown 25078 solid/775 dashed/2 dashDot
  matching the real `stroke-dasharray` counts found by direct search almost
  exactly), and a full round trip via the live app (drawn, selected, both
  dash variants toggled live in the DOM, saved, reloaded) plus an `Extract`
  check against the app's own saved output.

Date: - 2026-09-22 — Fixed a real `Extract` mislabeling bug: a plain
Buswork connector (real xsde2svg `data-type="21"`, "Ошиновка") was being
imported as `KindBusbarWire` instead of `KindBusWork`, so Properties
showed it as "Busbar wire" with no `:21` type code instead of the correct
"Buswork:21". Root cause was `slddoc`'s own `connectorKindByType` map (the reverse of `render.go`'s authoritative
`connectorTypeCode`, used by
`Extract`'s `parseConnector`): it mapped `"21"` to `KindBusbarWire`, but
`"21"` has always been `KindBusWork`'s own code — `KindBusbarWire` has no
xsde2svg code of its own at all (it was removed as a palette choice, see
`wireKindIcon.ts`'s own doc comment, so this editor itself never produces
one; a real diagram only ever gets one via `Extract` misreading a genuine
Buswork connector, exactly this bug). Fixed the map entry, and added a
`Load()`-time legacy rewrite (alongside the pre-existing `ObjectLink`/
shape-71 rewrites) so an already-saved diagram carrying a stray
`KindBusbarWire` connector from before this fix self-heals back to
`KindBusWork` the next time it's opened, without needing a fresh
`Extract` re-import. `slddoc`: fixed `connectorKindByType["21"]`, added
the `Load()` rewrite, fixed `TestSaveLoadRoundTrip` (had silently relied
on the buggy mapping via an unchecked `KindBusbarWire` fixture — switched
to `KindOverheadLine` with an explicit `Kind` assertion), and added two
new regression tests: `TestLoad_RewritesLegacyBusbarWire` (save/load
round trip of a stray `KindBusbarWire` connector, asserts it comes back
as `KindBusWork`) and `TestParseConnector_Kind` (table-driven, all four
real connector `data-type` codes 21/22/23/28 against `parseConnector`
directly). Verified with `go build`/`vet`/`test` (`slddoc` + `backend`),
and against real production data: all 186 diagrams under `diagrams/`
load with zero errors and zero `KindBusbarWire` connectors remaining
after `Load()` (previously up to 11,867 connectors across 145 of those
files carried the mislabeled kind); confirmed live in the running app
that the specific reported connector (id 148795659, in
"Энергомониторинг_Л-5_Почеп - Л-3_Зеленая") now shows "Buswork:21" in
Properties as expected. The fix self-heals a diagram in memory on next
open, same as the pre-existing legacy rewrites, but only persists to
disk on that diagram's next explicit save — the affected on-disk files
were not proactively batch-resaved.

Date: - 2026-09-22 — Ported xsde2svg shape 320001, (Powerflow direction), a purely decorative status indicator: a single
bold arrow glyph ("→"/"←", chosen by a two-way State toggle) drawn at its
own anchor and rotated by the ordinary Orientation mechanism — no
electrical Ports/Voltage of its own, so it's never a valid
connectElements/routing endpoint, same status as Line/Road/PostPole.
Added to the Elements panel's "Indicators" group alongside Lamp/Digital
device/Fault passage indicator. `slddoc`: new `ClassPowerflowIndicator`,
`writePowerflowIndicator`/`parsePowerflowIndicator` bypass the usual
template-substitution/generic-parse path the same way Line/Road/PostPole
already do — reuses the existing `State` field for direction and
`TextColor` (previously Button-only) for the glyph's own per-instance
color, rather than adding new fields; draws above connectors in z-order,
like Junction point/Lamp/Fault passage indicator, since a real instance
sits directly on top of a wire. Frontend: click-to-place like PostPole (a
bare `<text>` tag, no wrapping `<g>`, needing the same click-tolerance
box/DOM-drag handling PostPole already has in `Canvas.tsx`); Properties
gets its own small Direction (Forward/Backward)/Color section, with
Orientation shown (it genuinely rotates the glyph) but Mirror hidden (the
real source has no such concept for this shape, unlike Orientation).
Verified with `go build`/`vet`/`test` (`slddoc` + `backend`, including a
new `TestParsePowerflowIndicator`, covering both the "→"/"←" glyph and
Orient recovery from a real corpus instance's own `data-angle`), `npx tsc
--noEmit`, an `Extract`
check against both real corpus directories found on disk (`sld`/`sld1`,
5,872 real instances combined, zero extraction failures, matching the raw
`data-type="320001"` count exactly), and a full round trip through the
live app (placed, direction/color/orientation edited live, dragged,
saved, reloaded — the saved XML/rendered SVG both matched real xsde2svg
markup byte-for-byte).

Date: - 2026-09-22 — Added subdirectory support to the diagrams directory:
the File panel's own Open list is now a folder browser instead of a flat
list — subdirectories (lucide `Folder` icon) shown before diagrams, both
groups sorted alphabetically (case-insensitive; diagrams previously
sorted newest-first, now consistent with folders), a `..` row (lucide
`ArrowUp`) to move up a level when not at the root, and a "Location: …"
line for orientation. A diagram's own name is now a `/`-separated path
relative to the diagrams root (e.g. `region1/substation-5`) rather than a
bare flat name; New/Save As create inside whatever folder is currently
browsed (shown as an "In: …/" hint, still overridable by typing further
`/` segments into the name field), and saving/creating under a
not-yet-existing folder segment is the only way one gets created — no
separate "New Folder" action. `storage.safeName`, which used to reject
any name containing `/` outright, now validates each `/`-separated
segment individually (still rejecting empty/`.`/`..`/backslash/whitespace
segments — path traversal stays fully blocked) and `Save` gained an
`os.MkdirAll` for the target's own parent directory; `List` gained a
`dir` argument and now returns one directory's own immediate contents
only (subdirectories first, then diagrams, each alphabetical) rather than
a flat recursive-looking list — it never recurses, so the frontend
fetches one level at a time as the user navigates. The name/dir-bearing
HTTP endpoints (`getDiagram`/`saveDiagram`/`renderDiagramSVG`/
`listDiagrams`) moved from a Gin `:name` path segment to a `name`/`dir`
query parameter — a route param can never match a literal `/`, so a
subdirectory-qualified name could never have reached these handlers
under the old routes at all, and a `*name` catch-all would have
conflicted with the existing `/svg`-suffixed route in Gin's own router;
routes are now `GET/PUT /api/diagrams/open|save|svg?name=…` and
`GET /api/diagrams?dir=…` (`POST /api/diagrams`, create, is unchanged —
`name` already travelled in the JSON body). A bad name/dir now reports a
proper `storage.ErrInvalidName` mapped to 400, rather than a generic 500.
Verified with `go build`/`vet`/`test` (new/updated tests covering a
subdirectory end-to-end through both `storage` and the HTTP layer,
alphabetical ordering, and traversal rejection), `npx tsc --noEmit`, and
a live round trip through the app (created a diagram directly under a
new nested path typed in one step, Save As'd into a second new nested
folder from there, navigated up two levels via `..` back to the root,
confirmed both new folders listed alongside a real pre-existing one
found already sitting in the diagrams directory — invisible before this
change, since the old flat `List()` silently skipped every subdirectory
entry outright).

Date: - 2026-09-22 — Backend half of "Reducing frontend/backend traffic"'s
own incremental-rendering plan (see TODO.md): a new `slddoc.RenderFragments`
renders only a requested set of ids' own markup instead of a whole `<svg>`
document — still resolving voltage/topology across the *entire* diagram (an id's own color can depend on a VoltageClass
that isn't itself
requested), but only writing out markup for the ids actually asked for,
returned as `map[int]string`. Ids may name an Element, Connector, Label,
or DigitalDevice interchangeably (this schema's ids are one shared space
across all four), and one no longer present in the diagram at all is
silently skipped rather than erroring — the caller already knows it's
gone. No type-comment headers and no `elementZOrder` tiering, both only
meaningful for a full ordered document; `renderElement`'s own
type-comment call was pulled out to its two call sites inside `Render`
(now written by the caller, just before invoking it) and a new
`renderConnector` helper factored out of `Render`'s own connectors loop,
so both `Render` and `RenderFragments` share the exact same per-entity
dispatch instead of duplicating it. New `Store.RenderFragments`
(`sld-editor/backend/internal/storage`) and `POST /api/render/fragments`
(`internal/api/diagrams.go`'s `renderPreviewFragments`) expose it with
the same "preview only, never touches storage" contract `POST
/api/render` already has: `{diagram, ids}` in, `{fragments: {id:
markup}, warning?}` out. This is the backend half only — `Canvas.tsx`
still always calls the full `/api/render` and replaces its whole
injected SVG on every edit; wiring the frontend up to diff against its
own last-rendered diagram and call this new endpoint instead is tracked
separately in TODO.md. Verified with `go build`/`vet`/`test` in both
`slddoc` (4 new tests: only-requested-ids rendered, an id no longer in
the diagram silently skipped, a missing-shape error doesn't drop other
fragments, no type-comments/z-order in a fragment) and `sld-editor/
backend` (a new end-to-end HTTP test against `/api/render/fragments`,
plus the existing full suite confirming the `Render`/`renderElement`
refactor didn't change a single byte of existing output).

Date: - 2026-09-22 — Frontend half of "Reducing frontend/backend
traffic"'s own incremental-rendering plan (see TODO.md), wiring up the
backend `RenderFragments`/`/api/render/fragments` support added earlier
today: `Canvas.tsx`'s debounced commit path now diffs the latest diagram
against a `lastRenderedRef` snapshot (the diagram as of its own last
successful render) on every firing, via a new pure
`diagramOps.diffDiagramForRender` — reference-inequality per id across
`elements`/`connectors`/`labels`/`digitalDevices`, safe and cheap because
every `diagramOps` mutator already does immutable, per-id array updates (an untouched entry always keeps its old object
reference, so no
field-by-field diffing or mutator instrumentation was needed). Three
outcomes: nothing rendering-relevant changed at all (skip the network
round trip entirely — e.g. a no-op `updateDiagram`); only a fixed set of
already-existing elements/connectors/labels/digital devices changed in
place (`api.renderPreviewFragments` + a new `patchFragmentsInDom`, which
looks up each `[data-editor-kind][id=X]` node — the same selector
`dragElementsInDom`/click-hit-testing already use — and swaps it for a
freshly parsed replacement via a new `parseSvgFragment`, keeping whatever
DOM position/z-order the prior full render already gave it); or anything
an id-level patch can't express — an add/remove (where a brand-new node
would even belong in the DOM relative to `elementZOrder`'s own tiers,
which only exist as document order in a full render, is deliberately not
solved here) or `width`/`height`/`voltageClasses`/`editor`/`layers`
changing by reference (a VoltageClass's own color edit, e.g., repaints
every element that references it, not just one) — which still takes the
original full `POST /api/render` + `dangerouslySetInnerHTML` path
unchanged. A new `patchVersion` counter, bumped after each successful
patch, gives the existing `elementBoxes` effect (which depends on `svg`,
never touched by a patch) a signal to recompute click-tolerance boxes
against the just-patched geometry — without it a dragged/resized
element's own selection box would stay stale until some unrelated full
render happened to catch it up. The initial diagram open and Save are
untouched, still always using the full-document endpoints they always
did. Verified with `npx tsc --noEmit` and a live round trip: dragging an
element, toggling its State, and reassigning it to a VoltageClass already
present on the diagram each fired exactly one `/api/render/fragments`
call and patched correctly in place (color/position/selection box all
confirmed visually); placing a brand-new element, and editing a shared
VoltageClass's own color (confirmed repainting both elements that
referenced it, not just the one being edited in Properties at the time),
each still fired the original full `/api/render`; Save followed by a
full page reload round-tripped every one of those edits correctly either
way.

Date: - 2026-09-22 — Ported xsde2svg shapes 312 (Table) and 313 (Table 2), both purely decorative annotations (no Ports/
Voltage, never a connectElements/routing endpoint). **312** is
drag-two-corners like Rectangle/Button, reusing existing Element fields
entirely — Fill/Stroke/StrokeWidth/Points, LineStyle (its own real dash
values, `"6,5"`/`"70 20 25 20"`), PropertyText/TextColor for an optional
centered label — plus, new among Points-based shapes, Orient, which
rotates just that label around the box's own center, not the box itself.
Real source only actually draws the ≤2-corner case modeled here (a real
multi-cell attempt via this shape is explicitly skipped by the exporter,
which tells the operator to use 313 instead); found zero real corpus
instances of `data-type="312"` in either corpus directory, so this one
was verified against the real source formula directly, not corpus. **313** is click-to-place, starting as a small
default 2×2 grid (its own
real geometry — an N-row-by-M-column table — can't be expressed as two
dragged corners): new `RowHeights`/`ColumnWidths`/`Cells []TableCell`
Element fields, deliberately not modeling the real source's own
cell-merging (a real instance using it still extracts, its own
would-be-merged cells just render separately) or multi-paragraph cell
text. Found 916 real `data-type="313"` cell instances across 16 corpus
files, but a real cell carries no id and no table-membership marker of
any kind — at this project's own request, the real xsde2svg source
itself (`element_312.go`/`element_313.go`/`modus.go` in the sibling
`xsde2svg` checkout) was changed to wrap a whole table's own output in a
single `<g id data-type="312"|"313">`, the same fix already made for
shapes 7/106/385/386, so Extract has something to recognize a whole
table by at all; a diagram exported by an xsde2svg build from before
that fix simply doesn't have its own table (s) recognized (the same "not
yet understood, skipped" treatment 313 already implicitly had, not a
regression). `slddoc`: `ClassTable`/`writeTable`/`parseTable` and
`ClassTable2`/`writeTable2`/`parseTable2`, both wrapping in the new `<g>`
(no real single-file precedent for 313 specifically, since real cells
carry no grouping of their own at all — this editor's own necessary
synthesis); `parseTable2` reconstructs row/column boundaries purely from
the cells' own drawn rectangle geometry (`tableBoundaries`/
`boundaryIndex`, a small tolerance-based edge-clustering algorithm), and
recovers the table's own default cell background as the majority real
fill among its cells (`mostCommon`), correctly reconstructing the
rendered result exactly either way regardless of which cells "consume"
the default vs. get an explicit `TableCell.Fill` override. Also fixed a
latent bug this surfaced: `emptyPathWrapperLine` (the regex that strips a
meaningless empty `<geometry/>`/`<windings/>` wrapper encoding/xml would
otherwise always emit — see its own doc comment) didn't know about the
three new `rows`/`columns`/`cells` wrapper tags, so every non-Table2
Element was carrying three spurious empty ones; now included in that
same fix. Backend (`sld-editor`): `base.xml` symbol entries (both with
empty templates, matching every other bypass-rendered shape), added to
the "Annotations" palette group. Frontend: `placeTable`
(drag-two-corners, alongside `placeRectangle`/`placeButton`) and
`table2Defaults`/`resizeTable2`/`updateTable2RowHeight`/
`updateTable2ColumnWidth`/`updateTable2CellText`; `Table` added
everywhere `POINTS_BASED_CLASSES` already covers Rectangle/Button (`elementBoxes`, `dragElementsInDom`, selection
highlight, reshape
handles), `Table2` gets its own new anchor-plus-grid-sum box computation
and a `translate()`-the-whole-group drag preview (simpler than shifting
every per-cell child individually, since the real commit re-renders from
authoritative backend markup right after anyway); Properties gets a
Table section (Fill/Stroke/StrokeWidth/LineStyle/Text/Text
color/Orientation-as-text-rotation) and a new Table2 section (row/column
count — resizing preserves every still-valid cell's own content —
per-row height/per-column width, and a text grid for per-cell content;
per-cell Fill/TextColor overrides aren't exposed in Properties yet, still
correctly stored/rendered for anything Extract recovers). Verified with
`go build`/`vet`/`test` (`slddoc`: 4 new `TestRender_Table*`/
`TestRender_Table2*` tests, `TestParseTable`/`TestParseTable2_*`
including a full render-then-parse round-trip test for 313's own geometry
reconstruction, a `TestSaveLoadRoundTrip_Table2` for the new XML fields,
and an updated `TestSave_OmitsEmptyPathWrapperTags` covering the
`rows`/`columns`/`cells` fix; `sld-editor/backend`), `npx tsc --noEmit`,
and a live round trip through the app: placed and dragged a Table (label
text/rotation/dashed border all confirmed), placed a Table2, edited cell
text, resized its column count (confirmed existing cell content
preserved in place), dragged the whole table, saved, restarted the dev
server (picking up the `slddoc` fix), and reloaded — every field (including the now-clean XML with no stray empty
wrapper tags) round-tripped
correctly.

- 2026-09-22: Fixed a color bug in DigitalDevice (shape 134) extraction —
  the real xsde2svg source (`element134`) draws each reading's own colored
  status background as a bare, untyped, id-less `<rect>` immediately
  preceding its `data-type="134"` `<text>`, but `Extract` only ever read the
  text node, silently dropping the background entirely (every extracted
  reading rendered as plain dull text with no colored box, instead of the
  real yellow/green/orange-style status coloring). Deliberately did not
  touch xsde2svg itself (no `<g>` wrapper added around shape 134, unlike the
  earlier 7/106/385/386/312/313 fixes) since the live SCADA system already
  targets `data-type="134"` directly for animation, and wrapping it risked
  breaking that. Instead, `slddoc.Extract` now recognizes this exact
  pattern by sibling position: when a `data-type="134"` node parses
  successfully, its immediately-preceding top-level sibling, if it's a bare
  untyped/id-less `<rect>`, is extracted as its own standalone Rectangle (shape 3) element
  (`parseDigitalDeviceBackgroundRect`, `slddoc/labels.go`)
  reusing `parseRectangle`'s own Fill/Stroke/StrokeWidth/Points logic. Since
  the real source never gives this rect its own id, `Extract` now assigns it
  a real, collision-free one itself (`maxNumericID`, `slddoc/extract.go`,
  a one-time scan of every real numeric `id` already used anywhere in the
  source document) rather than leaving it at 0/unset — id 0 doubles as
  "unset" elsewhere in this model, and every synthesized rect sharing it
  would also collide with each other; `Diagram.LastID` is updated to match,
  so the frontend's own `IdSequence` continues cleanly from there. This is
  a positional heuristic, not a real link: the background renders correctly
  underneath the reading's own text (`Render` always finishes its full
  Elements pass, which includes this Rectangle, before starting its
  DigitalDevices pass — verified with a dedicated ordering check), but the
  box and the reading are two fully independent elements in the editor (dragging/deleting one doesn't affect the other).
  Verified with
  `go build`/`vet`/`test` in `slddoc` (`TestExtract_
DigitalDeviceBackgroundRect`: a rect+text pair extracts as both a
  Rectangle and a DigitalDevice with a fresh non-colliding id and an
  updated `LastID`, a reading with no preceding rect extracts with no
  phantom Rectangle, a real unrelated Rectangle immediately before an
  unrelated reading is left as an ordinary Rectangle rather than being
  swept in, and two synthesized rects in the same document get distinct
  ids) and `sld-editor/backend`.

- 2026-09-22: Added a "Start buswork" context menu item for any routable
  element, busbar, or connector (`frontend/src/components/Canvas.tsx`) —
  starts the click-to-route tool directly from wherever was right-clicked,
  without first visiting the Elements palette's own "Wires" section to arm
  a kind. Picks the nearest real terminal (element) or nearest point along
  the line, respecting an OverheadLine's begin/end-only rule (connector),
  to the right-click's own position (`nearestTargetOnElement`/
  `nearestTargetOnConnector`, factored out of `findConnectionTarget`'s own
  per-entity matching so both share the same logic), then starts routing
  with the kind forced to BusWork (`startBusworkFrom`, calling `armWireKind
('BusWork')` explicitly rather than relying on the existing `armedWireKind
?? 'BusWork'` completion-time fallback, since a stale non-BusWork arm
  left over from an abandoned palette pick would otherwise win over it).
  Not offered for a purely decorative element (Rectangle/Circle/Arrow/
  Button/Road/PostPole/Line/PowerflowIndicator/Table/Table2), matching every
  other place these are excluded as valid wire endpoints. Added
  `contextMenu.startBuswork` to both `en.ts`/`ru.ts`. Verified with `npx tsc
--noEmit` and a live round trip in the app: placed two Breakers, right-
  clicked one, selected "Start buswork" (routing started immediately, no
  palette interaction), and completed the route — confirmed via the DOM
  that the resulting connector's `data-type="21"` (Buswork) and its own
  first point exactly matched the breaker's own top terminal (element anchor (540,530) + local (0,-10) = (540,520), the
  connector's
  literal first point).

- 2026-09-22: Extended Shift+click multi-select to a single mixed selection
  across elements, connectors, labels, and digital devices together —
  previously Shift+click only worked for elements (`selectedElementIds`);
  clicking a second wire or text label just replaced the selection instead
  of adding to it. `DiagramContext`'s selection state is now one
  `selection: Map<number, SelectionKind>` (element/connector/label/
  digitaldevice ids share one id space, the same one `RenderFragments`'
  own `ids` param already relies on) instead of an element-only Set, with
  a new `toggleSelection(id, kind)` replacing `toggleElementSelection`.
  Dragging any item that's part of a >1-entry selection now moves the
  whole mixed group together (`diagramOps.moveSelection`, replacing
  `moveElements`): elements move and reroute their own attached
  connectors as before; an explicitly-selected connector not already
  carried along by a moving element's port is added to the same reroute
  pass (translating rigidly when both ends are free, or with the usual
  orthogonal partial-follow when only one is — an end anchored to a real
  Port on an element that ISN'T also moving is deliberately left fixed,
  so the wire doesn't visually tear away from equipment that isn't
  actually moving); labels/digital devices just get their own x/y
  shifted. Whole-body dragging is genuinely new for a connector — a plain
  click there used to only ever select it, never move it. Right-clicking
  any item that's part of a multi-selection now preserves the whole
  mixed selection (previously only elements did this; right-clicking a
  connector/label/digital device always collapsed to just that one item).
  Copy/Paste is now unified too (`diagramOps.copySelection`/`pasteGroup`,
  replacing the element-only `copyElements`/`pasteElements`) and extended
  to connectors and digital devices (labels already had no copy/paste at
  all before this): a copied connector reconnects to the corresponding *pasted* elements' own new ports only when both
  its
  endpoints' owning
  elements are also in the same copy/paste operation (full rigid-group
  fidelity); every other end (a tap onto a busbar/another connector, or an
  endpoint whose owning element wasn't also copied) pastes as an ordinary
  dangling end — the same normal, unremarkable state this app already
  treats any unconnected wire end as. A copied label drops its `for` link (already documented as informational-only,
  never
  live). `deleteSelected`
  now dispatches every entry in the mixed selection to the right remove
  function in one `updateDiagram` call. The Properties panel's bulk-
  selection view and the context menu's Copy/Delete/Paste items all switch
  on `selection.size`/contents instead of the old element-only checks; the
  now-redundant standalone "Delete wire" context-menu item was removed (the generalized "Delete" already covers it
  whenever a connector is
  selected). Verified with `npx tsc --noEmit` and a live round trip:
  shift-clicked a breaker, its own attached wire, and a text label into one
  3-item mixed selection (confirmed via the Properties panel's "3 items
  selected" bulk view), dragged the breaker (wire rerouted, label moved by
  the same delta — confirmed via the DOM that all three actually updated,
  not just a drag preview), copied and pasted the group elsewhere (new
  breaker + a correctly-dangling wire, since the wire's other original
  endpoint's owning element wasn't part of the copy + a new label, all
  confirmed via the DOM), and deleted the original 3-item selection (confirmed exactly those three ids were removed,
  leaving the untouched
  second breaker and the pasted copies alone).

- 2026-09-24: Import an xsde2svg-style `.svg` by dropping (or picking) it
  instead of a `.xml`. New `POST /api/import/svg` runs the sibling `slddoc`
  module's own `Extract` (the same reconstruction `sld-svg`'s
  `svg-sld extract` CLI performs) and returns `{diagram, report}`; the
  server's `voltage_colors` presets double as Extract's voltage hints, so a
  color matching a preset comes back as a named voltage class (e.g.
  "110 kV") rather than the raw color. Frontend: `loadDiagramFromXML` became
  `loadDiagramFromFile(text, fileName)`, picking the XML or SVG import path
  by extension (`lib/fileTransfer.ts`'s `diagramFileKind`/
  `stripDiagramExtension`); the drop handler and the File panel's picker both
  accept `.svg` now. Whatever Extract couldn't capture (unsupported
  data-type codes with counts, element ids whose geometry failed to parse)
  is shown as a non-fatal "Imported with omissions" warning instead of being
  silently dropped. New i18n keys `file.invalidDiagramFile` (replacing
  `file.invalidXmlFile`), `file.importWithOmissions`, `file.importSkipped`,
  `file.importFailed`. Verified against every SVG in
  `sld-viewer/assets/sld/`.

- 2026-09-24: Import log and default voltage for an imported `.svg`. Each
  `.svg` import now opens an Import log dialog (`frontend/src/components/ImportLogDialog.tsx`) listing what
  `slddoc.Extract` captured (element/connector/label/digital-device/node
  counts), each extracted voltage class with its color and how many
  elements/connectors use it, every skipped unsupported data-type code with
  its readable name and count, and the element ids whose geometry failed to
  parse — replacing the one-line "Imported with omissions" warning. The log
  stays available from the File panel's "Show import log" button while the
  imported diagram remains open (`DiagramContext.importLog`, cleared by
  open/new/an `.xml` import). An imported diagram's `editor.defaultVoltage`
  now defaults to its most-used voltage class (`diagramOps.voltageUsage`/
  `mostUsedVoltage`), changeable from the dialog's own Default voltage
  picker. Backend: `POST /api/import/svg`'s `report.skipped` changed from a
  code -> count map to a code-sorted `[{code, name, count}]` list (its only
  caller, `lib/api.ts`'s `importDiagramSVG`, updated with it); `name` comes
  from a new `slddoc.ObjectTypeName(code)` in the sibling `slddoc` module,
  which exposes the names its `shapeName`/`unrecognizedShapeName` tables
  already held (also reused by Extract's own `addMissingLabel`). i18n: new
  `importLog.*` keys and `file.showImportLog`; the now-unused
  `file.importWithOmissions`/`importSkipped`/`importFailed` were removed.

- 2026-09-24: Confirm before a dropped/picked file replaces an existing
  diagram. Dropping (or picking) a `.xml`/`.svg` whose name, minus its
  extension, matches a diagram already on the server now shows a "Diagram
  already exists" dialog (`frontend/src/components/ConfirmReloadDialog.tsx`)
  instead of loading it straight away: Reload loads the file as before (the
  next Save overwrites the server copy), Cancel (or Esc/backdrop click)
  leaves the open diagram untouched. A name with no match loads immediately
  as before. Frontend only — the check reuses `GET /api/diagrams?dir=`:
  new `DiagramContext.importDiagramFile` (now what `App.tsx`'s drop handler
  and the File panel's picker call), `pendingImport`/
  `confirmPendingImport`/`cancelPendingImport`, and
  `lib/diagramPath.ts`'s `baseName`. New i18n keys `reload.title`/
  `reload.message`/`reload.reload`.

- 2026-09-24: Added a favicon — a white busbar with a closed breaker feeder
  on the app's accent blue (`frontend/public/favicon.svg`), plus
  `favicon.ico` (16/32 px), `favicon-16.png`/`favicon-32.png` and a 180 px
  `apple-touch-icon.png` generated from it with `rsvg-convert` as fallbacks
  for browsers (notably Safari) with unreliable SVG favicon support. Linked
  from `frontend/index.html`; Vite copies `public/` into `dist/`, so the
  embedded production binary serves them too (verified `/favicon.ico` etc.
  return 200 from a binary built with the new `dist/` embedded).

- 2026-09-24: Wrote a reference specification of the diagram XML format,
  `slddoc/FORMAT.md` (in the shared slddoc module, since it owns the
  format). It covers document structure, id rules (`lastId`, shared id space,
  0 = unset), every section and attribute (layers, voltage classes, nodes,
  elements with ports/geometry/windings/Table2 grid, connectors, labels,
  digital devices), the node-based topology model including how busbars
  connect (ports in editor-drawn diagrams vs. geometry-only in Extract
  output), class-specific attributes, the element shape and connector kind
  code tables (port counts checked against the existing corpus), the legacy
  values `Load` rewrites, and a complete example. The example was verified to
  load with `slddoc.Load` and save back byte-for-byte identical. Linked from
  the slddoc and sld-svg READMEs.

- 2026-09-24: Diagram source files now use the dedicated `.xsld` extension
  instead of `.xml` (the content is unchanged — slddoc's XML format, see
  `slddoc/FORMAT.md`). The backend store lists, loads and saves
  `<name>.xsld` (+ `<name>.svg`); the File panel's picker and the window-wide
  drop zone accept only `.xsld` and `.svg`, and "Download XSLD" saves
  `<name>.xsld` (en/ru strings updated). No backward compatibility: existing
  `.xml` diagrams are no longer listed or importable until renamed to
  `.xsld`. `POST /api/import/xml` keeps its path, since it names the content
  type, not the extension. sld-svg's `svg-sld extract`/`render` switched to
  `.xsld` as well; element library files (`base.xml`, `symbols.xml`) keep
  `.xml`.

- 2026-09-24: Opening a diagram now asks for its voltage level when the file
  doesn't set one. After `openDiagram` (File panel) or a dropped/picked
  `.xsld`, a new `DefaultVoltageDialog` ("Diagram voltage level") appears
  whenever `editor.defaultVoltage` is missing or points to a voltage class
  that no longer exists (`diagramOps.needsDefaultVoltage`). It lists the
  diagram's own voltage classes with usage counts, preselects the most-used
  one, and also offers the server's voltage presets (a preset not yet on the
  diagram is added to it). OK stores the pick as `editor.defaultVoltage` and
  marks the diagram dirty so the next Save writes it; Skip/Esc leaves it
  unset until the diagram is reopened. Not shown for `.svg` imports (the
  import log dialog already has this picker) or new diagrams (the New dialog
  asks). en/ru strings added.

- 2026-09-24: The Properties panel's diagram view (nothing selected) now has
  two collapsible groups, both starting collapsed: **Layers** — rename, add (`diagramOps.addLayer`) or delete
  (`removeLayer`) the diagram's `<layers>`,
  with a per-layer object count (`layerUsage`); the base layer `0` can't be
  deleted, and deleting any other layer moves its elements, connectors, labels
  and digital devices to layer `0` — and **Voltage classes** — the
  color/name/delete/add-from-preset editor for `<voltageClasses>`, now with a
  per-class usage count, moved here from the Settings panel (Settings keeps
  only the Default voltage picker). The collapsible group header was factored
  out of the Elements panel into `components/panels/GroupHeader.tsx`, and the
  voltage-class i18n keys moved from `settings.*` to `diagram.*`.

- 2026-09-24: Voltage classes named after their own color are renamed from
  the server's `voltage_colors` presets when a diagram is opened or imported (`diagramOps.applyPresetVoltageNames`): a
  class whose name is empty or equals
  its color (e.g. `name="#962896" color="#962896"`, as Extract names a color
  it had no hint for) takes the name of the preset with the same color,
  compared case-insensitively (`10 kV`). A class already renamed by hand is
  left alone. When anything was renamed the diagram is marked dirty, so the
  next Save writes the new names into the `.xsld`.

- 2026-09-24: The git tag is now the program version, shown in a new About
  dialog. `git describe --tags --always --dirty` (e.g. `v1.0.0`,
  `v1.0.0-3-gabc1234`, `-dirty`; `dev` without git) is computed once by the
  root Makefile (`VERSION`, overridable with `make VERSION=…`) and baked into
  both halves: the frontend via `APP_VERSION` → `vite.config.ts`'s
  `__APP_VERSION__` define (the dev server computes it from git itself), and
  the Go binary via `-ldflags "-X main.version=…"` — the backend logs it at
  startup and has a new `-version` flag. `make docker-build` passes the host's
  version into the container. A new About button at the bottom of the sidebar
  opens `components/AboutDialog.tsx` with the program icon, name, version and
  a short description (en/ru).

- 2026-09-24: Moved the open diagram's own file actions — Save, Save As and
  Export (Download XSLD / Download SVG) — from the left File panel to the
  Properties panel's diagram view (nothing selected), in a new
  `components/panels/DiagramFileSection.tsx` placed under File name/Width/
  Height. The File panel keeps New, Open and Import (including "Show import
  log", which belongs to the last import). Save As now writes next to the open
  diagram (its own folder) instead of into whichever folder the File panel is
  browsing; a typed name can still carry `/` segments to nest deeper.

- 2026-09-24: Fixed a dropped/picked file being imported into the diagrams
  root instead of the folder the File panel is browsing: the import's target
  name is now `<current folder>/<file name>` (`importTargetName` in
  `DiagramContext`), used consistently for the "already exists?" check, the
  Reload confirmation (fixed on `pendingImport`, so browsing elsewhere before
  answering doesn't change it) and the opened diagram's own name.

- 2026-09-24: Several files can be imported at once — dropped together, or
  picked together in "Load from file…" (now a multi-select picker). A single
  file still opens in the editor as before; several files are each parsed (.xsld) or reconstructed (.svg), given the
  same
  fixes a single import gets (`lib/importDiagram.ts`'s `prepareImport`: id backfill, preset voltage-class
  names, most-used default voltage for .svg) and saved straight to the server
  into the current folder, one after another — a failing file doesn't stop the
  rest, and the open diagram is left untouched. A name that already exists is
  skipped. The new `components/BatchImportDialog.tsx` then lists each file as
  Saved / Exists — skipped / Failed (with its message) and offers "Overwrite
  skipped (N)". en/ru strings added; drop hint/overlay texts updated.

- 2026-09-24: Added `make package` and `make release` to the root Makefile.
  `package` packs every binary in `build/` (skipping older archives and stray
  `*.gz` files) into `build/sld-editor-<VERSION>.tar.gz` — the same git-tag
  `VERSION` the binaries carry — under one top-level `sld-editor-<VERSION>/`
  folder, together with `config/sld-editor.yaml` and `assets/elements/` taken
  from `backend/` (the config's diagrams dir rewritten from `../diagrams` to
  `diagrams`) and an empty `diagrams/` folder, so an unpacked archive runs
  as-is from its own folder. It fails with a clear message when nothing is
  built yet. `release` = `all` + `package`. Verified by unpacking an archive
  and starting the binary from it (config, element library and UI all
  resolved).

- 2026-09-24: Stopped committing generated frontend files, so a build no
  longer leaves the git tree dirty (and a tagged build no longer gets a
  `-dirty` version). `frontend/src/i18n/active.ts` (written by
  `generate-active-locale.mjs` before every dev/build run) and
  `backend/internal/webui/dist/index.html` (overwritten by every `make` with
  the real built page, whose hashed assets were never committed anyway) are
  removed from git and ignored. `webui/dist/` now tracks only an empty
  `.gitkeep`, which `//go:embed all:dist` accepts, so `go build`/`go run` still
  work in a fresh clone (verified with dist/ holding only `.gitkeep`); the
  Makefile's `frontend-en`/`frontend-ru`/`clean` targets recreate it after
  wiping the folder.

- 2026-09-25: Added the Power circuit breaker (xsde2svg type 399) as a new
  two-state `PowerCircuitBreaker` class (Open/Close only,
  starts Closed when placed), listed under "Switching devices". Its template
  follows the real source's own `element_399.go`: Disconnector's body, a
  state-driven blade and a small filled square beside it that moves with it.
  The default look uses the more common xMirror==1 geometry (808 of 1,245
  real corpus instances). SVG import (`slddoc.Extract`) recognizes it, keeping
  its state and setting Mirror for an xMirror==0 instance; the path parser
  now also tolerates a trailing command with no parameters (`... v -12 m`),
  which every real closed instance's blade path ends with and which would
  otherwise have made each one fail to import. Checked against 60 real
  diagrams: every 399 instance was extracted, none failed.

- 2026-09-25: Added the Polygon (xsde2svg type 16), a
  decorative closed shape listed under "Annotations". It is drawn by dragging
  two corners, which creates an isosceles triangle inside that box (the shape
  154 of 169 real corpus instances have); each vertex can then be dragged on
  its own or edited in Properties, alongside Fill (with a Transparent reset),
  Border color, Border width and Line style (Solid / Dotted / Dash-dot, the
  three the real source supports). It renders as a bare `<polygon>` matching
  real xsde2svg output, and SVG import (`slddoc.Extract`) recognizes it with
  its fill, stroke, width and dash style: all 169 real instances across 64
  diagrams import, none fail.

- 2026-09-25: Moved the diagram's Background color picker from the Settings
  panel to the Properties panel's diagram view (nothing selected), below
  Width/Height. It still edits the same saved `editor.background` value; the
  i18n key was renamed from `settings.background` to `properties.background`.

- 2026-09-25: A Polygon is now drawn pen-tool style instead of by dragging a
  box into a triangle: with Polygon armed, each click on the canvas adds a
  vertex (grid-snapped), with a live outline, a dashed segment to the cursor,
  and a circle on the first vertex that turns green when a click there would
  close the shape. Clicking the first vertex (or pressing Enter) closes it
  with at least 3 vertices; Backspace removes the last vertex, Esc cancels.
  While drawing, clicks only add vertices and never select existing objects.

- 2026-09-25: Added the Arc (xsde2svg type 9), a decorative arc listed
  under "Annotations". It is stored the way an SVG arc command is — start and
  end points plus radii and the large-arc/sweep flags — so a real
  xsde2svg arc imports and saves back exactly (the real source's fixed 1°
  rotation included). Drag from the start point to the end point to draw a
  circular arc bulging a quarter of the chord out; once selected, drag its
  start/end handles or its round bulge handle (which recomputes a circular
  arc through start, handle and end, including arcs past a semicircle).
  Properties edits border color/width, the radii and the two points; the
  flags are shown read-only. Real arcs carry no id, so SVG import assigns
  one: all 65 real instances across 14 diagrams import.

- 2026-09-25: Added the Fork (xsde2svg type 26), a three-terminal
  wiring element listed under "Wiring": a "V" with a terminal at its vertex
  and at each arm tip, so one wire can come in and two go out. Its arm length
  is set per element (Properties' "Arm length", default 10), since real
  diagrams scale it; the drawing and its terminals scale together.
  Orientation rotates it; Mirror is hidden since it has no effect. SVG import
  recognizes it (with its size, orientation and connected wires) and assigns
  an id, since real forks carry none: all 38 forks on sld-svg's
  Test_26_Divarication_3 sheet and both real corpus instances import.

- 2026-09-29: Rewrote CLAUDE.md. Fixed stale facts: the diagram model now lives
  in the sibling `slddoc` module (not `backend/internal/slddoc`), the single-test
  example now points at a real package, and many shapes (not just Breaker and
  Disconnector) declare terminals. Added the missing `-open-browser`/`-version`
  flags, `make package`/`release`, pointers to `TODO.md`/`elements.md`/`FORMAT.md`,
  and a note that the frontend has no tests or linter. Trimmed it from ~64 KB to
  ~9 KB, keeping commands, architecture and rules that span several files, and
  dropping per-function detail already covered by the code and RELEASE.md.

- 2026-09-29: Rewrote TODO.md as a checklist of open tasks only: editor features (45° routing, busbar-endpoint
  re-routing,
  undo/redo), every shape still marked
  not done in `elements.md`, and known gaps in already-ported shapes. Dropped the
  descriptions of finished work, already recorded here, and the stale entries
  that listed 16/51/52/55 as not ported.

- 2026-09-29: Custom elements — predefined diagram fragments (e.g. a breaker
  with its disconnectors and ground switches) placed from the palette like any
  other element. Each one is an ordinary `.xsld` diagram in the new
  `custom_elements.dir` folder (`../custom-elements` by default; `CB.xsld` is
  the bundled example, and `make package` ships the folder). The backend opens
  it as a second diagram store and serves every file in it from
  `GET /api/custom-elements` as `{name, diagram, svg}`. The Elements panel
  lists them in a final "Custom elements" group with a cropped rendering as the
  icon; arming one and clicking the canvas places a full copy (`diagramOps.placeCustomElement`) centered on the snapped
  point, keeping the
  template on-grid. Every node, element, connector, label and digital device
  gets a fresh id and the node topology is kept exactly, so wires meeting at a
  shared junction stay connected. Elements are renamed `<type>-<id>`, voltages
  are matched to the diagram's classes by name (else the default voltage), and
  unknown layers fall back to the base layer. Placing is single-shot and Esc
  cancels, like every other palette tool. Added `placeElement`'s shared
  `NO_VOLTAGE_CLASSES` set, and English/Russian strings for the new group.

- 2026-09-29: Save selection as custom element. Right-clicking a selection now
  offers "Save as custom element…", which asks for a name (`SaveCustomElementDialog`) and saves the selection to the
  custom-elements
  folder via the new `PUT /api/custom-elements?name=` (a bare file name; an
  existing name returns 409 and the dialog then offers Overwrite, which resends
  with `&overwrite=1`). The new element appears in the palette right away.
  `diagramOps.extractSelection` builds the saved diagram: only the selected
  elements, connectors, labels and digital devices, plus exactly the nodes,
  voltage classes and layers they reference (base layer always included). An
  unselected wire touching a selected element is left out, but the element
  keeps its port and node. Label.for is kept only when its element is selected
  too. The contents are shifted by whole grid steps to start one step from the
  top-left, the page is cropped to fit, and the editor settings are copied.

- 2026-09-29: Fixed ports per shape, and a crash that blocked all wiring. A
  one-point wire in a diagram made every pointer move and click while drawing a
  wire throw (`snapPointOnSegment` read a missing second point), so no wire
  could be finished anywhere in that diagram; such a wire came from dragging a
  device so its terminal landed exactly on a wire's far end, which squeezed
  that wire to zero length. Now: target search skips wires with fewer than two
  points; `moveSelection` joins a zero-length wire's two ends into one node
  instead (`removeDegenerateConnectors`), and a dropped device's terminal joins
  whatever lies exactly under it (`joinPortNodes`: merges a node there, splits a
  wire passing through it, or taps a busbar). Ports are now a fixed property of
  the shape: a device with N terminals always has exactly N ports named "1".."N"
  in terminal order, each on its own node, created on placement (`fitElementPorts`). Wiring no longer appends a port per
  wire (`attachElementEnd` uses the terminal's port node, so several wires on one
  terminal share it; only a busbar still gets a port per tap), deleting a wire
  keeps them, and editing orientation/mirror/position/size in Properties moves
  the port nodes and attached wire ends along. Copy/Paste now reuse the custom
  element pair (`extractSelection` + `placeCustomElement`), so pasted devices
  keep all their ports and junctions (the old `copySelection`/`pasteGroup`,
  which dropped ports, are removed). `normalizeTopology` repairs older diagrams
  on open/import and whenever a copied group lands: it adds missing ports,
  merges duplicates on one terminal, and removes zero-length wires, without
  moving existing nodes (an SVG import may use one node for a whole busbar);
  the diagram is then marked changed. Checked on all 430 saved diagrams: every
  device ends with exactly its terminal count, no wire-connected group of
  devices is split, no node moves, 110 ms for the largest (7,832 devices). The
  Junction point (7) got a terminal at its dot (matching slddoc's single port),
  and `custom-elements/CB.xsld` was rewritten in the repaired form (both ground
  switches are real junctions, Disconnector-3 has both ports).

- 2026-09-29: A wire with no voltage class (or an unknown one) is now drawn gray,
  the same neutral fallback a device already used, instead of black, which was
  nearly invisible against the dark diagram background. The change is in the
  sibling `slddoc` module's `renderConnector` (it resolves the color once and
  passes it to every wire kind: Buswork, Overhead line, Cable line, Object
  link), with a new `TestRender_ConnectorWithoutVoltageIsGray`; it applies to the
  live canvas, the saved `.svg` and SVG downloads alike.

- 2026-09-29: Reworked selection, copying and panning on the canvas. A left-drag
  from empty canvas now draws a selection frame: left-to-right (solid frame)
  selects only what lies fully inside, right-to-left (dashed frame) everything it
  touches, with the candidates highlighted while dragging; Shift or Ctrl/Cmd adds
  the result to the current selection. A multi-selection gets one dashed group box (no handles, since symbols have a
  fixed
  size) that can be dragged from its empty
  space. Ctrl/Cmd-click now adds/removes items like Shift-click; the old instant
  Ctrl/Cmd-click connect (`diagramOps.connectElements`) is removed, as the wire
  routing tool replaces it. Ctrl/Cmd+C copies the selection and Ctrl/Cmd+V pastes
  it two grid steps right and down from the original (a step further on each
  paste); Alt/Option-drag duplicates the dragged item or selection, with a
  see-through preview following the cursor. Pasted and duplicated copies become
  the selection and keep their wires and connections (`placeCustomElement`,
  `selectionCentroid`, new context action `selectMany`). Because left-drag no
  longer pans, panning is now Space + drag or the middle mouse button. The
  Properties hint about Ctrl/Cmd-click connecting was replaced with how to start a
  wire. Added `USER_GUIDE.md`, a first end-user guide covering files, navigation,
  placing, selecting, copying, wiring, connections, custom elements, Properties,
  Settings and keyboard shortcuts, linked from README.md.

- 2026-09-29: Busbar connections. A busbar keeps one terminal (port, on its own
  node) per connection point, as before; the downstream topology processor merges
  them into one node. What was missing: a wire end or device terminal lying
  exactly on a busbar's line only became one of its terminals when a wire was
  routed onto the busbar, so a busbar drawn over existing wire ends (e.g.
  `diagrams/test4.xsld`) stayed unconnected. Now `diagramOps.joinBusbar` adds a
  terminal for every node lying on the busbar's line whenever the busbar is drawn (`placeBusbar`), moved
  (`moveSelection`), reshaped (`updateBusbarPoint`) or
  repaired on open (`fitElementPorts`/`normalizeTopology`), and
  `joinNodesToBusbars` does the same for a wire end or terminal moved onto a
  busbar (`moveConnectorEndpoint`, `moveSelection`). A wire that only crosses a
  busbar has no node there and stays unconnected. Re-checked all 432 saved
  diagrams: no connection group split, no node moved; 1,133 busbar terminals
  added across 90 diagrams (mostly SVG imports, whose busbars had no port on
  their shared bus node). USER_GUIDE.md and CLAUDE.md updated.

- 2026-09-29: Help button. The sidebar has a new Help button (above About) that
  opens the user guide in a large scrollable dialog (`components/HelpDialog.tsx`;
  Esc, clicking outside or the close button dismisses it). The guide file is set
  by the new `user_guide` config entry (`assets/USER_GUIDE.md`, the guide's new
  home, moved from the repo root; env override `USER_GUIDE`) and served by the new
  `GET /api/user-guide`, which reads the Markdown on every request (so edits show
  without a restart) and converts it to HTML with goldmark (github.com/yuin/goldmark
  v1.8.6, GitHub-style tables on, raw HTML not passed through); 404 when no guide
  is configured or the file is missing. The rendered guide is styled for the dark
  theme by `.guide-content` (headings, lists, tables, inline code). `make package`
  ships the guide. English/Russian strings added; the guide itself is English
  only.

- 2026-09-29: Russian user guide. Added `backend/assets/USER_GUIDE.ru.md`, a full
  Russian translation of the user guide using the Russian UI's own names for
  buttons and panels. The Help dialog now asks for the guide in the build's own
  locale (`GET /api/user-guide?lang=ru`): the locale generator also exports the
  locale code from `active.ts` (re-exported by `i18n/index.ts` as `locale`), and
  the backend serves `USER_GUIDE.<lang>.md` next to the configured guide when it
  exists, falling back to the configured one; a `lang` that isn't a two-letter
  code is ignored. `make package` ships every `USER_GUIDE*.md`. The English guide
  now also mentions the Help button.

- 2026-09-29: `scripts/deploy.sh` now also deploys the user guides: it checks
  that `backend/assets/USER_GUIDE.md` exists before touching the server, then
  copies every `backend/assets/USER_GUIDE*.md` (English and Russian) to the
  server's `assets/` folder next to the element library. The server's own
  `config/sld-editor.yaml` needs `user_guide: "assets/USER_GUIDE.md"` for the
  Help button to find them.

- 2026-09-30: Booster/voltage regulator (xsde2svg shape 6, a single-winding power
  transformer), ported from `element_6.go`. New class `Booster` in the Elements
  palette's Transformers group: a radius-21 circle centered on the anchor with a
  lead on each side and two terminals at (±30, 0) (the source's own leads end at
  ±28; lengthened by 2 so the terminals sit on the grid). The new
  `Element.TapChanger` (`tapChanger` attribute, the source's own `FArrowType`)
  draws the diagonal regulation arrow and is set in Properties with the existing
  "Regulation (OLTC)" checkbox; Mirror is hidden for this class (the source has
  no mirror branch). As in the source, the arrow and the small winding-connection
  mark (a three-leg star, the windings' star connection) stay upright whatever the orientation (`{counterRotate}`
  wrapper); both
  take the voltage color, like Power transformer's own arrow, instead of the
  corpus' fixed dark color. Templates get a new `{tapChanger:fragment}`
  placeholder (kept only when TapChanger is set; the palette icon always shows
  it). `Extract` (sibling `slddoc`) now reads shape 6 with `parseBooster`: ports
  are the circle path's two lead ends, the anchor their midpoint, rotated through
  that path's own `rotate()` when present (unrotated instances work too, at any
  export scale), and a closed second path sets TapChanger. Checked against every
  real instance in the EMA corpus (159, of which 103 with the arrow): none
  failed.

- 2026-09-30: Capacitor bank (shape 172): the two short horizontal accent bars
  inside the triangle moved up 4 px (y 27/31 → 23/27).

- 2026-09-30: Resistor (xsde2svg shape 156), ported from `element_156.go`. New
  class `Resistor` in the Elements palette's Other equipment group: a 40x16 box
  with a lead on each side, drawn horizontally, and two terminals at (±30, 0).
  The source is 1px off-center (leads from -36 to +34); here the box is centered
  on the anchor and the leads are 10 long, so both terminals sit on the grid.
  Mirror is hidden in Properties (the source has no mirror branch). `Extract`
  (sibling `slddoc`) reads it with the generic `parseTwoPortDevice`; the shape
  is drawn horizontally before rotation, so an unrotated instance gets Orient 0 (`horizontalTwoPortShapes`), and a
  two-port device's `rotate()` angle is now
  normalized (`-180` → `180`). Checked against every real instance in the EMA
  corpus (49): all extracted.

- 2026-09-30: Thyristor (xsde2svg shape 157), ported from `element_157.go`'s
  default (non-mirrored) geometry. New class `Thyristor` in the Elements
  palette's Other equipment group: a diode triangle pointing right with a cathode
  bar at its apex and a gate stub off the bar, three terminals: anode (-20, 0),
  cathode (20, 0) and gate (20, -20). The source's anode lead ends at -18 and its
  gate at (17, -19); here the anode lead is 2 px longer and the gate stub ends at (20, -20), so all three terminals sit
  on
  the grid. Drawn unfilled (the source fills it
  with the page background, which looks the same). Mirror is hidden in
  Properties: the source's mirror branch is the same symbol turned 180° at half
  size, which Orientation already covers. `Extract` (sibling `slddoc`) reads it
  with `parseThyristor`: anode and cathode as a horizontal two-port device (`parseTwoPortDevice`,
  `horizontalTwoPortShapes`), the gate as the path's last
  point.
  Checked against every real instance in the EMA corpus (6, in the "Нива"
  hydro plant diagrams): all extracted.

- 2026-09-30: Short-circuiter without ground (xsde2svg shape 163), ported from
  `element_163.go`. New two-state class `ShortCircuiterNoGround` in the Elements
  palette's Switching devices group, after Sectionalizer: the same body as
  Sectionalizer (164), contact bars and terminals at (0, ±10), except the arm's
  arrowhead points in toward the rod. Open draws 164's full-length tilted rod
  pivoting at the bottom circle rather than the source's shorter stub; Mirror
  flips the arm to the right (the source's xMirror). Properties offers only
  Close/Open, and a newly placed one starts Open. `Extract` (sibling `slddoc`)
  reads it with `parseShortCircuiterNoGround`: `data-state` from the rod path,
  the anchor from `rotate()` or (unrotated) from the first contact bar and the
  arrowhead tip, Mirror from the arm's direction, and the ports at the ends of
  the source's bus-spacing legs (`sde.Distance`) when it draws them, else at
  the contact bars. The legs themselves are not drawn. Checked against every
  real instance in the EMA corpus (425, 97 of them with legs): all extracted.

- 2026-09-30: Disconnector-fuse (xsde2svg shape 166), ported from
  `element_166.go`. New two-state class `DisconnectorFuse` in the Elements
  palette's Protection group, after the fuses: geometry as the source draws it
  at its default bus spacing, contact bars at ±9 with short legs to the
  terminals at (0, ±10). Closed draws the fuse body (a rod inside a 4x12
  rectangle) between the bars; Open keeps the top bar and swings the fuse about
  a pivot circle at the bottom, and Mirror swings it the other way (the
  source's xMirror). Properties offers only Close/Open, and a newly placed one
  starts Closed, like a Disconnector. `Extract` (sibling `slddoc`) reads it with
  `parseDisconnectorFuse`: state, voltage and name from the blade path, the
  anchor from the inner `<g>`'s `rotate()` or (unrotated) from the contact bars
  and the blade's pivot, Mirror from the open blade's direction, and the ports
  at the ends of the source's bus-spacing legs. Checked against every real
  instance in the EMA corpus (47): all extracted.

- 2026-09-30: Synchronous compensator (xsde2svg shape 174), ported from
  `element_174.go`. New class `SynchronousCompensator` in the Elements palette's
  Generation group, after Generator: a radius-16 circle hanging from a 5-long
  stem, stroke-width 2, with an "=" mark inside. Like Generator it is anchored
  on its single terminal (the stem's tip, 21 above the circle's center). As in
  the source, the "=" mark stays upright whatever the orientation (a
  `{counterRotate}` wrapper about the circle's center). Mirror is hidden in
  Properties (symmetric, no mirror branch in the source). `Extract` (sibling
  `slddoc`) reads it with `parseOnePortDevice`, like Generator. Checked against
  every real instance in the EMA corpus (8, none rotated): all extracted.

- 2026-09-30: 3-position knife switch (xsde2svg shape 175), ported from
  `element_175.go`. New class `KnifeSwitch3` in the Elements palette's
  Switching devices group: three small circles and a thick blade, with three
  terminals, the pivot (0, 10) and the left and right contacts (±10, -10). The
  source's pivot is at (0, 5); it was moved down so every terminal sits on the
  grid. The source always draws the blade in the middle and has no state; here
  a Position dropdown in Properties (Left contact / Middle (off) / Right
  contact, stored in State as 0 / 1 or unset / 2) swings it. The blade stops at
  the circles' edges instead of relying on the source's background-filled
  circles to hide its ends. Mirror is hidden. `Extract` (sibling `slddoc`) reads
  it with `parseKnifeSwitch3` (ports at the circles' centers, State unset). No
  real corpus instance exists, so it was tested against markup in the source's
  own output format.

- 2026-10-01: SVG import fixes and an importable WSCC9 sample. `Extract` (sibling
  `slddoc`) now reads three things it used to reject: curve commands (C/S/Q/T,
  endpoint only, the same way arcs are read), so a Generator (173) symbol no
  longer fails; an overhead or cable line (22/23) wrapped in a named `<g>`,
  taking its points from the inner `<polyline>` and its name from `data-name`;
  and a bare top-level `<text>` with no `data-type`, which becomes a caption
  label. `WSCC9.svg` was rebuilt in real xsde2svg form from the `base.xml`
  symbols: absolute coordinates, `rotate(a,cx,cy)` on rotated symbols, bare
  busbar and buswork polylines, named overhead lines, object links for the
  loads and plain captions, with a breaker on both sides of every line and
  transformer. It imports by drag-and-drop with nothing skipped or failed. The
  old hand-drawn file had all its markup inside one `translate(50,50)` group and
  used pictogram shapes, so it imported as an empty diagram.

- 2026-10-01: Static SVG in absolute coordinates. `Render` (sibling `slddoc`) now
  writes the saved `.svg`, its downloads, the SVG export and the custom-element
  palette icons the way real xsde2svg does: every coordinate absolute, and a
  rotated symbol carrying `transform="rotate(a,cx,cy)"` around its anchor
  instead of `translate(x,y) rotate(a)` around local geometry. A mirrored symbol
  gets `rotate(a,cx,cy) translate(2x,0) scale(-1,1)`. The conversion is one pass,
  `slddoc/absolute.go`, over each rendered symbol, transformer, arrow and
  object-link arrowhead. It shifts the geometry and rewrites nested template
  transforms so they keep their effect, and drops no-op nested groups. If a
  fragment has a form the pass can't convert exactly, it is left in the local
  form, which still draws correctly. The live canvas (Interactive) is unchanged,
  since dragging rewrites that translate. Bare buswork (21) and object-link (28)
  polylines now carry `data-voltage`, plus `data-name` when named, as real
  xsde2svg output does. A power transformer's outer `<g>` no longer carries a
  placeholder `data-voltage="gray"` in Static, and a winding with no
  connection-scheme glyph no longer writes an empty counter-rotate group. All 434
  diagrams in `diagrams/` and `custom-elements/` render pixel-identical to before (rasterized with rsvg-convert). The
  editor's own saved `.svg` now imports
  correctly: before, every symbol came back at (0,0). Of 53,033 symbols in those
  diagrams, 96% read back at exactly the same anchor and angle, and nearly all
  the rest at an equivalent angle (e.g. -180 vs 180). A new test renders every
  `base.xml` shape rotated and mirrored. `WSCC9.svg` is now plain `Render`
  output.

- 2026-10-01: Typed captions in SVG. `Render` (sibling `slddoc`) now gives every
  caption (Label) `data-type="5"`. Static output (saved `.svg`, export,
  downloads) uses real xsde2svg's form: a `<!-- Text:5 -->` comment, then each
  caption as `<g data-type="5" data-name="…" id="…">` wrapping its `<text>`.
  `data-name` is the caption's text, with lines joined by spaces, which is how
  `Extract` links the caption back to the element of that name. Interactive keeps
  the bare `<text>` the canvas drags, now with `data-type="5"` on it. Digital
  devices get their own `<!-- Digital device2:134 -->` comment. Rendering is
  pixel-identical on all 434 diagrams. `WSCC9.svg` was regenerated; 39 of its 48
  captions link back to their element on import.

- 2026-10-01: Window icon (xsde2svg shape 302), ported from `element_302.go`.
  New decorative class `WindowIcon` in the Elements palette's Annotations group,
  next to 3D button: a box you draw by dragging two corners, with a centered
  label. It works like 3D button (113) with three differences from the source:
  the label is 12px and sits 2 units below center, the border is fixed at 1px (so Properties has no border-width field),
  and the border and text default to
  black. A newly placed one gets the real corpus look: an orange fill and the
  text "Window" ("Окно" in the Russian build). Properties edits the text, fill,
  border color, text color, bold and the two corners. `Render` (sibling
  `slddoc`) draws it through Button's writer, now shared as `writeTextBox`, so
  Button's output is unchanged: all 434 diagrams, 38 of them with buttons,
  render pixel-identical. `Extract` reads it with `parseWindowIcon`. Both real
  instances in `ПС 35 кВ 49С Валаам.svg` import. The source writes an empty
  text `fill:`, which browsers draw black, so it imports as the black default
  and is written back as a real color. Both user guides list it with the
  drag-to-draw shapes.

- 2026-10-01: Connected terminals in green. A selected device's terminal marks,
  and the "Show nodes" marks, are now green where something is connected and
  red where the terminal or node is still free. Before, every mark was red.
  Connected means a wire ends on that node, or two or more element ports share
  it, such as a terminal sitting straight on a busbar (`diagramOps.connectedNodeIds`). Both user guides describe the
  colors.

- 2026-10-01: Container (xsde2svg shape 310), ported from `element_310.go`. New
  decorative class `Container` in the Annotations group, next to Polygon: a
  closed outline around a group of equipment, drawn one click per corner like
  Polygon (Enter closes it), with an optional caption. Properties edits:

- the caption's text, its position (presets for the placements used in real
  diagrams: above, below, left, right or inside, with the source's 5-unit
  gap), its offset, size, color (Transparent gives the invisible caption most
  real ones have) and rotation;
- the outline's color, fill, width and style (dotted 3,2 or dashed 6,5, as in
  the source);
- the vertices.

A new one is a dim gray dotted outline with a white 14px caption "Container"
("Контейнер" in Russian) above it. Pressing on the empty space inside a
container still starts a selection frame; the container is grabbed by its
outline or caption. New Element fields `textSize`, `textDx`/`textDy` (the
caption's offset from the outline's top-left, so it moves with the outline)
and `textAnchor`/`textBaseline` store the caption as drawn, so a real one
round-trips exactly; `orient` rotates it.

Real xsde2svg put only the caption inside the `<g data-type="310">` and wrote
the outline as a bare `<path>` after it, and gave an uncaptioned container no
`data-type` at all. The sibling `xsde2svg` checkout's `element_310.go` is
patched (uncommitted) to write one `<g data-type="310" id …>` holding the
outline and the caption, which is also what `Render` writes. `Extract` reads
that form and, for older exports, pairs a captioned group with the bare
`<path>` right after it: all 1,569 captioned containers in the 90 real
exports that have them import. Older uncaptioned ones stay unimported (see
TODO). All 434 diagrams still render pixel-identical. `TestImportDiagramSVG`
now uses Small window (319) as its example of an unsupported shape.

- 2026-10-01: Power pole (xsde2svg shape 146), ported from `element_146.go`.
  New class `PowerPole` in the Elements palette's Wiring group, next to Cable
  joint: a pole on an overhead line, drawn as the source draws it, a
  voltage-colored circle of radius 8 on its anchor with 2-unit leads. It has two
  terminals at the lead tips, (0,-10) and (0,10), so a line can be wired
  through it. Orientation rotates it; Mirror is hidden, since it's symmetric.
  `Extract` (sibling `slddoc`) reads it with the generic two-terminal parser:
  the circle's center is the anchor and the rotated lead tips are the ports,
  whether it's a real bare `<path data-type="146">` or `Render`'s `<g>`. All
  232 poles in the 17 real exports that have them import. The 6 from scaled
  diagrams (radius 11) import at the standard size. All 434 diagrams still
  render pixel-identical.

- 2026-10-01: Lamp on pole (xsde2svg shape 320002), ported from
  `element_320.go`. New class `LampOnPole` in the Elements palette's Indicators
  group, next to Lamp: a street light, drawn as a circle crossed by an × in its
  own color (gray by default). It isn't part of the electrical network: it has
  no terminals and no voltage. Properties has only its color; Orientation and
  Mirror are hidden, since it looks the same at every right angle, but an
  imported rotation is kept and written back. It's a `base.xml` template like
  any device, so Static output matches the real markup exactly. `Extract`
  (sibling `slddoc`) reads it with `parseLampOnPole` (anchor from the circle,
  color from its stroke) and doesn't turn that color into a voltage class. All
  302 lamps in the 51 real exports that have them import, and every one that
  could be paired with its real counterpart renders identically. The sibling
  `xsde2svg` checkout's `element_320.go` wrote `data-voltage` twice on this
  shape's group, which is invalid XML; it's fixed there (uncommitted), and
  `Extract` also accepts the duplicate.

- 2026-10-01: Connector arrow (xsde2svg shape 83), ported from `element_83.go`.
  New class `ConnectorArrow` in the Elements palette's Wires group, next to
  Object link. It marks where a line leaves the sheet: an arrow whose tail is
  its one terminal, which in real diagrams sits on an overhead or cable line's
  end. It's placed by click and drawn as the source draws it: a line, then a
  filled arrowhead 11 long and 10 wide. New Element fields `length` (total
  length, default 30) and `headStroke` (arrowhead outline) join `stroke` (line,
  default coral), `fill` (arrowhead, default white) and `orient` (direction, any
  angle). Properties edits length, direction in degrees and the three colors;
  there's no voltage and no Mirror.

`Render` (sibling `slddoc`) writes it in the arrow's local frame, so Static
output is the source's own diagonal form, `rotate(angle,x,y)` around the tail.
For a horizontal or vertical arrow that's written differently from the
source's `l dx dy` form but looks identical. `Extract` reads both of the
source's forms (`parseConnectorArrow`): direction and length come from the
vector or from the rotation, plus any extra group rotation. All 205 arrows in
the 81 real exports that have them import, 158 of them joined to their line.
The source's on/off line color switch on `Closed` isn't modeled, since only
one color is ever drawn. Both user guides mention it in the wiring section.

- 2026-10-01: Small window (xsde2svg shape 319), ported from `element_319.go`.
  New decorative class `SmallWindow` in the Annotations group, next to Window
  icon: a box you draw by dragging two corners, the same bare `<rect>` as
  Rectangle but always with a 1px border (Properties has fill and border color,
  no width). A new one is unfilled with the light-blue border real diagrams
  mostly use. `Render` (sibling `slddoc`) draws it through Rectangle's writer,
  now shared as `writeRect`, so Rectangle's output is unchanged. Before this
  release, `element_319.go` wrote no element id. The sibling `xsde2svg`
  checkout now passes it (uncommitted). `Extract` reads it with
  `parseSmallWindow` and gives an older id-less window a fresh id. It keeps the
  border color as the box's own color rather than a voltage class. All 17 small
  windows in the 13 real exports that have them import. `TestImportDiagramSVG`
  now uses Device (130) as its example of an unsupported shape. Both user
  guides list it with the drag-to-draw shapes.

- 2026-10-01: Connector (xsde2svg shape 10), ported from `element_10.go`. New
  class `ConnectorPoint` in the Elements palette's Wiring group, next to Junction
  point. It's a connection point drawn as a 10x10 square on its anchor, with one
  terminal at the center that every wire ending there shares. The class isn't
  called `Connector` because the model already uses that word for wires. Its
  color is its own (magenta by default, like every real one, the source's
  workplace "КОННЕКТОР" color), not a voltage, and the 1px border is fixed.
  Properties has only that color; Orientation and Mirror are hidden, though an
  imported rotation is kept. It's a `base.xml` template like any device.
  `Extract` (sibling `slddoc`) reads it with `parseConnectorPoint`, from the real
  bare `<rect>` or `Render`'s `<g>`, and doesn't turn its color into a voltage
  class. All 53 connectors in the 5 real exports that have them import, each
  with its wires joined to it.

- 2026-10-02: Synchronous motor (xsde2svg shape 39), ported from
  `element_39.go`. New class `SynchronousMotor` in the Elements palette's
  Generation group, after Synchronous compensator: a radius-12 circle hanging
  from a 5-long stem, stroke-width 2, with an "M" (Arial 12px) at its center.
  Like Generator and Synchronous compensator it is anchored on its single
  terminal (the stem's tip, 17 above the circle's center). As in the source,
  the "M" turns with the symbol (unlike the compensator's upright "=" mark).
  Mirror is hidden in Properties (symmetric, no mirror branch in the source).
  `Extract` (sibling `slddoc`) reads it with `parseOnePortDevice`. Checked
  against every real instance in the EMA corpus (57, 42 of them rotated):
  all extracted, at their real terminals and orientations.

- 2026-10-02: Knife switch (xsde2svg shape 44), ported from `element_44.go`. New
  class `KnifeSwitch` in the Elements palette's Switching devices group, before
  the 3-position knife switch: the same three small circles (pivot and two
  contacts) with the thick blade always on the left contact, as in the source,
  which has no state and no mirror branch. It has three terminals, the pivot (0, 10) and the left and right contacts
  (±10,
  -10). The pivot moved down
  from the source's (0, 5) so every terminal sits on the grid; otherwise it is
  drawn as in the source: the full-length blade first, then the circles on top,
  filled with the diagram background so they hide the blade's ends. For that,
  symbol templates get a new `{background}` placeholder (sibling `slddoc`'s
  `Render`/`RenderFragments`), the diagram's background color or the default
  one; palette icons draw it unfilled. Mirror is hidden in Properties.
  `Extract` (sibling `slddoc`) reads it with `parseKnifeSwitch`, the former
  `parseKnifeSwitch3` now shared by both shapes. Checked against every real
  instance in the EMA corpus (70, 3 of them rotated): all extracted.

- 2026-10-02: Backdrop/image file (xsde2svg shapes 11 and 12), ported from
  `element_11_12.go`. New decorative class `Picture` (shape 11) in the Elements
  palette's Annotations group: a picture stretched over a two-corner frame, with
  no voltage, terminals, rotation or state. You drag a frame and a file picker
  opens right away; the chosen image is read in the browser and embedded in the
  diagram as a data URI (new `Element.Href`, saved in the `.xsld` as an `<image>`
  child), so the file stays self-contained like the source's output. A new
  Picture goes first in the element list, so it draws beneath everything else.
  Until it has an image the canvas draws a dashed frame. Properties shows a
  preview, Replace image…, and Fit to image proportions (height from width and
  the image's aspect ratio), plus the corner points. Static render (the saved
  `.svg`, downloads) writes the source's bare `<image x y width height
xlink:href>`. To keep traffic down, the live canvas strips every Picture's
  image from its `/api/render` and `/api/render/fragments` requests (`lib/picture.ts`); Interactive render leaves the
  `<image>` without an href,
  and the canvas fills it in from its own state after each render or patch, so
  editing a diagram with a large backdrop posts a few kilobytes rather than the
  picture. Save and export still send the full image. `Extract` (sibling
  `slddoc`) turns every bare top-level `<image>` (real xsde2svg gives it no id
  or data-type) into a Picture with a fresh id. Shapes 11 and 12 draw the same
  in the source, so both import as 11. Checked against the EMA corpus: all 1,519
  images in 251 files extracted with their data. Images there are PNG, JPEG and
  BMP, all labelled `image/jpeg` by the source; browsers detect the real format.

- 2026-10-02: Knife switch (shape 44) position. Properties now has a Position
  dropdown for it, like the 3-position knife switch (175) but with two options:
  Left contact (the source's only drawing, State unset or 0) and Right contact (State 2), the same codes 175 uses. The
  blade swings between the two
  contacts; a newly placed one starts on the left. The blade carries
  `data-state`, and `Extract` (sibling `slddoc`, `parseKnifeSwitch`) now reads
  it back for both 44 and 175, so the editor's own exported positions round-trip.
  Real xsde2svg markup has no `data-state`, so its knife switches still import
  with State unset.

- 2026-10-02: Protection against losing unsaved work, in three layers. (1) Opening another diagram, New, or a
  single-file
  import while the open
  diagram has unsaved edits now asks first (`UnsavedChangesDialog`): Save, Don't
  save or Cancel. The check is one gate in `DiagramContext` (`confirmLeave`)
  that `openDiagram`, `newDiagram` and `importDiagramFile` all pass through;
  `newDiagram` now resolves `false` when cancelled, so the New dialog stays open.
  A repair `openDiagram` makes by itself (topology, id backfill, preset voltage
  names) still marks the diagram dirty but doesn't count as an edit, so it
  neither prompts nor leaves a draft. (2) Closing or reloading the tab with
  unsaved edits triggers the browser's own `beforeunload` warning. (3) A second
  after each edit, the diagram is copied to a recovery draft in the browser's
  IndexedDB (`lib/drafts.ts`, keyed by diagram name; IndexedDB because embedded
  pictures can exceed localStorage's limit). Save, Save As and Don't save delete
  it. On startup, and when a diagram with a draft is opened, `DraftRecoveryDialog`
  offers each draft that is newer than its file on the server (or whose file was
  never saved, e.g. an import): Restore makes it the working diagram, still
  unsaved; Discard deletes it; Decide later keeps it. A draft older than its
  file is deleted silently. Drafts are per browser, and every storage failure
  is only logged. Tested live: the prompt with Cancel and Don't save, the
  `beforeunload` guard, recovery from a second tab after the first was left
  with unsaved edits, and Save clearing the draft.

- 2026-10-02: Layers that work end to end, with a drawing order. Each layer now
  has a Z (`<layer z>`, sibling `slddoc` `Layer.Z`, default 0): `Render` draws the
  diagram layer group by layer group, lowest Z first, so a higher layer covers a
  lower one; layers sharing a Z are drawn together in the usual order (devices,
  wires, indicators, labels, digital devices), so existing diagrams render as
  before. The canvas draws the same order; moving an item to another layer, or
  changing a Z, triggers a full re-render. Render now writes `data-layer` on
  every item off the base layer (both modes, on the item's root node) and a
  `<metadata>` layer list, as xsde2svg does, so ctrlroom's layer switches work on
  SVGs saved here; non-zero Z values and the base layer's name/Z ride along as
  extra JSON keys, and `Extract` reads them back. `Extract` also adds a layer
  named "Layer N" for any layer id an item uses that `<metadata>` doesn't list (common in the corpus). In the editor:
  the
  Layers section has an eye button
  per layer that hides it while editing (not drawn, not clickable, selectable or
  routable; session only, never saved or exported; hiding deselects its items),
  a Z field, and "New items go on" (`editor.activeLayer`), which new drawn,
  placed and custom-element items use; copies keep their source layer.
  Properties has a Layer dropdown for an element, wire, label or digital device,
  and for a multi-selection (moving all of it). Checked against the ctrlroom
  corpus: every imported item keeps its `data-layer` (4,360 items in 346 files;
  the remaining 841 tags are on untyped paths the importer skips).

- 2026-10-02: Withdrawable sectionalizer (xsde2svg shape 50), ported from
  `element_50.go`. A new shape of the existing `Sectionalizer` class, "Sectionalizer (withdrawable)" in the Switching
  devices group after the withdrawable
  disconnector. It is shape 49's withdrawable frame (outer chevrons at ±30,
  inner chevrons, contact bars; the bottom bar at +12 as in the source) around
  exactly Power circuit breaker (399)'s switch: a blade, vertical when Closed
  and horizontal when Open, and a small filled square. Terminals at (0, ±30).
  Two states (Open/Close), starting Closed. The default is the source's
  xMirror=1 layout; Mirror gives the xMirror=0 one approximately, as for 399.
  Unlike 49 there is no Position control: the source has no Service/Test drawing
  for this shape. `Extract` (sibling `slddoc`) reads it with
  `parseWithdrawableSectionalizer`: ports at the outer chevron tips, anchor
  their midpoint (any export scale), rotation from the source's inner
  `rotate()` group, state from `data-state`, Mirror from the square's side (logic now shared with 399,
  `bladeSquareMirrored`). Checked against the
  ctrlroom corpus: all 393 instances in 69 files extracted (245 Closed, 148
  Open, 114 mirrored).

- 2026-10-02: Withdrawable sectionalizer (shape 50): Operational status and
  Position status, exactly as for the withdrawable disconnector (49). The state
  field is labelled Operational status (Open/Close), and a Position status
  dropdown (Normal/Service/Test) slides the movable body (blade, square, inner
  chevrons, contact bars) 10 units sideways for Service and Test, while the
  outer chevrons and the terminals stay put. A newly placed one starts Normal.
  `parseWithdrawableSectionalizer` (sibling `slddoc`) now also reads the
  `data-trolley` attribute back as Position (`parsePosition`), so the editor's
  own SVG round-trips; real xsde2svg output has none and imports as Normal.

- 2026-10-02: Substation pictogram (xsde2svg shape 360), ported from
  `element_360.go`. New class `Substation` in the Elements palette's Other
  equipment group: a network-map symbol of a whole substation, a filled circle
  split into one sector per voltage (1 to 4: a whole circle, right/left halves,
  three sectors, or quadrants clockwise from upper-right, in the source's exact
  geometry), outlined in the element's own voltage color. New `Element.Sectors`
  (`<sectors><sector voltage/></sectors>`, sibling `slddoc`) holds each sector's
  voltage class, so a voltage class's color change repaints it; `Radius` sets
  the size (default 20, the source's scale-1 size). One terminal at the center,
  where any number of lines can end, as in the corpus. Orientation and Mirror as
  in the source (its xMirror reverses the sector colors, the same as a
  left-right flip). Properties lists the sectors (a voltage per sector, add up
  to four, remove down to one) and the radius; a new one has one sector at the
  default voltage. `Extract` reads it with `parseSubstation`: center and radius
  from the drawing at any export scale, rotation from `rotate()`, outline color
  from `data-voltage`, sector fills mapped to voltage classes like transformer
  winding colors. Checked against the ctrlroom corpus: all 7 instances in 2
  files extracted (radius 7, 14 and 20), 5 of them joined to their lines.

- 2026-10-02: Blocking filter (xsde2svg shape 389), ported from `element_389.go`.
  New class `BlockingFilter` (a line trap) in the Elements palette's Other
  equipment group, after the shunt reactor: the source's single path, a slant
  from the left end down to (0, 11), a vertical stroke up to (0, -11) and a
  slant down to the right end, stroke-width 1 in the voltage color. It sits in
  a line, so its two terminals are the ends, (±10, 0). No state; Mirror is
  hidden (no mirror branch in the source). `Extract` (sibling `slddoc`) reads it
  with `parseBlockingFilter`, both the source's bare `<path>` and the editor's
  own `<g>`: ports at the path's first and last points, anchor their midpoint (any export scale), rotation from
  `rotate()`. No real corpus instance exists,
  so it was tested against markup in the source's own output format.

- 2026-10-02: Power plant pictogram (xsde2svg shape 38, thermal and hydro), ported
  from `element_38.go`. New class `PowerPlant` in the Elements palette's
  Generation group: a square (Radius is its half side, default 20, the source's
  scale-1 size) split in two with one part hatched, in the element's voltage
  color. Kind (`NType`): 0 thermal, the lower half hatched with "/"
  lines; 1 hydro, the square split along a diagonal with one triangle
  hatched horizontally (Mirror gives the other diagonal, the source's xMirror;
  hidden in Properties for the symmetric thermal kind). One terminal at the
  center. The source hatches through `<pattern id="diagonal|horizontal">`
  blocks written again for every instance under the same ids, so in a browser
  every hatch takes the first instance's color; here each instance draws its
  own hatch lines at the source's 10-unit pitch. Properties: Kind, Half side,
  Orientation, Mirror (hydro only). `Extract` (sibling `slddoc`) reads it with
  `parsePowerPlant`: center and half side from the square, kind from the
  hatched part (half rectangle or triangle), Mirror from which corner the
  triangle starts at (or the editor's own `scale(-1,1)`), rotation from
  `rotate()`. An instance of a kind the source doesn't draw (empty paths)
  imports as thermal when its `rotate()` gives a position, and is reported as
  failed otherwise, since nothing in its markup says where it is. Checked
  against the ctrlroom corpus: 5 of 13 instances extracted (all 5 that are
  drawn); the other 8 are such empty, unplaceable ones. Corpus lines end on the
  square's edges rather than its center, so imported plants are not joined to
  their lines.

- 2026-10-02: Metal anchor/angle pole (xsde2svg shape 19), ported from
  `element_19.go`. New class `AnchorPole` in the Elements palette's Wiring
  group, after Power pole: the source's single triangle, apex at (10, 0) and a
  vertical base at x = -10, stroke-width 1 in the voltage color. Mirror points
  the apex left (the source's xMirror); Orientation as usual. One terminal at
  the center, where pole-by-pole diagrams end their lines. The size is the
  source's scale-1 size, so poles exported at other scales import at that size.
  `Extract` (sibling `slddoc`) reads it with `parseAnchorPole`, both the
  source's bare `<path>` and the editor's own `<g>`: center halfway between the
  apex and the base (any export scale), Mirror from the apex side (or the
  editor's own `scale(-1,1)`), rotation from `rotate()`, name from `data-name`.
  The source's caption text imports as an ordinary label. Checked against the
  ctrlroom corpus: all 71 instances extracted (2 mirrored), 46 joined to a line.

- 2026-10-02: Automation device (xsde2svg shape 103), ported from
  `element_103.go`. New decorative class `AutomationDevice` in the Elements
  palette's Indicators group: a two-state status tile drawn by dragging two
  corners, like the 3D button. State On shows the On fill, text and text color,
  Off the Off ones (the source's ColorOn/InText/ColorText1 and
  ColorOff/Text1/ColorText0); a 1px border (black by default, the source's
  `typ103_default`), a centered label 2 units below the center, 12px by
  default, optionally bold. New `Element` fields `PropertyTextOn` and
  `TextColorOn` (sibling `slddoc`) hold the On text and color; the Off ones,
  the fills and the size reuse `PropertyText`/`TextColor`, `FillOff`/`FillOn`
  and `TextSize`. Properties: State, a "When Off" and a "When On" block (text,
  fill, text color), border color, size, bold; a new tile starts Off, gray when
  Off and green when On, with white text. The source writes no state, so
  `Extract` (`parseAutomationDevice`) reads a source tile's drawn look as its
  Off look; the editor adds `data-state` to its own output, which reads back
  into the right state. No real corpus instance exists, so it was tested
  against markup in the source's own output format, plus a round trip in both
  states and a live check.

- 2026-10-03: Thyristor (xsde2svg shape 157) Mirror. The Properties panel now
  offers the Mirror checkbox for a Thyristor: a horizontal flip about its
  anchor that swaps the anode and cathode sides and keeps the gate on top. It
  uses the generic `Element.Mirror` path already shared by every other shape (render, static SVG, terminal positions);
  SVG
  import still never sets it,
  since the source's xMirror layout reads back as a 180° rotation.

- 2026-10-03: Fix: dragging a mirrored element no longer un-mirrors it. The
  canvas's drag preview rewrote the element's transform as `translate rotate`
  only, dropping the `scale(-1,1)` the renderer adds for Mirror, so the
  symbol flipped back while dragging and stayed so whenever the drop needed
  no re-render (e.g. it snapped back to the same spot). This affected every
  mirrorable shape, not only the Thyristor.

- 2026-10-03: Fix: a free wire end dragged onto a device terminal now connects
  to it. `moveConnectorEndpoint` only joined a dropped end to a busbar, so a
  wire end dropped exactly on a terminal (or on another wire's end) got its own
  separate node at the same spot, which looked connected but wasn't. It now
  merges into the node already there. `normalizeTopology` (run on open, import
  and paste) also repairs diagrams saved with this fault: a node that isn't any
  element's port but sits exactly on a port node is merged into it, with
  nothing moved and no wire split.

- 2026-10-03: Connections section in Properties. A selected element with
  ports (every device with terminals, transformers, busbars) lists each port
  with the node it sits on (id and coordinates) and everything else attached
  to that node (wires, other elements' ports); a selected wire lists the same
  for its from/to ends. An unattached port reads "not connected", a wire end
  "free end", and each listed item is a link that selects it. Read-only, built
  from `diagramOps.nodeAttachments` (`components/panels/ConnectionsSection.tsx`),
  with en/ru strings and both user guides updated.

- 2026-10-03: Element size step (xsde2svg `Scale`). xsde2svg draws each
  element at its own size step, every length `int(v·√2^s)` of its step-0
  value, but this schema had no such field, so an imported symbol drawn at a
  larger step showed at library size with gaps between it and its wires (e.g.
  a Wire jump at step 2 in RP_10kV_Yarkovo). `slddoc.Element.Scale` (`.xsld`
  `scale` attribute, documented in `XSLD_FORMAT.md`) now holds it: `Render`
  draws a template symbol under an extra `scale(√2^s)` about its anchor with
  stroke widths divided back (the Static SVG keeps absolute coordinates plus
  that scale), and `slddoc.ScaledTerminal` / `diagramOps.symbolTerminals`
  place its terminals with the source's truncating math. Custom-drawn classes (busbar, transformer, substations,
  rectangles and other annotations,
  `slddoc.UsesSizeStep`) ignore it; the element catalog exposes this as
  `scalable`. SVG import infers each element's step from where its ports lie (`diagramOps.inferSizeSteps`), skipping
  one-terminal shapes and shapes whose
  source also stretches its leads per instance (41, 42, 43, 71, 162, 163, 164,
  166, 203, 399, 3206). Over the corpus (72 diagrams) it sets Wire jump, Cable
  joint and Chassis instances to steps 1-3. Properties gets a Size selector (steps -2..4) that carries the terminals and
  wires along; the canvas drag
  preview and selection boxes honour the step. Existing imported `.xsld` files
  don't store the step and must be imported again to pick it up.

- 2026-10-03: SVG import: one-port grounding devices connect. Extract put the
  only port of a Ground switch (54), Ground terminal (31) and Short-circuiter (398) at the symbol's anchor, a whole stub
  length away from the wire it
  meets, so none of them connected (corpus: 0 of 2004 ground switches, 0 of
  219 grounds, 0 of 18 short-circuiters). The port is now the stub's free end (rotated about the anchor). The editor's
  import also joins a still-free port
  lying within 5 units beside a wire or busbar to it, splitting the wire there (`diagramOps.tapFreePortsOntoWires`):
  xsde2svg draws such T-taps a unit or
  two off the wire, and Extract only snaps to wire ends. Corpus result: 1821
  ground switches, 198 grounds and all 18 short-circuiters connected.

- 2026-10-03: Lead length for breakers and disconnectors. xsde2svg draws
  shapes 41, 42, 71/162, 163, 164, 166, 203 and 399 with terminals
  `Scale(s, max(2, Distance)·10)` apart, independent of the body's size step.
  New `slddoc.Element.Span` (`.xsld` `span`) holds that terminal distance:
  `Render` extends the template's leads from its terminals to ±Span/2, terminals
  sit there (`slddoc.LeadTerminal`, `diagramOps.symbolTerminals`), and Extract
  sets each instance's `Scale` from its drawn body (half-length along the lead
  axis, calibrated on the corpus) and its `Span` from its two ports. The element
  catalog exposes `leads`; frontend size inference skips these shapes. Breaker
  43 is not one of them (its spacing follows the size step only), so it is now
  inferred from its ports like the others. Properties gets "Length (terminal
  to terminal)". Corpus: ports more than 5 units off a terminal dropped from
  2836 to 28 for breaker 41, 2357 to 26 for disconnector 162, 278 to 32 for
  breaker 43.

- 2026-10-03: Unique ids. SVG import produced colliding ids in the shared id
  space: `buildTopology` and `buildVoltageClasses` numbered nodes and voltage
  classes 1..N (colliding with the source's own ids, about 3100 cases over the
  corpus) and the source writes a Powerflow arrow (320001) and its reading (134) under one id. Extract now ends with
  `assignUniqueIDs`: nodes and
  voltage classes are renumbered past the highest source id with every
  reference following, and a later element/connector/digital device/label
  reusing an id gets a fresh one (elements keep theirs, so label `for` stays
  right); layer ids are never reused; `lastId` covers them all. A corpus test
  asserts uniqueness. Diagrams already saved with duplicates are repaired on
  open and import by `diagramOps.ensureUniqueIds` (run from `ensureLastId`,
  not counted as an unsaved edit): over the 147 diagrams in `diagrams/`,
  15962 duplicate ids become 0 with no reference broken.

- 2026-10-03: Leads dropdown. The breaker/disconnector "Length" field is now
  a "Leads" dropdown offering xsde2svg's lead Distance 2, 3 and 4: the
  terminal spacing is `Scale(step, Distance·unit)`, unit being the grid step
  when Snap to grid is on and 10 (xsde2svg's own) when off. The grid step is
  applied when a value is picked and stored as the fixed `span`, so changing
  the grid later leaves placed devices alone. A spacing shorter than the
  library's isn't offered (disabled); an imported spacing matching none of the
  choices is listed as its own entry.

- 2026-10-03: Leads dropdown offers only grid-aligned lengths. With Snap to
  grid on, a lead distance is offered only when half its terminal spacing is a
  whole number of grid steps: the terminals sit at ±span/2 about the anchor, so
  an odd distance (e.g. 3 at grid 10, spacing 30) put both of them halfway
  between grid points. The element never shifts; such distances are simply not
  listed (nor are spacings shorter than the library's). The current spacing is
  still listed as its own entry when it matches no choice.

- 2026-10-03: SVG import: line grounding switches connect. A ground switch (or ground terminal, short-circuiter) drawn
  beside an overhead line within
  50 units of the line's nearer end (the line entrance at the substation) is
  now joined to it: the piece of the line from that end to the switch becomes
  a BusWork wire and the overhead line, keeping its id and name, starts at the
  switch's node (`tapLineEntrance`). Also fixed in the import tap step: a port
  lying exactly on a wire was skipped, and a tap on a slightly slanted wire
  was rounded off the line. Corpus: 1991 of 2004 ground switches connected (was 1821); the 13 left are 6 eight units off
  a
  disconnector terminal, 3
  thirteen units off a line, 2 further than 50 along a line and 2 with nothing
  near.

- 2026-10-03: Topology context menu. Right-clicking a device or a wire now
  offers a Topology submenu (the context menu gained submenu support,
  `ContextMenu.tsx`): the first end is the terminal / wire point nearest the
  right-click, then a click picks the second (device terminal, busbar point or
  wire point, as routing finds it; Esc cancels; a hint shows while picking).
  "Connect to…" joins the two into one node without drawing anything (`diagramOps.joinTopologyTargets`: the first's node
  is merged into the
  second's, a mid-wire point splitting that wire), for imported drawings that
  touch without being connected; "Create wire to…" draws a Buswork wire
  between them (Canvas `commitRoute`, now shared with routing).

- 2026-10-03: "Add name label" button. A caption icon beside an element's
  Name in Properties adds a text label (shape 5) with that name, `for` the
  element, on its layer: size 10, anchor start, bottom-aligned, Arial, white (`diagramOps.placeNameLabel`). It is placed
  one grid step right of the
  element's drawn outline at its vertical centre, snapped to the grid when
  snapping (`lib/elementBox.ts` reads the outline from the rendered markup the
  way the canvas does). Disabled while the name is empty.

- 2026-10-03: "Add name label" is disabled (tooltip "This element already has
  a label") once any label's `for` points at the element; `placeNameLabel`
  refuses it too.

- 2026-10-03: Road (335) and Line (1) as multi-point polylines. Both were
  drawn only as a straight two-point drag. They are now drawn with the pen
  tool Polygon/Container use, left open: one click per point, double-click or
  Enter finishes (2+ points), Backspace removes the last point, Esc cancels (Canvas `OPEN_PEN_SHAPES`; `placeRoad`/
  `placeLine` take a point list). A
  placed one is edited like a wire: double-click a segment to insert a point (`diagramOps.insertElementPoint`), click a
  point handle without dragging to
  select it (it fills in) and Delete/Backspace removes it, keeping at least two (`removeElementPoint`); the anchor stays
  the first/last-point midpoint.
  Rendering already drew any number of points.

- 2026-10-03: A new Line (shape 1) is drawn in the default voltage class's
  colour (the class new devices and wires get) instead of always black; black
  remains the fallback when no default voltage is set. Its colour is still
  editable in Properties.

- 2026-10-03: With no default voltage class, a new Line is drawn in the
  colour contrasting with the diagram background (white on a dark one, black
  on a light one, by perceived brightness; `diagramOps.contrastColor`) instead
  of always black.

- 2026-10-03: A new Road (shape 335) is coloured like a new Line: the default
  voltage class's colour, else the colour contrasting with the diagram
  background (`diagramOps.newLineStroke`, shared by `placeRoad`/`placeLine`),
  instead of always white. Its width stays 8.

- 2026-10-03: A new Road's default colour is #A0451A (road brown), replacing
  the previous entry's default-voltage/contrast colouring for Roads (Lines keep
  it). Width stays 8.

- 2026-10-03: Russian UI: connector kind BusWork (xsde2svg type 21) is now
  translated as "Oshinovka" (buswork) instead of "Provod" (wire), in the
  palette, Properties and the Russian user guide, matching the existing
  "Start buswork" context-menu translation.

- 2026-10-03: Wires are easier to click. A wire renders as a bare 1px
  polyline, so a click had to land exactly on it; one slightly off fell
  through to the canvas, started an empty selection frame, and left the wire
  unselected. A press that misses every rendered node now picks the visible
  wire within 5 screen pixels of the cursor (any zoom), checked before the
  element bounding-box fallback (Canvas `findConnectorNearHit`).

- 2026-10-03: Left-drag pans. A plain left-drag anywhere on the canvas, on
  empty space or on an item, now pans the whole view; a click without
  dragging still selects the item (Shift toggles) or clears the selection on
  empty canvas. Items move with Ctrl+drag (Cmd+drag on macOS, where
  Ctrl-click opens the context menu), which moves the whole selection when
  the item is part of it; Ctrl/Cmd-click without dragging toggles the item.
  The selection frame moved from a plain drag to Ctrl/Cmd+drag from empty
  canvas and always adds to the current selection. Middle-button and
  Space+drag panning are unchanged, and selection handles (wire bends/ends,
  busbar/Road/Line points) still drag without a modifier. Canvas
  `startPanOrClick`/`startModifierDrag`/`hasMoveModifier`; English and
  Russian user guides updated.

- 2026-10-04: Properties no longer crashes on a stale selection. Clicking a
  busbar could leave the selection pointing at an id missing from the diagram,
  and the Properties panel failed with "null is not an object (evaluating
  'el.shape')". `DiagramContext` now drops selected ids that are no longer in
  the diagram after every change (and re-derives the single-item ids), and
  `PropertiesPanel` shows the diagram view for a single selection that matches
  nothing instead of assuming it is an element.

- 2026-10-04: 3-winding transformer side terminals on the grid. Windings 2 and 3
  of a 3-winding PowerTransformer sat at x=±18 (xsde2svg's offset), so a lead
  turned up or down ended off the 10-unit grid. Their circles now sit at
  x=±20 with an 8-unit default lead (tip still at ±50), so every direction ends
  on the grid. Changed in slddoc's `transformerWindingOffset`/
  `transformerLegLength` (`transformer3SideShift`) and mirrored in
  `diagramOps.ts`. A saved diagram keeps its existing port nodes where they
  are, so on an older diagram a side winding's node can sit 2 units from the
  drawn tip.

- 2026-10-04: 2-winding transformer terminals on the grid too. The same change
  as the 3-winding one above: both circles of a 2-winding PowerTransformer (autotransformer included) now sit at x=±20
  instead of ±18 with an 8-unit
  default lead (tips still at ±50), so a lead turned up or down ends on the
  grid. slddoc's offset constant is now `transformerGridShift`, shared by the
  2- and 3-winding cases; `diagramOps.ts` mirrors it. The autotransformer tap
  arc now lands at (37,-14) instead of (35,-14). Older diagrams keep their
  existing port nodes, so a node can sit 2 units from the drawn tip.

- 2026-10-04: 4-winding transformer terminals on the grid too. A 4-winding
  PowerTransformer's bottom circle moves from y=18 to y=20 and its side
  circles from x=±29 to x=±30 (the top one was already at y=-20), and every
  lead is now 8 units long (tips still at (0,±50) and (±60,0)), so each winding
  ends on the grid whichever way it is led. slddoc drops `transformerXShift`;
  `transformerSideShift` is 30; `diagramOps.ts` mirrors both. Older diagrams
  keep their existing port nodes, so a node can sit up to 2 units from the
  drawn tip.

- 2026-10-04: 3-winding transformer top winding on the grid. Its circle moves
  from y=-25 to y=-30, so every PowerTransformer circle offset is now a
  multiple of 10 and every winding of every transformer ends on the grid in
  any direction. All leads are now 8 units long (top tip still at -60), so
  slddoc's per-winding `transformerLegLength` became the constant
  `transformerLeadLength` (`TRANSFORMER_LEAD_LENGTH` in `diagramOps.ts`). SVG
  import fix: an unrotated transformer's anchor was recovered by reversing the
  editor's own winding offsets, which no longer match xsde2svg's since the
  circles were widened onto the grid, so imports landed 2-5 units off; it now
  uses xsde2svg's original offsets (`xsde2svgWindingZeroOffset`). The
  3-winding autotransformer tap arc now lands at (17,-44) instead of (17,-39).

- 2026-10-04: Autotransformer tap terminal moved to (0,-70), above a 3-winding
  top winding's lead tip (-60) instead of below it. slddoc's
  `transformerTapOffsetY` and `diagramOps.ts`'s `TRANSFORMER_TAP_OFFSET_Y` are
  now -70; the tap's 20-unit stub runs from -70 to -50 and the arc starts at
  -50. On a 3-winding autotransformer the stub still overlaps the top winding's
  lead between -60 and -52.

- 2026-10-08: User guide window with contents, topic links and a step-by-step how-to. The sidebar's Help now opens
  `components/GuideWindow.tsx` (replacing the modal `HelpDialog`), modelled on sld-viewer's guide window: a non-modal
  window, dragged by its header and resized from its corner (`hooks/useDraggableDialog.ts`), with a filterable table of
  contents built from the guide's h2/h3 headings beside the text. The entry for the section being read is highlighted,
  picking an entry scrolls to it with a brief flash (`.guide-topic-highlight`), and `#id` links inside the guide scroll
  within it. A "?" button (`components/GuideButton.tsx`, through `lib/guide.ts`'s `GuideContext`/`useGuide`) in the
  headers of the New diagram, Import log, Batch import, Reload, Default voltage, Save custom element, Unsaved changes
  and
  Draft recovery dialogs opens the guide on that dialog's topic. So do the File/Elements/Settings/Properties panels
  (`PanelShell`'s `topic`; Properties picks one per view) and the Wires, Custom elements, Layers, Voltage classes and
  Connections groups (`GroupHeader`'s `topic`). Backend: `GET /api/user-guide` now renders heading ids (goldmark
  `parser.WithAttribute()` + `WithAutoHeadingID()`), and both `USER_GUIDE.md` and `USER_GUIDE.ru.md` carry explicit
  `{#id}` anchors, identical in both languages. Cross-references in the guide are now links. The guide opens with a new
  "How to: draw a diagram step by step" section: eleven steps from creating the diagram through busbar, devices,
  wiring, a ground-switch tap, an outgoing line, names and labels, checking connections, repeating bays, and saving.

- 2026-10-08: Undo/redo. Ctrl/Cmd+Z undoes the last diagram change, Ctrl/Cmd+Shift+Z or Ctrl+Y redoes it, and new Undo/
  Redo buttons sit above the canvas zoom buttons (disabled when there is nothing to step to). `DiagramContext` keeps up
  to 100 whole-`Diagram` snapshots (cheap, since diagramOps edits are immutable and share untouched entries).
  `updateDiagram` now applies its updater against a synchronously kept `diagramRef`, outside a setState callback, and
  records the diagram it replaced. Every diagram write goes through `commitDiagram`. Several updates made in one task
  are one step, and so are quick successive edits (under 1 s apart) while the same form field has focus, so typing a
  name undoes in one go. The history restarts on open/new/import/draft restore, and saving keeps it. Undoing or redoing
  back to the last opened/saved version clears the dirty flag and deletes the recovery draft. The Canvas ignores the
  shortcuts while typing in a field and while a gesture is in progress (drag, marquee, wire, busbar or polygon drawing,
  topology pick), and clears a selected wire bend or polyline point first. User guides: an "Undo and redo" section
  (`#undo`) and the shortcut table.

- 2026-10-08: Object link (28) is one item. slddoc's `writeObjectLink` used to draw the line and its arrowhead as two
  flat siblings, with the id, `data-type` and `data-editor-kind` on the polyline only. So the arrowhead couldn't be
  clicked, a fragment patch or delete swapped only the polyline (leaving a stale arrowhead), and `data-layer` didn't
  hide it. Both modes now draw one `<g id data-type="28" [data-name] data-voltage [data-editor-kind] [data-layer]>`
  wrapping a bare polyline and the arrowhead, like overhead and cable lines. In Static, the arrowhead is still
  xsde2svg's absolute `rotate(a,cx,cy)` form. `Extract` already read a `<g>`-wrapped connector, so saved files
  round-trip; older flat xsde2svg files import as before. xsde2svg 1.4.21 (`internal/modus/element_28.go`) writes the
  same group. slddoc tests: the Static format test now expects the group, and `TestRender_ObjectLinkIsOneGroup` checks
  the Interactive group, the single id, `data-layer` on the group and an Extract round-trip.

- 2026-10-08: Snap to grid. Diagrams imported from xsde2svg often lie between grid points (39 of 436 in `diagrams/`
  have off-grid busbars, such as `PS_110kV_Demyansk`'s at y = 691), and moving never fixed that, because a move only
  rounded the distance moved. Two changes:

- A **Snap to grid** button (`components/panels/SnapToGridSection.tsx`) in the diagram Properties runs
  `diagramOps.snapDiagramToGrid`. Every Node and wire vertex snaps on its own, x and y separately, so shared points
  stay shared and straight wires stay straight. Each device moves by the offset of its `gridReferencePoint` (its
  first connected terminal, else its first terminal or anchor), and its port Nodes on its terminals move with it.
  Wire ends follow their Nodes (`rerouteConnectorEnd`). Points-based elements snap every vertex. Labels and digital
  devices stay put. The topology is kept exactly: only zero-length wires are joined (`removeDegenerateConnectors`).
  The joins a move runs were dropped after they split about 80 wires in Demyansk where unrelated items happened to
  land on each other. The command is one undo step and reports how many items moved. Checked on Demyansk, Bayari and
  CUS_Novgorodenergo: all busbar points and device reference points end up on the grid, connection and wire counts
  are unchanged apart from zero-length wires, it takes 20 ms on the largest, and a second run moves nothing.
- With Settings' Snap to grid on, a Ctrl/Cmd-drag or Alt-drag now puts the dragged item's `gridReferencePoint` (a
  wire's first point) on the grid instead of rounding the offset (`Canvas.tsx`'s `moveGridAnchor`/`moveDelta`). The
  rest of the group keeps its layout relative to it, and labels and digital devices still move by whole steps. An
  Alt-click with no real drag no longer places a copy.

User guides: a "Snapping to the grid" section (`#snap-to-grid`, the button's "?" target) and the updated
moving-with-snap paragraph.

- 2026-10-09: Topology → Disconnect. The canvas context menu's Topology submenu gains **Disconnect**
  (`diagramOps.disconnectTopologyTarget`, `canDisconnect`). It acts at the right-clicked item's connection point nearest
  the click, found the same way Connect to… picks its first point, and is greyed out when nothing else is attached
  there:

- A device terminal gets a fresh Node on the terminal itself.
- A busbar drops that Port.
- A wire's nearer end gets a fresh Node at its drawn end.
  Everything else on the old Node stays connected to each other. A topology-only split would not last, because opening a
  diagram rejoins whatever lies exactly on a connection point (`fitElementPorts`/`joinBusbar`/`mergeNodesOntoPorts`). So
  the two are also pulled one grid step apart:
- A detached wire end is pulled back along its wire (half the last segment when that is shorter).
- A junction of wires moves outward from the device, or off the busbar line.
- A device in direct contact steps back from it (`stepElementApart`), off the line when the contact is a busbar.
  This is a plain move: no join where it lands.
  Fresh Nodes go on the terminal or drawn wire end rather than the old Node's position, because imported diagrams may
  use one Node for a whole busbar. Checked on `PS_110kV_Demyansk` by disconnecting every attached point of its first 400
  elements and 150 wires, then re-running the on-open repair (`normalizeTopology`): 6/6 busbar points, 257/257 device
  terminals and 236/236 wire ends stay detached. User guides: a Disconnect bullet in the Wiring section.

- 2026-10-09: Matching voltage class colors to presets. Other systems draw the same voltage level in slightly different
  colors, and presets used to match only by exact color.

- **Config:** a new `voltage_color_tolerance` (`config.Config.VoltageColorTolerance`, default
  `DefaultVoltageColorTolerance` = 24 when unset; `ColorTolerance()`) is the maximum Euclidean RGB distance, served by
  `/api/config` as `voltageColorTolerance`.
- **Matching:** `diagramOps.voltageColorMatches` finds every voltage class whose color is within it of its nearest
  `voltage_colors` preset without being that exact color. `applyVoltageColorMatches` gives a class the preset's color,
  and its name when the class has none of its own (empty, or its color code as `slddoc.Extract` names it) and no
  other class already uses it.
- **Dialog:** the first-open voltage dialog (`DefaultVoltageDialog`) gains a "Match colors to presets" list with one
  checkbox per class, ticked by default, applied with OK in one undo step. It now also opens for a diagram that has a
  default voltage but such classes (`needsVoltagePrompt`), then without the voltage picker. After an .svg import it
  waits until the import log is closed.
- **Later use:** Properties → Voltage classes → "Match preset colors…" reopens it.
- **Survey of `diagrams/`** (1098 classes in 436 files): at 24 only `#0099ff` (Δ 16.6 from 110 kV `#00a0f0`, 5 files)
  matches. Common colors at 40-60 from a preset, such as `#ff5555` (330 kV, Δ 56), `#965000` (35 kV, Δ 53) and
  `#aa0000` (220 kV, Δ 59), need a larger tolerance.
- **Tests:** the config test checks the default tolerance is served.
  User guides: the Creating and opening section explains the list.

- 2026-10-09: `voltage_color_tolerance` is 60 in the bundled `sld-editor.yaml` (24 remains the code default when the key
  is missing). In `diagrams/` this offers 10 colors in 148 files: `#ff5555` → 330 kV (Δ 56, 51 classes), `#965000` →
  35 kV (53, 38), `#aa0000` → 220 kV (59, 35), `#aa00aa` → 10 kV (49, 16), `#cc9900` → 35 kV (43, 8), `#0099ff` → 110 kV
  (17, 5), `#006600` → 6 kV (50, 4), `#aa9600` → 35 kV (44, 2), `#00b4c8` → 110 kV (45, 1) and `#c25a5a` → 330 kV (39,
  1).
  None is within 60 of a second preset.

- 2026-10-09: Matching preset colors merges into an existing preset-named class. Before, a color-code class (such as
  `#965000`) was only recolored and kept its color-code name when the diagram already had a "35 kV" class (for
  example one added by the default voltage picker), which left two 35 kV-looking classes.

- **Planning:** `diagramOps.planVoltageColorMatches` decides per ticked match, in diagram order:
    - `recolor`: a name somebody typed is kept;
    - `rename`: no name of its own (`hasNoOwnName`: empty or a color code) takes the preset name;
    - `merge`: no name of its own, but another class already carries the preset name.
      It works on the ticked subset, so unticking a rename target turns the next one into a rename.
- **Applying:** `applyVoltageColorMatches` moves a merged class's users (elements, transformer windings, substation
  sectors, wires, `editor.defaultVoltage`) to the named class, gives that class the preset color, and removes the
  duplicate.
- **Exact-color classes:** a class that already has a preset's exact color but only a color-code name is now offered
  too, so a diagram already in that state is repaired by "Match preset colors…".
- **On open:** `applyPresetVoltageNames` no longer gives out a preset name that another class already carries.
- **Dialog:** each row shows its outcome ("35 kV", "35 kV (merge)", or the new color).
- **Checked with a script:** your case merges `#965000` into "35 kV" with all its users moved; two color-code classes
  on one preset rename and merge; a second pass finds nothing.

- 2026-10-09: No duplicate preset class from the voltage dialog. With a color match ticked (`#965000` → 35 kV) and
  "35 kV" picked as the default voltage, OK first renamed the matched class to "35 kV" and then added the picked
  preset as a second, empty "35 kV" class. The picker's options were built before the rename. Two changes:

- `diagramOps.resolveVoltageSelection` resolves a preset to the existing class that carries its name (case-insensitive)
  instead of adding another. This covers the dialog, Settings and every Properties voltage picker.
- Properties → Voltage classes' Add list no longer offers presets the diagram already has.
  Replaying the reported case gives one "35 kV" class (the renamed one) as the default voltage.

- 2026-10-09: Device ports on their real terminals. Reported: Capacitor 2138 in `PS_35kV_Nevskaya.xsld` showed 4
  marks, its 2 terminals plus 2 port nodes beside them at (1135,288)/ (1135,312), and wasn't connected to the wires
  ending on its terminals. Causes and fixes:

- **slddoc `parseTwoPortDevice`:** ports were the outermost points along the drawing's longest extent, which for a
  Capacitor (388), whose 24-wide plates exceed its 20-unit span, are plate corners. A Starter's (76) ends are 10-wide
  bars, so a bar end was taken instead of its middle. Ports are now the lead tips along the shape's own axis
  (`leadTips`): vertical, or horizontal for `horizontalTwoPortShapes`; under a rotate () always that axis, unrotated
  the longer extent, except `wideBodyTwoPortShapes` (388) which is always vertical. Across the axis, each tip takes
  the middle of a shared range (the Starter's bars), else a coordinate drawn at both ends (a Thyristor's gate lead
  sits beside its right tip). Wire jump (14) joins `horizontalTwoPortShapes`: its terminals are on y = 0, and an
  unrotated one now gets Orient 0 instead of 90.
- **slddoc `parsePackageSubstation`:** the 385's one port is its lead tip, 22 above its center (`packageSubstationLead`,
  base.xml's terminal), rotated with it, not its center. Real drawings connect there, often
  straight onto a disconnector's terminal 2 units away, within `snapTolerance`.
- **Repair on open (and on import), `diagramOps.moveStrayPortNodes`:** run inside `normalizeTopology` after
  `fitElementPorts` has matched each port to its nearest terminal. A port Node that nothing else uses (no wire, no
  other port, no other Node on it) and lies off its terminal moves onto it, and `mergeNodesOntoPorts` then joins the
  wire end lying there. A Node shared with anything is never moved, so the "one Node for a whole busbar" layout of
  imported diagrams stays.
- **Measured on the 144 ctrlroom corpus SVGs**, after the editor's import steps:
    - 388 52/52 and 76 45/45 ports off their terminals → 0;
    - 14: 190 (81 before the axis change) → 7;
    - 385: 9 of 3182 connected → about 2777.
- **Measured on the 148 diagrams in `diagrams/`**, the on-open repair alone:
    - connects 181 more ports in 41 files (388 100, 386 31, 76 23, 47 20, 14 5, 43 2) and disconnects none;
    - Nevskaya 2138 comes out with its ports at (1140,300)/ (1120,300) on wires 2179/2178.
    - A saved 385 stays unconnected (its wire ends lie 2 units off the lead tip): re-import its .svg to connect it.
- **Tests:** `TestTwoPortLeadTips_RealCorpus` (388, 76, 14 with their wires) and
  `TestPackageSubstationPortAtLeadTip_RealCorpus` in slddoc.
- **Enclosed substation (386) gets four terminals,** one at the middle of each side of its box, 20 from its center:
  top, right, bottom, left. It draws no lead, and real drawings feed it from any side; with one top terminal, 173 of
  221 corpus instances stayed unconnected. In base.xml, and in slddoc `parseEnclosedSubstation`
  (`enclosedSubstationPorts`, rotated with it); whichever side a wire reaches binds there and the others stay free.
  A fresh import now connects 209 of 221 (12 have no wire at any side). Opening existing diagrams adds the three new
  ports (`fitElementPorts`): 129 of 177 substations in 16 files end up connected, up from 32, and no other port
  loses its connection. One substation (in the two Valday-Vypolzovo-Novaya diagrams), with a wire drawn straight
  through its box, gets tapped into that wire. Test: `TestEnclosedSubstationFourSides_RealCorpus` (fed from below,
  and rotated 180° fed from above).

- 2026-10-09: Disconnect moved to Properties → Connections. The canvas context menu's Topology → Disconnect is gone.
  Instead every item listed in the Connections section (under a port of the selected device or busbar, or an end of
  the selected wire) has a disconnect button (`ScissorsLineDashed` icon, tooltip "Disconnect … here") that removes just
  that item from
  that connection point, leaving everything else attached (`diagramOps.disconnectAttachment`). It reuses
  `disconnectTopologyTarget`, aimed at exactly that port or wire end rather than the one nearest a right-click, so the
  pulling apart that keeps it disconnected after reopening is unchanged. `canDisconnect` went with the menu item.
  Checked on `PS_35kV_Nevskaya` 2138, in both directions: unlinking wire 2179 from the capacitor pulls its end to
  (1150,300), and unlinking the capacitor from the wire's end does the same. Each time port 1 is left free, port 2
  keeps wire 2178, and the result survives the on-open repair. User guides: the Disconnect bullet moved from Wiring to
  Connections.

- 2026-10-09: T-taps are joined by slddoc's Extract. A ground switch (or any device) drawn as a T-tap, its terminal on a
  wire's line mid-span, or a unit or two beside it, while the wire runs on unbroken, came out connected to nothing (a
  red cross on every such ground switch, e.g. `PS_35kV_Molvotitsy` 2066 on wire 2332). Only an .svg import through
  this editor fixed it afterwards (`diagramOps.tapFreePortsOntoWires`); any other user of `slddoc.Extract` got it
  unconnected.

- **slddoc:** a new pass, `tapPortsOntoWires` (`slddoc/tap.go`), runs just before `buildTopology`. It ports the
  frontend's rules. A free port (no other port, wire end or busbar within `snapTolerance`) moves onto the nearest
  wire or busbar within `snapTolerance`, skipping wires that touch the element's own other ports. A wire is split
  there into two connectors (the second gets a fresh id and keeps kind, name, voltage, layer and style). An overhead
  line is tapped only by a grounding device within `lineEntranceReach` (50) of its nearer end, the piece from that end
  becoming BusWork while the line keeps its id and name. Unlike the frontend version, only the nearest wire is split,
  never every wire passing through the point. The free-port check uses a grid of `snapTolerance` cells, and lines are
  skipped by bounding box, so the corpus test stays at about 1 s.
- **Frontend:** `tapFreePortsOntoWires` and its helpers (`tapLineEntrance` and its constants) are removed from
  `diagramOps.ts`; `prepareImport` only recovers size steps after Extract now.
- **Compared on the 144 ctrlroom corpus SVGs** (after the editor's import steps): the new Extract connects every port
  the old Extract plus frontend tap did, and 10 more (6 disconnectors, 2 enclosed substations, 1 each of 34 and 47).
  It makes 74 fewer wire pieces: the old tap also split wires that merely crossed the point.
- **Tests:** `TestTapPortsOntoWires_RealCorpus` (the Molvotitsy ground switch) and
  `TestTapPortsOntoWires_LineEntrance` (a tap at an overhead line's entrance; none mid-span).
- **Saved diagrams** imported before T-taps existed keep their free ports until their .svg is imported again.

- 2026-10-09: Find. A collapsible Find section (`components/panels/FindSection.tsx`) in the diagram Properties (nothing
  selected) searches the open diagram in memory (`lib/find.ts`).

- **Matches:** name (elements, wires, digital devices), label text, a substation's overlay text, id (`2138` or
  `#2138`) and type: the translated type name, base.xml's English name, the class or the shape code. There's also a
  type filter listing every type present, with counts.
- **Order:** an exact id first, then names starting with the query, then the rest by name. Up to 200 are listed and
  the rest counted. Items on a hidden layer are dimmed.
- **Opening a result:** clicking it (or ↑/↓ and Enter) selects it and centres the canvas on it at no less than 100%
  zoom, through a new `DiagramContext.focusItem` request that Canvas carries out from the item's measured box.
- **State:** the query and filter live in `DiagramContext` (`findQuery`/`findType`, cleared when another diagram
  opens), so the results are still there after a selected result's properties are closed.
- **Shortcut:** Ctrl/Cmd+F (outside text fields) clears the selection, opens Properties and focuses Find (`requestFind`/
  `findFocusSeq`) instead of the browser's page search.
  User guides: "Finding items" (`#find`, the section's "?" target) and the shortcut table.

- 2026-10-09: No lonely nodes after deleting a device; devices dropped into a wire. Reported: adding and then deleting
  a Wire jump (14) in `PS_110kV_Krestsci` left a red cross that can't be selected.

- **Leftover node:** deleting a device deletes the wires on its terminals, but `removeElement` dropped only the
  device's own nodes, not those wires' far ends. A far end nothing else used stayed as a Node. Show nodes draws it
  red, and nothing can select it. `removeElement` now ends with `dropUnusedNodes`, which removes every Node no port
  or wire end uses, and the on-open repair (`normalizeTopology`) runs it too, so a node an older delete left (such as
  the Krestsci one) goes when the diagram is opened and saved.
- **Dropping a device onto a wire:** `joinPortNodes` split the wire at the first terminal only. The remaining piece
  ran on through the device and touched its own port, so the second terminal was never joined and the wire shorted
  the device. A new first step, `cutWireThroughDevice`, cuts the wire out between the two terminals of a two-port
  device lying on one stretch of it (no bend in between): the wire keeps its id up to the nearer terminal, and a
  fresh piece runs from the other terminal on. It applies to placing and moving a device onto a wire.
- **Deleting a device in a wire** (`healInlineDevice`): one wire on each of its two terminals, nothing else there,
  same kind and voltage, both continuing in line through it. The two wires now join back into the first one instead
  of being deleted. Any other device still deletes its wires.
- **Checked on Krestsci** by placing and deleting a wire jump on each of its 41 straight wires:
    - lonely nodes 10 → 0;
    - of 15 horizontal wires, deleting restores 14 to their original ends (the other lies on a busbar, where the
      terminals are busbar ports, so it isn't healed);
    - opening all 148 diagrams changes no wire count.
      User guides: Connections describes dropping a device into a wire and deleting it.

- 2026-10-09: No empty busbar connection points. The red cross that remained in `PS_110kV_Krestsci` after opening
  and saving wasn't an unused node. It was busbar #3314's port at (1670,440): the Wire jump had a terminal there, so
  the busbar got a connection point for it, and deleting the jump kept that node because the busbar still used it.
  `dropUnusedNodes` now first drops every busbar Port with nothing else on its Node (a busbar has one Port per
  connection point; device Ports are fixed and stay), renumbering the rest. `removeConnector` runs it too, since
  deleting
  a wire attached to a busbar left the same leftover. The on-open repair goes through it as well, so opening and saving
  Krestsci removes the cross. Across the 148 diagrams it drops 2 such ports (in 2 files) and disconnects nothing. The 14
  red crosses left in Krestsci are real free device terminals (grounds, cable connectors, spare transformer windings).

- 2026-10-09: Snap to grid keeps a scaled device's center on the grid. Reported in `PS_110kV_Krestsci`: Wire jump 3854,
  crossing a busbar at (2490,420) at size step 1, moved off the busbar on Snap to grid. Its terminals are 10·√2 ≈ 14.14
  from its center, so it can't have both a terminal and its center on grid points, and `gridReferencePoint` always
  aligned its first connected terminal (405.86 → 410), pushing the center to about 424.14.
  `gridReferencePoint(diagram, el, symbols, grid, …)` now tries the anchor and each terminal and picks the one whose
  snapping puts the most of those points on grid points, preferring the anchor on a tie, then a connected terminal. An
  imported device whose terminals are on the grid and its anchor isn't still snaps by a terminal; a size-scaled one
  keeps
  its center. The canvas's absolute-snap moves use the same choice. Re-checked: 3854 stays at (2490,420) with its ports
  at
  y 406/434. Demyansk, Bayari and CUS_Novgorodenergo still end with every busbar point and device reference point on
  the grid, the same connections, and nothing left to move on a second pass; CUS_Novgorodenergo now moves 1343 items
  instead of 1964, since a device with its center already on the grid is no longer pushed off it to align a terminal.

- 2026-10-09: Find → "Not connected only". A checkbox in the Find section (`findFree` in `DiagramContext`) keeps only
  the items with a connection point nothing else is attached to (`FindResult.free`, from how many ports and wire ends
  use
  each Node): a device port alone on its Node, or a wire end alone on its Node. Busbars never count, since their ports
  exist only where something is attached, and object links neither, since their arrow end points off the diagram by
  design. On its own it lists every such item, with a count. It combines with the search and the type filter (for
  example, every unconnected ground switch), and each row says which ports or ends are free. Clicking selects and
  centres, as Find does, and the Connections section then shows the free port. In `PS_110kV_Krestsci` it lists 38:
  9 devices (14 free terminals) and 29 buswork wires with a dangling end. User guides: Finding items.

- 2026-10-09: A Find result click only selects. Clicking a result (or ↑/↓ and Enter) now selects the item and centres
  the canvas on it, but Properties stays on the diagram view with Find, so the results can be walked through. The
  item's properties open when it's clicked on the canvas. `DiagramContext.selectFromFind` selects and sets `findPinned`,
  which every other select function (`selectElement`/`Connector`/`Label`/`DigitalDevice`, `selectMany`,
  `toggleSelection`, `clearSelection`) clears. While it's set, `PropertiesPanel` shows the diagram view. A plain canvas
  click on the item, even when it's already selected, goes through `selectElement` and so opens its properties. User
  guides: Finding items.

- 2026-10-09: Cursor coordinates, free wire ends drawn red, and jumping to a node.

- **Cursor readout:** the canvas's bottom-left corner shows the cursor's position in diagram units (`x 1563  y
  638`), with Snap to grid on also the grid point a click would snap to (`→ 1560, 640`), and hides off the diagram.
  It's written straight into its DOM node from `handleWrapperMouseMove` (`showCursor`), not React state, so moving
  the mouse doesn't re-render the canvas.
- **Free wire ends are red:** `diagramOps.connectedNodeIds` counted every wire end as connected, so a wire end with
  nothing on it was drawn green in Show nodes while Connections and Find called it free. A node is now connected
  only when two or more things use it (ports and wire ends). A port with a wire on it still counts, so Snap to grid's
  reference terminals are unchanged. In `PS_110kV_Krestsci` this shows 78 red nodes of 372: the 14 free terminals and
  the dangling wire ends.
- **Jumping to a node:** in Properties → Connections, a port's or wire end's node line ("→ node … (x, y)") is a link.
  It centres the canvas on that point through a new `DiagramContext.focusPoint` (`focusRequest` now also carries a
  point) and flashes a ring there (`.canvas-point-flash`, 1.6 s).
  User guides: moving around the canvas (the readout), Connections (Show nodes colours, the node link).

- 2026-10-09: Half-chassis (52) has two terminals. In xsde2svg (`element_52.go`) it is drawn as a stem with a chevron
  plus a detached lower chevron, the other half of the coupling. The stem's free end is 10 above its origin and the
  lower chevron's tip 10 below, and real drawings attach a device at both. Base.xml declared only the stem end, so the
  device on the chevron side was never connected.

- **base.xml:** a second terminal at (0,20), the chevron tip. The anchor stays at the stem end, so placed
  half-chassis keep their positions and look.
- **slddoc:** `parseHalfChassis` replaces the generic one-port parser for 52. Its anchor and orient are as before,
  plus a second port at the drawing's far end along its own axis (`leadTips`), rotated with it.
- **Test:** `TestHalfChassisTwoPorts_RealCorpus` (KP_55 id 148688844, rotated 180°). The wire from above meets the
  chevron tip and the one to the fuse below meets the stem end; both are now connected.
- **Existing diagrams:** opening one gives each half-chassis its terminal 2 on a fresh node, joined to whatever lies
  exactly there (`fitElementPorts`). Across `diagrams/` that's 59 half-chassis in 25 files: both ends connected for 57,
  none before. One wire is split where a chevron tip lands mid-span. No other port loses its connection.

- 2026-10-09: Trace. Right-click a wire, busbar or device → Trace highlights everything electrically joined to it
  (`lib/trace.ts`, `traceNetwork`). It is a breadth-first search over the Nodes: a wire joins its ends, a busbar all its
  ports, a device with two or more ports its ports when it passes, and a single-port device is reached but leads
  nowhere. It starts at the connection point nearest the right-click: a wire's nearer end, or a device's nearest port,
  so on an open breaker the side clicked.

- **Options**, in a bar at the top of the canvas (with the item count, how many devices stopped it, and a close
  button):
    - "Respect switch states", on by default: a device with a state passes only when Closed (1); Open, Intermediate
      and a withdrawable device off Service stop it. Devices with no state always pass.
    - "Through transformers", off by default: a PowerTransformer or Booster stops the trace unless it's on.
- **Drawing:** reached wires, busbars and devices are drawn orange over the diagram; devices that stopped it red.
- **Behaviour:** the trace is recomputed from the diagram on every edit, so opening a breaker cuts it at once. It is
  cleared by Clear trace, the bar's button, Esc with nothing selected, or opening another diagram. It's view-only,
  never saved or undone.
- **Checked on `PS_110kV_Krestsci`**, from "2 сш 35 кВ": 27 wires and 27 devices, stopped at an open breaker and a
  transformer. Ignoring switch states gives 44 and 47; also crossing transformers gives 183 and 204.
  User guides: "Tracing" (`#trace`). TODO's connected-network item is done.

- 2026-10-09: Connecting a free wire end onto another wire. Reported in `PS_110kV_Lubnisa` at (590,740): wire 148704900
  ends on wire 1017's line, mid-span, and couldn't be connected. Two causes:

- **Dragging the free end:** `moveConnectorEndpoint` joined a dropped free end only to a Node (a terminal or another
  wire's end) or a busbar, and a wire's line has no Node mid-span. It now taps that wire (`tapWireAt`, never an
  overhead line): the wire is split at the drop point into two pieces meeting the end on one Node.
- **Right-click:** the context menu found a wire only when the click landed exactly on its thin drawn line, so
  Topology (and Trace) were rarely offered for one. It now also accepts a wire within `CONNECTOR_HIT_PX` screen pixels
  (`findConnectorNearHit`), as a left click already did, before the device-box fallback.
  Checked on Lubnisa: dropping 148704900's end on (590,740) splits 1017 into (450,740)– (590,740) and (590,740)–
  (840,720),
  all three on one junction. User guides: Editing a wire.

- 2026-10-09: Context menu groups. The canvas right-click menu is now in groups with a divider between them:

1. Copy, Paste, Delete, Delete segment (Paste moved up from the end, Delete segment next to Delete);
2. Save as custom element…;
3. Start buswork, Topology ▸;
4. Trace, Clear trace.
   `ContextMenu` takes `ContextMenuEntry`s (an item or `SEPARATOR`), and `withSeparators(groups)` flattens the groups,
   skipping empty ones, so a divider never leads, trails or doubles up. The submenus are unchanged.

- 2026-10-09: README: "Behind nginx". nginx's default `client_max_body_size` (1 MB) rejects saving, rendering and
  importing large diagrams with `413 Request Entity Too Large` (`CUS_Novgorodenergo.xsld` is 3.9 MB). The editor has no
  request size limit of its own. The new section shows the `client_max_body_size` / `proxy_read_timeout` settings for
  the
  proxying `server` block.

- 2026-10-09: Trace from several sources, and dimming the rest; this replaces TODO's "Energization preview".

- **Several sources:** while a trace is shown, Trace on another item adds it as one more starting point instead of
  replacing the trace (`traceNetwork` now takes a list of `TraceStart`s). Clear trace still removes the whole trace.
  The bar shows "from N sources" when there are several.
- **Dim the rest:** a bar checkbox, off by default, adds a `<style>` (`traceDimCss`) that fades (opacity 0.2) every
  rendered element and wire the trace didn't reach or stop at. Labels and digital devices keep their look. With
  switch states respected and transformers passed, a trace from the feeding lines is the energization preview: the
  sections without supply stand out.
  User guides: Tracing.

- 2026-10-09: RTF text (391) is imported as a Text label. xsde2svg (`element_391.go`) strips the RTF formatting and
  draws
  the plain lines as one `<text data-type="391">` with a `<tspan>` per further line, with no id and no `data-name`, and
  `Extract` skipped it, leaving a placeholder label. It now reads it like a Text label's markup (`textToLabel`): every
  non-blank line as one multi-line text, with position, font size, colour, font, anchor and boldness. It gets a fresh
  id, is attached to no element, and isn't reported as skipped. Once imported it is an ordinary Text label (5), so the
  editor draws and saves it as one. Line spacing follows the label's own, not xsde2svg's fixed `dy`. Test:
  `TestExtract_RTFTextBecomesLabel` (the equipment list from sld-svg's `Test_391_text_RTF.svg`). TODO: 391 marked done.

- 2026-10-09: Placement hot keys. A new `hot_keys:` section in `sld-editor.yaml` maps a key to a palette item code
  (`t: "47"`); pressing the key without Ctrl/Cmd/Alt arms that item the same as clicking its palette button, and
  pressing it again disarms it. The bundled config: t power transformer (47), c breaker (41), d disconnector (162),
  b busbar (24), w buswork (21).

- **Backend:** `config.Config.HotKeys`, checked at startup by `elements.ValidateHotKeys`, which fails loudly. A key
  must be one letter or digit, case-insensitive and lower-cased; `r`/`m` are reserved for rotate/mirror; the same key
  may not appear in two cases; and the item must be in the palette. It's served by `/api/config` as `hotKeys`
  (`types/index.ts`). Tests: `TestValidateHotKeys`, and `hotKeys` in the config endpoint test.
- **Frontend:** the arming logic moved from the Elements panel into a shared `usePaletteToggle`, used by the panel's
  buttons and by Canvas's key handler. The handler ignores keys while typing in a field, with no diagram open, on key
  repeat, and during a drag or drawing, and works with the Elements panel closed. Palette buttons with a key show it
  as a badge in their top-right corner and in their tooltip ("Breaker (C)").
  User guides: placing elements and the shortcut table. CLAUDE.md: the config summary. TODO: done.

- 2026-10-09: A visible cursor while a tool is armed. The canvas used the system `crosshair` cursor while a palette
  item, a wire route or a Topology pick was active. That's thin and black, and on the dark canvas background it all but
  vanished, most noticeably right after a placement hot key armed a tool with the mouse already over the canvas.
  `ARMED_CURSOR` is now a 24×24 SVG crosshair, white with a dark outline (hot spot at its centre, falling back to
  `crosshair`), so it shows on any background. macOS also hides the pointer on any key press until the mouse moves,
  which a page can't change.

- 2026-10-10: Terminals on the 10-grid. Every `<terminal>` in `base.xml` now sits on a multiple of 10. Cable joint (32)
  moved from (0,-12)/ (0,14) to (0,±10) with shorter stems, Fuse (withdrawable) (154) from ±31 to ±30, and Package
  substation (385) from (0,-22) to (0,-20) with a 2-unit lead (slddoc's `writePackageSubstation`; Extract's
  `packageSubstationLead` is now 20). On open/import, `normalizeTopology` runs `moveLegacyTerminalNodes`
  (`diagramOps.ts`), which moves a port Node lying on an old terminal position onto the new terminal and reroutes its
  wire ends. A Node shared with another element's Port is left in place.

- 2026-10-10: Symmetric chevrons. Half-chassis (52), Disconnector (withdrawable) (49) and Sectionalizer (withdrawable)
  (50)
  drew a chevron with the stem running on into its left arm while the right arm was a separate stroke, so the tip had a
  miter corner on one side only. `base.xml` now breaks the stroke at the tip (`v 12 m 0 0 l -4 -4 m 4 4 l 4 -4`), so
  every chevron of the withdrawable family (43, 49, 50, 51, 52, 154) is drawn the same way: two separate arms meeting at
  the tip, top and bottom alike. Coordinates, terminals and Extract are unchanged.

- 2026-10-10: Palette tiles fit their content. A long one-word label (e.g. "Короткозамыкатель") ran out of its square:
  the label is now full width, hyphenated by the build's `locale` (`lang`, `hyphens: auto`), and an unbreakable word
  still wraps (`overflow-wrap: anywhere`). Element and wire icons drawn beyond the ±32 icon frame (e.g. the power
  transformer, 106 units wide) were clipped: `FittedIcon` (`ElementsPanel.tsx`) measures the drawing with `getBBox()`
  and widens its square viewBox to fit, leaving icons that already fit at their usual size.

- 2026-10-10: Import Modus `.xsde` diagrams. File → Load from file… and drag-and-drop accept `.xsde`. The backend runs
  xsde2svg in-process (the `xsde2svg` module from `../../EMA/xsde2svg`, its new `pkg/xsde2svg.Convert`, no executable or
  temp files), then `slddoc.Extract` on each page: `POST /api/import/xsde` takes the raw file bytes (it is Windows-1251)
  and returns `{pages, messages}`. A single-page file opens like an `.svg` import; each page of a multi-page one is
  saved
  into the current folder as `<name>`, `<name>_1`, … (xsde2svg's naming) through the batch import summary. The
  converter's INFO/WARN/ERROR messages are shown: a "Converter messages" section in the import log, and a per-page
  count (click to expand) in the batch summary (`components/ConverterMessages.tsx`); a file that can't be converted
  reports why (with every page's error when none extracts). Import now passes the picked `File` through
  (`prepareImport(file, …)` returns one `PreparedImport` per page), so `.xsde` is read as bytes. New optional
  `xsde:` config (`config`, `workplace`). `make docker-build` mounts the xsde2svg checkout (`XSDE2SVG_DIR`).

- 2026-10-10: Mislabeled `.xsde` encoding. Some Modus exports declare `encoding="UTF-8"` but are Windows-1251, which
  used
  to fail with "invalid UTF-8". xsde2svg 1.4.23 now repairs them while reading (`fixEncoding`, folded in from the
  separate
  `xsde_fix` tool, but triggered only by a UTF-8 declaration plus invalid UTF-8 bytes rather than by any parse error),
  both in its program and in `Convert`. The editor's import shows it as a WARN converter message. Every one of the 706
  sample `.xsde` files now imports.

- 2026-10-10: Bundled converter configuration and a Configuration guide. `backend/assets/` now holds `xsde2svg.yml` and
  `workplace.xml` (copies from the xsde2svg project), and `sld-editor.yaml`'s `xsde.config`/`xsde.workplace` point at
  them, so `.xsde` imports use the Modus workplace palette by default; `make package` ships both. The user guides
  (en/ru)
  have a new "Configuration" section (`#configuration`): every `sld-editor.yaml` key with its environment-variable
  override, every `xsde2svg.yml` key (incl. the unused `page.default.width/high` and why `element_id_prefix` must stay
  empty), and how `workplace.xml` colors combine with a file's own and drive voltage classes on import. The import
  section links to it.

- 2026-10-11: Safer `scripts/deploy.sh`. It now uploads the binary, `base.xml` and the user guides under temporary
  `*.new` names while the service keeps running, then stops it, moves them into place and starts it again, so the
  service is down only for the moves. A failed build or upload leaves the service untouched, and a failure after the
  stop
  still tries to start it again (`trap`). Remote folders are created first. The `.xsde` converter's
  `assets/xsde2svg.yml`
  and `assets/workplace.xml` are copied only when the server has none, so a site's own workplace is kept. Since the
  server's own `config/sld-editor.yaml` is never deployed, the script warns, and prints the lines to add, when it has no
  `xsde:` section.

- 2026-10-15: Several people on one diagram. A new in-memory presence registry (`backend/internal/presence`) and
  `POST /api/presence` (`{session, diagram}` → `{others, lastSave}`): every tab sends a heartbeat every 60 s
  (`components/PresenceBanner.tsx`, `diagram: ""` and a `sendBeacon` on `pagehide` when it leaves), and the server
  forgets a tab 150 s after its last one. Users are identified only by their IP address (`c.ClientIP()`); there is no
  login. A one-line amber banner at the top of the window lists the other tabs' IPs on the same diagram ("Also open by:
  …"), or, when someone saved it after this tab opened or last saved it, "Saved by <ip> at <time>. Your copy is out of
  date." Edit history in the file: slddoc's `Diagram.History` (`<history><revision time="…" ip="…"/></history>`,
  documented in `slddoc/XSLD_FORMAT.md` §4.8). `storage.SaveRevision` appends one revision per save under a store-wide
  lock, keeps the history already on disk (the client's own only for a new name, so Save As carries it), and trims it
  to the last 200 (`MaxHistory`); `diagrams/save` uses it and New records the first revision. The Properties panel's
  nothing-selected view has a read-only History section (newest first), fed by `DiagramContext.savedHistory`, which
  lives outside undo/redo. Saves are now atomic: the `.xsld` and `.svg` are written to a temporary file and renamed into
  place. Both user guides have a "Several people on one diagram" section (`#history`).

- 2026-10-15: The "Also open by" banner shows when each other tab opened the diagram: "Also open by: 10.0.3.41 since
  10:15, 10.0.3.57 since 10:32" (with the date when not today), earliest first, one entry per tab. `POST /api/presence`
  's
  `others` changed from a list of IPs to `[{ip, since}]` (`presence.Other`); the registry keeps each tab's opening time
  until it switches diagram. The time lives only in server memory, so after a restart it is the tab's first heartbeat.
  `lib/revision.ts`'s helper is now `formatTimestamp`. Both user guides updated.

- 2026-10-15: Client IPs in IPv4 form. The save history and the presence banner now record the IPv6 loopback `::1` as
  `127.0.0.1` and an IPv4-mapped address (`::ffff:10.0.3.41`) as its IPv4 address (`api.clientIP`); a real IPv6 address
  is kept as is. Entries saved before this keep their old value.

- 2026-10-15: Shorter presence banner. "Also open by" lists each IP address once, with its earliest opening time and,
  for several tabs, their count ("127.0.0.1 since 11:21 (3)"). The explanation ("Saving overwrites each other's
  changes.", and for an out-of-date copy, what saving would do) moved to the banner's tooltip, so the line fits; the
  banner now takes pointer events so the tooltip shows. The tab's presence id survives a Vite hot reload
  (`import.meta.hot.data`), which used to leave stale entries for up to 150 s during development.

- 2026-10-15: Real client IPs behind a reverse proxy. The Gin router trusted no proxy (`SetTrustedProxies(nil)`), so
  behind nginx every save and presence entry recorded `127.0.0.1`. It now trusts `X-Forwarded-For` / `X-Real-IP` from
  loopback only (`127.0.0.1`, `::1`): a proxy on the same machine passes the real address, while a client connecting
  directly still cannot fake it. The guides' Configuration section shows the nginx lines to use.

- 2026-10-15: Buswork T-junctions are connected on import. xsde2svg draws a T-junction as one wire ending on the middle
  of
  another that runs on unbroken; `slddoc.Extract` joined points only to wire ends, ports and busbars, so such an end
  stayed loose (a red cross at the junction). New `tapWireEndsOntoWires` (slddoc
  `tap.go`, run after `tapPortsOntoWires`): a wire end nothing else touches, within 5 units of another wire's line
  mid-span, splits that wire there (the second piece with a fresh id, same kind/name/voltage/layer/style) and all three
  share one node. Overhead lines are not split; wires that merely cross stay separate. On the sld-viewer corpus this
  connects every such end except those landing mid-span on overhead lines. The editor's `normalizeTopology` gets the
  same
  repair for a
  whole diagram (`tapLooseWireEnds` → `tapWireAt`), so diagrams imported earlier are connected when opened. Guides
  (import
  section) and `slddoc/XSLD_FORMAT.md` §5 updated.

- 2026-10-15: Wires through a junction point are connected on import. xsde2svg's junction point (shape 7, the dot) marks
  that what crosses there is connected, but `slddoc.Extract` only joined the dot's own port (to a busbar under it, or by
  `tapPortsOntoWires` to the nearest wire when the port touched nothing else), so a wire running through the dot stayed
  whole and unconnected (e.g. a wire crossing a busbar through the dot). New
  `tapWiresThroughJunctions` (slddoc `tap.go`, run before `tapPortsOntoWires`) splits every wire passing within 5 units
  of a junction's port, with neither end near it, at the dot; overhead lines are split too, since the dot is explicit.
  Crossings without a dot stay separate. On the sld-viewer corpus this resolves all 287 such cases (206 BusWork, 68
  overhead lines, 13 LinkToObject); the one left is a LinkToObject drawn doubling back over its own start at the dot,
  already connected. The editor's `normalizeTopology` applies the same rule for a whole diagram
  (`tapWiresThroughJunctions` → new `splitWireAt`, also used by `tapWireAt`). Guides (import section) and
  `slddoc/XSLD_FORMAT.md` §5 updated.

- 2026-10-15: A wire end attached to a device but off its terminal can be dragged. An import can leave a device's port
  Node away from its terminal (xsde2svg draws some leads longer than the editor does: a two-winding transformer's
  terminal can be 10 units short of where the imported Node and wire end lie), and such a shared Node is never moved
  by the repair on open, so the wire stopped short of the lead and its end could not be moved. New
  `diagramOps.isConnectorEndpointMisplaced` (the end's Node is the port Node of exactly one device and not on that
  port's
  terminal; busbar-wide Nodes shared by several devices don't count): Canvas then shows the end handle in amber with a
  tooltip, and `moveConnectorEndpoint` (now given the symbol catalog) moves the whole Node with `moveNodeBy`, every wire
  end on it following, so the connection is kept. Both guides' "Editing a wire" sections updated.

- 2026-10-15: Off-terminal connection points are found on open/import and fixed on request.
  `diagramOps.misplacedPortNodes`
  lists every device port whose Node lies off its terminal, within `MISPLACED_PORT_REACH` (20), used by that one port
  only (never a busbar-wide Node) and carrying only BusWork; `DiagramContext` runs it after opening or importing a
  diagram (`misplacedPorts`; cleared on New and on restoring a draft). New `MisplacedPortsDialog` (shown once the import
  confirmation, import log, default-voltage and draft-recovery dialogs are closed) lists the devices and offsets and
  asks **Move onto terminals** (`fixMisplacedPorts` → `snapPortNodesToTerminals`: each Node moves onto its terminal with
  `moveNodeBy`, the buswork ends following, the devices staying put; one undoable edit, marking the diagram dirty) or
  **Leave as is** (the amber end handles remain). Typical offsets after an .xsde import: transformers 10, ground
  switches 2, current transformers 1. Both guides' "Editing a wire" sections updated.

- 2026-10-15: Buswork T-junctions where a device port and a wire end meet on another wire. `tapWireEndsOntoWires`
  handled only a lone wire end, and `tapPortsOntoWires` only a lone port, so a ground switch's port and a wire end
  meeting together on the middle of another wire were both skipped and that wire stayed unconnected. The rule now takes
  the whole connection point (a wire end plus every port and wire end within 5 units): the nearest wire passing mid-span
  there, with no end at the point (not an overhead line, and not one ending on another port of a device at the point, so
  a device is never shorted across its own leads), is split and every member of the point moves onto the split. Points
  on a busbar are left to the busbar rules. On the sld-viewer corpus and two .xsde test files, comparing which device
  terminals end up in one net: unchanged in most files; the new joins are ground switches and overhead-line branches
  landing on a feeder mid-span, plus overlapping wires in one generated test file. The editor's repair on open
  (`tapWireNodesOntoWires`, replacing `tapLooseWireEnds`) does the same for any Node carrying a wire end, skipping Nodes
  on a busbar's line; `tapWiresThroughJunctions` there no longer cuts a wire routed along a busbar under a dot, and
  `tapWireAt` takes an optional set of Nodes whose wires it must not tap.

- 2026-10-15: Moving one of two devices that touch terminal to terminal. `moveSelection` moved every port Node of a
  moved
  device, including one shared with a device that stayed put (e.g. a surge arrester standing directly on a ground, no
  wire between them), so the unmoved device's terminal was left off its Node, and moving it afterwards carried the
  Node a second time, twice the distance off. New `detachSharedPorts`, run first: such a port gets a fresh Node at the
  same point, joined to the shared one by a zero-length BusWork wire (the moved device's voltage and layer); the shared
  Node stays with the unmoved device and the move stretches the wire to the moved terminal, so the connection is kept.
  Moving the devices back together collapses the wire, and `removeDegenerateConnectors` joins the terminals on one Node
  again. Both guides' moving sections updated.

- 2026-10-15: Circles are a center and a radius. A Circle (shape 4) was two bounding-box corners in `<geometry>`: one
  saved without them drew nothing, a small one was hard to see, and since an unfilled circle only took clicks on its
  outline it could be resized by its corner handles but hardly moved. Now its center is the element's `x`/`y` and its
  size `radius` (any positive value, e.g. 0.5; 0 = 20), with no Points. slddoc: `parseCircle` (import) takes the
  ellipse's center and the larger of rx/ry, `writeCircle` draws `<ellipse rx=ry=radius>` about the center as xsde2svg
  does, and `Load` converts an older file's corners (`circleFromCorners`: the box's center, half its larger side; no
  size → 20); `XSLD_FORMAT.md` updated. Editor: Circle left `POINTS_BASED_CLASSES`, so it moves and snaps by its center
  like any anchored item; drawing presses at the center (snapped) and drags out the radius in 0.5 steps
  (`roundCircleRadius`), a click placing radius 20 (`placeCircle(center, radius)`); its hit box is the whole disc, so
  Ctrl/Cmd-drag from inside moves an unfilled one; a square rim handle sets the radius (`handleRadiusMouseDown`, dashed
  preview); Properties shows Center X/Y and Radius; a recovery draft is converted on restore (`migrateCircles`). Both
  guides' placing sections updated; the two TODO items closed.

- 2026-10-15: The move key on a handle moves the item. A selected item's handles (busbar/rectangle/line/polygon corners
  and ends, an arc's bulge, a circle's radius, a wire's bends, segment midpoints and free ends) reshaped it whatever key
  was held, so Cmd-dragging a circle by its rim resized it. Each handle's mousedown (`handlePointMouseDown`,
  `handleRadiusMouseDown`, `handleVertexMouseDown`, `handleMidpointMouseDown`, `handleEndpointMouseDown`) now starts
  `startModifierDrag` for its element or wire when the move key is held (Cmd on a Mac, Ctrl elsewhere), as a press on
  the
  item itself does; a plain drag still reshapes. Both guides' Move row updated.

- 2026-10-15: Libraries in their own bundle file. The Russian build's single JS chunk had grown past Vite's 500 kB
  warning (502.8 kB; the English one was 485 kB). `vite.config.ts` now puts everything from `node_modules` (React,
  react-zoom-pan-pinch, lucide-react) into `vendor-[hash].js` via `build.rolldownOptions.output.codeSplitting`: about
  193 kB of libraries plus 300 kB (en) / 309 kB (ru) of app code and a 0.6 kB runtime, so no warning, and after an app
  update a browser keeps the unchanged vendor file cached. `make` copies the whole `dist-xx/` folder and the backend
  embeds all of it, so packaging needs no change.

- 2026-10-16: Reverse direction for an Object link. A LinkToObject wire's arrowhead is always drawn at its `to` end,
  pointing along the last segment, as xsde2svg does, so there was no way to turn it round short of redrawing the link.
  New `diagramOps.reverseConnector` swaps `from`/`to` and reverses the points (geometry and connections unchanged, no
  format change, one undo step), offered as **Reverse direction** in the link's Properties and in its right-click
  menu. Both guides' wiring sections updated.

- 2026-10-16: Rectangle with rounded corners. A Rectangle (shape 3) has a new **Corner radius** field in Properties,
  stored in its existing `rx` attribute (`Element.RadiusX`, until now used only by Arc), so the format is unchanged:
  unset or 0 = square corners, the default for a new rectangle. slddoc's `writeRect` emits `rx` on the `<rect>` in both
  render modes, capped at half the shorter side; `parseRectangle` reads it back, so an imported `.svg` keeps the
  rounding (round-trip test added). Small window stays square. XSLD_FORMAT.md and both user guides updated.

- 2026-10-16: Group/Ungroup. Elements, connectors, labels and digital devices have an optional `group` (an id from
  the shared id space; slddoc `Group` on each, `group` attribute in `.xsld`), so older files load unchanged. A group
  is a selection aid only: drawing order, layers and topology are untouched, members may sit on different layers, and
  groups don't nest. Render writes `data-group="<id>"` on each member's root node next to `data-layer`
  (`withItemAttrs`), with no wrapping `<g>`, so every item is still found by its own id; `Extract` reads it back and
  `assignUniqueIDs` gives each group a fresh id. In the editor, new `diagramOps` functions (`groupItems`,
  `ungroupItems`, `pruneGroups`, `groupMembers`, `expandToGroups`, `selectionGroups`, `itemGroup`) back **Group**
  (Ctrl/Cmd+G) and **Ungroup** (Ctrl/Cmd+Shift+G), offered in the right-click menu and in Properties'
  multi-selection view ("Group of N items"). A click on a member selects the whole group, and a second click on a
  member of the already-selected group picks just that member. Shift/Ctrl/Cmd-click and the selection frame add or
  remove whole groups, Ctrl/Cmd-drag and Alt-drag act on the whole group, and members on a hidden layer are left
  out. Copy/Paste and custom elements give a copied group a fresh id (`placeCustomElement`), and Delete ungroups a
  group left with one member. XSLD_FORMAT.md and both user guides (new "Grouping" section, shortcuts) updated.

- 2026-10-16: R and M keys rotate and mirror. `r`/`m` were reserved in `hot_keys` (`elements.ReservedHotKeys`) but
  nothing handled them. Now **R** turns every selected device 90° clockwise (**Shift+R** counter-clockwise) and **M**
  flips its Mirror, each about its own anchor, with ports and wire ends following (`fitElementPorts`), as one undo
  step. The keys match by physical key (`KeyR`/`KeyM`), so they also work with a Russian layout. Items without an
  orientation (points-drawn shapes, Lamp, Post pole, Table2…) or without a mirrored layout are skipped. Which shapes
  have Orientation/Mirror moved from inline checks in `PropertiesPanel.tsx` to `diagramOps.canRotate`/`canMirror`,
  used by both the panel and the new `diagramOps.rotateElements`/`mirrorElements`. Both user guides updated.

- 2026-10-16: Breaker (withdrawable) (43) is drawn symmetric. Its template copied xsde2svg's `element_43.go`, whose box
  is an odd 17 units halved with integer division, so the box ran from -8 to +9, the state bar from -5 to +6, and the
  trolley legs started at ±8: visibly off center. `base.xml` now draws it with Breaker (41)'s 14x14 box (±7) and state
  bars, and the legs run from ±7 to the same chevrons at ±21. Terminals (±30), trolley shift and import are unchanged
  (Extract anchors shape 43 on its outer arrows, not on the box).

- 2026-10-16: The "someone else has this diagram open" warning no longer covers the tracing bar. Both were pinned to
  the top center on their own (the warning across the whole window, the tracing bar across the canvas). `PresenceBanner`
  is now rendered inside `Canvas.tsx` in one top-center column with the tracing bar, the warning first, so they stack
  instead of overlapping; the warning is centered over the canvas like the tracing bar.

- 2026-10-16: Large diagrams open much faster. Opening a diagram with about 2,500 elements, 1,250 wires and 2,200
  nodes spent most of its time in `normalizeTopology`, in `tapWiresThroughJunctions`: for every junction point it
  looked up every wire again by id (`connectors.find`), so the cost grew with junctions × wires². It now walks a copy
  of the wire list (a split replaces only the wire it splits), with the same result byte for byte: 3.5 s → 0.18 s in
  Node, 1.3 s → 0.17 s in Chrome; Safari, which spent about 33 s there, gains the most. Request bodies that carry a
  diagram (render, render fragments, save, XML/SVG export, custom elements) are now sent gzip-compressed when the
  browser supports `CompressionStream` (`lib/api.ts` `jsonBody`), and the backend unpacks `Content-Encoding: gzip`
  (`gzip.WithDecompressFn` in `internal/api/server.go`; a broken body is a 400): a 1 MB diagram goes up as about
  105 KB, which on a slow link saves seconds on every render and save.

- 2026-10-16: Opening a diagram is one request, with a loading spinner. Before, the browser downloaded the diagram,
  repaired it (`normalizeTopology`, preset voltage names, id fixes), uploaded the whole of it to `/api/render` and
  downloaded the SVG; Safari spent about 33 s of a large diagram's open in that repair. The repair is now a Go port
  in slddoc (`repair.go`: `Repair`, `EnsureIDs`, `InferSizeSteps`, `MostUsedVoltage`), run by the backend's
  `prepareDiagram` (`internal/api/repair.go`, which also applies the `voltage_colors` preset names). `GET
/api/diagrams/open` now repairs, renders for the canvas and returns `{diagram, svg, repaired}`; the editor shows that
  SVG as delivered (`preRendered`) and marks the diagram unsaved when `repaired`. The import endpoints (xml, svg, xsde)
  return already repaired diagrams too (plus the default voltage and size steps for an extracted one), so the browser
  no longer repairs a whole diagram: `normalizeTopology` only fixes a pasted or duplicated group, and
  `ensureLastId`, `ensureUniqueIds`, `applyPresetVoltageNames`, `inferSizeSteps`, `tapWiresThroughJunctions` and
  `tapWireNodesOntoWires` were removed from `diagramOps.ts`. The port was checked against the TypeScript original on
  447 diagrams: identical results for all of them (181 repaired), and identical size steps (1,163). A large diagram
  (about
  2,500 elements) now opens in one 0.25 s request with no upload. While a diagram is opened, imported, created
  or restored, the canvas shows "Loading <name>…" and takes no clicks (nor does the File panel), until it has drawn
  that document (`loading`, `documentVersion`, `diagramShown` in `DiagramContext`; no timers).

- 2026-10-16: The Save button (Properties, diagram view) shows a spinning icon next to its label while its save is
  running, from the click until the server has answered or failed (`DiagramFileSection.tsx`, `aria-busy` set).

- 2026-10-16: Snap to grid no longer draws diagonal wires on imported diagrams, and an imported busbar gets a port per
  connection point. An xsde2svg import joins every wire end along a busbar on one Node at the busbar's first point,
  while each wire is still drawn to where it meets the bus. `snapDiagramToGrid` rerouted every wire end onto its Node,
  so such wires were pulled along the bus to its first point, and two (with a repeated point, or a point inside a
  straight run) came out diagonal (e.g. a capacitor bank's and a reactor's disconnector wires). Now a wire end follows
  its Node only if it was on it, and `rerouteConnectorEnd` (and slddoc's `rerouteEnd`) drop repeated and in-line points
  before rerouting. In slddoc, `Repair` gains `splitBusbarNodes`: each point where a wire end or device terminal meets
  a busbar gets its own Node there, a port of that busbar (and of any other busbar it lies on); the topology is
  unchanged, as a busbar is one electrical node. `Repair` also repeats its pass until one changes nothing, so a
  diagram it repairs is never repaired again on the next open (6 of 447 local diagrams needed a second pass). On the
  447 local diagrams, wire ends on a busbar node drawn elsewhere went from 2,097 to 17.

- 2026-10-16: Undo right after a drag puts the dragged items back on the canvas, and rendering runs as a sequence
  of transactions. On a large diagram, dragging a label and pressing Undo left the text where the drag had put it
  while its selection mark went back. Two causes: every change cancelled the render still running (the 150 ms timer
  and the answer of the request in flight), so a drag's own render could be dropped after the drag had already moved
  its items on the page; and Undo back to the diagram as opened was shown as the SVG `diagrams/open` had delivered,
  the same markup React already had, so the page was never touched. `Canvas.tsx`'s `renderNext` now runs one request
  at a time, never cancels it and always applies its answer; a change made meanwhile waits, and when the request
  completes the next one covers the difference between what was just drawn and the diagram as it is then. The 150 ms
  timer is gone. The delivered SVG is used only for a document's first drawing. Checked against a server slowed to
  2 s per render: drag then Undo before the answer, and Redo/Undo/Redo within 0.2 s, both end with the page matching
  the diagram.

- 2026-10-16: The page address names the open diagram (`?diagram=folder/name`, `lib/diagramAddress.ts`), updated in
  place (`history.replaceState`) whenever the open diagram changes (open, New, import, Save As, draft restore). On
  startup `DiagramContext` opens the diagram the address names, through the usual open (spinner, File panel folder,
  recovery offer), once the element catalog and config are loaded; one that can't be opened (gone from the server, or
  an import never saved) leaves the editor empty and the address cleared. So a reload reopens the diagram, and a
  bookmark or a link opens it directly. Both user guides' "Unsaved changes" section mention it.

- 2026-10-16: While a diagram loads, the mouse cursor stays the normal one; the only indicator is the spinner with the
  diagram's name in the middle of the canvas (the overlay's `cursor-wait` removed).

- 2026-10-18: Folder actions in the File panel. **New folder** (next to New) creates an empty folder in the current one
  (a
  name may contain `/`), and every folder and diagram row shows **Rename or move** and **Delete** buttons on hover
  (`components/FolderActionDialog.tsx`). Rename takes the new path from the top folder, prefilled with the current one,
  so
  changing its folder part moves the item; missing folders are created, and a folder moves with its contents (never into
  itself). A rename covering the open diagram, directly or through its folder, renames it in place: `diagramName`, the
  page address and the recovery drafts (`renameDrafts` in `lib/drafts.ts`, keeping each draft's time) follow, and
  unsaved
  edits stay. Delete asks first, removes a diagram's `.xsld` and `.svg`, deletes only an empty folder, and refuses the
  open diagram. Both dialogs list the other tabs that have the item, or anything inside it, open, since those tabs would
  keep saving under the old name. Backend: `storage.Store` gains `CreateDir`, `Rename`, `RenameDir`, `Delete`,
  `DeleteDir`
  (new `ErrNotEmpty`; a case-only rename works on a case-insensitive file system), served as `POST /api/folders?dir=`,
  `POST /api/folders/rename?from=&to=`, `DELETE /api/folders?dir=`, `POST /api/diagrams/rename?from=&to=` and
  `DELETE /api/diagrams?name=` (400 bad name, 404 missing, 409 taken or not empty), plus
  `GET /api/presence/open?path=&session=` (`presence.Registry.OpenUnder`). The tab's presence id moved to
  `lib/presenceSession.ts`, shared by `PresenceBanner` and the dialog. Both user guides have a new "Folders" section
  (`#folders`).

- 2026-10-18: Clicking an item in Properties → Connections no longer selects it: Properties stays on the current element
  or wire, and the item is highlighted in amber on the canvas instead (a band along a wire, a box around anything else;
  `highlighted`/`highlightItem` in `DiagramContext`, drawn by the canvas's `highlightMark`). The view pans to the item,
  without zooming, only when it isn't fully in sight (`focusRequest.reveal`). Clicking the same item again, any
  selection
  change, or opening another document clears the highlight; an item on a hidden layer isn't drawn. To open an item's
  properties, select it on the canvas. The section's hint and both user guides' "Connections" section say so.

- 2026-10-18: Very large diagrams open much faster. A diagram with about 7,800 elements, 5,100 wires and 8,300 nodes
  spent
  2.3 s of its 2.5 s `diagrams/open` in `slddoc.Repair`, though nothing needed repairing. Three steps in
  `slddoc/repair.go` grew with nodes × elements or nodes × wires: `tapWireNodesOntoWires` scanned every element for
  every
  wire-end Node (now a Node → owning elements map built once), `tapWireAt` looked the Node up linearly and scanned every
  wire (now the caller passes the point, and a `wireGrid` of wire bounding boxes, kept up to date as wires are split,
  yields the candidates in list order), and `fitElementPorts` rebuilt a whole-diagram Node map per element (now
  `repairer.nodeMap`, cached until `nodesChanged` marks a write to the Nodes). Repair now takes 0.18 s there. All 448
  local diagrams repair to byte-identical results as before (179 changed by the repair), and the whole set's repair time
  fell from 11.8 s to 3.5 s. The response itself was already gzip-compressed (9 MB of JSON and SVG travel as about 590
  KB).

- 2026-10-18: The topology repair runs only where it is needed: right after an `.svg` or `.xsde` import is extracted
  (`import/svg`, `import/xsde`, unchanged: `prepareDiagram` with default voltage, ids, preset voltage names, size steps
  and `slddoc.Repair`), so the `.xsld` saved from it is already repaired. Opening a diagram (`diagrams/open`) and
  importing an `.xsld` (`import/xml`) now run only `slddoc.EnsureIDs`, which keeps ids unique and `LastID` right for the
  client's id sequence; `repaired` in the open response now reports only an id fix. A diagram on disk that was never
  repaired is repaired by hand: **Repair diagram** in Properties' diagram view (`DiagramFileSection`) posts the open
  diagram, unsaved edits included, to the new `POST /api/repair` (`prepareDiagram` without the extraction-only steps,
  nothing written to disk) and applies the answer as one undo step (`repairDiagram` in `DiagramContext`; refused if the
  diagram was edited while the request ran), noting "Diagram repaired" or "Nothing to repair". Both user guides have a
  new
  "Repairing a diagram" section (`#repair`), and the passages that said opening repairs a diagram were updated.

- 2026-10-18: The **Repair diagram** button shows a spinner while the repair request runs, like Save.

- 2026-10-18: A new Buswork wire hops over what it crosses. When a Buswork wire is drawn (any way a route finishes,
  including Topology → Create wire) across a busbar or another Buswork wire of a different voltage class, a Wire jump
  (shape 14, the wire's voltage and layer) is put into the new wire at each crossing and the wire is cut around it, its
  pieces ending on the jump's two ports (`addCrossingJumps` in `lib/diagramOps.ts`, called by the canvas's
  `withCrossingJumps` in the same undo step). The jump follows the wire's direction (orient 0 horizontal, -90 vertical);
  one over a busbar is size step 1 (terminals ±14), one over buswork size step 0 (±10). Only the new wire changes, never
  the crossed line. A crossing at the same voltage (or with an unset voltage), one too close to a bend, an end or the
  previous jump for the jump to fit on one straight run, and crossings with overhead or cable lines are left as plain
  crossings; moving or reshaping a wire later adds nothing. Both user guides' "Wiring" section describe it.

- 2026-10-18: A new wire takes the voltage class of the terminal it starts from. A power transformer has no voltage of
  its
  own (each winding has one), so a wire drawn from it used to fall back to the other end's voltage or the default one;
  it
  now takes the voltage of the winding whose terminal it starts from (`terminalVoltage` in `lib/diagramOps.ts`: port k
  is
  winding k; an autotransformer's tap terminal, the port after the windings, has none). Every route creator uses it for
  its element ends (element→element, element→wire, wire→element, element→mid-air, mid-air→element): the start's terminal
  first, then the end's terminal or tapped wire, then the default voltage. Crossing jumps take the wire's resulting
  voltage. Both user guides' "Wiring" section describe the rule.

- 2026-10-18: The editor no longer silently connects different voltage classes. Every join helper in `lib/diagramOps.ts`
  checks the voltage classes it would connect (`voltagesJoin`: a terminal's own class via `terminalVoltage`, so a
  transformer terminal has its winding's; a Node has the classes of everything on it; an unset class matches anything):
  wire ends merged onto a Node, a wire tapped, a busbar given a port (`joinBusbar`, `joinNodesToBusbars`,
  `joinPortNodes`,
  `cutWireThroughDevice`, `mergeNodesOntoPorts`, `tapWireAt`, a dragged wire end, `joinTopologyTargets`), and a route
  finished on a terminal, busbar or wire (`drawConnectorPath`, `drawConnectorPathToConnector`,
  `drawConnectorPathFromConnector`, `drawConnectorBetweenConnectors`, which otherwise end the wire free, like a mid-air
  end). The check is active only inside `withVoltagePolicy(skip, edit)`, which reports every mismatch.
  `DiagramContext.updateDiagram` runs each edit with `skip` first; if it met a mismatch, `VoltageMismatchDialog` asks
  "Connect different voltage classes?" with the classes and the number of connection points: **Connect** applies the
  edit
  again with those joins, **Don't connect** (also Esc or the backdrop) applies it without them, so those ends stay free
  and show red. Either way it is one undo step, and edits made while the question is open queue behind it. Existing
  connections, the server's repair (`.svg`/`.xsde` import, Repair diagram) and a zero-length wire's own two ends are
  unchanged: 13% of the connection points in the local diagrams legitimately join different classes. Both user guides
  have
  a new "Different voltage classes" section (`#voltage-mismatch`).

- 2026-10-18: Wire jumps no longer depend on how a crossing came about. Instead of a hook on drawing only
  (`withCrossingJumps` in the canvas, removed), `DiagramContext.updateDiagram` runs `jumpChangedCrossings(prev, next)`
  (`lib/diagramOps.ts`) after every edit, in the same undo step: every buswork wire that is new or whose points or
  voltage
  changed, and every buswork wire crossed by a busbar that is new or whose points or voltage changed, goes through
  `addCrossingJumps`. So dragging a wire's free end across a busbar of another voltage now puts a jump there, as do
  moving
  a wire or the device it ends on, pasting, changing a wire's voltage, and drawing or moving a busbar across buswork.
  The
  buswork wire is always the one cut (of two buswork wires, the changed one); lines an edit didn't touch keep their
  crossings. Repair diagram applies the server's result without jumps (`updateDiagram(..., { jumps: false })`). Both
  user
  guides' "Wiring" paragraph describes the rule.

- 2026-10-18: An unused busbar port can be removed. In Properties → Connections, a busbar port with nothing attached
  that
  lies away from both ends of the busbar's line (typically left where a wire end used to be) shows a red bin button next
  to "not connected"; it removes the port and its node in one undo step and renumbers the remaining ports
  (`canRemoveBusbarPort`/`removeBusbarPort` in `lib/diagramOps.ts`). Ports at the busbar's ends, and anything connected,
  keep the scissors only. Both user guides' "Connections" section mention it.

- 2026-10-18: A new busbar–buswork connection gets a junction point. After every edit, `addJunctionPoints(prev, next)`
  (`lib/diagramOps.ts`, run by `DiagramContext.updateDiagram` with the wire jumps, in the same undo step) finds each
  Node
  that has become both a busbar port and a Buswork wire end and, unless a Junction point (shape 7) is already on it or
  at
  its point, adds one there: on that Node, with the busbar's voltage class and layer and the default size, as in the
  existing diagrams (314 of their 400 such connections carry one, all in the busbar's class). Connections that existed
  before the edit are left as they are; SVG/XSDE import and Repair diagram add none
  (`updateDiagram(..., { automatic: false })`, which replaces the `jumps` option). Both user guides' "Wiring" section
  describe it.

- 2026-10-19: A Buswork wire also hops over overhead lines, cable lines and links to object. `addCrossingJumps`
  (`lib/diagramOps.ts`) now treats an `OverheadLine`, `CableLine` or `LinkToObject` connector of a different (set)
  voltage
  class like another buswork wire: a Wire jump of size step 0 is put into the buswork wire at the crossing and the
  buswork
  wire is cut around it; the crossed line never changes. `jumpChangedCrossings` also re-checks the buswork wires crossed
  by such a line when it is new or its points or voltage changed, as it does for busbars, so drawing or moving a cable
  line across existing buswork adds the jump too. Both user guides' "Wiring" paragraph describe it.

- 2026-10-21: Electrical parameters in the diagram file, the groundwork for a CIM (CGMES 3.0) export. slddoc gains
  `Electrical` (`electrical.go`), an optional `<electrical .../>` child of an element or connector whose attributes are
  all optional and use CIM names and units: an overhead or cable line's `length`, `r`, `x`, `bch`, `gch`, `r0`, `x0`,
  `b0ch`, `g0ch`; a booster's `ratedS`, `ratedU`, `r`, `x`; a synchronous machine's `ratedS`, `ratedU`, `minP`, `maxP`,
  `minQ`, `maxQ`; a shunt capacitor or reactor's `nomU`, `bPerSection`, `gPerSection`, `maximumSections`,
  `normalSections`; a series reactor's `r`, `x`; a switching device's `ratedCurrent`; a busbar's `ipMax`. A transformer
  winding gains `ratedU`, `ratedS`, `r`, `x`, `g`, `b`, `phaseAngleClock`. Documented in slddoc's `XSLD_FORMAT.md`
  (§6.4,
  §6.6). Properties shows a collapsible "Electrical parameters" group for these classes
  (`components/panels/ElectricalSection.tsx`, field sets in `lib/electrical.ts`, a block per winding for a transformer);
  an empty field is unset, and no `<electrical>` is written when nothing is set. When a wire is split (`splitWireAt` in
  `lib/diagramOps.ts` and slddoc's `repair.go`, and the other two split paths in `diagramOps.ts`), the piece keeping the
  original id keeps the parameters and the new piece has none. Both user guides have a new "Electrical parameters"
  section (`#electrical-parameters`).

- 2026-10-21: CIM export (CGMES 3.0). Properties' diagram view has a **Download CIM (CGMES 3.0)** button that posts the
  open diagram, unsaved edits included, to `POST /api/export/cim?name=` (`internal/api/cim.go`) and downloads
  `<name>_CGMES.zip` with `<name>_EQ.xml` (equipment and connectivity) and `<name>_DL.xml` (diagram layout, IEC
  61970-453), both CIM100 RDF/XML with an `md:FullModel` header, DL depending on EQ. The conversion is slddoc's
  `ExportCIM` (`cim.go`): one Substation (in a GeographicalRegion/SubGeographicalRegion named after the diagram) with a
  VoltageLevel and BaseVoltage per voltage class used, the nominal voltage parsed from the class name (kV, V or MV; a
  bare
  number is kV). Devices map to Breaker, Disconnector, LoadBreakSwitch, GroundDisconnector, Fuse, Switch, Ground,
  SynchronousMachine (+ GeneratingUnit for a generator), Series/LinearShuntCompensator, BusbarSection and
  PowerTransformer
  with a PowerTransformerEnd per winding (a booster is a two-end transformer), each with a Terminal per port; a
  changeover
  knife switch is two Disconnectors from its pivot; a switch's State gives `normalOpen`. Overhead and cable lines are
  ACLineSegments, each in its own Line. Buswork wires, busbar ports and pass-through symbols (junctions, forks, wire
  jumps, poles, cable joints and connectors, CTs, fault indicators, blocking filters) join their nodes into one
  ConnectivityNode; CTs, VTs, surge arresters, fault indicators and blocking filters become auxiliary equipment on a
  terminal of that node. The DL has a DiagramObject per device (centre point, clockwise rotation, a `shape-<code>`
  style),
  per terminal, per busbar and line (their points) and per buswork wire (on its ConnectivityNode), glue points where
  points share a node, TextDiagramObjects for labels and a VisibilityLayer per layer. mRIDs are name-based UUIDs of the
  diagram name and item ids, so a re-export keeps them. Required values that are unset (see Electrical parameters) are
  written as 0 or the voltage class's nominal voltage, and the export returns structured warnings (`missing` with the
  fields, `voltage`, `noTerminal`, `notExported`), listed under the button with links that highlight the item
  (`components/panels/CimWarnings.tsx`). Both user guides have a "CIM export" section (`#cim-export`).

- 2026-10-21: One Export row instead of three buttons. Properties' diagram view
  (`components/panels/DiagramFileSection.tsx`) now has a format picker (XSLD, SVG, CIM CGMES 3.0) and a single
  **Download** button with a spinner while it runs; the user guide link appears beside the picker for CIM, and CIM's
  notes
  still show under the row. The last picked format is remembered per browser (`localStorage` key
  `sld-editor.exportFormat`, XSLD when unavailable). The `file.downloadXml`/`downloadSvg`/`downloadCim` strings were
  replaced by `file.download`, `file.exportFormat` and `file.formatXsld`/`formatSvg`/`formatCim`. Both user guides' "How
  to" step 11, "Saving and exporting" and "CIM export" sections describe the picker. slddoc's CIM voltage parser no
  longer
  has Cyrillic in its source (Unicode escapes, English comment).

- 2026-10-21: CIM class per element and three new symbols. slddoc's `Element` gains an optional `cim` attribute, the CIM
  class the element exports as when its class allows more than one; `CIMClasses(class)` (`cim.go`) lists them, default
  first: Breaker | DisconnectingCircuitBreaker, Starter: Switch | LoadBreakSwitch, Generator and SynchronousMotor:
  SynchronousMachine | AsynchronousMachine, ReactorShunt: LinearShuntCompensator | PetersenCoil, Load: EnergyConsumer |
  ConformLoad | NonConformLoad, NetworkInfeed: ExternalNetworkInjection | EquivalentInjection | EnergySource. The list
  reaches the frontend with each symbol (`/api/elements`, `elements.Symbol.CIM`), and Properties shows a **CIM class**
  dropdown for symbols with more than one; the export honours the choice (a value the class doesn't allow falls back to
  the default) and writes each class's own attributes (an asynchronous machine's rated values, a Petersen coil's fixed
  mode and nominal voltage, a load's `pfixed`/`qfixed`, an injection's P/Q limits, an energy source's nominal voltage).
  New editor-own symbols in `base.xml`, in the 3300xx range, each with one terminal, in the palette's Other equipment
  group: 330001 **Load** (a lead ending in an arrowhead), 330002 **Network infeed** (a hatched square) and 330003
  **Static
  var compensator** (a box marked SVC), with slddoc classes `Load`, `NetworkInfeed`, `StaticVarCompensator`, en/ru names
  and SVG round-trip (`Extract`). New electrical parameters: a load's `p`, `q`, an SVC's `capacitiveRating`,
  `inductiveRating` (exported as required, warned when unset), and an infeed's P/Q limits; the Properties field set
  follows the chosen CIM class (`lib/electrical.ts`). Documented in `XSLD_FORMAT.md` (§4.4, §6.6, §7.1) and both user
  guides ("CIM export", "Electrical parameters").

- 2026-10-21: CIM import. A CIM model, a `.zip` of CGMES profile documents or one RDF/XML `.xml`/`.rdf` file, can be
  dropped or loaded like an `.xsde` (`POST /api/import/cim`, `internal/api/cim.go`; `lib/fileTransfer.ts` kind `cim`,
  `api.importDiagramCIM`, `lib/importDiagram.ts`), each Diagram Layout diagram becoming a page. slddoc's `ImportCIM`
  (`cimimport.go`) reads any profiles and both CGMES 3.0 and 2.4.15 by class and property name (ids from `rdf:ID`/
  `rdf:about`, objects described by several profiles merged). Equipment becomes the element of its CIM class
  (`cimEquipmentShapes`; a machine's type, a shunt compensator's sign pick motor/compensator and capacitor/reactor) at
  its
  DiagramObject point, rotation snapped to 90°, with name, voltage class (one per BaseVoltage, coloured from
  `voltage_colors` by voltage, `applyPresetVoltageColors`), `normalOpen` as State, its electrical parameters and its CIM
  class choice; AC line segments become overhead lines (cable lines by style) along their points; TextDiagramObjects
  become labels and VisibilityLayers layers. A layout this editor exported (its `shape-<code>` styles) keeps its exact
  shapes, 1:1 coordinates, size steps, mirror and lead lengths (fitted to the drawn terminal points), ports where the
  terminals were drawn, wire ends glued to terminals (DiagramObjectGluePoint), junctions, wire jumps and poles
  (recreated
  from their node's point and fitted to the wire ends around them) and changeover knife switches (reassembled from their
  two disconnectors); exporting the bundled example and the diagrams on hand and importing them back gives the same
  connections. Any other layout is flipped when y points up, scaled so neighbouring devices are six grid steps apart and
  snapped to the grid. Every ConnectivityNode keeps the wires the layout draws for it, and each part they leave
  unconnected gets an orthogonal wire to the rest (its busbar when it has one), counted in the import messages;
  equipment
  without a symbol is listed as skipped by CIM class. A model with no layout is refused for now. The import log's
  messages
  heading is now "Import messages". Both user guides have a "CIM import" section (`#cim-import`).

- 2026-10-21: CIM import without a diagram layout. A CIM model with equipment but no DL profile is laid out
  automatically (slddoc `cimlayout.go`, `autoLayout`), which writes ordinary DiagramObjects of a generated Diagram so
  the usual page
  builder, wiring and repair apply. One page per Substation (containers followed Bay → VoltageLevel → Substation) plus
  one
  for equipment outside any; each voltage level is a band, highest voltage on top, its busbars on one row and its bays
  as
  columns (a tree grown from the busbar's node through each device's other terminals, each node expanded once, stopping
  at
  busbars, transformers and the page's edge; side branches in columns of their own). Bays reaching a transformer of a
  higher voltage, or the top band's bays reaching a line, go up; the rest down. Each device is turned so the terminal
  facing the busbar is on its side and placed so that terminal is on its level. Transformers sit on a row under the band
  of their highest winding, above the bays that reach them, turned with winding 1 on top and spaced by their terminals'
  reach. All wires are drawn by the layout: straight down a bay, across just below a parent's terminal to a side branch,
  and connections to a transformer, to another busbar (a bus coupler) or closing a ring through a corridor row of their
  own beside the band, then up a run between columns that no terminal or other run occupies, entering a transformer
  terminal along its lead. A voltage level without a busbar hangs its bays from a drawn wire at its busiest node; a line
  to another page ends in a stub. Exporting the EQ of the bundled examples and the diagrams on hand (up to some 3300
  devices, meshed) and laying them out gives the same connections. An auto-laid-out import is reported in the import
  messages. Both user guides' "CIM import" section describes it.

- 2026-10-21: A link to object exports as CIM equipment. slddoc's `Connector` gains an optional `cim` attribute; a
  `LinkToObject` wire (xsde2svg 28) exports as an EnergyConsumer (default) or, chosen per wire, an EnergySource
  (`ConnectorCIMClasses`, `objectLink` in `cim.go`): one Terminal on the node at its From end, the arrow end standing
  for
  the outside object (an `openEnd` warning when something is connected there, which is left out), with its name, voltage
  level, a consumer's `pfixed`/`qfixed` from the wire's new P/Q electrical parameters and a source's nominal voltage,
  laid
  out as the wire's points with a `LinkToObject` style. The CIM import turns such a consumer or source back into a link
  to
  object with its class. `GET /api/config` sends the choices as `cimConnectorClasses`, and Properties shows a **CIM
  class** dropdown and, for a consumer, P and Q for a selected link to object. Documented in `XSLD_FORMAT.md` (§4.5,
  §6.6)
  and both user guides ("CIM export", "CIM import", "Electrical parameters").

- 2026-10-22: CIM import takes its connections from the model. Checked against the ENTSO-E CGMES conformity models
  (MicroGrid, MiniGrid, SmallGrid, Svedala; CGMES 3.0 and 2.4.15, node-breaker and bus-branch; with their layouts and
  laid
  out automatically) and against an export/import round trip of every diagram on hand: all connections now match the
  source. slddoc's import keys Nodes by ConnectivityNode and point, so items join only when the model puts them on one
  node; it splits a wire where something of its own node ends inside it, joins a busbar's end lying on another busbar or
  wire of its node, and gives a busbar a port at each Node of its node on its line; the backend no longer runs
  `slddoc.Repair` on a CIM import (`prepareCIM` in `internal/api/cim.go`), since joining what merely touches in a
  foreign
  drawing changed the topology. Where a foreign layout makes wires or terminals of different nodes cross or touch, a
  wire
  jump (shape 14, size step 1 over a busbar) is put into the wire and the wire is cut around it (`addJumps`); the import
  messages count the jumps and the spots too cramped for one. A bus-branch model (Terminals with only a TopologicalNode,
  from the TP profile) uses its TopologicalNodes as nodes. Equipment with a second DiagramObject on the same diagram is
  drawn once. Both user guides' "CIM import" section and the Repair hint say so.

- 2026-10-22: CIM export checked with PowSyBl's CGMES importer (powsybl-core's `cgmes-conversion`, run on the export of
  every diagram on hand): 147 of 149 now import, the other two having voltage classes named after colours with no
  configured voltage. Changes in slddoc's `ExportCIM`: substations follow the connections (whatever a device other than
  a
  line joins is one Substation, named after its busbar with the most connections, its mRID from its lowest node) with a
  VoltageLevel per substation and voltage class, so a network diagram is no longer one huge voltage level (PowSyBl stops
  at 1000 nodes); a voltage class whose name holds no voltage (`ParseVoltage` now rejects colour codes and 0) is treated
  as unknown, a node's voltage spreads across any device but a transformer, and what is still unknown takes its
  substation's or the diagram's most common voltage (`resolve`), so every node and transformer end has a voltage level
  and
  a rated voltage; `StaticVarCompensator.slope` (new `slope` electrical parameter, kV/Mvar) and
  `ExternalNetworkInjection.minP/maxP` are always written, as PowSyBl requires them. New export log entries:
  `guessedVoltage` (the voltage came from the surroundings), `shorted` (a switch or line with both ends on one node,
  left
  out) and `windings` (a 4-winding transformer, which PowSyBl can't read). The backend's export first renames voltage
  classes still named after their colour to the configured `voltage_colors` voltage (`applyPresetVoltageNames`). Both
  user
  guides' "CIM export" and "Electrical parameters" sections, and `XSLD_FORMAT.md`, describe it.

- 2026-10-22: Configurable CIM classes. `sld-editor.yaml` has a `cim.classes` section: an element class (or
  `LinkToObject`) → the CIM classes it can stand for, its default first; a class left out keeps its built-in list, and
  the
  shipped file writes out today's choices. slddoc's `CIMClassTable` (`DefaultCIMClasses`, `With`, `Of` in `cim.go`)
  holds
  the table and checks overrides: the key must be an element class exported as equipment, and every CIM class one the
  export writes alike for it (switches, now including Jumper; machines; injections; shunts; auxiliary equipment), with
  no
  repeats; `main.go` stops at startup on a mistake. The server's table drives the CIM export (`CIMOptions.Classes`, a
  changeover knife switch's halves included), the import (`CIMImportOptions.CIMClasses`; a CIM class without a symbol of
  its own, such as a configured Jumper, is drawn with the symbol of the element class configured for it), each element
  symbol's CIM list for the Properties dropdown (`Library.ApplyCIMClasses`) and `/api/config`'s link-to-object choices.
  Both user guides document the key (Configuration, CIM export).

- 2026-10-22: CIM import keeps every element at size step 0. Re-importing a diagram this editor exported fitted each
  symbol's size step, mirror and lead spacing to the drawn terminal points; a one-terminal device whose port Node lay
  off
  its terminal (a ground switch, for example) could match step 2 by chance and came back enlarged. slddoc's import
  (`fit`
  in `cimimport.go`) now fits only mirror and lead spacing; the ports still go where the export drew the terminals, so
  the
  connections are unchanged.

- 2026-10-22: `cim.classes` is keyed by symbol shape code, like `palette` and `hot_keys` (`"28"` for a link to object),
  instead of element class name, so each shape can have its own CIM classes (a withdrawable breaker can default to
  DisconnectingCircuitBreaker while the fixed one stays a Breaker). slddoc's `CIMClassTable` is now shape code → CIM
  classes, built by `NewCIMClassTable(shapes, overrides)` from the element library's shapes (each exported shape getting
  its element class's built-in list) with the overrides checked (the code must be a library shape exported as equipment,
  or "28"); a nil table or a missing shape falls back to the built-in lists. On import a CIM class is drawn with a shape
  the configuration made default to it, else its own symbol, else the first shape listing it. The shipped
  `sld-editor.yaml` lists today's choices by code with the symbol name in a comment; both user guides' Configuration
  section and CLAUDE.md follow.

- 2026-10-22: The open diagram can be deleted. Before, the delete dialog refused it, so the last diagram of a folder
  could
  only be deleted after opening one elsewhere. Now `deleteEntry` (`state/DiagramContext.tsx`) deletes it and closes it:
  the editor is left empty as at startup (diagram, name, undo history and dirty flag cleared, so the page address drops
  `?diagram=` and no recovery draft is kept). The dialog (`components/FolderActionDialog.tsx`) warns that the open
  diagram
  will be closed, and that its unsaved changes will be lost when it has any. Both user guides' "Folders" section say so.

- 2026-10-22: A diagram, or a folder holding one, that another tab has open can't be deleted, since that tab's next save
  would bring it back. `DELETE /api/diagrams` and `DELETE /api/folders` take the deleting tab's `session=` and answer
  409
  with the other tabs (`openElsewhere` in `internal/api/folders.go`, from `presence.Registry.OpenUnder`); the delete
  dialog lists those tabs and keeps Delete disabled ("Can't be deleted while open in other tabs"). A tab counts as open
  until the presence TTL (150 s) after its last heartbeat. Both user guides' "Folders" section say so.

- 2026-10-22: CIM export: a line end with no equipment around it is no substation of its own. Before, the far end of
  every
  line drawn to the sheet's edge became a one-node Substation (28 substations for a diagram with 12 real ones). slddoc's
  `substations` now joins a component with no equipment (only lines, wires, poles, junctions and the like; a link to
  object counts as equipment) to the substation at the line's other end, following chains of lines until nothing
  changes.
  PowSyBl still imports 147 of the 149 diagrams on hand. Both user guides' "CIM export" section say so.

- 2026-10-22: CIM with other tools. New `docs/CIM_INTEROP.md`: how to view a CGMES export in the CGMES DiagramLayout
  Editor (Apache Jena Fuseki as its SPARQL endpoint: start, load, render, clear, limits; an edited layout read back from
  Fuseki can't be imported yet, since Fuseki writes generic `rdf:Description` objects) and how to use PowSyBl with it.
  New
  example tool `tools/cim-tools` (Maven, PowSyBl 7.4.0 + powsybl-single-line-diagram 5.6.0, one shaded jar, not part of
  `make`): `check [-v]` imports models and prints what PowSyBl built and its import warnings, `render` draws one PowSyBl
  SVG per substation, `to-cgmes` writes any PowSyBl-readable model or a built-in IEEE test network as a CGMES 3.0 zip
  for
  File → Import. `tools/cim-tools/fuseki.sh` starts Fuseki and loads/adds/clears exports. Linked from the README.

- 2026-10-22: `tools/cim-tools` carries a Maven wrapper (`mvnw`, `mvnw.cmd`, `.mvn/wrapper`, wrapper 3.3.2, script only,
  Maven 3.9.9), so `./mvnw package` builds the jar with only Java installed; `docs/CIM_INTEROP.md`'s Build section and
  quick reference say so. The guide links the CGMES DiagramLayout Editor and PowSyBl to their GitHub repositories.
  `tools/cim-tools/out/` (render output) is git-ignored.

- 2026-10-24: CIM import: voltage classes no standard voltage names. An imported class takes the `voltage_colors` preset
  naming the same voltage (`slddoc.ParseVoltage`, so "110kV" matches "110 kV"); one that none names was given a fixed
  fallback color that often equalled another preset's (a "50 kV" class drew in the 110 kV blue, so switching an element
  between them seemed to do nothing) and now gets the color of the preset nearest in voltage by ratio (400 kV → 330 kV,
  17
  kV → 10 kV; grey with none), `presetFor` in `internal/api/voltage_colors.go`. `POST /api/import/cim` also returns
  `unmatchedVoltages` (`[{name, preset, color, pages}]`), and the import waits for the new `VoltageColorsDialog` before
  opening or saving any page: a row per class with its page count, nearest preset, a color to change and an **Add** box
  (ticked). Apply recolors the pages and appends the ticked classes through the new `POST /api/config/voltage-colors`
  (`config.AppendVoltageColors` writes them as text after the list's last entry, keeping the file's comments,
  atomically,
  and checks the result reads back; the running server's presets update under a lock, and the frontend takes the new
  list). Keep suggested (or Esc) imports with the suggested colors. User guides: new "Voltage classes of a CIM import"
  section (`#cim-voltage-colors`).

- 2026-10-24: CIM import of a zip made by macOS Finder's Compress: the binary `._<name>` files Finder puts under
  `__MACOSX/` end in `.xml` too and failed the import ("illegal character code U+0000"). `cimDocuments` now skips hidden
  files (a name starting with ".") and everything under `__MACOSX/`. The user guides' CIM import section says so.

- 2026-10-24: Import spinner and full names in the File panel. A dropped or picked file now shows the canvas spinner as
  **Importing <name>…** (or "N files") from the start, while it is uploaded and converted and its pages saved
  (`DiagramContext`'s `whileImporting`, exposed as `importing`), handing over to the existing **Loading** spinner for a
  single page; it hides while an import dialog (voltage classes, unsaved changes) waits and is always cleared on an
  error,
  and the File panel's buttons wait meanwhile. Folder and diagram rows in the File panel show their full name as a
  tooltip (`title`).

- 2026-10-24: CIM import of layouts made by other tools (in the sibling `slddoc`, new `cimforeign.go`): a busbar the DL
  draws only as its ConnectivityNode becomes that BusbarSection (a node drawn shorter than two grid steps only marks a
  junction and is skipped); a Terminal drawn as a polyline from its device to its node becomes a wire from the symbol's
  terminal, unless it runs over another device or another node's terminal, when the connection is routed instead; each
  device turns (quarter or half turn) so its terminals are where the layout draws them, or, with none drawn, faces what
  they connect to; an AC line segment the layout leaves out runs from its device to the marker of the substation at its
  other end (a Substation DiagramObject; the nearest free one when there are several) or out as a stub, with its name as
  a
  label. Before, such a layout lost its busbars and lines, and wires reaching a device's far terminal through its body
  put
  wire jumps on its terminals: on the CGMES 3.0 Svedala conformity model, wire jumps went from 1646 to 163 and
  unconnected
  touches from 1945 to 1, with 110 busbars and 180 line ends drawn; MicroGrid, MiniGrid and SmallGrid improve likewise.
  Own exports and generated layouts are unchanged. User guides: the CIM import section describes it.

- 2026-10-24: Automatic CIM layout on the model of PowSyBl's single-line layout (sibling `slddoc`, `cimlayout.go`
  rebuilt;
  the editor stays one executable). A voltage level's busbars that share a bay are parallel, drawn as full-width rows
  one
  under another (busbars sharing none side by side), instead of one busbar per band with the others reached by long
  buswork through corridors. Each bay (cell: the devices between the busbars and its feeders) takes columns of its own
  and
  is drawn as a tree rooted at its node farthest from the busbars: every device on a busbar has a column and drops
  straight onto its row, each other device stands over those below it, feeders (lines leaving the page, transformers,
  end
  devices) beyond the root; couplers (no feeder) come first, above the busbars. The import's wire-jump rule now also
  runs
  on generated layouts, marking where a bay crosses the busbars before its own. On the Svedala conformity model all 56
  substations keep every busbar (128), line end (180) and device. Multi-page CIM imports are saved as
  `<file name>/<diagram name>` (a substation's name for a generated layout; "/" in a title becomes "-", a repeated one
  gets " (2)"), the existing-name check looking in that folder (`ExistingNames` in `lib/importDiagram.ts`). Layouts from
  other tools: a node drawing shorter than two grid steps counts as a junction mark only when no other drawing of its
  node
  ends at it (PowSyBl's chained segments are kept), and a device's own terminals never count as drawn over.
  `tools/cim-tools` gets `layout <model> <out.zip>` (`DlLayout.java`), a developer reference writing PowSyBl's own
  layout (spaced for our symbols, disconnectors off the busbars) as a CGMES Diagram Layout to import and compare. Docs:
  the user
  guides' CIM import section and `docs/CIM_INTEROP.md`.

- 2026-10-24: CIM round trip keeps wire jump sizes. A wire jump over a busbar is a size step larger, but the CIM export
  names only its shape (`shape-14`), so opening an export brought it back at step 0 and its ports, on the wire ends, lay
  4
  off its terminals ("connection points lie off their device terminals" on every such jump). The import (`slddoc` `fit`)
  now sizes a wire jump, junction, pole or cable joint to the gap its wire leaves: the size step (−2…4) that puts every
  terminal on a wire end, devices still keeping step 0; this also repairs files exported before. A generated layout's
  wire
  jump also put its ports in the order of the wire instead of its terminals' (12 jumps on the Svedala model, each
  reported
  20 off). Rechecked our export on the CGMES Svedala, MicroGrid, MiniGrid and SmallGrid models, generated layouts and
  their own DLs (export, import back, compare): the same equipment, size steps and connections and no port off its
  terminal; the only notes are a nonlinear shunt exported without `bPerSection` (its susceptance is given per section)
  and, with MicroGrid's own DL, a straight wire coming back in fewer pieces.

- 2026-10-24: A CIM import is saved straight away. A model with one diagram used to open as an unsaved diagram like a
  single `.xsld`/`.svg`, so its folder stayed empty until Save; it is now saved as `<current folder>/<file name>` as it
  opens (`loadDiagramFromFile(…, save)`), as models with several diagrams already were. When the name exists, "Diagram
  already exists" still asks first, saying the import replaces the server copy at once (`reload.messageSave`).

- 2026-10-24: CIM import puts wire jumps and junction points by the rules of drawing by hand (`slddoc` `addJumps`, new
  `junctionPoints`, as `diagramOps.addCrossingJumps`/`addJunctionPoints`). A wire jump goes only where a buswork wire
  crosses a busbar, another buswork wire, an overhead or cable line or a link to object of a different voltage class
  (size
  step 1 over a busbar), and once per crossing: a wire already cut there is not cut again (two crossing wires used to
  get
  a jump each at the same point). A bay crossing busbars of its own voltage level, wires of one voltage class crossing,
  and terminals merely touching a wire no longer get jumps. Every node where a buswork wire meets a busbar's port gets a
  junction point (shape 7) with the busbar's voltage class and layer, unless one is there. On the Svedala model: wire
  jumps 647 → 12 for the generated layout, 163 → 19 with its own DL; 861 junction points; the export round trip stays
  clean. Tests: `TestCIMJumpsAndJunctionsRoundTrip`, `TestCIMOneJumpPerCrossing`, `TestImportCIMConnectionsFromModel`
  reworked.

- 2026-10-24: The automatic CIM layout names each voltage level band at its top left, as PowSyBl does (`AGGAN_4_CT11`
  -style VoltageLevel names; a voltage level without a name is labelled with its voltage, e.g. "110 kV"). The label is
  an
  ordinary text label linked to no item, so our CIM export writes it and an import brings it back.

- 2026-10-24: The automatic CIM layout arranges itself after it is drawn (new `slddoc` `cimlayoutopt.go`). Each busbar
  group with its bays is a region that moves only as a whole, its inner layout untouched. Starting from the layout as
  drawn, moves are tried until none lowers an error function — crossings between voltage classes first, then the bends
  and
  length of the transformer connections — and kept only when they lower it: a transformer under or over any bay linked
  to
  it; a lower-voltage region under or over any transformer it links to, or just clear of another transformer's leads,
  rising beside the band above (never above it) where no region or transformer is in the way. Regions never overlap, nor
  transformers on a row, and everything stays right of the page margin; with no improving move the layout stays as
  drawn.
  A transformer lead lined up with its bay is now one straight wire instead of a side step. On the Svedala model the
  wire
  jumps of the generated layout went from 12 to 0 (AGGAN CT11: transformers under their 400 kV bays, the 135 kV and 17
  kV
  regions side by side under their transformers); MicroGrid, MiniGrid and SmallGrid are unchanged or better, and the
  export round trip stays clean. Test: `TestAutoLayoutArranged`.

- 2026-10-24: A voltage level's name stands beside its busbars: left of the band's main busbar group (the most busbars,
  then cells), half way down its rows, in columns kept free for it, and it moves with that group's region when the
  layout
  is arranged. It used to stand at the band's top edge and travel with the band's first region, so it could end up by
  another region.

- 2026-10-24: The automatic CIM layout keeps a voltage class together and hangs generators straight under their
  transformers (sibling `slddoc`, `cimlayoutopt.go`). The busbar groups of one voltage class (a block) go on one row,
  side
  by side in the order of the transformers they are fed from, each as close under its transformer as the others allow
  and
  at most two columns from the one before, instead of where each wanted on its own, apart. Groups are kept clear of each
  other by what they draw (each symbol, wire and name) rather than by their whole boxes, so names may sit beside each
  other; a voltage level's name moves right of its busbars when only it keeps its group from lining up, and a block
  rises
  beside the band above as far as what is drawn there allows. A transformer's name now counts in its width, so names on
  a
  transformer row no longer run into the next transformer. The search starts both from the layout as drawn and from
  every
  transformer under its bay, and each try also has every transformer follow the group it feeds; the error now counts
  leads
  crossing each other in any voltage class, and a bend in a lead under its transformer a quarter more than one above it.
  Leads turning out of one side of a band get its corridors in an order where none crosses another (`corridors`, used by
  both the estimate and the drawing; before, the leftmost lead always turned nearest the band, so leads fanning out to
  the
  right crossed). On the Svedala model a station with four generators now has each generator under its transformer with
  straight leads, a second station's two generator groups sit side by side under their transformers, and a third's four
  generators stay together on one row; every page keeps 0 wire jumps, and the export round trip of Svedala, MicroGrid,
  MiniGrid and SmallGrid stays clean (same equipment, no port off its terminal). Test:
  `TestAutoLayoutGeneratorsUnderTransformers`. User guides: the CIM import section's layout paragraph.

- 2026-10-24: A generated CIM layout's transformer lead turns in one jog: from its bay into its corridor, along it to
  over (or under) the winding and straight in (`clearRun` in the sibling `slddoc` `cimlayout.go`), as the arrangement's
  estimate already assumed, instead of stepping aside of the winding at a height of its own and back (four corners). The
  old detour stays only where that last run is taken by another lead, or would touch a wire, busbar, symbol or name; a
  ring closed through a corridor likewise. On the Svedala model no wire has more than two corners now, with 0 wire
  jumps;
  only leads into a three-winding transformer's side terminals keep three, and the export round trip stays clean. Test:
  `TestAutoLayoutGeneratorsUnderTransformers` checks the jog.

- 2026-10-24: User guides: new "CIM files: profiles and names" section (`#cim-files`, before CIM import), in English and
  Russian. It explains that a CGMES model is a set of RDF/XML documents, one per profile, linked by object ids and each
  with an `md:FullModel` header (profiles, dependencies); the file-name convention
  `<date>T<time>Z_<process>_<area>_<profile>_<version>.xml` (process codes such as `1D`, `ASSEMBLED`, `_BD` for the
  boundary set); a table of the profiles EQ, OP/SC, EQ_BD, TP, TP_BD, SSH, SV, DL, GL and DY with what each holds and
  what
  the editor's import and export do with it; and the `<NN>_<substation>_metadata.json` files PowSyBl's single-line
  renderer writes next to its SVGs (`tools/cim-tools render`): their keys (`components`, `nodes`, `wires`,
  `feederInfos`,
  `layoutParams`…), that they tie SVG element ids to the network's equipment ids for interactive viewers, and that the
  editor does not use them. The CIM import section no longer says the other profiles are ignored: every file is read, EQ
  gives the equipment, TP a bus-branch model's buses and DL the drawings, and the rest has no effect; the CIM export
  section says only EQ and DL are written, the DL depending on the EQ.

- 2026-10-24: CIM import of a layout made by another tool: names, and the choice of the automatic layout. Such a layout
  is
  often a network overview without texts (the CGMES SmallGrid DL: one diagram, 5024 objects, no TextDiagramObject), so
  its
  pages showed no names at all, while the same model's EQ alone, laid out automatically, came out named, a page per
  substation. Now a foreign DL diagram that writes no texts gets each named device, busbar and line labelled from EQ
  (sibling `slddoc`, `nameLabels`): beside an upright device, over a lying one, over a busbar's first end and beside a
  line's longest run, a name stepping away a line-height at a time (then ending at its item) where it would overlap
  another or a busbar; the import log says how many. And when a page follows another tool's layout,
  `POST /api/import/cim`
  says so (`foreignLayout`) and the import waits for the new `CimLayoutDialog`: **Use model layout** (also Esc) keeps
  it, **Lay out automatically** re-posts with `?layout=auto` (`CIMImportOptions.AutoLayout`), which sets the DL aside
  and lays
  each substation out on a page of its own; an own export or a model without a layout is never asked about. Each
  `CIMPage`
  also tells who drew it (`Layout`: own, foreign, generated). Tests: `TestCIMNamesWithoutTexts`, `TestCIMRoundTrip`
  (`foreignLayout` false for an own export, the same connections with `?layout=auto`). User guides: the CIM import
  section
  describes the question and the names.

- 2026-10-24: CIM identities are kept. A CIM import now saves in the diagram the `IdentifiedObject.mRID` of what each
  item
  stands for (sibling `slddoc`, `identities`; the object's `rdf:ID` without its `_` when it has none): `mrid` on an
  element (its equipment), a port (its Terminal; a busbar's first port), a transformer winding (its
  PowerTransformerEnd),
  a line or link (its equipment, and `fromMrid`/`toMrid` its Terminals) and a node (its ConnectivityNode; not a
  bus-branch
  model's TopologicalNode). The CIM export writes those objects with that mRID and `rdf:ID="_<mrid>"` (`fixMRIDs`),
  instead of one derived from the diagram's name; a ConnectivityNode takes the mRID its Nodes keep when they keep
  exactly
  one between them (Nodes added since keep none), and gets a derived one when it joins several. An mRID taken already or
  unfit for an rdf:ID gets a derived one and a new export note ("its CIM identity (mRID) is also another item's, or not
  a
  valid id"). Copies are new equipment: paste, duplicate, placing a custom element and "Save as custom element" drop the
  mRIDs (`placeCustomElement`, `extractSelection`), and cutting a line in two (in the editor or by Repair) keeps the
  equipment and its `from` Terminal on the first piece and its `to` Terminal on the second. On the CGMES Svedala,
  MicroGrid, MiniGrid and SmallGrid models about 90% of the exported objects keep their source mRID (the rest are the
  substations, voltage levels, base voltages, regions and line containers the export derives), with no duplicate and the
  round trip clean. The rest of what a CIM model holds (operational limits, the other EQ attributes and objects,
  containers, SSH and GL) is planned in TODO.md. Test: `TestCIMKeepsMRIDs`. Docs: `XSLD_FORMAT.md` §4.9, the user
  guides'
  CIM import and export sections.

- 2026-10-24: Fix voltage class. The canvas context menu of a device or wire with a voltage class (not a transformer,
  nor
  anything carrying none) offers **Fix voltage class**: everything electrically joined to it on its voltage level, as a
  trace with switch states ignored and transformers not passed finds it (through every switch, open or closed, up to the
  transformers), takes its class — devices, busbars and wires (those carrying no class left alone), and the winding of
  each transformer facing them, its other windings untouched. One edit, undone at once (`fixVoltageClass`/
  `fixableVoltage`
  in `lib/diagramOps.ts`, on `lib/trace.ts`'s `traceNetwork`). It fixes a feeder imported or drawn with a wrong or
  unknown
  class (a CIM bay half grey, half blue). User guides: the Tracing section.

- 2026-10-24: A CIM import no longer depends on the order of the files in the zip. Svedala's SSH describes the
  in-service
  state of busbars and transformers by the general class (`<cim:Equipment rdf:about="#…">`), and when the zip listed the
  SSH file before the EQ (as one made by macOS Finder from the model's folder does), every such object kept that first
  class, so it was neither a busbar nor a transformer and wasn't drawn: substations lost their busbars and transformers,
  both with the model's layout and laid out automatically. Now the defining `rdf:ID` sets an object's class, and a
  specific class wins over a general one (`cimGeneralClasses`) whatever the order (sibling `slddoc` `parseCIM`);
  Svedala,
  MicroGrid, MiniGrid and SmallGrid import the same with their files in either order. The import log of a model laid out
  automatically although it has a layout says the file's layout was set aside instead of that it has none. Test:
  `TestCIMClassFromAnyOrder`.

- 2026-10-24: Automatic CIM layout of a model written differently. A model whose voltage levels refer to BaseVoltage
  objects it doesn't contain (kept in a file not sent along) had no voltages: no voltage classes, and bands in no order
  (the 10 kV switchgear on top), so a three-winding transformer's lead ran straight through another band, across its
  busbars and along one of its bays. Now (sibling `slddoc`): a voltage level without a usable base voltage takes the one
  its name states with a unit ("ОРУ-110 кВ", "6,3 kV"; `nameVoltages`); associations written only from the other end (a
  container listing its nodes or equipment, `ConnectivityNodeContainer.ConnectivityNodes` and the like) read as the
  usual
  forward ones (`cimInverseRoles`), and a node in a Bay takes its voltage level's class, so every wire has its class; a
  winding without a base voltage takes its terminal's voltage level's. A transformer lead never runs through another
  band
  nor along a wire or device: when its usual way (straight, one jog, or a side step) would touch anything drawn, it goes
  around, along its corridor to the nearest column clear all the way (`around`), else along the shortest orthogonal way
  on
  the grid that runs along nothing and through no symbol or name, crossing a wire straight across only where it must
  (new
  `cimroute.go`; a bend costs 12 grid steps, a crossing 200); a transformer's box now spans its farthest terminals. The
  arrangement's error counts a lead lying along a wire or busbar like a crossing. Generated layouts of the four CGMES
  models have no wire along a wire of another node and keep 0 wire jumps where they had none (MiniGrid gains one where
  wires of two classes now known cross), and the export round trip stays clean. The import log no longer says a model
  with
  no layout had its layout set aside. Tests: `TestAutoLayoutThreeWindings`, `TestRouteAroundBusbar`. User guides: the
  CIM
  import section.

- 2026-10-24: `tools/cim-tools` reports a model it can't import instead of crashing: `render`, `layout` and `to-cgmes`
  read it through `readModel`, and a PowSyBl import failure ends with `cim-tools: cannot import <file>: <reason>`, a
  hint
  to run `check -v` for the import report, and exit code 1 (before: an uncaught exception's stack trace). The file is
  not
  adjusted to make it import. `docs/CIM_INTEROP.md` lists the usual reasons found in files made by other tools: a
  substation without a region (none of its voltage levels created), an `rdf:ID` starting with a digit, a busbar section
  with several terminals.

- 2026-10-24: CIM identities in Properties and Find. A device or line imported from CIM shows its **mRID** in
  Properties,
  read-only with a **Copy** button (new `components/panels/MridRow.tsx`; nothing for an item without one). Find also
  searches the mRIDs of devices, their terminals and transformer windings, and of lines and their two terminals, in any
  of
  the forms a CIM file or a tool's message writes them (`969f7caf-…`, the rdf:ID `_969f7caf-…`, the reference
  `#_969f7caf-…`), whole or in part (`lib/find.ts`). User guides: the CIM import and Find sections.

- 2026-10-26: CIM export closer to the CGMES 3.0 conformity models (sibling `slddoc`, `finish` and `shortCircuit` in
  `cim.go`), found by comparing it class by class with the ENTSO-E Svedala, MicroGrid, MiniGrid and SmallGrid models:
  the
  EQ header also lists the ShortCircuit profile when the export holds short-circuit data (a line's zero-sequence `r0`/
  `x0`/`b0ch`/`g0ch`, a busbar's `ipMax`, which CGMES 3.0 keeps in that profile); every equipment has
  `Equipment.aggregate` false (each stands for one real item); every DiagramObject and TextDiagramObject has an
  `IdentifiedObject.name`, the name of what it draws (else "<class> <n>"); and an mRID kept from an import that is not a
  UUID, which CGMES 3.0 requires, is written as it is and listed in the export notes (new note `mridFormat`). PowSyBl
  still imports the export without warnings. Not added, for want of data or because it might be untrue: generator
  short-circuit and saturation values, `GeneratingUnit.nominalP`, `PowerTransformer.isPartOfGeneratorUnit`, load groups,
  regulating controls. `docs/CIM_INTEROP.md` gets a "What the export conforms to" section (CIM in IEC 61970-552 RDF/XML
  with the CGMES 3.0 EQ and DL profiles, tested with PowSyBl; not a full CGMES model, not validated against ENTSO-E's
  constraints), as do the user guides' CIM export sections. Test: `TestExportCIMConformity`.

- 2026-10-26: CIM import warns about an implausible nominal voltage. A BaseVoltage above 2000 kV, which no AC grid has
  (a
  file writing `nominalVoltage` 33000 for 33 kV, in volts where CIM wants kV), is still taken as it is, but the import
  log
  now shows a warning naming the base voltage and saying CIM's `nominalVoltage` is in kV (sibling `slddoc`: new
  `CIMPage.Warnings`, `cimMaxNominalKV`; `POST /api/import/cim` sends them with level WARN). Before, the class just came
  in as "33000 kV" and the voltage classes dialog offered it as a new preset. Test: `TestCIMImplausibleVoltage`. User
  guides: the CIM import section.

- 2026-10-26: Properties' **mRID** row looks like the Name field: the label with a small copy icon on its right (a check
  mark once copied; the tooltip says "Copy mRID"), and the mRID in a read-only field below, instead of a "Copy" text
  button beside it (`components/panels/MridRow.tsx`). User guides: the CIM import section.

- 2026-10-26: Switching devices get a fourth state, 3 **Faulty** (magenta), in `state_colors`
  (`backend/config/sld-editor.yaml`), and Intermediate is a darker yellow (`#c9a800` instead of `yellow`). An exported
  breaker's `data-fill` is now `0:red,1:lawngreen,2:#c9a800,3:magenta`: rdss-dms maps a double-point status's Error
  value
  to 3, so a faulty breaker draws magenta instead of looking the same as one in transit. The Properties panel's State
  dropdown offers Faulty, and a trace stops at it like Intermediate. Fault passage indicators keep their own legend.
  Diagrams already uploaded to rdss-dms need re-exporting to pick up the new colors. User guides: switch states in
  tracing, the configuration table.

- 2026-10-26: SVG export warns about switching devices that aren't in a normal position. rdss-dms animates a device's
  live
  state by rotating the blade drawn in the SVG, assuming it shows Open or Close: a breaker exported as Intermediate (a
  diagonal blade) came out wrong in every live state — e.g. an Intermediate fill with a straight blade. After
  **Download**
  as SVG, the File section lists every switching device whose State is Intermediate, Faulty or unset
  (`abnormalSwitchingDevices`, new `lib/switchingDevices.ts`, which now also holds `SWITCHING_DEVICE_CLASSES` moved from
  `PropertiesPanel.tsx`), each a link that highlights it on the canvas, with the State it was exported in
  (`SwitchStateWarnings.tsx`, same layout as the CIM notes). The export itself isn't blocked. en/ru strings
  `svgExport.*`.
  User guides: the Export item of the diagram's file actions.

- 2026-10-27: Reduced `CLAUDE.md` (~22 KB to ~7 KB) to an index plus non-derivable rules, with a sibling-repository
  table (slddoc, xsde2svg, rdss-dms as the consumer of exported SVGs, rdss-dms-nca for `sld.sld_element_type` rows,
  sld-svg, CIM
  interop tools); `../slddoc`'s format doc is `XSLD_FORMAT.md`.

- 2026-10-27: Canvas context menu **Merge buswork**. Right-clicking within a few screen pixels of a node where exactly
  two
  BusWork wires of the same voltage class meet, and no element port (device terminal or busbar connection point) uses
  it,
  offers Merge buswork: the two wires become one, the one with the lower id keeping its attributes and running on
  through
  the other's points (points left in a straight line at the joint are dropped), the joint node is removed and the merged
  wire is selected. It is an ordinary undoable edit (`diagramOps.mergeableBusworkAt`/`mergeBuswork`, `Canvas.tsx`'s
  `findMergeableNodeNear`); repair is unchanged. User guides: editing wires.

- 2026-10-27: The git tag is the only source of the version: the Makefile sets `VERSION` with `override` (a
  `make VERSION=…` is ignored), and `make docker-build` no longer passes it into its container, whose make runs
  `git describe` on the mounted repo itself (`-c safe.directory=*`, since the mount is owned by another user on Linux
  hosts). README's Version section updated.

- 2026-10-27: CIM auto-layout keeps two rules for transformer leads (sibling `slddoc`, `transformers()` and new
  `leadClear` in `cimlayout.go`, `route` in `cimroute.go`). First, a lead never crosses or runs along its own node's
  wires, or itself. Second, it never passes over a symbol: it may reach the transformer only in its last segment, coming
  into the winding from outside. Before, the straight and one-jog shortcuts ignored the transformer's own body, so a
  lead
  into the far winding from a corridor on the other side ran straight through both circles, and the next lead zigzagged
  around it. Such a lead now goes around the transformer. The grid router treats the lead's own node's wires as solid,
  and
  a transformer's box across its axis is now half its terminal span plus a margin, wide enough for its circles. A lead
  with no clear route is still drawn, with a WARN in the import log naming the transformer (`CIMPage.Warnings`). Test:
  `TestAutoLayoutTransformerLeads`. User guides: the CIM import section.

- 2026-10-27: CIM import asks for transformer winding voltages before laying out. If every winding of a transformer has
  the same voltage, the model most likely gives one base voltage to all its ends, and everything beyond the transformer
  would land in the wrong voltage band. The new **Transformer winding voltages** dialog
  (`components/CimWindingsDialog.tsx`) shows each such transformer with a kV field per winding. A field starts at the
  winding's `ratedU`, else the model's voltage, and both are shown beside it. **Apply** posts the import again with the
  answers. **Keep as in the model**, or Esc, keeps the model's voltages. A changed winding's voltage spreads to
  everything
  connected to it up to the next transformer (busbars, devices, lines, nodes). Those items move to a voltage level of
  that
  voltage next to their own, so the voltage classes and the automatic layout's bands follow the answer. A side joined
  back
  to another winding of the same transformer keeps its voltage, and the import log warns. The prompt comes first, before
  the layout choice. It also appears for a model with its own layout, and once per file in a multi-file import.

- API: `POST /api/import/cim` without `?windings` answers only `sameVoltageTransformers` (no pages) when such
  transformers exist. `?windings={"<end mRID>": kV, …}` (`{}` keeps them) imports with the answers. Otherwise
  `sameVoltageTransformers` is `[]`. A malformed `windings` returns 400.
- Sibling `slddoc`: new `CIMSameVoltageTransformers`, `CIMImportOptions.WindingVoltages` (`cimwindings.go`), and
  `newCIMImporter` split out of `ImportCIM`.
- Frontend: `api.importDiagramCIM(bytes, {auto, windings})`, `prepareImport`'s `chooseWindings`, `DiagramContext`'s
  `cimWindingsPrompt`.
- Tests: `TestCIMWindingVoltages`, `TestImportCIMWindingVoltages`.
- User guides: new section "Transformer winding voltages" (`#cim-winding-voltages`).

- 2026-10-27: CIM auto-layout spacing taken from hand-drawn diagrams (sibling `slddoc`, `cimlayout.go`). The rules were
  measured on a corpus of 32 reference diagrams, with whole-diagram grid shifts and terminals a few units off treated as
  noise:

- **Bay pitch:** bays are 9 grid steps apart on a busbar up to 20 kV, as most distribution busbars draw them, and 12
  steps above 20 kV (`layoutColumns`, `layoutWideColumns`, `layoutWideKV`). The columns of one bay (its legs to parallel
  busbars) are 6 apart (`layoutLegColumns`), through a per-band table of column positions (`layBand.xs`, `columnXs`).
  Before, every column used 6. With 18 steps for every column, an HV substation with triple busbars came out about 2.7
  times as wide as before; now, measured on 56 pages, the total width is about half of that.
- **Device pitch:** devices are 6 steps apart down a bay, 4 between terminals (`layoutLevel`, was 8).
- **Busbar extent:** a busbar runs exactly 2 steps past its outermost bays.
- **Names:** a device's name sits on the device's own row, 2 steps right, with its baseline half a step below the
  centre. Long names are staggered by column only when they don't fit the gap to the next bay (before, all were
  staggered).
- **Bay columns:** columns are recorded per region and follow its moves, replacing a fixed lattice that only held for
  one pitch and broke once a region moved by whole grid steps (`columnX`).
- **Ring connections:** a connection closing a ring is checked like a transformer lead (`leadClear`) and falls back to
  the grid router, then to a warning.
- **Blocked side runs:** a transformer lead whose side run is blocked and finds no way around goes to the grid router
  first.
- **Joins between pieces of one node:** the joining wires the import adds (`wireNode`) take the nearest way, bending
  either way, that runs over no device. This applies to every CIM import.

On the six public CGMES test models, wires drawn over a device dropped from 26 to 2 on RealGrid (the 2 left are leads
the import log already warns about) and from 1 to 0 elsewhere. Test: `TestAutoLayoutSpacing`. User guides: the CIM
import section.

- 2026-10-27: CIM auto-layout draws earthing off to the side of a bay (sibling `slddoc`, `earthingChain`, `tapsAt`,
  `tap`,
  `deviceSide` in `cimlayout.go`). A bay is one straight run from the busbar to what it feeds, with its breakers and
  disconnectors on it.

- **What counts as a tap:** an earthing switch (`GroundDisconnector`), a `Ground`, or a switch (`Disconnector`,
  `Switch`, `LoadBreakSwitch`, `Fuse`) that leads only to earthing. Such a branch on a node of the run is no longer a
  leg of the bay's tree. Before, it got a column of its own, so a long horizontal run went off to it, or it hung down to
  the busbar row like a load.
- **How it is drawn:** the branch is turned sideways. It joins the run with a T at its node (halfway between the two
  devices' terminals, or on the run from the bay's top node), 2 steps to the right, with its name over it. A second
  branch on the same node goes to the left.
- **Room:** the bay gets the width its earthing needs between it and the next bay.
- **Unchanged:** an earthing switch straight on a busbar keeps its own column.
- **Lead checks:** names no longer count as obstacles in the lead checks (`leadClear`). A lead that is in the way of
  something drawn but keeps the rules is drawn without a warning. Routing warnings on the RealGrid test model dropped
  from 18 to 6.
- **Tests:** `TestAutoLayoutEarthingTaps`, and `TestAutoLayoutSpacing` (12 steps above 20 kV).
- **User guides:** the CIM import section.

- 2026-10-27: CIM auto-layout leaves less empty space (sibling `slddoc`, `cimlayout.go`, `cimlayoutopt.go`).

- **Transformer bands:** a transformer whose node sits in no voltage level now takes its band from the devices on that
  node. Before, it fell into an empty pseudo-band drawn at the very bottom, with a lead running down the whole page.
- **Empty bands:** bands with nothing in them are no longer drawn.
- **Transformer rows:** a band reserves a transformer row under it only when a transformer stands there.
- **End transformers:** a transformer that reaches the page at one node only (an auxiliary transformer at the end of a
  cable, its other side outside the model) ends its bay like a load (`endTransformer`, `inlineTransformer`), instead of
  a lead to a transformer row. A transformer reaching nothing drawn goes on the first transformer row.
- **Page size:** `arrange` also counts the page's width and height in its score (`layoutPageWeight`).
- **Result on two test models:** one went from 6250 × 1950 to 4790 × 1840, the other from 3960 × 2700 to 3930 × 1530.

- 2026-10-27: CIM auto-layout puts bands in rows instead of one under another (sibling `slddoc`, `bandTiers`,
  `balanceTiers` in `cimlayout.go`; `placeBlocks` in `cimlayoutopt.go`).

- **Rows:** bands sit side by side in rows, their busbars level, with the transformer row in between. What a transformer
  steps down to goes on the row under the band of its highest winding, so a three-winding transformer's two lower
  voltages share a row. Its middle voltage moves up beside the highest when that evens out the rows: HV and MV over the
  LV, as hand-drawn diagrams often have them. A voltage level no transformer reaches goes on the lowest row.
- **Why:** before, every voltage level had a row of its own. A 110/35/10 kV transformer's 10 kV lead then had to cross
  the 35 kV band, so the layout slid the 10 kV block out to the side, leaving the page wide and half empty.
- **Corridors:** the bands of one row share it, each with its own range of corridors (`upOff`, `downOff`).
- **Bay direction:** a bay leading to a transformer goes towards that transformer's row: down from the row above it, up
  from the row below (`goesUp`, `tierOf`).
- **Rearranging:** `arrange` keeps every block on its row and only moves it sideways, clear of what is already on that
  row.
- **End transformers:** an end transformer whose node is drawn on another page goes on a transformer row after all, so
  its page is not lost.
- **Results:**
    - One 110/35/10 kV test model: 110 and 35 kV on top, 10 kV below, the two transformers between. It now measures
      4130 × 1420; it was 6250 × 1950 this morning.
    - The RealGrid test model keeps all 4875 pages. Wires over a device dropped from 34 to 5 and routing warnings from
      16 to 6 compared with this morning, for 12 % more page area (the wider LV bay pitch).
    - The Svedala pages are as wide as before.
- **Test:** `TestAutoLayoutThreeWindings` now checks that 35 and 10 kV share a row under 110 kV.
- **User guides:** the CIM import section.

- 2026-10-28: CIM import with a layout from another tool (sibling `slddoc`) fixes two wiring faults seen on a layout
  that
  draws each device as a single point and no wires.

- A one-terminal device (load, network infeed, generator) drawn with its symbol over its own wire is turned to point
  away from it. Before, the layout's rotation was taken as-is, so an infeed above its disconnector hung down over the
  wire.
- A device whose terminal lies over or under its busbar drops straight onto it. Before, when a neighbour's terminal was
  exactly as far away as the busbar, the device was wired across to the neighbour.
- A device placed off its column in the layout file stays where the file puts it; that is the exporter's to fix.
- **Test:** `TestImportCIMPointLayoutFacesAndDrops` (slddoc).
- **User guides:** the CIM import section.

- 2026-10-28: The whole mapping between symbols and CIM classes now lives in one place, the `cim:` section of
  `backend/config/sld-editor.yaml`. It used to be split between that file and built-in tables in the sibling `slddoc`.

- `cim.classes` (export) lists every exported symbol with the CIM classes it can stand for, default first. A symbol with
  no row is not exported: the startup log names it, and the export's notes report each such element.
- `cim.import` (new) maps a CIM class to the symbol it is drawn with. A `Class.variant` row picks a symbol by the
  object's attributes: `SynchronousMachine.condenser` / `.motor`, `AsynchronousMachine.generator`,
  `LinearShuntCompensator.reactor` and `NonlinearShuntCompensator.reactor`.
- Equipment of a CIM class with no `import` row is drawn where the layout places it as a red box, captioned in red with
  its CIM class and connected to nothing. Before, it was left out. It is still listed under Skipped, now with a warning.
  An automatic layout still leaves it out.
- The shipped file lists exactly the old built-in mapping, so imports and exports are unchanged; a re-import of a test
  archive gave identical output.
- Startup checks both lists (unknown shapes, classes or variants, classes the export can't write for a symbol).
- **Tests:** `TestCIMRoundTrip` and `TestImportCIMWindingVoltages` run on the shipped element library and the shipped
  `cim` section (`newCIMTestServer`), which must validate with no symbol left out.
- **User guides:** the CIM import and export sections, and the configuration table (`cim.classes`, `cim.import`).

- 2026-10-28: The CIM import now asks how to draw the model whenever the file has a diagram layout. Before, it asked
  only
  when another tool made the layout, so a file exported by this editor always came back as drawn, with no way to choose
  the automatic layout.

- **Use model layout** stays the default (also Esc). For this editor's own export, the dialog says so and the round trip
  stays 1:1.
- The dialog shows who exported the file, as the layout document's header states it: the authority (`urn:sld-editor` for
  this editor), the description and the creation time. It says when the file states none of them.
- API: `POST /api/import/cim` answers `layout` (`own`, `foreign`, or empty when laid out automatically) and `source`
  (the DL document's `md:FullModel` header, else the first document's; null without one), in place of `foreignLayout`.
  Callers updated: `lib/api.ts`, `lib/importDiagram.ts`, `TestCIMRoundTrip`.
- slddoc: `CIMHeaders`, `CIMLayoutHeader`, `CIMAuthoritySet` (test `TestCIMHeaders`).
- **User guides:** the CIM import section.

- 2026-10-28: Text rotation is no longer lost on `.xsde` import (sibling `slddoc`). xsde2svg turns a Modus text by its
  orientation (VERTDOWN 90°, REVERSED 180°, VERTUP −90°) minus its tilt angle, as `transform="rotate(a,x,y)"` about the
  Modus origin. Extract dropped that transform, so every label came in level.

- A label now keeps the turn (`rotate` in the `.xsld`, clockwise degrees in (−180, 180]). It is restated about the
  label's own anchor, which moves to where the turn takes it.
- Saved `.svg` and canvas markup draw the label turned. Re-rendering a test sheet of every tilt angle × orientation
  matched xsde2svg's own drawing.
- **R** / **Shift+R** turn selected labels by 90° as well as devices. Properties has a **Rotation** field for a label.
- The canvas measures a turned label's box with its corners turned (marquee selection, focus, highlight), and a drag
  moves its pivot with it.
- CIM export writes a turned label's `TextDiagramObject` rotation, and the import reads it back.
- Diagrams imported before this keep their level labels until the `.xsde` is imported again.
- **Test:** `TestExtract_RotatedLabel` (slddoc): extract, render and CIM round trip.
- **User guides:** turning items, the hot-key table, `.xsde` import.

- 2026-10-28: Two `.xsde` import faults found on a test sheet of surge arrester name positions (sibling `slddoc`).

- Mirrored two-terminal devices came in unmirrored: the surge arrester's (29) diagonal arrow, the choke coil's (33)
  loops and the reactor's (37) loop were drawn on the wrong side. Mirror is now read from which side of the symbol's
  axis the drawing leans. Checked against xsde2svg on 105 devices of each shape, mirrored and not.
- Names xsde2svg hangs below their point (`dominant-baseline:text-before-edge`, e.g. a name under or right of its
  device) lost that anchor and sat one text height too high. It now reads as the **Top** vertical anchor. **Top** is now
  drawn as `text-before-edge` (was `hanging`), so the saved `.svg` matches xsde2svg; labels already set to Top move by
  about a pixel.
- After the fix, re-rendering the imported sheet matched xsde2svg's own drawing. Diagrams imported before need the
  `.xsde` imported again.
- **Test:** `TestExtract_MirroredArresterAndHangingName` (slddoc).

- 2026-10-28: Switching-state colors (Open/Close/Intermediate/Faulty) are now part of the diagram (`<stateColors>` in
  the
  `.xsld`, sibling `slddoc`). The `state_colors` setting is their starting point: a diagram saved without colors of its
  own takes a copy of them (`storage.Store.write`, `slddoc.SeedStateColors`), so a later configuration change no longer
  recolors it. Rendering (canvas and saved `.svg`, `{fill}` and `data-fill`) uses the diagram's colors, falling back to
  the configuration for a state it lacks. - Properties (nothing selected) has a new **State colors** group after
  **Voltage
  classes**: a color picker per configured state, outlined in amber (with the configured color as its tooltip) when it
  differs from the configuration (`StateColorsSection`, `diagramOps.stateColors`/`setStateColor`; a change redraws the
  whole canvas). - `lib/color.ts` `hexColor` now also reads named colors, shared with the voltage colors dialog. - Fault
  passage indicator colors (`fpi_state_colors`) stay global. - **Test:** `TestSave_SeedsStateColorsFromLegend`. - **User
  guides:** new `#state-colors` section, the `#configuration` table and the yaml comment.

- 2026-10-29: New element **LED** (320007, sibling `slddoc` `ClassLED`), in the **Indicators** palette group after Lamp
  on
  pole. It has no terminals and no state, and is drawn in its voltage class color, like other equipment. It is drawn
  from
  its `base.xml` template: a diode in a circle with two identical, parallel 45° light arrows, and leads ending at ±10 so
  they end on the default grid. Properties: **Voltage**, **Orientation**, **Mirror** and **Size** (the xsde2svg size
  step,
  `scale`). - Extract (`parseLED`): the anchor is the circle's centre and the orientation comes from `rotate()`. The
  voltage color is `data-voltage`, or the circle's stroke in xsde2svg markup, which has no `data-voltage`. This editor's
  own `.svg` carries mirror and scale in the transform; for xsde2svg markup, the size step is read from the circle's
  radius and mirror from the side the diode and its arrows lean. Checked on a corpus sheet: all 28 LEDs were read. - Not
  exported to CIM. - **Test:** `TestExtract_LED` (slddoc).

- 2026-10-30: Pictures in the user guide and Print / Save as PDF, as in rdss-dms. Pictures live in
  `backend/assets/images/` (next to the `user_guide` file; shipped by `make package` and uploaded by
  `scripts/deploy.sh`)
  and are written `![alt](images/x.png "Caption")`, so the Markdown previews in an editor too. A goldmark AST
  transformer (`guideImageLinks`) points relative ones at the new `GET /api/user-guide/images/:name`, which serves only
  a plain file
  name with a png/jpg/gif/webp/svg extension (else 404), with SVGs sandboxed by CSP. Pictures can differ per language,
  named like the guides: a translated guide (`USER_GUIDE.ru.md`) links its pictures with `?lang=ru`, and the endpoint
  serves `x.ru.png` in place of `x.png` when it exists, otherwise the shared picture; the English guide, and a build
  falling back to it, gets the shared one. First picture: the Settings panel in `#settings` (`EditorSettings.png`,
  `EditorSettings.ru.png`). So that a screenshot of the dark editor doesn't merge into the dark guide, `GuideWindow`
  shows
  each picture as a numbered figure (`lib/guideHtml.ts` `withFigures`; the caption is the image title, else its alt
  text):
  a card with a lighter slate mat, a border and a shadow; click opens it full size. The guide window's text pane now has
  its own lighter reading background and the contents column a darker one, set apart from the editor's panels; table and
  heading rules are one step lighter to match. A printer button in the window's header (`printGuide`) prints the guide
  from a hidden iframe as a light A4 page with a table of contents whose links work inside the PDF. The browser's "Save
  as
  PDF" gives the file, Cyrillic and pictures included, with no server-side rendering. - **Test:**
  `TestUserGuideImages`. - **User guides:** new `#user-guide` section, the `user_guide` row of `#configuration` and the
  yaml comment.

- 2026-10-30: Fault passage indicators and power flow direction indicators show their live state in rdss-dms (sibling
  `slddoc`). The saved `.svg` used to fix both at save time. The fault passage indicator template (`base.xml`, 320003)
  now
  writes the `fpi_state_colors` legend on its ring (`{fpiStrokeAttr}`, `data-stroke-style`) and its text
  (`{fpiFillAttr}`,
  `data-fill`), so rdss-dms recolors it from a status point. The power flow indicator (320001) writes
  `data-text="0:→,1:←"`, so rdss-dms turns the arrow. The canvas and the saved drawing are unchanged. Diagrams saved
  before need saving again. - **Test:** `TestRender_IndicatorLiveStateLegends` (slddoc). - **User guides:**
  `#state-colors`.

- 2026-10-30: New Settings option **Wire jumps at same-voltage crossings**, saved with the diagram as
  `<editor jumpSameVoltage="true|false">` (sibling `slddoc` `EditorSettings.JumpSameVoltage`, a `*bool`: absent means
  the
  configured default, so an explicit off is kept). Its default is the new `editor.jump_same_voltage` setting (`false`),
  served by `GET /api/config` as `editor.jumpSameVoltage` (callers updated: `types/index.ts` `EditorDefaults`,
  `TestGetConfig`). A new diagram gets a copy of it (`createDiagram`, checked in `TestDiagramLifecycle`), so a later
  configuration change doesn't affect it; an older or imported diagram without its own value follows the configuration.
  When on, a buswork wire also gets a wire jump (shape 14) where it crosses another buswork wire of the same voltage
  class
  without a connection; busbars, overhead and cable lines and links to object of the same voltage stay plain crossings.
  Like the other jumps it follows the resulting state of an edit, not the drawing method (`diagramOps.addCrossingJumps`,
  `jumpChangedCrossings`), but only for buswork drawn or changed from then on: switching the option on or off doesn't
  change anything already on the diagram. The CIM import is unchanged, since a new diagram starts with the option off. -
  **Test:** `TestEditorSettings_JumpSameVoltageRoundTrip` (slddoc). - **User guides:** `#settings` and `#wiring`.

- 2026-11-27: `backend/backend.sh` and `frontend/frontend.sh` now free the port when several processes listen on it
  (e.g.
  IPv4 and IPv6): the PIDs are passed to `kill` as separate words, not as one quoted string that `kill` rejected.
- 2026-11-27: Move to Go 1.27
- 2026-12-03: PSCAD `.pscx` import, step 1 (reading and topology, in slddoc `internal/pscx`; no import in the UI yet):
  component port table `backend/assets/pscx_ports.yaml`, checked at startup (new config key `pscx.ports`, shipped by
  `make package`). `docs/PSCX_FORMAT.md` corrected against the samples and PSCAD's help: real line counts, line base
  from
  the active data set, source models and modes, derived zero sequence, coupled PI section, tap ratios, list of
  assumptions.
- 2026-12-03: PSCAD import, step 2 (model fields; no import in the UI yet): Properties shows and edits the source
  parameters of generators, synchronous machines and network infeeds (source mode, voltage, angle, setpoint, P/Q,
  impedance, ideal), load nominal voltage and voltage exponents, shunt zero-sequence B, winding tap ratio and the
  diagram
  frequency, and shows imported source data read-only in a collapsed "PSCAD parameters" group (kept by copy, undo and
  save; a split line keeps it on the piece with the id). Tap constants that touch no tap input are reported, not
  applied.
  User guides and `docs/PSCX_FORMAT.md` updated.
- 2026-12-03: PSCAD import, step 3: File → Load from file… (and drag and drop) accepts `.pscx` and draws the case with
  default choices (`POST /api/import/pscx`): PSCAD's layout, buses, transformers, generators, loads, capacitors, lines
  and
  notes, the rebuilt connections, the electrical values of `docs/PSCX_FORMAT.md` §6 and every PSCAD parameter on its
  item
  or the diagram. The import log lists assumptions, open ends and skipped components, and offers the completeness report
  as JSON. New config key `pscx.import` (PSCAD component → kind and symbol), checked at startup.
- 2026-12-03: Source P/Q from a PSCAD case use the same sign as everywhere else in `electrical.p`/`q` (positive = drawn
  from the network, as CIM), so a producing generator is negative; the fields are labelled "consumed" accordingly. The
  CIM
  export's handling of the new power-flow fields is recorded in `docs/OPEN_QUESTIONS.md`.
- 2026-12-03: PSCAD import: the guides say that transformers are drawn at half size; a test pins that an off-nominal
  winding keeps its own rated voltage, apart from its node's.
- 2026-12-03: PSCAD import, step 4: loading a `.pscx` opens a dialog (`POST /api/import/pscx/analyse`) asking about
  unknown component types (place or skip, optionally remembered in `pscx.import` as kind `placed`), source symbols,
  buses
  without voltage, line names disagreeing with the drawing (a moved end is logged and recorded on the line), and scale;
  open ends are listed and can be shown from the import log; modules with equipment are flattened. Only changed answers
  go
  to `POST /api/import/pscx?answers=` (64 KB limit, noted for nginx in the README). User guides, `docs/PSCX_FORMAT.md`
  and
  `docs/OPEN_QUESTIONS.md` (a page per module) updated.
- 2026-12-03: PSCAD import, step 5: the unknown-type list offers equipment symbols only; the guides describe what is and
  isn't imported, the conversions, the sign, source-mode and name-conflict rules and the known limits;
  `docs/PSCX_FORMAT.md` matches the code, with each assumption's covering test; the sample cases are kept only in
  slddoc's
  test data; the dev proxy's header limit is noted in the README.
- 2026-12-03: PSCAD import from a zip: a `.zip` holding a `.pscx` is imported as PSCAD (several cases: pick one from a
  list; `?entry=` on both endpoints), the diagram named after the case file; the zip is read in memory with the 64 MB
  limit on unpacked bytes, and its other files are listed in the import log. Before, it failed as a CIM zip without .xml
  or .rdf documents.
- 2026-12-03: Canvas: the view is reset (the whole page fitted, as the Reset view button does) each time a diagram
  opens:
  from the File panel or the page address, after an import, New and draft recovery. Save, Save As and editing keep the
  view. User guides updated.
- 2026-12-03: Elements panel: the open palette groups (custom elements included) stay open when the panel is closed and
  opened again, for example after a visit to the File panel. A page reload collapses them as before.
- 2026-12-05: Page title: an `.xsde` import (xsde2svg 1.4.31) and an `.svg` import read the SVG's `<title>`; the title
  is
  saved in the `.xsld`, written to the saved and downloaded SVG, and edited in Properties when nothing is selected
  (**Title**). User guides and slddoc updated.
- 2026-12-05: Import files dialog: it widens for long file and diagram names (30rem up to 56rem or 90% of the window),
  and
  a name still too long wraps at spaces, the “→ diagram” part moving to the next line as a whole.
- 2026-12-05: Saved, delivered and downloaded SVG files carry a comment after the XML declaration naming the program and
  its version (`<!-- Generated by sld-editor … -->`); the canvas rendering has none. Existing files get it at their next
  save.
- 2026-12-05: “Link to RSDU scheme” window, with export on: create, rename and delete (empty only) scheme folders
  (`VS_GROUP`; `POST`/`PUT`/`DELETE /api/bindings/scheme-groups`), and register a new scheme (`VS_FORM`) in a folder for
  the saved diagram, which is saved linked to it (`POST /api/bindings/schemes?name=`); each is written at once. Empty
  folders are shown there. User guides updated.
- 2026-12-06: PSCAD parameters: a plain-number parameter is stored as value and unit in two fields
  (`<param value="100.0" unit="MVA"/>`, not `100.0 [MVA]`); expressions and text stay whole in the value. The values,
  units and script texts in the Properties group "PSCAD parameters" are now editable (undo included); they are the
  imported record and change nothing else. Files saved before keep the unit inside the value. User guides and slddoc
  (XSLD_FORMAT §4.12) updated.

- 2026-12-06: TODO.md refreshed: a "PSCAD import" section with the known limits and open questions of the import; the
  other items were checked against the code and RELEASE.md and are still open.

- 2026-12-06: Load (330001) has the letter code QL in `letter_codes`, so Enumerate elements designates loads. Find has a
  **Select all (N)** button that selects every listed result (also past the 200 shown), to enumerate or edit one kind of
  item together. User guides updated.

- 2026-12-09: Text labels now line up with the grid. Dragging a label while Snap to grid is on puts its anchor on the
  nearest grid point (before, it moved in whole grid steps and an off-grid label stayed off the grid), and Properties →
  **Snap to grid** moves labels by their anchor too. Digital devices are unchanged. User guides and the button hint
  updated.

- 2026-12-09: Bus stubs: moving a feeder's BusWork could leave a short wire lying along the busbar between two ports of
  that same busbar, with an extra busbar port at its far end. Properties (nothing selected) has a **Remove bus stubs**
  button (`diagramOps.removeBusStubs`, one undo step) that deletes such wires and the ports they leave unused, and
  Repair diagram does the same (slddoc `removeBusStubs`, kept in step; a test added there). A wire whose both ends carry
  a device or another wire is kept. User guides and strings updated.

- 2026-12-09: Canvas: the end of a selected wire that taps a busbar has a hollow square handle; dragging it slides the
  connection point along the busbar (grid-snapped), the busbar port and every wire end on it following with orthogonal
  segments, so a feeder can be moved along the bus without leaving a stub. It never lands on another connection point;
  the junction dots on the point move with it (`diagramOps.connectorEndBusbar`, `moveConnectorEndpoint`). User guides
  and strings updated.

- 2026-12-09: Import log lists ids the file gave to several items, each editable (slddoc `Report.DuplicateIDs`).
- 2026-12-09: Import log window is 20% wider by default and can be resized by dragging its corner.
- 2026-12-11: mRID (UUID v7) on every equipment item, winding and wire; assigned on open, new on Save As.
- 2026-12-11: mRID is a primary key: saves never generate one, the lowest id keeps a duplicate, Cut and Paste moves it.
- 2026-12-11: Scheme "changed since export" compares a hash of what the export sent, so assigning mRIDs doesn't count.
- 2026-12-11: .xsld import lists mRIDs held by other stored diagrams and offers "Assign new mRIDs"; Cut command added.
- 2026-12-11: Cut pasted into another diagram checks stored diagrams for its mRIDs; save and batch import warn of shared ones.
- 2026-12-11: Set mRID… on a device or wire, recorded as mridChange in the save history; batch import flags shared mRIDs.
- 2026-12-11: Check names: unique per bay, diagram and lines; Cyrillic lookalikes; convert mixed names.
- 2026-12-11: Reorder windings in end order (highest voltage first); drawing slot keeps the picture; PSCAD by ratedU.
- 2026-12-11: mridChange winding is the 1-based end number.
- 2026-12-11: Connections panel: tree, move/merge/split/rename with Designate names; busbar systems apart; name check.
- 2026-12-11: UI says Connection (not unit/bay) for functional units; Check names lists names not matching their connection.
- 2026-12-11: Enumerate lists connections it cannot tell (several ends) as Needs a decision, marked on the canvas.
- 2026-12-11: Hand-made connection assignments and connections are pinned; Enumerate and Renumber keep them.
- 2026-12-11: A VT is a connection end only alone in its part; designations.end_classes sets the end classes.
- 2026-12-11: Import takes the first voltage_colors preset of a shared color; the import log lists the others to pick.
- 2026-12-17: DMS package warnings list the items (no mRID, repeated mRID, no connection) as clickable links.
- 2026-12-17: DMS package check: grounds and other drawing helpers are never reported as in no connection.
- 2026-12-17: Hierarchy differences list scrolls, closes with a button and its rows highlight the element.
- 2026-12-19: xsde2svg 1.4.34 draws the fault passage indicator (320003) like the editor does.
- 2026-12-19: FPI data-stroke-style has no trailing "/" (slddoc, xsde2svg 1.4.35).
- 2026-12-20: xsde2svg 1.4.36: Powerflow direction (320001) has data-text, like the editor.
- 2026-12-20: xsde2svg 1.4.36: the fault direction element is drawn as Powerflow direction (320001).
- 2026-12-20: Properties: a copy icon after "ID:" copies the item's id.
- 2026-12-20: Short-circuiter (398): closed state has a contact bar and a small gap (xsde2svg 1.4.37 too).
