# SLD Editor — User Guide

SLD Editor is a browser-based editor for single-line diagrams of power networks. A diagram is saved as an `.xsld`
file (the source of truth) together with an `.svg` rendering in the xsde2svg format that SCADA viewers use.

This guide describes how to work with the editor. For installing and running it, see `README.md`.

New to the editor? Start with [How to: draw a diagram step by step](#how-to). Working with RSDU schemes? See
[How to: work with RSDU](#rsdu-howto).

## The window {#window}

- **Left rail**: buttons for the **File**, **Elements**, **Objects** (only when [bindings](#configuration-bindings)
  are on) and **Settings** panels (they share the left side; one is open at a time), the **Properties** toggle, the
  [Bindings overview](#bindings-overview) toggle, and **Help** (this guide) and **About**
  at the bottom.
- **Canvas**: the diagram itself, with zoom buttons in the bottom-right corner.
- **Properties** panel: docked on the right. It can stay open together with the Elements panel.
- **Bindings overview**: docked under the canvas; it can stay open together with the panels on both sides.

The browser tab shows the open diagram's name, with `*` when it has unsaved changes. The editor guards them against
being lost: see [Unsaved changes](#unsaved).

### The user guide {#user-guide}

**Help** opens this guide in a window you can keep beside the canvas; the **?** button of a dialog or panel opens it
at that topic. The field above the contents filters the headings. A picture is shown as a numbered figure; click it
to see it full size in a new tab.

The printer button (top right) prints the guide: choose **Save as PDF** as the printer to get a PDF file. The
printout starts with a table of contents, and its links work inside the PDF.

## How to: draw a diagram step by step {#how-to}

This walk-through builds a simple outgoing connection: a busbar, a disconnector and a breaker below it, a ground switch between
them, and a cable line leaving it. Each step links to the section that describes it in full.

### Step 1. Create the diagram {#how-to-create}

1. Click **File** on the left rail.
2. In the folder browser, go to the folder where the diagram should be stored.
3. Click **New**, enter a name, the page **Width** and **Height**, and the **default voltage** (for example 10 kV),
   then confirm.

An empty page opens, and the Properties panel on the right shows the diagram itself. See
[Creating and opening](#create-open).

### Step 2. Check the grid {#how-to-grid}

1. Click **Settings** on the left rail.
2. Keep **Snap to grid** and **Show grid** on: devices and wires then line up and connect exactly.
3. Turn on **Show nodes** to see every connection point as a small cross (green: connected, red: free).

See [Settings](#settings).

### Step 3. Draw the busbar {#how-to-busbar}

1. Click **Elements** on the left rail and expand the **Busbars** group.
2. Click **Busbar section** to arm it.
3. Press on the canvas where the busbar starts, drag to where it ends and release.
4. In Properties, enter its **Name** and check its **Voltage class**.

See [Placing elements](#placing).

### Step 4. Place the devices {#how-to-devices}

1. Expand **Switching devices**, click **Disconnector**, then click the canvas below the busbar.
2. Arm **Breaker** the same way and click below the disconnector. Placing is single-shot: arm the element again for
   each copy.
3. To turn a device, select it and press **R** (90° clockwise; **Shift+R** counter-clockwise) or **M** (mirror), or
   change **Orientation** (or **Mirror**) in Properties; its terminals and the wires on them turn with it. With
   several items selected, each device turns about its own anchor; items without an orientation stay as they are.
   **R** turns a selected label too, about its anchor (**Rotation** in Properties takes any angle; **M** leaves it).
4. To move a device, hold **Ctrl** (**Cmd** on a Mac) and drag it. A plain drag pans the canvas.

Tip: a device whose terminal is dropped exactly onto the busbar is connected to it without a wire. See
[Moving, copying and deleting](#moving) and [Wiring](#wiring).

### Step 5. Connect with wires {#how-to-wiring}

1. Expand **Wires** and click **Buswork** to arm it.
2. Hold **Ctrl**/**Cmd** and click the busbar above the disconnector to start the wire there (or click a device's
   terminal cross to start from it).
3. Click to add bends if needed; the wire stays horizontal/vertical.
4. Click the disconnector's upper terminal to finish. The wire tool is disarmed after each wire.
5. Arm **Buswork** again and connect the disconnector's lower terminal to the breaker's upper one.

**Esc** cancels a wire in progress. See [Wiring](#wiring).

### Step 6. Add a ground switch on a tap {#how-to-tap}

1. Expand **Grounding**, arm **Ground switch** and place it beside the wire between the disconnector and the breaker.
2. Arm **Buswork**, click the ground switch's terminal, and finish by clicking the middle of that wire. The wire is
   split there and a real junction is created.

See [Wiring](#wiring) and [Editing a wire](#editing-wire).

### Step 7. Draw the outgoing line {#how-to-line}

1. In **Wires**, arm **Cable line** (or **Overhead line**).
2. Click the breaker's lower terminal, add bends, and double-click to end the line in mid-air (or click another
   device's terminal).
3. The line gets an automatic name (`Cable line-12`); select it to rename it in Properties.

### Step 8. Name the devices and add labels {#how-to-names}

1. Select a device and type its **Name** in Properties.
2. Click the caption icon next to the name to add a text label with that name beside the device.
3. Free text (titles, notes) comes from the **Text** element.

See [Properties](#properties).

### Step 9. Check the connections {#how-to-check}

1. With **Show nodes** on, look for red crosses: each one is a terminal or wire end that is not connected.
2. Select a device: the **Connections** section in Properties lists each of its ports and what is attached there.
3. Fix a gap by drawing a wire to it, or right-click → **Topology** → **Connect to…** where the drawing already
   touches.

See [Wiring](#wiring).

### Step 10. Repeat connections quickly {#how-to-repeat}

- Select the finished connection (hold **Ctrl**/**Cmd** and drag a frame around it), then press **Ctrl+C** / **Ctrl+V**, or
  **Alt**-drag it to place a copy with its wires.
- To reuse the connection in other diagrams, right-click → **Save as custom element…**; it appears in the Elements panel's
  **Custom elements** group.

See [Selecting](#selecting) and [Custom elements](#custom-elements).

### Step 11. Save and export {#how-to-save}

1. Click empty canvas so nothing is selected; Properties shows the diagram.
2. Click **Save**: the `.xsld` and its `.svg` are written to the server folder.
3. Under **Export**, pick **SVG** or **XSLD** and press **Download** to get the files on your computer.

Optionally, organise items into [layers](#layers) before saving. See [Saving and exporting](#save-export).

## Diagrams and files {#files}

### Creating and opening {#create-open}

- **File → New** asks for a name, the page width and height, and a default voltage. The diagram is created in the
  folder the File panel currently shows; a name may contain `/` to create it in a subfolder.
- **File → Open** is a folder browser: click a folder to enter it, `..` to go up, a diagram to open it.
- Every item that is equipment has an **mRID**, its identity, like a primary key: a UUID version 7 given when the item
  is created (placed, drawn, pasted, duplicated, inserted as a custom element, or split off a wire) and never changed
  afterwards by the editor. It covers each device with terminals, each transformer winding and each buswork, overhead
  line, cable line or link-to-object wire; labels, digital devices and bar instruments have none. The same equipment
  on two diagrams is recognised by the same mRID. So a new mRID always means a new item: a **copy** or **Duplicate**
  gets one, a **Cut** and **Paste** is a move and keeps it (when no item of the target diagram has it, and no other stored
  diagram still holds it: if the diagram you cut from was not saved, the editor asks you to save it first or to paste
  with new mRIDs), the new piece
  of a cut wire gets one, and changing an item's type keeps it.
- A diagram saved before this had none: opening it assigns them and writes the file at once (one history entry,
  "mRIDs assigned"), without an unsaved-changes prompt. A plain **Save** never makes an mRID the editor would not know;
  if an item still lacks one, two share one, or another stored diagram holds the same mRID, the save message says so. If a file gave one mRID to several items,
  the one with the lowest id (the original) keeps it, the others get new ones, and the import log lists them. An mRID
  already there (from a CIM import, a UUID or not) is never replaced.
- **Setting an mRID on purpose.** Properties → **Set mRID…** (under the mRID of a selected device or wire, and under
  each winding of a transformer) replaces the
  mRID with one you type, for example for equipment of another party whose owner gave you its mRID. The dialog warns
  that the DMS sees the change on its next import and must be told whether it is the same equipment. An empty mRID,
  or one another item of this diagram has, is refused; one other stored diagrams have (it may be the same shared
  equipment) or one that is not a UUID (rdss-dms accepts only UUIDs and will ignore it) is allowed after a second
  click, with the warning shown. It is one step of undo, and the next **Save** records it in the diagram's history
  (`<mridChange item from to>` in the `.xsld`), so the DMS can tell a deliberate change from a new item. Nothing else,
  no bulk or automatic action, ever changes an mRID.
- **Save As** saves a copy: every item gets a new mRID, so the DMS will see new equipment (the panel says so); to
  rename or move the same diagram use **Rename or move** in the file list, which keeps them. A file copied outside the
  editor (in the file manager) keeps the original's mRIDs; when you import an `.xsld` whose mRIDs equipment of another
  stored diagram already has, the import log lists them with those diagrams' names and offers **Assign new mRIDs**
  (after a warning, and only if you choose it). A multi-file import lists these conflicts per file in its result
  list, without the button: to assign new mRIDs, import that file on its own.
- When an opened diagram has no default voltage, the editor asks for one. It is used for newly placed elements and
  wires.
- Other systems draw the same voltage level in slightly different colors. When a diagram's voltage class color is
  close to one of the server's standard voltage colors (within the RGB distance set by `voltage_color_tolerance`, 60
  in the bundled configuration), the same dialog lists it under **Match colors to presets**, for example `#d01025` → `#d02020` 220 kV.
  Ticked classes take the standard color, and its name when they have no name of their own (only a color code).
  If the diagram already has a class with that name, the two are merged (the row says "merge"): everything in the
  color-code class moves to the named one and the duplicate is removed. A name you typed yourself is kept, and only
  the color changes. Everything drawn in the class is recolored. Each color is matched to its nearest standard color only. **Properties
  → Voltage classes → Match preset colors…** opens the list again later.

### Folders {#folders}

- **File → New folder** creates an empty folder in the folder the File panel shows. A name may contain `/` to
  create nested folders at once.
- Hover a folder or diagram in the folder browser to show its **Rename or move** (pencil) and **Delete** (bin)
  buttons, and, after a moment, its full name when it is too long for the panel.
- **Rename or move** asks for the new path from the top folder, filled in with the current one. Change the last
  part to rename it, or the folder part to move it (for example `region1/sub-5` → `archive/sub-5`). Missing folders
  are created. A folder moves with everything in it, and it can't be moved into itself. When the open diagram is
  renamed or moved, directly or with its folder, it stays open under the new name, page address included, and its
  unsaved edits are kept.
- **Delete** asks first and can't be undone. It removes a diagram's `.xsld` and `.svg`. Only an empty folder can be
  deleted. Deleting the open diagram closes it, leaving the editor empty (any unsaved changes are lost, as the dialog
  warns), so even the last diagram of a folder can be deleted, and then the folder itself. A diagram, or a folder with
  anything in it, that another tab has open can't be deleted: the dialog lists those tabs, and Delete stays off until
  they close it (a tab counts as open until about two and a half minutes after its last contact).
- Both dialogs list the other tabs (by IP address) that have the diagram, or anything in the folder, open. Those
  tabs are not told about the change: saving there writes the diagram back under its old name.

### Importing {#import}

- A PSCAD case (`.pscx`) is drawn where PSCAD has it: buses, transformers, sources, loads, capacitors and lines
  (as overhead lines), with their electrical parameters and the complete [PSCAD parameters](#source-parameters).
  One PSCAD grid step (18 units) becomes one grid step of the editor.
  Transformers are drawn at half size, so they fit between their PSCAD connection points. The import log lists the assumptions made, open
  ends and what was skipped, and **Download completeness report** saves, per item, which PSCAD parameter went into
  which field and which are only kept as written.
- Drop `.xsld`, `.svg`, `.xsde`, `.pscx` or CIM (`.zip`, `.xml`) files anywhere on the window, or use **File → Load from file…**.
  While a file is uploaded and converted (a big CIM model takes a few seconds), the canvas shows **Importing
  <name>…** and the File panel waits.
- A Modus `.xsde` diagram is converted with xsde2svg first, then imported like its `.svg`. A single-page `.xsde`
  opens in the editor; each page of a multi-page one is saved into the current folder as `<name>`, `<name>_1`,
  `<name>_2`…, like several files at once, and the first page saved opens in the editor. The summary says the file
  holds several diagrams and which one is open; open the others from the File panel.
- One file opens in the editor as an unsaved diagram; a CIM model is saved straight away as well. If a diagram of
  that name already exists in the current folder, the editor asks before loading it (saving, or for a CIM model the
  import itself, overwrites it).
- Several files at once are saved straight into the current folder; existing names are skipped, and the summary
  dialog can overwrite them.
- An `.svg` import (an xsde2svg drawing) shows an **import log**: what was recognised, the voltage classes found and
  what was skipped. A voltage class whose color several `voltage_colors` entries share (10, 17, 11 and 10.5 kV are all
  drawn in one color) gets the first of them; its row in the log is a list to pick another class of that color from. **File → Show import log** reopens it. When the file gives one id to several items (a Powerflow
  arrow and its reading, say), the log has a **Duplicate ids** table: the id in the file, each item's type and name,
  and the id it has now. The first item keeps its id and the others were renumbered automatically; to choose your own,
  type a free whole number in the last column and leave the field (**Ctrl+Z** undoes it). Labels linked to the item
  follow its new id.
- An `.xsde` import's log also lists the **converter messages**: errors, warnings and notes from xsde2svg (an object
  type it can't draw, a custom element that wasn't found…). For several pages or files, the summary shows how many
  messages each page has; click the count to see them. A file that can't be converted at all (e.g. damaged XML) is
  reported with the reason. The converter's colors and settings come from `xsde2svg.yml` and `workplace.xml`; see
  [Configuration](#configuration-xsde). A file whose header says UTF-8 but whose text is really Windows-1251 (as some Modus
  exports are) is read as Windows-1251, with a warning in the converter messages.
- Element types that draw like another one are imported as that one: Railway connection (71) and arc-extinguishing
  contact (320006) become a **Disconnector** (162), an automation device (103) a **Display panel** (102), an image
  file (12) a **Backdrop** (11). An arc-extinguishing contact keeps its longer leads (**Leads**), so its wires stay
  connected. Diagrams saved earlier keep their elements as they are.
- Texts keep their turn: a Modus text's tilt angle (counter-clockwise) and its orientation (vertical down, reversed,
  vertical up) together turn the label as xsde2svg draws it, about the label's own anchor.
- xsde2svg draws each device at its own size step (each step √2 larger, from −2 to 5). Since xsde2svg 1.4.28 the
  `.svg` names a device's step and mirroring (`data-scale`, `data-mirror`), and the import takes them from there. For
  an `.svg` of an older xsde2svg, the import recovers the step from where the device's connection points lie, so the
  symbol fills the gap between its wires. Devices whose leads also stretch per instance (breakers, disconnectors and
  similar) get their size from their drawn body and their **Leads** from their two connection points. A power
  transformer gets its size from its circles, its mirroring and the side each winding is led from (**Terminal
  orientation**) from the drawing, and its regulated winding from the regulation arrow.
- A device lead that ends a unit or two beside a wire (a T-tap, such as a ground switch on a feeder) is connected to
  that wire on import, splitting it there.
- A wire that ends on the middle of another wire (a T-junction in buswork), alone or together with a device's lead,
  is connected to it the same way; an overhead line is not split for it.
- A junction point (the dot) marks that everything crossing there is connected: every wire running through it,
  overhead lines included, is split at the dot and joined to it and to a busbar under it. Wires crossing without a
  dot stay separate.
- Diagrams imported before these two rules were added get them with **Repair diagram** (see
  [Repairing a diagram](#repair)).

### PSCAD import {#pscad-import}

A PSCAD case (`.pscx`) is loaded like any other file. It is drawn where PSCAD has it: at scale 1, one PSCAD grid cell
becomes one grid step of the editor. Nothing is written back to PSCAD.

**From a zip.** A `.zip` holding a `.pscx` is imported as PSCAD (any CIM files in it are left out). With several
cases, you first pick one from a list. The diagram is named after the case file, not the zip. Workspaces, libraries,
output and data files, and zips inside the zip, are not read; the import log lists them.

**The questions.** Loading first shows what needs your decision. Only the questions that apply appear, each with a
default already chosen, so **Import** without changes always works; **Cancel** imports nothing.

- **Unknown component types**: skip them (default) or choose an equipment symbol, which is placed unconnected.
  **Remember** adds the choice to `pscx.import` in the configuration.
- **Sources**: generator (default) or network infeed, for all at once or one by one.
- **Voltage classes**: those found; for a bus without a voltage, enter one or leave it empty. Classes that no standard
  voltage names are offered to be added after the import.
- **Name and connection conflicts**: see the rules below.
- **Open ends**: listed. With **Show them after the import**, the import log lists them and clicking one selects it.
- **Modules** holding equipment are drawn flattened, each in a block of its own to the right.
- **Scale**: 1, 2 or 3 grid steps per PSCAD grid cell, with the page size of each. At 2 and 3 only the layout spreads
  out: symbols keep their size, except transformers, which grow with the spacing.
- **Not drawn**: what is left out, and whether sticky notes become labels.

**What is imported**

- Buses (busbar sections), two-winding transformers, three-phase sources, fixed loads, capacitors and lines (as
  overhead lines), with their names and connections. Sticky notes become labels.
- Transformers are drawn at half size at scale 1, so they fit between their PSCAD connection points.
- Their electrical parameters, shown in **Electrical parameters**, and the case frequency (diagram properties).
- Every PSCAD parameter as written, in [PSCAD parameters](#source-parameters): on its item, and the case settings and
  everything without an item on the diagram.

**What is not imported**

- Control blocks, meters, signal wires and annotations are not drawn. A meter in series just passes the connection on;
  its parameters, like those of grounds and tap constants, are kept on the equipment it belongs to. Signal wires carry
  no parameters.
- A constant that stands beside a transformer without touching its tap input is **not applied**, as PSCAD ignores it
  too. It is listed with the open ends.
- Component types the editor doesn't know (breakers or three-winding transformers, for example), unless you choose a
  symbol for them.

**How values are converted.** Per-unit values are converted with the base PSCAD gives next to them, per-metre values
are multiplied by the line length, per-phase load values are tripled, and capacitances become susceptances at the case
frequency. Nothing is rounded. A value that isn't a plain number is kept as written, its field left empty and logged.
**Download completeness report** in the import log lists, per item, which parameter went into which field. The exact
formulas are in `docs/PSCX_FORMAT.md`, section 6.

**Rules to know**

- **Sign of P and Q**: positive means drawn from the network, as in CIM. A generator that produces power therefore
  shows a **negative P**.
- **Source values apply**: a source is specified either *at the terminal* (voltage, angle, P and Q are what the source
  holds at its connection point) or *behind its impedance* (voltage and angle of the ideal source behind R and X).
  The two are not interchangeable.
- **Name and connection conflicts**: a line whose name gives other buses than it is drawn between is connected **as
  drawn**, because that is what PSCAD simulates. If you choose to follow the name instead, the moved end is logged and
  recorded in the line's PSCAD parameters.

**Known limits**

- Voltage Source Model 2: only the **Resistive** impedance type is confirmed; for the other types the impedance is left
  empty.
- Voltage Source Model 1: with impedance entered as lumped R and L the type's meaning is unknown, so the impedance is
  left empty. With polar entry the given magnitude and angle are used.
- A star–delta transformer's clock number is left empty.
- Line data entered as Y and Z data files is not converted.
- The CIM export does not yet carry the source, load-model, tap-ratio or frequency values.

The import log lists every assumption it relied on.

### CIM files: profiles and names {#cim-files}

A CIM model in the European CGMES form (Common Grid Model Exchange Standard, versions 2.4.15 and 3.0) is not one
file but a set of RDF/XML documents (IEC 61970-552), one per **profile**, usually packed in a `.zip`. Each profile
describes one side of the same network; the documents refer to each other's objects by id (`rdf:ID` /
`rdf:about="#…"`, the object's `mRID`). Each document starts with a header (`md:FullModel`) giving its own id,
creation and scenario time, the profile(s) it holds (`md:Model.profile`, for example
`http://iec.ch/TC57/ns/CIM/CoreEquipment-EU/3.0`) and the documents it depends on (`md:Model.DependentOn`); an SSH
file, for example, depends on the EQ file of the same network.

**File names.** The usual convention is `<date>T<time>Z_<process>_<area>_<profile>_<version>.xml`:

- `<date>T<time>Z`: the scenario time in UTC, e.g. `20201202T1843Z`.
- `<process>`: the business process: `1D` day-ahead, `2D` two days ahead, `ID` intraday, `YR` year-ahead…
- `<area>`: who modelled it (a TSO such as `BE` or `NL`, a region, a model name) or `ASSEMBLED` for a merged model.
- `<profile>`: the profile code below. `_BD` marks the common **boundary** set shared by all parties.
- `<version>`: the file's version, e.g. `001`.

So `20201202T1843Z_1D_Svedala Area_EQ_001.xml` is the equipment of the Svedala test model for the day-ahead process
of 2 December 2020, 18:43 UTC. Names are a convention only: what a document holds is in its header, and the editor
looks at the content, never at the name.

| Code | Profile | Holds | Import | Export |
|---|---|---|---|---|
| EQ | Equipment (CGMES 3.0: Core Equipment) | The equipment and how it is connected: substations, voltage levels, base voltages, busbars, switches with their normal position, transformers and their ends, lines, loads, generators, terminals and connectivity nodes, ratings and impedances | Read: the network | Written (`<name>_EQ.xml`) |
| OP, SC | Operation, Short Circuit (CGMES 3.0) | Parts of EQ split off in 3.0: measurements and limits; short-circuit data. Often in the same file as EQ (its header then lists several profiles) | Merged, not used | Not written |
| EQ_BD | Boundary equipment (EQBD in 3.0) | The border points between areas: boundary connectivity nodes, their base voltages and lines to neighbours | Read with EQ when in the zip | Not written |
| TP | Topology | Topological nodes (buses): which connectivity nodes are joined by closed switches; in a bus-branch model, the only nodes there are | Read: a bus-branch model's topological nodes stand in for connectivity nodes | Not written |
| TP_BD | Boundary topology (2.4.15) | Topological nodes of the boundary | As TP | Not written |
| SSH | Steady State Hypothesis | The operating point to compute: switch states now (`open`), load P and Q, generator set points, tap positions, regulation | Merged, not used (a switch's position comes from EQ's `normalOpen`) | Not written |
| SV | State Variables | Results of a power flow: bus voltages and angles, flows, tap steps, which equipment is in service | Merged, not used | Not written |
| DL | Diagram Layout (IEC 61970-453) | Drawings: diagrams, where each object is drawn (points, rotation), texts, visibility layers | Read: each diagram becomes a page; without a DL the layout is generated | Written (`<name>_DL.xml`) |
| GL | Geographical Location | Coordinates of equipment on a map (locations, position points, coordinate system) | Merged, not used | Not written |
| DY | Dynamics | Models for dynamic simulation (machines, exciters, governors) | Merged, not used | Not written |

All `.xml` and `.rdf` files of a zip are read and merged, whatever their names; what the editor does not use simply
has no effect. An EQ document alone is enough for a drawing (see [CIM import](#cim-import)).

**`<NN>_<substation>_metadata.json`.** This file is not part of CIM. PowSyBl's single-line-diagram renderer writes it
next to each SVG it draws, for example `tools/cim-tools render <model> out/` writes `out/00_<substation>.svg` and
`out/00_<substation>_metadata.json` (see `docs/CIM_INTEROP.md`). It is a JSON object that ties the SVG to the
network, so an application showing the SVG can make it interactive (highlight, open, switch the right equipment):

- `metadataVersion`: the format version (for example `1.1`).
- `components`: the symbol types used (`BUSBAR_SECTION`, `BREAKER`, `DISCONNECTOR`, `TWO_WINDINGS_TRANSFORMER`…),
  with their size and CSS class.
- `nodes`: every drawn symbol: its SVG element `id`, its voltage level (`vid`), its `componentType`, its
  `equipmentId` in the network (the CIM mRID), whether a switch is `open`, and its labels.
- `wires`: every drawn wire: its SVG `id` and the two node ids it joins.
- `lines`, `feederInfos`, `busInfos`: line ends leaving the substation, the arrows and values drawn on feeders, the
  bus legends.
- `layoutParams`, `svgParams`: the settings PowSyBl drew with (cell sizes, spacing, padding; label and unit options).
- `networkId`, `networkName`, `networkDate`: the network it was drawn from.

The editor neither reads nor writes these files; import the CIM zip itself.

### CIM import {#cim-import}

A CIM model, as a `.zip` of CGMES profile files or one RDF/XML `.xml` file (the equipment from EQ, a bus-branch
model's buses from TP, the drawings from DL; the other profiles are read but not used, see
[CIM files](#cim-files)),
is imported like an `.xsde`: each diagram of its Diagram Layout (DL) becomes a diagram. A single one is saved into the current folder as
`<name>` and opens; several
are saved into a folder of the current folder named after the file, each diagram named after its DL diagram (for a
model laid out automatically, its substation), as in `<name>/AGGAN CT11`; a name already there is skipped. Both CGMES 3.0 and 2.4.15 are read, node-breaker and
bus-branch models alike (a bus-branch model's topological nodes stand in for connectivity nodes), and a file this
editor exported comes back as it was drawn. In a zip, every `.xml`/`.rdf` file is read, in any folder; hidden files
(a name starting with a dot) and the `__MACOSX` folder that macOS **Compress** adds are skipped.

When the model has a diagram layout, made by another tool or exported by this editor, the import asks how to draw it
(**Diagram layout of the model**). The window says who exported the file, as its layout document's header states it: the
authority (`urn:sld-editor` for this editor), the description and when it was created.

- **Use model layout**: each of its diagrams becomes a page, drawn where that tool placed everything; a file this
  editor exported comes back exactly as it was drawn. Other tools' layouts are often network overviews: one diagram for all substations, devices close together, no texts. A diagram that
  writes no texts at all gets the equipment's names from EQ: beside an upright device, over a lying one (stepping
  further away where names would overlap each other or a busbar), over a busbar's end and beside a line.
- **Lay out automatically**: the layout is set aside and each substation gets a page of its own, laid out as for a
  model without a layout (below), names included.

A model without a layout is imported without asking.

- Each device becomes the symbol of its CIM class at the point the layout gives it, rotated in steps of 90°, with its
  name, voltage class (one per base voltage, named like "110 kV" and coloured like the standard voltage of the same
  value, see [Voltage classes of a CIM import](#cim-voltage-colors); a voltage level whose base voltage is missing,
  often kept in a file not sent along, takes the voltage its name states, as in "ОРУ-110 кВ" or "6,3 kV"; a base
  voltage that is still missing takes the most common rated voltage of the transformer windings on it, else the
  median measured voltage (SV file) of its nodes, rounded to a class already found within 15% or to the nearest
  standard voltage, each noted in the import log; a nominal
  voltage above 2000 kV, which no grid has, is taken as it is with a warning in the import log, since CIM's
  `nominalVoltage` is in kV and such a file has likely written volts), the
  switch position (`normalOpen`) and its [electrical parameters](#electrical-parameters). A class with a choice keeps
  it as its **CIM class** (an asynchronous machine becomes a motor with CIM class AsynchronousMachine). Loads,
  network infeeds and SVCs use the Load, Network infeed and Static var compensator symbols.
- AC line segments become overhead lines along their layout points (cable lines when the layout says so), with their
  parameters. Labels (or, where a layout writes none, the names) and visibility layers come along. A consumer or source this editor exported as a link to object
  comes back as one.
- Each device, line, terminal, transformer winding and connectivity node keeps its CIM identity (its mRID), saved in
  the diagram file, so exporting it again writes the same identities (see [CIM export](#cim-export)). Properties
  shows a selected device's or line's **mRID** (read-only, with a copy icon next to its label), and [Find](#find) finds an item
  by its mRID or one of its terminals'. The **ID** line at the
  bottom of Properties has a copy icon too; it copies the number alone.
- What is connected comes from the model, never from the drawing: two items join only when they are on the same
  node, however the layout places them, and a CIM import is not run through **Repair diagram** (which joins what
  touches; better not used on one). Wire jumps and junction points follow the rules of drawing by hand
  ([Wiring](#wiring)): a buswork wire crossing a busbar, another buswork wire or a line of a different voltage class
  gets one **wire jump** (one per crossing), and every busbar–buswork connection a junction point. A crossing of
  the same voltage class stays a plain crossing, though the two are not connected. The import log counts the jumps
  and any crossing too cramped for one.
- Wires the layout draws for a connectivity node are kept. Whatever of a node they leave unconnected gets an
  orthogonal wire to the rest of it, to its busbar when it has one; the import log counts these. A device whose
  terminal lies over or under the busbar drops straight onto it, as drawn by hand, not across to a neighbour's
  terminal.
- Layouts made by other tools often draw less than this editor exports, and they are completed:
  - A busbar drawn only as its connectivity node (a line for the node, none for the BusbarSection) becomes that
    busbar; a node drawn as a short bar shorter than two grid steps only marks a junction and is not drawn.
  - A terminal drawn as a polyline from its device to its node becomes a wire from the symbol's terminal, unless it
    runs over another device or a terminal of another node; then the connection is routed instead.
  - Each device is turned so its terminals are where the layout draws them, a quarter or half turn when the symbol
    lies on the other axis (a transformer drawn upright); a device with no terminals drawn is turned so they face
    what they connect to. No wire runs through a device to reach its far terminal. A one-terminal device (a load, a
    network infeed, a generator) drawn with its symbol over its own wire is turned to point away from it.
  - A line the layout doesn't draw runs from its device to the marker of the substation at its other end (a
    Substation object), across to it when the way ahead is taken, or out as a short stub; it carries its name. The
    import log counts these line ends. A busbar or device the layout doesn't place on a diagram is not drawn there.
- A layout in other units is scaled so neighbouring devices are about six grid steps apart, snapped to the grid, and
  turned the right way up when its y axis points up.
- Which symbol each CIM class is drawn with comes from the server's configuration (`cim.import`, see
  [sld-editor.yaml](#configuration-editor)). Equipment of a class with no symbol there (a DC line, for example) is
  drawn where the layout places it as a red box with its CIM class written in it, connected to nothing, so it can be
  replaced by hand; it is listed under **Skipped** in the import log, with a warning. An automatic layout leaves it
  out.
- A model with equipment but no diagram layout (an EQ profile alone) is laid out automatically, on the model of
  PowSyBl's single-line layout: a diagram per substation (and one for equipment outside any), each voltage level a
  band with the highest voltage on top, its name (the voltage level's name, else its voltage) left of its busbars.
  - Bands go in rows, side by side, their busbars level, with the transformers on a row between: what a transformer
    steps down to goes on the row under the band of its highest winding, so a three-winding transformer's two lower
    voltages share a row. Its middle voltage moves up beside the highest when that makes the rows more even (HV and
    MV over the LV, as hand-drawn diagrams often have them). A bay leading to a transformer goes towards its row: down
    from the row above it, up from the row below. A voltage level no transformer reaches goes on the lowest row, and
    empty rows take no room.
  - A transformer reaching the page at one node only (an auxiliary transformer at the end of a cable) ends its bay
    like a load instead of standing on the transformer row.
  - Busbars that share a bay are parallel: full-width rows one under another. Busbars sharing none sit side by side.
  - Each bay (the devices between the busbars and what it feeds) takes columns of its own. Every device on a busbar
    has a column and drops straight onto its row, with a junction point there, crossing the busbars before it; each
    other device stands over the devices below it, and what the bay feeds (a line, a transformer, a load or
    generator) lies beyond them, a line to another substation as a short stub with its name.
  - The spacing follows hand-drawn diagrams: bays 9 grid steps apart on a busbar up to 20 kV and 12 above it, the
    columns of one bay (its legs to parallel busbars) 6 apart, devices 6 steps apart down a bay (4 between their
    terminals), a bay's first device terminal 2 steps from the busbar, and the busbar 2 steps past its outermost bays. Each device's name is right of it, on its own row; a name
    too long for the gap to the next bay takes a height of its own, by column. A connection the import adds between
    pieces of one node bends the way that runs over no device.
  - A bay is one straight run from the busbar to what it feeds, its breakers and disconnectors on it. Earthing is
    drawn off to the side: an earthing switch (or a disconnector followed by one, or a ground) on a node of the run is
    turned sideways, 2 steps right of the run at that node, with its name over it; a second one on the same node goes
    to the left. The bay gets the room its earthing needs. An earthing switch straight on a busbar keeps its own
    column.
  - Bus couplers (bays feeding nothing), bays leading to a transformer of a higher voltage and, on the top band, bays
    leading to a line go above the busbars; the others below. Transformers sit on a row between the bands of their
    windings, connected through free corridors, as are connections closing a ring. A lead never runs through another
    band nor along any wire or device: where its straight way is blocked (a three-winding transformer's lead to the
    band beyond the next one) it goes around, crossing a wire straight across only where there is no other way.
    A lead into a transformer never crosses the transformer itself: it reaches a winding from outside, going around
    the transformer when it comes from the other side, and it never crosses nor runs along a wire of its own node.
    When no such way exists, the lead is drawn anyway and the import log warns about it, naming the transformer.
  - Then the layout is tidied without changing its order: each busbar group with its bays moves only as a whole.
    The groups of one voltage class stay together, side by side on one row; each goes under the transformer it is
    fed from (a generator directly under its step-up transformer), and the row rises beside the band above where
    nothing is in the way. Transformers go under the bays feeding them, or over what they feed, so their leads come
    out straight; where a lead must turn, it makes a single jog in a corridor of its own, so that leads never cross. A move is
    kept only when it lowers the number of crossings (of leads with each other, or with another voltage class), then
    the bends of the transformer leads (a bend under a transformer counting more) and their length. Groups and
    transformers never overlap, nor do their names (a voltage level's name moves right of its busbars when only it is
    in the way), and everything stays on the page.
  - A voltage level without a busbar hangs its bays from a wire at its busiest node. The import log says the layout
    was generated.
- Not restored: a value the export wrote as 0 because it was unset comes back as a real 0; decorative shapes and
  digital devices were never exported; equipment the layout places on another diagram is not drawn on this one.

### Transformer winding voltages {#cim-winding-voltages}

A transformer whose windings all have the same voltage can't be right: the model most likely gives one base
voltage to every end, and then everything beyond the transformer is drawn in the wrong voltage band. So before
anything is laid out, the **Transformer winding voltages** dialog lists each such transformer with a field per
winding. The field starts at the winding's rated voltage (`ratedU`), else the model's voltage, both shown beside it.

- **Apply**: each changed winding takes its voltage, and so does everything connected to it up to the next
  transformer: its busbars, devices and lines. They get a voltage class of that voltage (named "<kV> kV") and their
  own voltage band in the automatic layout. A winding joined back to another winding of its own transformer, with no
  transformer between, is the only thing that changes; the import log says so.
- **Keep as in the model** (also Esc): the model's voltages are kept.

It is asked for a model with its own diagram layout too (the voltage classes are just as wrong), and for each
file of a multi-file import.

### Voltage classes of a CIM import {#cim-voltage-colors}

A CIM voltage class takes the name and color of the standard voltage (`voltage_colors`) of the same value, so
"110 kV", "110kV" and "110.0 kV" all match "110 kV". When a model uses voltages that none of them names (400 kV
when the configuration stops at 330 kV, say), the **New voltage classes** dialog lists them before anything is
opened or saved:

- **Pages**: how many of the model's diagrams use the class.
- **Nearest**: the standard voltage nearest to it, by ratio (400 kV → 330 kV, 17 kV → 10 kV, 135 kV → 110 kV). The
  class is given its color; with no standard voltage to compare, it is grey.
- **Color**: change the suggested color.
- **Add** (ticked): adds the class with its color to `voltage_colors` in the server's configuration file, so the
  next import matches it and it is offered for new classes, at once and without a restart. The file keeps its
  comments; the entry is written after the last one of the list. A server whose configuration file can't be
  written shows why and keeps the dialog open: untick **Add** to go on without it.

**Apply** gives every imported diagram these colors and adds the ticked classes. **Keep suggested** (or Esc)
imports with the suggested colors and adds nothing.

### Saving and exporting {#save-export}

With nothing selected, the Properties panel shows the diagram itself:

- **Save** writes the `.xsld` and its `.svg`. **Save As** saves a copy under a new name in the same folder.
- **Export**: pick a format and press **Download** to save the diagram to your computer: **XSLD** (the diagram file),
  **SVG** (the picture), **CIM, CGMES 3.0** for other power system tools (see [CIM export](#cim-export)), or
  **Package for DMS** (see [Package for DMS](#dms-package)). The
  format you picked last is remembered in this browser. An SVG for rdss-dms should have every switching device in
  its normal position, **Open** or **Close**: rdss-dms draws a device's live state from the position it was exported
  in. After an SVG export, any device that is Intermediate, Faulty or has no State is listed under **Download**
  (click a name to find it on the canvas) — set each one and export again.
- **Title**: the page title. An `.xsde` import fills it from the page's title, an `.svg` import from its `<title>`;
  it is saved in the `.xsld` and written as the `<title>` of the saved and downloaded SVG.
- **Width**, **Height** and **Background color** of the page, and the **Layers** and **Voltage classes** of the
  diagram (see [Layers and voltage classes](#layers)).
- **History**: when the diagram was saved and from which IP address (see [Several people on one diagram](#history)).

### Package for DMS {#dms-package}

**Export** with the **Package for DMS (.zip)** format saves one zip, `<name>_DMS.zip`, that rdss-dms imports: the diagram
`<name>.xsld` (topology, hierarchy, mRIDs and parameters, as Save writes it), its picture `<name>.svg` (as the saved
`.svg`) and `manifest.json`, which names the format and its version, the diagram, the export time, the editor version and
the SHA-256 of the two files. rdss-dms needs both files from the same package: it never draws the picture itself. The
package holds only what is saved, so with unsaved changes **Download** asks to **Save first** or Cancel.

The export never stops at a problem. It lists, and writes into `manifest.json`, the checks the diagram fails: items without an
mRID, mRIDs held by several items, names that are not unique ([Check names](#check-names)), transformers with windings out
of order, no saved hierarchy, and equipment in no connection (drawing helpers such as grounds belong to no connection and are not counted). rdss-dms repeats the same checks. Under items without an
mRID, with a repeated mRID or in no connection the list names each item; click one to find it on the canvas and fix it.

### CIM export {#cim-export}

**Export** with the **CIM, CGMES 3.0** format saves a zip of two CIM files (IEC 61970-552 RDF/XML, CGMES 3.0): `<name>_EQ.xml`, the
equipment and how it is connected, and `<name>_DL.xml`, the diagram layout (IEC 61970-453) that places it, each with its header (the DL depending on the EQ). No other
profile is written (see [CIM files](#cim-files)); tools such as PowSyBl derive the topology from EQ. The EQ
header also lists the ShortCircuit profile when the export holds short-circuit data (a line's zero-sequence values,
a busbar's peak current). As in the CGMES conformity models, every equipment has `Equipment.aggregate` and every
diagram object a name. The export is tested for import with PowSyBl but not validated against ENTSO-E's CGMES
constraints, so it is not a full CGMES model (no SSH, TP or SV). Unsaved edits are included.

- The diagram is split into substations by its connections: everything joined without passing through a line is one
  substation (transformers inside), named after its busbar with the most connections. A line end with no equipment
  around it (only wires, poles and the like) belongs to the substation at the line's other end. Each has a voltage level per
  voltage class, and an overhead or cable line runs between substations.
- A class's nominal voltage is read from its name ("110 kV", "6,3 кВ", "400 V"; a bare number is kV); a class still
  named after its colour takes the name of the standard voltage of that colour (`voltage_colors`). Equipment whose
  class holds no voltage takes the voltage of what it is switched to; where nothing around has one, its
  substation's (or the diagram's) most common voltage is used, and the export log says so.
- A switch or line with both ends on one node is left out, and a transformer with 4 windings is exported but noted,
  since some tools (PowSyBl among them) read only 2 or 3.
- Each device becomes its CIM class (breaker, disconnector, load break switch, ground disconnector, fuse, power
  transformer with an end per winding, synchronous machine, shunt or series compensator, busbar section, ground)
  with a terminal per connection point. A changeover knife switch becomes two disconnectors from its pivot. A switch's
  state gives its normal position; no state means closed.
- Some symbols can stand for more than one CIM class: pick it in Properties' **CIM class** list (shown only for
  them). A breaker can be a disconnecting circuit breaker, a generator or motor an asynchronous machine, a shunt
  reactor a Petersen coil, a starter a load break switch, a **Load** a conform or non-conform load, and a **Network
  infeed** an equivalent injection or energy source. These choices, and every symbol's default, come from the
  server's configuration (`cim.classes`, see [sld-editor.yaml](#configuration-editor)). A symbol with no row there
  is not exported, and the export's notes say so.
- **Load**, **Network infeed** and **Static var compensator** (under Other equipment in the palette) are symbols for
  CIM equipment that classic diagrams have no symbol for: a consumer, a connection to an outside network, and an SVC.
  The text inside a Static var compensator's box is its **Label text** in Properties, `SVC` when left empty.
  Its **Terminal orientation** in Properties is Top (the default: the box hangs below the terminal) or Bottom (the box
  stands above it, the text still upright); the terminal stays where it is, so its wire stays connected.
- A **Two-terminal box** (Other equipment) is a generic box between two terminals. Its **Terminal position** in
  Properties is Top and bottom (the default) or Left and right; the box itself never turns, and the wires on its
  terminals follow them. The text inside is its **Label text** in Properties (empty by default). It stands for no
  CIM equipment: the export joins its two terminals into one connectivity node, and it expects no binding.
- An **AC/DC converter** (Other equipment) is one square cut by its diagonal, with two terminals: terminal 1 on its
  left and terminal 2 on its right (turn it with **Orientation**; it can be mirrored, and the terminal numbers stay
  with their sides). A new converter is AC on terminal 1 and DC on terminal 2, an AC side marked "~" and a DC side "="; with both sides AC
  (a back-to-back pole) the DC link between them is inside the element, shown by the diagonal; one element is one pole of a back-to-back station. Its **Terminal 1** and
  **Terminal 2** in Properties set each side to AC or DC (a DC side shows "="); both sides
  cannot be DC, and Properties refuses that (a stored DC/DC is read as AC/AC, with a warning, when the diagram is
  opened). Each terminal has its own **Voltage class**, and each half is drawn in its colour, so the two halves can
  differ; with none set the half takes the voltage of what its terminal is connected to (a wire, a busbar or a
  transformer winding), and a half with neither is grey. The mode of operation (which side rectifies)
  is not kept in the diagram: the DMS holds it. In the CIM export it is a `CsConverter`; one element stands for two
  converters and the DC link between them, which the export does not detail. In the package for the DMS each half
  carries `data-terminal`, a half with a voltage also its `data-voltage`, and `manifest.json` lists every converter with its
  kind of side.
  ![AC/DC converter](images/AcDcConverter.svg "AC/DC converter: AC/AC, DC/AC and AC/DC, the sides at two voltage levels")
- A **Device** (meter, shape 130) has one terminal at the end of a short lead. Its **Terminal position** in
  Properties is Top (the default), Right, Bottom or Left, as seen on the diagram; its **Orientation** turns only the
  square, and the wire on the terminal follows it. The text inside stays upright; it is its **Label text** in
  Properties, `Wh` when left empty.
- Each overhead or cable line becomes an AC line segment in a line of its own name.
- A **link to object** stands for the outside object it points to: an energy consumer by default, or an energy
  source when its **CIM class** in Properties says so. It is connected at its start only; the arrow end is the object
  (**Reverse direction** swaps them), and something connected there is noted and left out. A consumer link has P and
  Q in its [electrical parameters](#electrical-parameters).
- Buswork wires, a busbar's connection points, junctions, wire jumps, poles, cable joints, current transformers,
  fault indicators and blocking filters join what they touch into one connectivity node. Current and voltage
  transformers, surge arresters, fault indicators and blocking filters are exported as auxiliary equipment on that
  node.
- Text labels become text objects, linked to their device; layers become visibility layers. Decorative shapes,
  digital devices and pictures of substations or power plants are not exported.
- Identifiers (mRIDs): what came from a CIM import keeps its own (devices, lines, their terminals, transformer windings,
  and a connectivity node whose wires and terminals all came from the same one). Equipment drawn here has an mRID of its own (see
  [Creating and opening](#create-open)), which the export writes. Everything else gets one derived from the diagram's
  name and item ids, so exporting the same diagram again keeps them too: a node joining two imported ones, terminals,
  and the substations, voltage levels and other containers the export builds. A line cut in two keeps its identity on
  the first piece, the new piece gets a new one. An
  identity found twice (a file edited by hand) is kept once; the others get new ones, listed under the Export row.
  A kept identity that is not a UUID (from a source that doesn't follow CGMES 3.0) is written as it is and listed
  there too.

Values the files need but the diagram doesn't have (see [Electrical parameters](#electrical-parameters)) are written
as 0, or as the voltage class's nominal voltage for a rated voltage (among them an SVC's slope and a network infeed's
active power limits, which tools such as PowSyBl require). Under the Export row, the export lists each such
item and what was missing, as well as voltage classes without a voltage in the name and devices it could not export;
click an item to highlight it on the canvas.

### Repairing a diagram {#repair}

An `.svg` or `.xsde` import is repaired as it comes in: every device gets exactly its fixed ports on its terminals,
a busbar gets a port at each point where something meets it, wire ends and terminals lying on a wire or a junction
dot are joined to it, voltage classes get the server's standard names, wires of zero length are removed and so are
[bus stubs](#bus-stubs) (see [Wiring](#wiring)). Opening a diagram never changes its connections; it only fixes duplicate or missing
ids, and then marks the diagram as changed.

A diagram saved before these rules existed, or edited outside the editor, can be repaired by hand: **Repair
diagram** in the diagram's Properties (nothing selected) applies the same repair to the diagram as it is now,
unsaved edits included. It is one step that **Undo** reverts, and the diagram is marked as changed until you save
it. "Nothing to repair" means the diagram already follows every rule.

### Reference designations {#designations}

The hierarchy (voltage levels, busbar systems, connections) comes from the topology and the element types, never from
names, and building it never renames anything: use **Build hierarchy** (import log or the [hierarchy tree](#hierarchy)).
Reference designations are an optional second step for those who want them; imported diagrams keep their own dispatch
names. **Enumerate elements…** (also called Assign designations) works on the hierarchy that exists.

**Enumerate elements…** (the diagram's Properties with nothing selected, or the canvas context menu) gives the
equipment IEC 81346 reference designations built from the diagram's topology, and writes each as the element's name:
`=E1=T1-QA1` is voltage level E1, transformer connection T1, breaker 1. The letter code of an element (`QA`, `QB`, `TA`, …)
comes from `letter_codes`; an element whose shape has none, wires, labels and drawing shapes are left alone.

How the connections are found (switch states don't matter):

- **Voltage levels.** Switchgear joined by wires and devices, not through a transformer or a line, is one voltage
  level, of its most-used voltage class; its letter comes from `designations.voltage_levels`.
- **Connections.** From each busbar connection point the editor follows the wiring outward, stopping at other busbars,
  transformers and lines. What it reaches makes the connection: a transformer → **transformer connection**; a generator or
  synchronous compensator → **generator connection**; only two or more busbars → **bus section / coupler connection**; only a VT (with
  its switches, fuses, arresters) → **measuring connection**; a network infeed or a source link → **incoming feeder**; a load
  or motor → **outgoing feeder**; a line alone → a feeder **guessed** incoming on the highest voltage level of its
  network, outgoing below it; anything else → **other**.
- **Busbars.** Collinear busbar sections joined by a bus coupler are one busbar system (`=W1`, sections `-WC1`, `-WC2`);
  parallel ones are separate systems (`=W1`, `=W2`).
- **Transformers.** The transformer belongs to its higher-voltage side's connection (`=E1=T1-TA1`); its lower side is a
  connection with the same number in the lower voltage level (`=K1=T1`), and the two are linked.

Numbers count per letter code within a connection, from 1, along the energy flow from the busbar outward and then in
reading order; connections are numbered in reading order of their busbar connection. Numbers are stable: placing or deleting
an element never renumbers others, and a new element gets a designation only when you run the command again — then
the next free number of its connection.

The dialog floats over the diagram without hiding it: drag its title to move it aside. Clicking a row selects its
element and centres the canvas on it, Ctrl/Cmd-click adds it to the selection; selected rows are highlighted, as in
the bindings overview. It sets:

- **Scope**: the whole diagram or the selected elements;
- **Mode**: only elements without a designation, or renumber all in scope;
- **Labels show**: the full designation, or only its product part without the dash (`QA1`). The name always keeps
  the full one. So that a short label still names one element, the short format numbers each letter code across the
  whole diagram instead of per connection (`=E1=H01-QB1`, `=E1=H02-QB2`); a short label that would repeat (numbered per connection
  earlier) is renumbered, and the table warns of any left.

The table lists each element with its connection and old → new name; with the short format, a **Label** column shows what
its label will read (the old label's text first, when it has one). An element with SCADA bindings, a CIM identity or
bindings already exported starts **unchecked**, as renaming it may break something outside the editor. Duplicate
names, labels that couldn't be placed clear of everything, elements **not connected to a busbar** (in a diagram that
has busbars: usually a wire end not joined to a terminal — a piece like that also becomes a voltage level of its own;
check it with [Wiring](#wiring) or **Repair diagram**), and elements no connection was found for are reported. Guessed
feeders are listed above the table: **Confirm** keeps the kind, **Flip** swaps incoming and outgoing.

**What stays unassigned.** In a part of the diagram that holds more than one **connection end** (an end is a line, a
transformer, a generator or source, a network infeed, a load, a capacitor bank, a shunt reactor, an SVC or a VT: whatever
a connection exists for; a VT counts only when it is the part's only end, as on a busbar VT connection, otherwise it
belongs to the connection it hangs on; the list is `designations.end_classes`), an element lying only on one end's own
branch belongs to that end. What serves several ends (a shared run, the middle breaker of a breaker-and-a-half diameter,
a breaker feeding a line and a transformer) belongs to none: it sits in the **Unassigned** pool of its voltage level in
the [hierarchy tree](#hierarchy), where you distribute it by hand. A piece joined to no busbar is a repair matter, see
[Wiring](#wiring). Enumerate designates only elements that are in a connection.

**Pinned.** A connection assignment made by hand (the hierarchy tree or **Properties**) is
pinned, and so is a connection you created or edited by hand (kind, code, number, merge). Enumerate, **Renumber**
included, never moves a pinned element to another connection and never deletes a pinned connection; it may renumber
them, but keeps a pinned connection's kind and code. The hierarchy tree shows a pin on pinned rows; the pin on a
connection releases all its pins, and a right-click on an element offers **Release pin**. An element you put in the
**Unassigned** pool by hand stays pinned without a connection ("you decided: in no connection"); **Build hierarchy** and
Enumerate leave it alone until you release the pin. Confirming a guessed feeder
pins nothing; flipping it does.

**Apply** is one step that **Undo** reverts. Each designation gets a label on the **Designations** layer (created on
first use, above the other layers, so all designations can be hidden at once — see [Layers](#layers)): right of the
element, else above it, else slid along those sides, always inside the diagram and clear of other elements, wires
and labels. An element that already has a label gets its text changed instead (moved to the layer if it showed the
old name).

In **Properties**, **Connection** shows which connection the element belongs to and lets you move it to another one, change
the connection's kind, code or number (which renames its elements), confirm a guessed feeder, or make a **new
connection from the selection**. Moving an element there doesn't rename it; the [hierarchy tree](#hierarchy) moves
elements by drag and drop.

A **busbar system** (a function of the busbar kind: a system or one of its sections) is not a connection: a connection
links an element to the busbars. The editor lists busbar systems apart from connections everywhere.

### Winding order {#winding-order}

CIM numbers the ends of a transformer from the highest voltage (end 1) down, and the vector group follows that order. In
this editor the order of the windings is the end number and the port number, and where each winding is drawn is a
separate setting of the winding, so the two can differ. Open and import list the transformers whose windings are not
in that order (for example a CGMES model that numbers the ends by terminal), and **Reorder windings** (in the import
log, or in the file panel under Repair) puts them in order. It is never applied by itself. It moves only data: each
winding keeps its place in the drawing and its wire, so nothing on the canvas moves; ratings, scheme, grounding, tap
changer, mRID and terminal side go with the winding, and the vector group clock numbers are re-read against the new end
1 (new clock = old clock − old clock of the new end 1, mod 12). A transformer with a winding of unknown voltage (no
rated voltage and no voltage class that states one) is left alone and listed. A PSCAD import puts the windings in this
order itself, by rated voltage.

### Checking names {#check-names}

The DMS identifies equipment by its name inside a connection, so names must not repeat. **Diagram → Check names…** lists:

- **Names that are not unique.** A name must be unique among the equipment of its own connection (or voltage level), among the
  equipment in no connection (all of it in a diagram without connections), and among the overhead and cable lines of the diagram (a
  line belongs to no connection). The same name in two connections, or the same line on two diagrams, is fine. Busbar wires don't
  count. Tick **Check global names** to also compare the elements of one type across the whole diagram, whatever their
  connection (the choice is remembered in this browser).
- **Items with no name.** Also the bays, busbar systems and voltage levels that hold elements and have no name; type one in the row.
- **Names that don't match their connection**: a designation such as `=E1=H03-QA1` on an element that is in another
  connection (it was moved with its name kept), with a one-click **Rename** by Designate. Only full designations are
  checked (a name that starts with `=`): a name without the connection part, such as `QA1`, carries no connection and is
  never reported. The labels' short format doesn't matter: names always keep the full designation.
- **Names mixing Latin and Cyrillic letters**, even without a duplicate, each with **Convert to Latin** and **Convert
  to Cyrillic** (one undo step; unavailable when a letter has no lookalike in the other alphabet).

Names are compared ignoring case, surrounding spaces and runs of spaces, and with Cyrillic letters that look like Latin
ones read as the Latin letter, so "В-10" (Cyrillic В) and "B-10" are the same name. The pairs are А=A В=B Е=E К=K М=M
Н=H О=O Р=P С=C Т=T Х=X У=Y І=I and а=a е=e о=o р=p с=c у=y х=x і=i. The dialog shows names as written; click **Show**
to select an item and edit its name in place. The check also runs after **Enumerate elements** (the dialog opens only
when there is something to report), and a save adds a warning when names repeat; saving is never refused.

### Unsaved changes {#unsaved}

- Opening another diagram, creating a new one, or importing a file while the open diagram has unsaved edits first
  asks: **Save** (then continue), **Don't save** (drop the edits) or **Cancel** (stay where you are). An id fix made
  automatically on opening doesn't count as an edit.
- Closing or reloading the browser tab with unsaved edits shows the browser's own "Leave site?" warning.
- The page address names the open diagram (`?diagram=folder/name`), so reloading the page opens it again (as last
  saved), and a bookmark or a link sent to a colleague opens it directly.
- While you edit, the editor keeps a recovery copy of the unsaved changes in your browser. If the tab was closed or
  crashed before you saved, the next time you start the editor (or open that diagram) it offers to **Restore** them,
  still unsaved, or **Discard** them; **Decide later** keeps the copy for next time. Saving deletes the copy. The copy
  lives only in this browser on this computer.

### Several people on one diagram {#history}

The editor does not lock a diagram: if two people edit the same one, the last **Save** wins and replaces the other's
changes. To help avoid that, a one-line amber message appears at the top of the window:

- **Also open by: 10.0.3.41 since 10:15 (2), 10.0.3.57 since 10:32** — the diagram is open in other browser
  tabs, shown by their computers' IP addresses and when the first tab from each opened it (with the date if not today; a number in brackets counts its tabs),
  earliest first. Agree who saves before both of you do. Hover over the message for a reminder of what it means.
- **Saved by 10.0.3.41 at 10:42. Your copy is out of date.** — someone saved the diagram after you opened or last
  saved it. Saving now would replace their changes; reopen the diagram to get them.

Each tab checks in once a minute, so the message can take up to a minute to appear or go away. A tab that is closed
stops counting at once. Opening times are kept only in the server's memory: after the server restarts, they show when
each tab first checked in again. The editor knows people only by IP address; your own other tabs are listed too.

Every save is recorded in the diagram file (`<history>` in the `.xsld`): the time and the IP address it came from, and
any mRID the user set on purpose in that save. With nothing selected, the **History** section of Properties lists
them, newest first. The last 200 saves are kept; a save that holds an mRID change is never dropped.

### RSDU schemes {#rsdu-schemes}

Only when [bindings](#configuration-bindings) are on with a provider that has schemes (RSDU). A diagram can be
**linked** to one RSDU scheme (`VS_FORM`): export to RSDU and import of a scheme's bindings work through that link.
The link is the scheme's identifier, stored in the diagram file, never its file name; one scheme belongs to at most one
diagram. Renaming or moving a diagram, or its folder, keeps its link. Step-by-step examples are in
[How to: work with RSDU](#rsdu-howto).

**In the file list** a linked diagram has an icon after its name; hover it for the status:

- grey link: linked, never exported;
- green link: exported, not changed since;
- amber link: changed since the last export, that is, what an export would send (the bound components, their
  bindings and the picture) differs from what was sent; assigning mRIDs and other changes that are not sent don't
  count. A diagram exported by an older version has no record of what was sent and shows amber after any save, until
  its next export;
- red crossed link: the scheme no longer exists in RSDU;
- grey question mark: RSDU can't be reached to check it. The list never waits for RSDU.

**Linking.** With nothing selected, open the **Bindings** group in Properties. **Link to RSDU scheme…** (or
**Change…**) opens a window:

- on top, the schemes proposed for this diagram by their file name (`FILE_NAME`, `\` read as `/`, without the
  extension, letter case ignored). A scheme whose path matches the diagram's path (or the reverse, with folders)
  comes first. One that matches only by the base name is marked *(same name only)*: the same name is often used in
  several folders, so check it. When exactly one scheme matches by path it is chosen already;
- below, every scheme by RSDU group, with a filter.

A scheme linked to another diagram is shown with that diagram's name and can't be chosen. **Link** links the open
diagram; **Unlink** removes the link. Both are edits like any other: undo reverts them, and they take effect when the
diagram is saved. A save that would link a scheme another diagram already holds is refused with that diagram's name.
Linking itself does not change RSDU.

**Folders and new schemes.** With export to RSDU on (`bindings.rsdu.export`), the window also changes RSDU. Click a
folder to choose it; the cross beside its name clears the choice.

- **New folder** creates a folder in the chosen one, or at the top level. A folder can't have the name of a sibling.
- **Rename** and **Delete** change the chosen folder. Only an empty folder (no folders, no schemes) can be deleted.
- **New scheme** registers a scheme (`VS_FORM`) in the chosen folder, with the name and alias you give, the configured
  scheme type and the diagram's path with `.svg` as its file name. It is refused when another scheme already uses that
  picture. The diagram must be saved first; it is saved again, linked to the new scheme. No components or bindings are
  written and no picture is delivered: **Export to RSDU** does that.

Each of these is written at once; closing the window does not undo it.

After importing an `.xsde` file, if any free scheme matches its name, a note at the bottom of the canvas offers to
link one: **Choose…** opens the same window.

**The RSDU schemes tab** of the File panel lists every scheme by group, each with the diagram linked to it. Filter by
name, file name, id or diagram, and show all schemes, the linked ones or those without a diagram. The folder button
opens a linked diagram. For a scheme without a diagram, the new-file button creates an empty diagram linked to it,
named after the scheme, in the folder you type (the File panel's current one by default).

#### Editing a scheme from RSDU {#rsdu-edit}

When RSDU's scheme pictures are reachable (`bindings.rsdu.svg.dir` or its Minio bucket, see
[The SVG for ctrlroom](#rsdu-svg)), a scheme without a diagram also has the cloud button, **Edit from RSDU…**. It reads
the scheme's SVG where ctrlroom reads it (the Minio bucket first, then the folder) and imports it like an `.svg` file.
A form then shows the file read and what was recognised and lost, with the folder and name of the new diagram: with
`svg.full_path: true` the folder of the scheme's file name, otherwise the File panel's current folder; the name is the
file's. **Create and open** saves the diagram linked to the scheme, opens it with its [import log](#import) and reads
the scheme's bindings into the bindings overview, to compare and **Apply** as with [Import bindings from RSDU…](#bindings-import). An
existing diagram is never overwritten: choose another name.

- The diagram is linked, not registered: the scheme keeps its file name in RSDU. From then on the diagram is the
  master: the scheme opens its diagram, and only **Re-fetch from RSDU** (in the scheme link in Properties) reads the
  SVG again. Re-fetch replaces the diagram after a confirmation, saved, keeping the link; the previous version stays
  in [history](#history).
- The import loses what it can't read, as for any `.svg` (see [Importing](#import)): skipped and failed items are
  counted in the form and listed in the import log. A picture made by an **older xsde2svg**, whose wires carry no
  `data-type`, comes in **without wires**; import the scheme's `.xsde` instead when you have it.
- The first export (or **Export diagram only**) delivers the diagram's SVG over the scheme's picture. The picture there is first copied once to
  `<name>.orig.svg` beside it (see [The SVG for ctrlroom](#rsdu-svg)).
- Edits made meanwhile in RSDU's own scheme editor are not detected: the later export wins.

After a save of a diagram exported to RSDU, a note at the bottom of the canvas offers **Export to RSDU…**, since RSDU
still has the exported version. Nothing is exported until you do.

**Deleting** a linked diagram keeps the RSDU scheme and the scheme's SVG for ctrlroom; the confirmation says which
scheme it is.

### Export to RSDU {#rsdu-export}

With nothing selected, **Export to RSDU…** in the **Bindings** group of Properties opens the export window. It checks
the **saved** diagram, so if it has unsaved changes, **Save and check** saves first; **Export** is available only for a
saved diagram whose check found nothing that stops it, and only with `bindings.rsdu.export: true` in the
[configuration](#configuration-bindings). The window shows:

- **Scheme**: the linked RSDU scheme with its name, alias and group, which can be changed here and are written by the
  export. For an unlinked diagram, or one whose scheme no longer exists, choose where it goes:
  - **Register a new scheme**: its name (the diagram's name by default), alias (the name when empty) and RSDU group.
    The group proposed is the group of the scheme exported last; any other can be chosen. A new scheme must be added
    to users' menus (`US_MENU`) with RSDU's tools before ctrlroom shows it.
  - **Use an existing scheme**: **Link to an existing scheme…** links the diagram (see [RSDU schemes](#rsdu-schemes));
    save it, then export.
- **Scheme type**: `bindings.rsdu.scheme_type` from the [configuration](#configuration-bindings), usually 518 (MODUS
  scheme).
- **File name** of the scheme (a new one: the diagram's path with `.svg`) and the **SVG for ctrlroom**: where its
  picture goes, as ctrlroom finds it (`bindings.rsdu.svg.dir`, and the full path or only the base name by
  `svg.full_path`).
- What **stops the export**:
  - no scheme type configured, or one that is not an RSDU scheme type;
  - the linked scheme no longer exists, is linked to another diagram as well, or belongs to another provider;
  - the linked scheme's file name is the path of another diagram of the editor (the two would share one SVG);
  - **Register a new scheme** chosen while the linked scheme still exists;
  - an item bound to RSDU whose id is not a positive integer (ctrlroom finds an element by its number);
  - a scheme file name that ctrlroom can't show (not `.svg` or `.xsde`, or leaving its folder).
- **Warnings**, which don't stop it:
  - an item whose shape has no RSDU component type of the scheme type (`VS_TCOMP.MODUS_TYPE`, a digital device counts
    as shape 134); it is skipped;
  - bindings of another provider, skipped;
  - another RSDU scheme whose SVG is the same file (letter case ignored): the same base name when `svg.full_path` is
    off, the same path when it is on. The export writes the file, so that scheme shows this picture too;
  - nothing bound to RSDU; no SVG folder configured; a linked scheme of another type; a new scheme to be registered.

Click a finding about an item to select it and show it on the canvas. The refresh button checks again.

The editor marks what the next export has to write. Every edit marks a binding it adds, or whose object it changes,
as **new, not exported**, one whose value option or scale it changes as **changed, not exported** (Properties), the
items whose precision, features or component type it changes, and the bindings RSDU has that it removes (with the
binding, or with its item). A removed binding stays deleted: one added again in its place is new, never changed.
Bindings applied from the [bindings overview](#bindings-import) are RSDU's own and get no marks. Undo takes the marks
back with the edit. After saving, a note at the bottom of the canvas offers **Export to RSDU…** only
when something is marked. A change to the drawing alone needs no export: every save delivers the picture
([below](#rsdu-svg)).

**Export** writes, in one transaction (on any error nothing is written), only what the marks name; nothing unmarked
is ever written or deleted, and untouched rows keep their ids:

- **Nothing marked**: the window says so and the export reads and writes nothing, first export or not.
  **Export diagram only** (here, and next to **Export** in the full window) delivers just the diagram's picture to
  the scheme ([below](#rsdu-svg)) and writes nothing to the database; the bindings' marks stay. Use it for a diagram
  linked from RSDU whose picture has not been delivered yet: the window says so, and from then on every save delivers
  it.
- **Marked changes**: only the marked items' components (`VS_COMP`) and bindings (`VS_REGIM_TUNE`) are read. A deleted
  binding's row is deleted (and its component, when it has nothing left), a changed one is updated in place, a new one
  is inserted (updated if RSDU already has it), a marked component is updated, and an item new to RSDU gets its
  component. **Changed items** in the window counts them.
- A **new scheme** gets everything inserted.

**Compare with RSDU** in the export window opens the [bindings overview](#bindings-import): RSDU's bindings of the
scheme next to the diagram's. It only shows the differences and changes nothing in RSDU; edits made in RSDU's own scheme
editor are brought into the diagram from there.

A component is an item bound to RSDU whose shape has a component type; a jump is stored as a parameter binding to an
object. A binding that can't be written (a bad object, a binding type or value option RSDU doesn't know, a second
binding of one type to the same table) is skipped and listed; its item stays marked, so a later export tries it again.
The scheme row (`VS_FORM`: name, alias, group, scheme type, export time) is written when the scheme is new, when one of
its fields changed, or when anything else was written. A scheme registered by the editor follows the diagram: when the
diagram is moved or renamed, the next export sets its file name to the new path. A scheme linked from RSDU keeps its
own file name. The diagram's object (`VS_OBJ_TUNE`) is marked and written like the bindings.

**Export** first only counts: the window shows how many rows the export will add, change and delete in RSDU (in red
when it deletes any: the bindings removed or replaced in the diagram) and nothing is written until **Confirm export**;
**Cancel** goes back. The result lists how many rows were added, changed and deleted. Then the diagram is saved with its link to the scheme,
the export time and its marks cleared (a history entry, like any save) and reopened; its status in
[RSDU schemes](#rsdu-schemes) is **exported** until it is changed again. RSDU clients that have the scheme open must
reopen it to see the changes.

#### The SVG for ctrlroom {#rsdu-svg}

ctrlroom shows a scheme from its SVG: it finds the file by the scheme's `FILE_NAME` in RSDU (`\` read as `/`, the
extension replaced by `.svg`) — the whole path with `svg.full_path: true`, only the file name with `false` — in its
folder (`backend.path_to_sld`) or in its Minio bucket (`use_object_storage: minio`). The export delivers the
diagram's saved SVG there: into `bindings.rsdu.svg.dir` (subfolders created, the old file replaced in one step) and
into the Minio bucket of `bindings.rsdu.svg.object_storage` with `use_object_storage: minio`, whichever are
configured. **Export diagram only** delivers only the SVG, without writing the database. After either, **every save** of the diagram
delivers its SVG again; its bindings in RSDU change only with **Export**. A save whose delivery fails is still saved and
says why. The export window shows where the SVG went.

- The SVG's name comes from the scheme's file name in RSDU, not from the diagram's path. A scheme the editor
  registered follows the diagram's path at the next export; the SVG under the old name stays, and ctrlroom, which
  keeps each scheme's file name until it restarts, needs a restart to read the new one.
- Each item ctrlroom shows values on is an SVG element whose `id` is the item's number, with `data-type` (its shape)
  and, as xsde2svg writes them, `data-name`.
- With `svg.full_path: false` two schemes with the same file name in different folders share one SVG; the
  [export check](#rsdu-export) warns of it, and each delivery replaces the picture of both.
- Before the first delivery to a scheme the editor did not register (linked from RSDU, or after an `.xsde` import),
  the picture already there is copied once to `<name>.orig.svg` beside it, in the folder and in the Minio bucket alike.
  That copy is never overwritten.

## How to: work with RSDU {#rsdu-howto}

These walk-throughs cover the usual jobs with RSDU schemes, step by step. They need [bindings](#configuration-bindings)
on with RSDU as the provider; writing to RSDU also needs `bindings.rsdu.export: true`. Each one links to the
reference sections for the details.

What each action writes:

| Action | In the editor | In the RSDU database | The scheme's picture (SVG for ctrlroom) |
|---|---|---|---|
| **Save** | the `.xsld` and `.svg` | nothing | delivered again, once the diagram has been exported (or its picture delivered) at least once |
| **Export** (after **Confirm export**) | saved with the link and the export time, marks cleared | a new scheme: everything; a linked one: only what is marked (new, changed, deleted bindings, changed components) and the scheme row when its fields changed | delivered |
| **Export diagram only** | saved with the export time; marks stay | nothing | delivered |
| **Compare with RSDU**, **Import bindings from RSDU…** | nothing until you **Apply** | nothing (read only) | nothing |

The editor marks every binding change as you make it: a binding you add, or point at another object, is **new, not
exported**; one whose option or scale you change is **changed, not exported** (both show as a tag in Properties); a
binding you remove, with the binding or with its element, is remembered as deleted. A deleted binding stays deleted:
one you add again in its place is new. An export writes exactly these marks and nothing else, so what you didn't touch
in the editor is never changed or deleted in RSDU. See [Export to RSDU](#rsdu-export).

### 1. A new diagram registered in RSDU with its bindings {#howto-new-scheme}

Use this for a substation that has no scheme in RSDU yet.

1. **Create the diagram.** **File** on the left rail → go to the folder → **New** → name, size and default voltage →
   confirm (see [Creating and opening](#create-open)). The folder and name become the scheme's file name in RSDU
   (`<folder>/<name>.svg`), which ctrlroom uses to find its picture, so choose them as they should be in RSDU.
2. **Draw it** (see [How to: draw a diagram step by step](#how-to)). Every element that ctrlroom shows values on
   needs a positive whole-number id; the editor gives every new item one.
3. **Bind the elements.** Open **Objects** on the left rail and find the substation's equipment in the tree or by
   search. Drag an object onto its element on the canvas: **Bind object** opens with **Auto** proposing what RSDU's
   scheme editor would (for a breaker: the breaker as **Equipment** and its position as **Parameters**). Untick what you
   don't want and click **Bind**. See [Binding an object](#binding-objects) and [Automatic binding](#binding-auto).
   - A label that opens another scheme or panel: drop that scheme or panel on the label; it becomes a **Jumps** binding.
   - The whole diagram's object (usually the substation): with nothing selected, drop it on the **Object** row of the
     **Bindings** group in Properties.
   - Set **Precision** and **Features** of a measured value in Properties, under its bindings.
   Each new binding shows the tag **new, not exported**.
4. **Find what is still unbound.** **Bindings overview** on the left rail → **Unbound only**, and **Highlight
   unbound** to frame those elements on the canvas. Click a row to select the element and bind it. See
   [Bindings overview](#bindings-overview).
5. **Save** (Ctrl+S / Cmd+S).
6. **Open the export window.** With nothing selected, **Export to RSDU…** in the **Bindings** group of Properties.
7. **Choose Register a new scheme** and fill in:
   - **Scheme name**: the scheme's name in RSDU (the diagram's name by default);
   - **Alias**: its short name (the name when empty);
   - **Group**: the RSDU group (folder) it belongs to; the group of the scheme exported last is proposed.
   Check **File name** and **SVG for ctrlroom**: that is where ctrlroom will look for the picture.
8. **Read the check.** Red findings stop the export; fix them, save and click the refresh button. Amber warnings
   don't: an element whose shape has no RSDU component type, for example, is skipped (see the list in
   [Export to RSDU](#rsdu-export)). **Bound items** says how many elements will be written.
9. **Export.** The window first only counts: "The export will add *N* rows…". For a new scheme everything is added: one
   scheme row, one component per bound element, one row per binding, and the diagram's object. Nothing is changed or
   deleted.
10. **Confirm export.** The result lists the components and bindings written and where the SVG went. The diagram is
    saved, now linked to the new scheme, and reopened; its icon in the file list turns into a green link.
11. **Make the scheme reachable in RSDU.** A new scheme must be added to the users' menus (`US_MENU`) with RSDU's own
    tools before ctrlroom shows it.

From now on, see [3. Changing the bindings](#howto-bindings) and [2. Changing the picture](#howto-picture).

### 2. Changing the picture of a scheme already in RSDU {#howto-picture}

Use this to redraw, move or add things on a scheme that RSDU already has, without touching its bindings.

**If the editor doesn't have the diagram yet:**

1. **File** on the left rail → the **RSDU schemes** tab. Show the schemes **Without a diagram** and filter by name. See [RSDU schemes](#rsdu-schemes).
2. Click the cloud button, **Edit from RSDU…**, of the scheme. It reads the scheme's current picture from where
   ctrlroom reads it.
3. Check the form: what was recognised and what was lost, the folder and the name of the new diagram. **Create and
   open**. The diagram is saved linked to the scheme and opens with its import log. See
   [Editing a scheme from RSDU](#rsdu-edit).
4. The **Bindings overview** opens with the scheme's bindings from RSDU. Click **Apply** to take them into the diagram
   (recommended: see [a. Taking over an RSDU scheme](#howto-take-over)), or **Cancel import** to leave them out. Either
   way nothing is written to RSDU.

**Then (or if the diagram is already in the editor):**

5. Edit the drawing: move, add, rename, rewire. Keep the elements RSDU shows values on: ctrlroom finds them by their
   id. Don't delete such an element to draw it anew: the new one gets a new id, so ctrlroom shows nothing on it until
   it is bound and exported again (see [3. Changing the bindings](#howto-bindings)).
6. **Save.**
7. **The first time only**, deliver the picture: **Export to RSDU…**. With no binding marked, the window says
   *Nothing to export* and that the picture has not been delivered yet. Click **Export diagram only**. The result
   lists where the SVG went; RSDU's own picture is kept once as `<name>.orig.svg` beside it (see
   [The SVG for ctrlroom](#rsdu-svg)). The database is not written.
8. **After that, every save delivers the picture.** Nothing else is needed. A save whose delivery fails is still saved
   and says why; save again once the folder or bucket is reachable.
9. RSDU clients that have the scheme open must reopen it to see the new picture.

Notes:

- If the diagram was exported before (its icon is a green or amber link), step 7 isn't needed: saves already deliver
  the picture. The amber link only means "saved after the last export"; the picture is delivered anyway.
- If someone changed the scheme's picture in RSDU's own scheme editor after you took it into the editor, your next
  save overwrites it. To start again from RSDU's version, use **Re-fetch from RSDU** in the **Scheme** row of the
  diagram's **Bindings** group (it replaces the diagram; the previous version stays in [history](#history)).
- Changing only the drawing never needs **Export**: the export note at the bottom of the canvas appears only when
  bindings changed.

### 3. Changing the bindings of a scheme already registered {#howto-bindings}

Use this to bind new elements, rebind, change options or scales, or remove bindings of a diagram linked to an RSDU
scheme.

1. **Open the diagram.**
2. **Make the changes.** Select an element; Properties → **Bindings** (see [Bindings](#properties-bindings)):
   - **Add** a binding: drop an object from **Objects** on the element or on a row. Tag: **new, not exported**.
   - **Point a binding at another object**: drop the other object on the same row (or on the element and choose
     that kind). The old binding is marked deleted and the new one **new, not exported**.
   - **Change the option or the scale**: tag **changed, not exported**.
   - **Remove** a binding: **×** on the row, **Remove all bindings**, or **Remove** in the
     [Bindings overview](#bindings-overview). It is marked deleted (it simply disappears from Properties).
   - **Change precision, features or the component type**: the element's component is marked changed.
   - **Delete an element** that is bound: all its bindings are marked deleted.
   - **Bind a new element**: as in [1](#howto-new-scheme), step 3.
   Undo takes a change back together with its marks.
3. **Save.** A note at the bottom of the canvas says the bindings changed and are not yet exported, with
   **Export to RSDU…**. Nothing is written until you export, so you can collect changes over several sessions.
4. **Export to RSDU…** (from the note, or from the diagram's **Bindings** group). The window shows the scheme with its
   name, alias and group, and **Changed items**: how many elements have marks.
5. **Export.** The window counts what will be written, for example:
   - one binding pointed at another object: 1 row deleted, 1 added;
   - a scale or option changed: 1 row changed;
   - a new element with **Equipment** and **Parameters**: 3 rows added (its component and two bindings);
   - a bound element deleted: its bindings' rows and its component deleted.
   Deletions are shown in red: they are the bindings you removed or replaced. If a number looks wrong, **Cancel**,
   look at the elements (the tags in Properties) and fix them first.
6. **Confirm export.** Only those rows are written, in one transaction (on an error nothing is). The marks are cleared,
   the diagram is saved and reopened, and the picture is delivered too.
7. RSDU clients that have the scheme open must reopen it.

A binding the export can't write (an object that no longer exists, an option RSDU doesn't know) is listed as skipped;
its element keeps its marks and the next export tries again.

### a. Taking over an RSDU scheme with its bindings {#howto-take-over}

Use this when the editor gets a scheme that RSDU already has with its bindings, so the diagram holds them too and
further changes can be made in the editor.

1. Take the picture: **Edit from RSDU…** ([2](#howto-picture), steps 1–3), or [link a diagram you already
   have](#howto-link).
2. With the scheme's bindings in the **Bindings overview** (it opens by itself after **Edit from RSDU…**; otherwise
   save the diagram and click **Import bindings from RSDU…** in the diagram's **Bindings** group), read the summary:
   - **New**: RSDU has bindings for the element, the diagram none;
   - **Differs**: both have bindings and they differ (RSDU's values in amber);
   - **Not in RSDU**: the diagram binds an element RSDU has no component for;
   - the summary link lists RSDU components with no element of that id in the diagram, and rows that were skipped.
   Select a row to see the element on the canvas and **In RSDU (import)** in Properties. See
   [Import bindings from RSDU](#bindings-import).
3. **Apply (N)** takes RSDU's bindings, precision, features and component types into the diagram, and RSDU's object
   as the diagram object. They are RSDU's own, so they get **no marks**: there is nothing to export afterwards.
4. **Save.**

If you skip **Apply**, nothing is lost in RSDU: an export writes only what you mark. But the diagram then doesn't show
RSDU's bindings, so you can't see or change them in the editor.

### b. Linking a diagram you already have to an existing RSDU scheme {#howto-link}

Use this for a diagram made in the editor or imported (for example from the scheme's `.xsde`) that should take the
place of a scheme RSDU already has.

1. Open the diagram. With nothing selected, Properties → **Bindings** → **Link to RSDU scheme…** (after an `.xsde`
   import a note at the bottom of the canvas may offer **Choose…** instead). Schemes whose file name matches the
   diagram's path come first; a scheme already linked to another diagram can't be chosen. **Link**.
   The export window offers the same: **Use an existing scheme** → **Link to an existing scheme…**.
2. **Save.** The link takes effect with the save.
3. Take the scheme's bindings: **Import bindings from RSDU…** → **Apply** → **Save**
   ([a. Taking over](#howto-take-over)). They match the diagram's elements by id: a diagram imported from the scheme's
   own `.xsde` or SVG has RSDU's ids. A diagram drawn anew has other ids; then RSDU's components show under the
   summary link, with no element, and the elements have to be bound again (step 3 of [1](#howto-new-scheme)) and
   exported.
4. Deliver the picture: **Export to RSDU…** → **Export diagram only** ([2](#howto-picture), step 7), or **Export** if
   you marked binding changes.

### c. After someone changed the scheme in RSDU {#howto-compare}

Use this when bindings were changed in RSDU's own scheme editor (or by hand) after the diagram got them.

1. Save the diagram. **Export to RSDU…** → **Compare with RSDU** (or **Import bindings from RSDU…** in the diagram's
   **Bindings** group). The **Bindings overview** lists only the elements whose bindings differ (see
   [a](#howto-take-over), step 2 for what each status means). Nothing is written to RSDU.
2. Choose:
   - **Take RSDU's version**: **Apply (N)**. It applies every listed element. The diagram then matches RSDU, with no
     marks.
   - **Keep the diagram's version** for an element: after **Apply**, set that element's binding back in Properties;
     it gets a mark, and the next export writes it to RSDU.
   - **Change nothing**: **Cancel import**.
3. **Save**, and export if you marked anything ([3](#howto-bindings)).

An export never overwrites or deletes what you didn't mark, so RSDU's changes stay until you decide.
A changed picture is a different matter: the next save delivers the diagram's picture over it (see the notes of
[2](#howto-picture)).

### d. Renaming or moving a diagram, or renaming its scheme {#howto-rename}

**Moving or renaming the diagram** (drag it to another folder, or rename it in the **File** panel) keeps its link.

- **A scheme registered by the editor** follows the diagram's path. Until you export, saves deliver the picture under
  the old file name, which ctrlroom still reads. To move it: **Export to RSDU…** → **Show the export** (when nothing is
  marked) → **File name** shows the new path → **Export** ("change 1 row") → **Confirm export**. The SVG is then
  delivered under the new name; the one under the old name stays (delete it by hand), and ctrlroom needs a restart to
  read the new file name.
- **A scheme linked from RSDU** keeps its own file name: nothing to do.

**Renaming the scheme in RSDU**, or moving it to another group: **Export to RSDU…** → **Show the export** → change
**Scheme name**, **Alias** or **Group** → **Export** → **Confirm export**. Only the scheme row is changed.

### e. Going back to RSDU's original picture {#howto-restore-picture}

The first delivery to a scheme the editor didn't register keeps RSDU's picture as `<name>.orig.svg` beside the
scheme's SVG, in the folder and in the Minio bucket alike (see [The SVG for ctrlroom](#rsdu-svg)). It is never
overwritten. To go back to it:

1. Stop the deliveries first: unlink the diagram (Properties → **Bindings** → **Change…** → **Unlink**, then **Save**)
   or delete the diagram ([f](#howto-delete)). Otherwise the next save delivers the diagram's picture again.
2. Copy `<name>.orig.svg` over `<name>.svg` by hand, in the folder and in the bucket.
3. RSDU clients reopen the scheme.

Bindings already exported stay in RSDU; an unlinked diagram no longer exports to the scheme.

### f. Deleting a diagram {#howto-delete}

Delete it in the **File** panel; the confirmation names the RSDU scheme it is linked to. The scheme, its components,
its bindings and its SVG stay in RSDU, as does `<name>.orig.svg`. The scheme then shows **without a diagram** in the
**RSDU schemes** tab, and **Edit from RSDU…** can take it into the editor again: it reads the picture delivered last.

## Moving around the canvas {#navigation}

| Action | How |
| --- | --- |
| Zoom | Mouse wheel, or the zoom buttons |
| Fit the page | The bottom zoom button; done by itself when a diagram opens |
| Pan | Drag with the left mouse button anywhere, on empty canvas or on an item. Dragging with the **middle mouse button**, or holding **Space** and dragging, also pans (even while a tool is armed) |

A plain left-drag never moves an item: hold **Ctrl** (**Cmd** on a Mac) to move it (see [Moving, copying and deleting](#moving)).

The bottom-left corner shows the cursor's position in diagram units (`x 1563  y 638`), the same coordinates
Properties and the Connections section use; with **Snap to grid** on it adds the grid point a click there would snap
to (`→ 1560, 640`). Move the mouse until it reads a point you're looking for.

## Placing elements {#placing}

1. Open the **Elements** panel and expand a group.
2. Click an element to arm it (the button stays highlighted), then click the canvas to place it. Placing is
   single-shot: the element is disarmed afterwards. Click the button again or press **Esc** to cancel.

**Placement keys:** some palette buttons show a letter in their top-right corner. Pressing that key (without
Ctrl/Cmd/Alt) arms the item the same as clicking the button, even with the Elements panel closed; pressing it again
disarms it. The bundled configuration uses **T** power transformer, **C** breaker, **D** disconnector, **B** busbar
and **W** buswork; an administrator sets them in the server configuration (`hot_keys`). They do nothing while you're
typing in a field or in the middle of a drag or drawing.

Some elements are drawn instead of clicked:

- **Busbar**, **Arrow**, **Rectangle**, **Small window**, **Button**, **Window icon**, **Table**, **Arc**:
  press on the canvas and drag from one corner or end to the other. A rectangle starts with square corners; set
  **Corner radius** in Properties to round them (0 = square, at most half the shorter side).
  Its border is solid by default; **Line style** in Properties makes it dotted or dashed, as a container's outline.
- **Circle**: press where the center goes (on the grid when snapping) and drag outward to set the radius, in steps of
  0.5; a plain click places a circle of radius 20. Ctrl/Cmd-drag from anywhere inside it to move it (the center stays
  on the grid); drag the square handle on its rim to change the radius. Properties has its center X/Y and radius,
  which may be any positive value, such as 0.5.
- **Line**, **Road**: click once per point. Double-click (or press **Enter**) to finish, once there are at least two
  points; **Backspace** removes the last point, **Esc** cancels. Afterwards, double-click the line to add a bend there,
  drag a point's square handle to move it, or click the handle (it fills in) and press **Delete** to remove that point
  (at least two stay).
- **Polygon**, **Container**: click once per corner. Click the first corner again (or press **Enter**) to close it,
  **Backspace** removes the last corner, **Esc** cancels. A container is a frame drawn around a group of equipment
  (usually dotted) with a caption; Properties sets the caption's text, position, size, color and rotation. Pressing on
  the empty space inside a container pans the canvas; to move a container, **Ctrl**/**Cmd**-drag its outline or caption.
- **Backdrop/image file**: drag a frame, then pick an image file (PNG, JPEG, BMP, SVG…) in the dialog that opens.
  The picture is stretched over the frame and saved inside the diagram file. It is placed beneath everything else, so
  it can serve as a backdrop. Until an image is chosen the frame is drawn dashed. In Properties, **Replace image…**
  picks another file and **Fit to image proportions** sets the frame's height from its width and the image's own
  aspect ratio.
- **Text** places a free text label; **Digital device** places a SCADA value readout.
- **Bar instrument** (Indicators group) places a bar that shows a measurement against its range and setpoints. A click
  places a horizontal bar of the configured length, 0…100 with value 50 and no setpoints; press and drag instead to set
  its length and direction (mostly sideways gives a horizontal bar, mostly up or down a vertical one, the press point
  being its min end). See [Bar instrument](#bar-instrument).
- **Table 2**: click to place a 2×2 grid. In Properties, **Rows**/**Columns** set its size, and the **Cells** map
  shows the grid to scale. Click a cell there, or on the canvas while the table is selected; Shift-click another cell
  to pick a range (a merged cell is always picked whole). For the picked cells you can set the row height and column
  width, the text (several lines in one cell), **B**/**I**/**U**, the size in px (empty = 11), left/center/right and
  top/middle/bottom alignment, text color and background (**Default** goes back to black / the table's fill).
  **Merge** joins the picked cells into the top-left one, as Modus does: it keeps that cell's look and gets every
  cell's text joined column by column. **Unmerge** splits a merged cell: the text stays in the top-left cell, the others
  come back empty. Tables imported from `.xsde`/`.svg` keep all of this.

Newly placed elements start at the default voltage (switching devices start closed). A device's fixed connection
points (its **terminals**) are shown as small crosses while it is selected: green where something is connected (a wire,
or another device's terminal on the same point), red where the terminal is still free.

The palette has one button per drawing. Railway connection (71) and arc-extinguishing contact (320006) are placed as a
**Disconnector**, an automation device (103) as a **Display panel**, an image file (12) as a **Backdrop/image file**.
Lengthen a disconnector's leads with **Leads** in Properties. Older diagrams that still hold these types open and draw
as before (see [Importing](#import)).

## Selecting {#selecting}

| Action | How |
| --- | --- |
| Select one item | Click it |
| Add or remove an item | **Shift**-click or **Ctrl**-click (**Cmd**-click on a Mac) |
| Select everything inside an area | Hold **Ctrl** (**Cmd** on a Mac) and drag **left → right** from empty canvas: a solid frame picks only items fully inside it |
| Select everything an area touches | Hold **Ctrl** (**Cmd** on a Mac) and drag **right → left** from empty canvas: a dashed frame picks every item it touches |
| Clear the selection | Click empty canvas, or press **Esc** |

While the frame is being dragged, the items it would pick are highlighted. The frame adds to the current
selection (click empty canvas first to start over). When more than one item is selected, a
dashed box is drawn around the whole group, and Properties shows how many items are selected.

When a single text label linked to a device or a link to object (its **For** property) is selected, that item gets
a thin dashed box too; when a single device or link to object is selected, every text label linked to it does.

### Grouping {#grouping}

Items that belong together, such as a device and its caption or a whole connection, can be grouped so they are picked
as one:

- **Group**: select two or more items and press **Ctrl+G** (**Cmd+G**), or right-click → **Group**, or click
  **Group** in Properties. Selecting part of an existing group and grouping again merges it into the new group.
- A click on any member selects the whole group; Properties shows "Group of N items". **Shift**-click,
  **Ctrl**/**Cmd**-click and the selection frame add or remove whole groups, and **Ctrl**/**Cmd**-drag on any
  member moves the group.
- To work on one member, click it again while its group is selected: only that member is selected, with its
  own properties, and **Ctrl**/**Cmd**-drag moves just it. To get the whole group back, click empty canvas and
  then any member.
- **Ungroup**: select the group and press **Ctrl+Shift+G** (**Cmd+Shift+G**), or right-click → **Ungroup**, or
  click **Ungroup** in Properties.

A group only changes selection: drawing order, layers and connections stay as they are, and members may sit on
different layers (members on a hidden layer are left out of the selection). Groups don't nest. Copy/Paste,
Alt-drag and custom elements keep a copied group grouped, as a new group of its own. Deleting members leaves the
rest grouped while at least two remain. In the saved and exported SVG every member carries `data-group="<id>"`
with no extra `<g>` around them, so a viewer can find a whole group with `[data-group="<id>"]` and every
item still by its own id; importing that SVG restores the groups.

### Finding items {#find}

With nothing selected, the **Find** section in Properties searches the diagram (**Ctrl+F** / **Cmd+F** opens it):

- Type part of a name (`СВ-35`), a label's text, an id (`2138` or `#2138`) or a type (`breaker`, `capacitor`). The
  list updates as you type; an exact id comes first, then names starting with what you typed.
- An item imported from CIM is also found by its mRID, or that of one of its terminals or transformer windings, as
  it stands in a CIM file or a tool's message: `969f7caf-…`, `_969f7caf-…` or `#_969f7caf-…`, whole or in part.
- The type list narrows the search to one kind of item (with how many the diagram has), or lists them all.
- **Not connected only** lists just the items with a connection point nothing else is attached to: a device
  terminal with no wire or other device on it ("Port 1 free"), or a wire end left in mid-air ("Free end: To"),
  with their count. On its own it lists all of them; combined with a type (say, Ground switch) or a search, only
  those. Object links are left out: their arrow end points off the diagram by design. Busbars never count, as
  their connection points only exist where something is attached.
- **Select all (N)** selects every item the search lists (also those past the 200 shown), for example every Load, so
  that a command works on them together: right-click the canvas → **Enumerate elements…** with the scope
  **Selection**.
- Click a result, or move through the list with **↑**/**↓** and press **Enter**, to select it and center the canvas
  on it. Properties stays on Find, so you can go on through the results; click the item on the canvas to open its
  properties (clear the selection with **Esc**, or click empty canvas, to get back to Find). Items on a hidden layer
  are shown dimmed.

## Moving, copying and deleting {#moving}

| Action | How |
| --- | --- |
| Move | Hold **Ctrl** (**Cmd** on a Mac) and drag an item. Ctrl/Cmd-dragging any item of a multi-selection, or empty space inside its dashed box, moves the whole group. Without the key a drag pans the canvas. With the key held, a selected item's handles (corners, ends, bends, a circle's radius) move the item too instead of reshaping it |
| Duplicate by dragging | Hold **Alt** (**Option** on a Mac) and drag an item: a copy follows the cursor and the original stays. With a multi-selection, the whole group is copied |
| Copy | **Ctrl+C** (**Cmd+C**), or right-click → **Copy** |
| Cut | **Ctrl+X** (**Cmd+X**), or right-click → **Cut**: Copy, then Delete. Pasting what was cut is a move: the items keep their mRIDs (see [Creating and opening](#create-open)) |
| Paste | **Ctrl+V** (**Cmd+V**) pastes the copy two grid steps down and to the right of the original, a step further with each paste. Right-click → **Paste** pastes it where you clicked |
| Duplicate | **Ctrl+D** (**Cmd+D**) or right-click → **Duplicate**: Copy and Paste in one step. The selection is copied and the copy placed two grid steps down and to the right, selected; a following **Ctrl+V** places the next copy a step further. One step of undo |
| Delete | **Delete** or **Backspace**, or right-click → **Delete** |

A pasted or duplicated copy becomes the new selection. Copies keep their wires and connections, and get new names
(`Breaker-12`). The copy buffer lasts while the browser tab is open and can be pasted into another diagram.

Moving respects **Snap to grid** (Settings): the item you drag lands on a grid point (a device by its connected
terminal, a text label by its anchor), even if it was off the grid before, and the rest of a moved group keeps its
place relative to it. Digital devices move in whole grid steps instead. Wires attached to a moved device follow it. A device
whose terminal touches another device's terminal directly (a surge arrester standing on a ground, say) stays connected
when only one of them moves: a short buswork wire joins the two terminals, and it disappears again once you move them
back together. Moving wires without the devices they end on (a buswork line over a row of disconnectors, say) moves the
wires and leaves the devices in place: a buswork wire runs from each device's terminal to the moved wires.

### Tracing image {#tracing-image}

To draw a diagram from a picture of it (a scan, a photo, a screenshot), show the picture under the canvas and draw
over it. With nothing selected, **Properties → Tracing image → Load image…** puts it under the diagram, fitted to the
diagram's size. **Opacity** fades it, **Show** hides it for a moment, **X**, **Y** and **Width** place and size it
(the height keeps its proportions), **Fit to diagram** fits it again, **Replace…** loads another picture, and
**Remove** takes it away when the diagram is done.

The tracing image is only a background: it never takes clicks and is never drawn into the `.svg` or exported. Its
file is stored on the server next to the diagram (`<diagram>.tracing.png`, `.jpg`, `.svg`, …; PNG, JPEG, GIF, WebP, BMP or SVG)
as soon as it is loaded, and the `.xsld` records its name, place, opacity and visibility, so it is there wherever
the diagram is opened, for every user. Placing, fading, hiding and removing it are diagram edits: they can be undone
and are kept when the diagram is saved. Undoing **Replace…** brings back the old place, not the old picture.
**Remove** deletes the file on the next save. **Save As** copies it to the new diagram; renaming or moving the
diagram moves it, deleting the diagram deletes it. A tracing image an earlier version of the editor kept in this
browser moves to the server the first time its diagram is opened here; save the diagram to keep it.
A diagram name can't end in `.tracing`: its `.svg` would take the place of another diagram's SVG tracing image.

### Finding similar symbols {#symbol-search}

On a tracing image, the editor can place the same device on every copy of a symbol for you:

1. Place one device exactly over one symbol of the picture, with the right shape, **Size**, orientation and
   **Mirror**.
2. Right-click it → **Find similar on tracing image**. A dashed sample rectangle appears around it, taking in a bit
   of the wire through the symbol; drag its corners to fit, then **Search**. Keep it tight, so that labels next to
   the symbol stay out.
3. The matches appear as green boxes, each with the device as it would be placed (turned and mirrored as the
   symbol is drawn there). **Similarity** hides weaker matches; click a box to reject it (red, crossed out), click
   again to take it back. Panning and zooming work meanwhile.
4. **Place** adds them all as one edit (one **Undo**), on the grid when Snap is on, and selects them; their
   terminals connect to wires already drawn under them. **Cancel** or **Esc** ends without placing.

Each placed device copies the sample's shape, voltage class, layer and size and gets its own name. A match where
a device already stands (of any type; busbars and drawn shapes don't count) is skipped, so searching again doesn't
double devices and a device placed by hand is never covered. The picture is read as
ink and paper, so it suits line drawings (an exported or rendered drawing; a high-resolution render of a PDF works
best, a small screenshot less well). It finds symbols at the sample's size only, one device type per search; wires
are drawn by hand.

### Snapping to the grid {#snap-to-grid}

Diagrams imported from xsde2svg often lie between grid points (a busbar at y = 691 on a grid of 10). With nothing
selected, **Snap to grid** in Properties moves the whole diagram onto the grid in one step:

- Busbar ends, wire bends, junctions and wire ends go to the nearest grid point. Points that were in line stay in
  line, so straight wires stay straight.
- Each device moves so that its connected terminal sits on its snapped connection point; a device with nothing
  connected snaps by its anchor. Lines, roads, polygons, rectangles and other drawn shapes snap every point.
- Connections are kept exactly as they were: nothing gets connected just because it now touches something. A wire
  squeezed to zero length is removed and its two ends joined.
- Text labels snap by their anchor point; digital devices stay where they are.

It uses the grid step from Settings, even when **Snap to grid** is off there. A note under the button tells how many
items moved; **Ctrl+Z** undoes the whole snap.

### Removing bus stubs {#bus-stubs}

Moving a feeder's BusWork can leave a short wire lying along the busbar, between two ports of that same busbar, with an
extra busbar port at its far end. It adds no connection, since the busbar conducts along its whole length. With nothing
selected, **Remove bus stubs** in Properties deletes such wires and the busbar ports they leave unused. A wire whose
both ends carry a device or another wire is kept. [Repair diagram](#repair) does the same; **Ctrl+Z** undoes the removal.

### Undo and redo {#undo}

- **Ctrl+Z** (**Cmd+Z** on a Mac) undoes the last change to the diagram; **Ctrl+Shift+Z** (**Cmd+Shift+Z**) or
  **Ctrl+Y** redoes it. The **Undo** and **Redo** buttons above the zoom buttons do the same.
- Every change counts: placing, moving, wiring, deleting, pasting, Properties edits, layers, voltage classes and the
  diagram's Settings. Typing in one Properties field counts as a single change.
- Up to 100 steps are kept. The history starts afresh when you open, create or import a diagram or restore a
  recovery copy; saving keeps it, and undoing back to the saved version clears the unsaved-changes mark.
- While a wire, line, polygon or selection frame is being drawn, or an item dragged, finish or cancel it (**Esc**)
  first. In a text field, Ctrl/Cmd+Z undoes the typing in that field instead.

## Wiring {#wiring}

Drawing a wire always starts by choosing its kind in the Elements panel's **Wires** group: **Buswork** (plain
wire), **Overhead line**, **Cable line** or **Object link**. The kind cannot be changed later. An object link's arrowhead
is drawn at the end where you finished it; **Reverse direction** (in Properties, or by right-clicking the link) moves
it to the other end.

The same group also has **Connector arrow**, which is not a wire kind: it is placed like an element and marks where a
line continues off the sheet. Its tail is its terminal, so draw the line from (or to) the tail; Properties sets its
length, direction in degrees and colors.

1. Click a wire kind to arm it.
2. Click a device's **terminal** to start the wire. To start on a busbar or on an existing wire, hold **Ctrl**/**Cmd**
   and click anywhere along it. To start in mid-air, double-click empty canvas.
3. Click to add bends; the wire stays horizontal/vertical.
4. Finish by clicking another terminal, any point of a busbar, or any point of an existing wire (an overhead line can
   only be joined at its two ends). Double-click to end the wire in mid-air.
5. **Esc** cancels the wire in progress.

Right-clicking a device or a wire also offers **Start buswork**, which starts a Buswork wire from it without using the
palette.

Its **Topology** submenu connects two points directly. Right-click near the terminal (or the point of a wire) to start
from, choose an item, then click the terminal, busbar point or wire point to connect to; **Esc** cancels.

- **Connect to…** joins the two into one electrical node without drawing anything. Use it where an imported drawing
  already touches but the connection is missing (the terminal cross stays red).
- **Create wire to…** draws a Buswork wire between the two.

Clicking the middle of a wire splits it there, as when a wire is drawn onto it.

A new wire takes the voltage class of where it starts: the device or busbar, or for a power transformer the winding
whose terminal it starts from (the windings can differ), or the wire it starts on. When that has none (an
autotransformer's tap terminal, an element without a voltage, a start in mid-air), it takes the voltage of where it
ends, and failing that the diagram's default voltage.

Where an edit connects a **Buswork** wire to a busbar (drawing the wire to or from it, dragging its end onto it,
drawing or moving the busbar over the wire's end, **Topology → Connect to…**), a **Junction point** is added on that
connection, with the busbar's voltage class and layer, unless one is there already. Connections that existed before
are not changed, and deleting the wire later leaves the dot.

Joining a wire in the middle of another wire splits it and creates a real junction. Overhead and cable lines get an
automatic name (`Overhead line-12`).

A **Buswork** wire that crosses a busbar, another buswork wire, an overhead or cable line or a link to object of a
different voltage class hops over it: a
**Wire jump** is put into the wire at the crossing, and the wire is cut around it, so the two stay unconnected and the
crossing is visible. The jump over a busbar is one size larger. It doesn't matter how the crossing came about: drawing
the wire, dragging its end or a bend, moving it or the device it is attached to, pasting it, changing its voltage, or
drawing or moving a busbar, an overhead or cable line or a link to object across it. The buswork wire is always the
one cut, never the busbar or the line; of two buswork wires,
the one you changed. A crossing at the same voltage, or too close to a bend or an end of the wire for the jump to fit,
stays a plain crossing (two buswork wires of the same voltage get a jump too with **Wire jumps at same-voltage
crossings** in [Settings](#settings)), and crossings on lines an edit didn't touch are left as they are. The jumps are part of the
same edit, so **Ctrl+Z** undoes them together; a jump left behind when its wire is moved away stays until deleted.

### Different voltage classes {#voltage-mismatch}

The editor never silently connects two different voltage classes. When an edit would make such a connection, it
first asks **Connect different voltage classes?**, naming the classes and the number of connection points. This
covers finishing a wire on a terminal, busbar or wire, **Topology → Connect to…**, placing, dropping, moving,
rotating or pasting devices onto something, drawing, moving or reshaping a busbar over wire ends or terminals, and
dragging a wire end onto something.

- **Connect** makes the edit with those connections.
- **Connect and set class** makes the connections and gives the class chosen in **Voltage class** (one of those
  named) to everything joined at those connection points, as [**Fix voltage class**](#trace) does: through every
  switch, up to the transformers, whose winding facing them takes it too. One **Undo** reverts both.
- **Don't connect** (also **Esc**) makes the same edit without them: those ends stay free and their crosses are red.

A class counts per terminal (a power transformer's terminal has its winding's voltage), and something with no
voltage class (an autotransformer's tap terminal, a decorative element) connects to anything. Connections that
already exist are kept, and an `.svg`/`.xsde` import or **Repair diagram** connects as before, since real diagrams
join different classes in many places.

### Editing a wire {#editing-wire}

Select a wire to show its handles (a click within a few pixels of a wire counts as a click on it):

- Drag a square handle to move a bend; the wire stays orthogonal.
- Drag a round handle (the middle of a segment) to add a bend there, or double-click the wire.
- Click a bend handle and press **Delete** to remove just that bend.
- Right-click a wire → **Delete segment** removes only the segment under the cursor.
- Right-click the node where exactly two buswork wires of the same voltage class meet, with no device or busbar on it → **Merge buswork** makes them one wire: the one with the lower id runs on through the other's points, and the node is removed. Undo reverses it.
- To merge more wires at once, or to choose which ID the merged wire keeps: select the buswork wires (they must join end to end in one line, of one voltage class, with nothing else connected where they meet), right-click one of them → **Merge buswork…**, choose the ID and click **Merge**. The kept wire keeps its name, attributes and bindings and runs through the others' points; the other wires and their bindings are deleted. When the wires can't be merged, the menu item is disabled.

A wire end that is not attached to anything is allowed; you can connect it later by dragging its hollow square end handle
exactly onto a device terminal, another wire's end, a busbar or another wire's line (that wire is split there into a
T junction; an overhead line is never tapped mid-span).

A wire end attached to a device terminal can't be dragged, so it is never torn off by accident. The exception is an
end whose connection point lies off the device's terminal (an imported drawing can leave a wire stopping short of a
transformer's lead, for example): its end handle is shown in amber. Drag it onto the terminal; the connection is kept
and every wire ending at that point follows. The handle disappears once the point is on the terminal.

A wire end that taps a busbar has a hollow square handle too: drag it along the busbar to move the connection point,
for example to arrange feeders. The busbar port and every wire ending at that point follow, the wire stays orthogonal,
and the point never lands on another connection point of the busbar.

When you open or import a diagram, the editor looks for such points itself: connection points up to 20 units off a
device's terminal, used by that one device only and carrying only buswork. If it finds any, it lists them and asks
**Move onto terminals** (each point moves onto its terminal and the buswork ends follow; the devices stay where they
are; one step of Undo) or **Leave as is** (the amber handles stay for fixing them one by one).

## Wiring {#wiring}

- Every device has a fixed number of connection points, defined by its shape: for example a breaker or a
  disconnector has two, a ground switch has one, and an enclosed substation has four, one in the middle of each
  side of its box (it is fed from whichever side the line arrives). They exist as soon as the device is placed and
  cannot be added or removed by the user.
- Several wires attached to the same terminal share it.
- Dropping a device so that one of its terminals lands exactly on a wire, a wire end or a busbar connects it there.
  A terminal that is only close to a wire still needs a wire drawn to it.
- A busbar gets one terminal for each connection point along it. Anything whose end lies exactly on the busbar is
  connected to it: a wire ended on it, a device terminal placed on it, or wire ends the busbar is drawn or moved
  over. A wire that only crosses a busbar is not connected. (A topology processor treats all of a busbar's terminals
  as one electrical node.)
- Rotating, mirroring or moving a device in Properties takes its connections along.
- Dropping a two-terminal device (a breaker, a wire jump…) onto a wire so that both its terminals lie on it puts it
  into the wire: the wire is cut out between the terminals and each piece ends on one of them.
- The same holds the other way round: a wire you draw, or whose path you change (dragging an end or a bend, moving
  it), over a device terminal is split there and connected to it, and drawn through a two-terminal device it is cut
  out between its terminals. A wire is not connected to the device it starts or ends on this way, and a wire you
  don't touch is never connected to terminals already lying on it.
- Deleting a wire leaves the devices' terminals as they are. Deleting a device also deletes the wires attached to
  it, except a device sitting in a wire (one wire on each terminal, continuing each other through it): deleting it
  joins the two wires back into one.
- **Settings → Show nodes** marks every electrical connection point on the canvas with a small cross, green when
  something is connected there and red when it is free (a terminal with nothing on it, or a wire end left in
  mid-air), which is useful for checking that things are really connected.
- The **Connections** section in Properties lists, for a selected device or busbar, each of its ports with the node
  it sits on (id and coordinates) and everything else attached there; for a selected wire, the same for its two ends.
  A port with nothing attached shows *not connected*, a wire end *free end*. A busbar port with nothing attached
  that isn't at either end of the busbar (left behind where a wire used to end) has a red bin button that removes it. Click a listed item to highlight it
  in amber on the canvas (the view pans to it when it is out of sight); the selection and Properties stay as they
  are, and clicking it again, or selecting anything, clears the highlight. To open its properties, select it on the
  canvas. Click the node's coordinates to center the canvas on that point (a ring flashes there).
- The scissors icon after a listed item disconnects just that item from this connection point; everything else
  there stays connected. So that a repair does not reconnect them (it joins anything lying exactly on a
  connection point, see [Repairing a diagram](#repair)), the two are also pulled apart: a detached wire end is drawn back one
  grid step along its wire (and shows as a red free end), a device touching another device or a busbar directly
  steps one grid step away from it, and a busbar point is dropped with the rest moved one step off the busbar.
  **Ctrl+Z** undoes it.

### Tracing {#trace}

Right-click a wire, busbar or device → **Trace** to highlight everything electrically joined to it, starting at the
connection point nearest the click (on an open breaker, the side you clicked). Wires, busbars and devices the trace
reaches are drawn orange; a device it can't pass is drawn red.

- **Respect switch states** (on by default): a breaker, disconnector or other switching device passes only when
  **Close**; **Open**, **Intermediate** and **Faulty** stop the trace, and so does a withdrawable device not racked in (any
  position but Service). It then shows what's energized from that point. Turn it off to see the whole network as
  drawn.
- **Through transformers** (off by default): a power transformer stops the trace, so it stays on one voltage level.
  Turn it on to continue through its windings to the other levels.
- Wires and busbars always pass, and so do devices with no state (fuses, current transformers, wire jumps…); a
  single-terminal device (a ground switch, a ground) is reached but leads nowhere.

- **Several sources:** while a trace is shown, **Trace** on another wire, busbar or device adds it as one more
  starting point (say, the second line feeding a substation); the trace then shows everything reachable from any of
  them. **Clear trace** removes the whole trace, all its starting points.
- **Dim the rest** fades everything the trace didn't reach, so with switch states respected and transformers passed
  the parts with no supply stand out.

A bar at the top of the canvas shows how many items the trace reached (and from how many sources) and has the switches
and a close button. The
trace follows your edits (opening a breaker in Properties cuts it at once). Right-click → **Clear trace**, the bar's
close button or **Esc** (with nothing selected) removes it. It is only a view: it isn't saved or undone.

**Fix voltage class** (right-click a device or wire that has a voltage class; not a transformer) gives its class to
everything electrically joined to it on its voltage level, as a trace with **Respect switch states** off and
**Through transformers** off finds it: through every switch, open or closed, up to the transformers. Devices,
busbars and wires it reaches take the class (things with no voltage class, such as decorative shapes, are left
alone), and so does the winding of each transformer that faces them; the transformer's other windings keep theirs.
Use it on a device whose class is right to fix a feeder imported or drawn with a wrong or unknown one. It is one
edit: **Undo** reverts all of it.

## Custom elements {#custom-elements}

Custom elements are predefined groups (for example a breaker with its disconnectors and ground switches) that you
place like a single element.

- They are listed in the Elements panel's last group, **Custom elements**. Arm one and click the canvas to place a
  copy of the whole group; its wires and connections come along.
- To create one, select the items, right-click → **Save as custom element…**, and enter a name. If the name is taken,
  the dialog offers to overwrite it. The new element appears in the palette at once.
- They are stored as ordinary `.xsld` files in the server's custom-elements folder, so they can also be edited by
  opening the file as a diagram.

## Objects {#objects}

When bindings to a SCADA system are turned on in the configuration (see [Bindings](#configuration-bindings)), the
left rail has an **Objects** button. The panel shows the system's objects, as RSDU's Adjust does, inside the editor:
nothing else needs to be installed or started.

- **Tree** (upper part): the system's sections. Expand a node with its arrow or a double-click. A section with a
  database icon has a catalog (for example equipment), loaded from the database when you first expand it; a large
  catalog takes a few seconds ("Loading…"). Catalog nodes show their type on the right; hover a node to see its
  type and alias. The configuration may limit the tree to chosen branches (`rsdu.sections`, see
  [Bindings](#configuration-bindings)).
- **List** (lower part): the objects (parameters) of the selected catalog node, with **Name**, **Type** and
  **Class**. Click a column header to sort by it, again to reverse the order. The count is shown below. A list can
  hold tens of thousands of objects; it scrolls smoothly.
- **Search**: select a section (or anything inside it), type at least 2 characters of a name and press Enter. The
  search covers the section's catalog and all its objects, ignoring case; it shows up to 100 matches, half from the
  catalog and half from the objects when both have many, and says when there are more. Each match shows its type, as
  the tree and the list do (*catalog* or *object* when it has none). Click a match to show it in the tree and list;
  **×** goes back to the tree.
- **Reload** (the circular arrow) reads everything again from the database, for example after objects were added
  in the SCADA system. Expanded sections stay expanded.
- **Errors**: when the database can't be reached, the panel shows the message where the data should be, with a
  **Retry** button.
- **Dragging**: sections, catalog nodes, objects and search matches can be dragged. Drop one on an element or digital device to
  bind it (see [Binding an object](#binding-objects)).

The panel keeps its tree, selection and search while you switch to another panel.

## Properties {#properties}

Select a single item to edit it in the Properties panel:

- **Devices**: name (the caption icon beside it adds a text label with the name, linked to the device and placed to
  its right, or, when it would run past the diagram's right edge, to its left (right-aligned), or else above it: size
  10, left-aligned, bottom anchor, Arial, white; disabled once a label is linked to the device),
  voltage class, state (for switching devices), orientation and mirror, **Size** (the xsde2svg size
  step: 0 is the library size, each step √2 larger; its terminals and wires move along), **Leads** for breakers,
  disconnectors and fuses (xsde2svg's lead distance 2, 3 or 4: the terminals end up that many grid steps apart when
  **Snap to grid** is on, or that many times 10 when it is off, scaled by the size step; the grid step in force when
  you pick it is used, and later grid changes leave it alone. With snapping on, only lengths that put both terminals
  on grid points without moving the device are offered, so with a grid of 10 there is no 3. The body keeps its size.
  The current spacing is always listed, as its own entry when it matches none of them), and shape-specific fields
  (for example a transformer's windings or a lamp's colours).
- **Wires**: name and voltage class. A **link to object** has the same caption icon beside its name as a device: it
  adds a text label with the name, linked to the link and placed to the right of its route (or left, or above, as for
  a device); deleting the link deletes the label.
- **Text labels**: text, size, anchors, **Font style** (bold, italic and underline buttons, lit when on), colour, font,
  and the element or link to object it belongs to.
  An `.xsde`/`.svg` import keeps a caption's bold, italic and underline.
- **Lines** (decorative line, type 1): colour, width, line style and Modus **Composite styles**. **Add style…** gives a
  line a style, **×** removes one. The styles listed in the configuration's [`line_halos`](#configuration-line-halos) are drawn as a coloured halo
  under the line, as xsde2svg draws them; each has a colour swatch to change its halo colour on this line, and a reset
  button back to the configured colour. A line imported from `.xsde`/`.svg` keeps all its styles; those not in
  `line_halos` are marked "not drawn" and only kept.
- **Digital devices**: SCADA name, default value and unit.
- **Bar instruments**: see [Bar instrument](#bar-instrument).

The voltage class list includes the server's standard voltages; choosing one that the diagram doesn't have yet adds
it. The last voltage chosen becomes the default for new elements. Voltage lists are sorted by voltage, not
alphabetically: a name is read as a number with its unit ("400 V" comes before "6 kV", "6,3 kV" after it), in the order
`editor.voltage_order` sets ([sld-editor.yaml](#configuration-editor)). A name that isn't a voltage comes last.

### Bar instrument {#bar-instrument}

A bar instrument (type 320008) shows one measured value as a bar along a track from **Min** to **Max**. Its setpoints
can mark warning and alarm zones on the track, and the bar and its value text take the colour of the zone the value is
in. SCADA fills the value at run time; the editor's own **Current value** is only a preview.

While a bar instrument is selected, a small square sits at its max end. Drag it along the bar to change the length:
the min end stays put, the length snaps to the grid (whole units with snapping off) and never gets shorter than two grid
steps; moving across the bar does nothing. The bar is redrawn as you drag, and one drag is one step of [undo](#undo).
**R** switches a selected bar between horizontal and vertical about its min end; mirroring doesn't apply. It moves,
copies, groups, changes layer and is found by [Find](#find) like any other item.

Properties:

- **SCADA name**, with the button that adds its name as a text label beside it; **Unit**; **Decimal places** of the
  value text (also the binding's precision).
- **Current value**: a number, and a slider from 5 % below Min to 5 % above Max. The bar is redrawn as you move it, so
  you can check every zone and the overflow marks. A value outside the range is allowed: the bar stays full (or empty)
  and an arrow at that end of the track shows the overflow in the alarm colour.
- **Range**: **Min**, **Max** and **Origin**. The bar grows from the origin (Min when empty), so with Min −50, Max 50
  and Origin 0 a negative value fills to the left of (below) 0. The scale, when shown, writes Min, Max and the origin.
- **Setpoints**: **Low alarm (LA)**, **Low warning (LW)**, **High warning (HW)**, **High alarm (HA)**, each optional,
  and the **Deadband**. Under each setpoint is its own binding row (when the SCADA system offers setpoint bindings):
  drop an object on it and SCADA's setpoint replaces the one typed here at run time.
- **Look**: **Orientation**, **Length**, **Thickness**, **Value font size** (px), **Show value**, **Show scale**, **Show zones** and the
  **Colours** of the track and of each zone, each with a reset button back to the [configured](#configuration-bar-instrument)
  colour.
- The layer and the **Bindings** group, whose **Parameters** row binds the measured value.

Zone rules: the value is in the alarm zone below LA or above HA, else in the warning zone below LW or above HW, else
normal; a setpoint left empty is skipped. The **Deadband** is passed to SCADA, which uses it so that a value hovering at
a setpoint doesn't flicker: it leaves a zone only once it is back past the setpoint by the deadband. When SCADA has no
data or bad quality for the value, the bar and text are drawn in the *bad* colour.

The values must be consistent: Min less than Max; every setpoint and the origin between Min and Max; LA ≤ LW ≤ HW ≤ HA
(empty ones skipped); Deadband, Length, Thickness and Value font size not negative. A field that would break this is marked red with the
reason and not applied. A diagram whose file already holds inconsistent values opens with a warning naming the
instrument, and its Properties show the problem at the top.

### Electrical parameters {#electrical-parameters}

The collapsible **Electrical parameters** group in Properties stores nameplate data in the diagram file, for the CIM
export. Every field is optional: leave it empty when the value is unknown. Names and units follow CIM:

| Item | Parameters |
|---|---|
| Overhead and cable lines | length (km), R, X (Ω), B, G (S) for the whole line, and zero-sequence R0, X0, B0, G0 |
| Power transformer | per winding: rated voltage (kV), rated power (MVA), R, X (Ω), G, B (S), clock number (0–11) |
| Booster | rated power, rated voltage, R, X |
| Generator, synchronous compensator and motor | rated power, rated voltage, min/max P (MW), min/max Q (Mvar) |
| Capacitor, capacitor bank, shunt reactor | nominal voltage (kV), B and G per section (S), sections in total and in service |
| Reactor, choke coil | R, X |
| Switching devices and fuses | rated current (A) |
| Busbar | peak current (A) |
| Link to object (energy consumer) | P (MW), Q (Mvar) |
| Load | P (MW), Q (Mvar) |
| Network infeed | min/max P (MW), min/max Q (Mvar) |
| Static var compensator | capacitive and inductive rating (Ω), slope (kV/Mvar) |

Copying a device copies its parameters. When a line is split (a tap, or a busbar laid across it), the original
piece keeps the parameters and the new piece starts empty.

Sources (generators, synchronous machines, network infeeds) also carry what a power flow needs: whether the voltage
values apply at the terminal or behind the internal impedance, voltage and angle, the voltage setpoint, P and Q
(positive is consumed, as for a load: a producing source has negative values) and the impedance R, X, R0, X0, or **Ideal** for a source without any. Loads have a nominal
voltage and voltage exponents, shunts a zero-sequence B, transformer windings a **tap ratio**. The diagram's
**Frequency** is in Properties when nothing is selected. The CIM export does not use these yet.

### PSCAD parameters {#source-parameters}

An item (or the diagram) that was imported with its original data shows it in Properties, in the collapsed group
**PSCAD parameters**: every parameter as the source file wrote it, with its value and its unit in two fields (a value
that is no plain number, such as an expression, stays whole in the value field). The values, units and script texts can
be edited, and undo covers it. They are the imported record only: they change nothing in the drawing, and the item's
own fields (rating, voltage, impedance, ...) are edited in their own groups, not here. The group is kept when the item
is copied and saved, and stays with the piece keeping the id when a line is split.

### Bindings {#properties-bindings}

A device, digital device, text label or wire can be bound to objects of a SCADA system (for example RSDU), as RSDU's
own scheme editor binds them: a label usually opens a panel or scheme (**Jumps**), a wire stands for a line segment or
bus section (**Equipment**). The collapsible **Bindings**
group in Properties shows and edits these bindings. It appears only when bindings are turned on in the configuration
(see [Bindings](#configuration-bindings)). With bindings off the group is hidden, but bindings stored in a diagram are
kept when it is saved.

| Row | What it binds |
|---|---|
| Equipment | the equipment the item stands for |
| Parameters | the main measured value or state shown by the item |
| Additional parameters | a second value |
| Jumps | a scheme, panel or report opened from the item |
| Low alarm (LA) … High alarm (HA) | a bar instrument's setpoints, shown under each setpoint field ([Bar instrument](#bar-instrument)); offered only when the system has them (RSDU: the `VS_REGIM` rows `SETPOINT_LA`, `SETPOINT_LW`, `SETPOINT_HW`, `SETPOINT_HA`) |

Each row shows the bound object's name (its key when the name is unknown; hover to see the key), its type and the
system's name as a tag, and lets you change:

- **Option**: how the value is read, from the system's list (grouped by kind of value).
- **Scale**: a whole number other than 0; 1 when unset; a negative scale inverts a discrete value. A value that isn't
  allowed is marked red and not kept. Press Enter or leave the field to apply it.
- **×** removes that binding.
- The tree icon shows the object's full path in the system's object tree, from the root down to the object (for
  example *company / branch / substation / bay / switch*); click it again to hide it.

An empty row reads "Drop an object here from the Objects panel". Dropping an object on a row binds it as that row's
kind (see [Binding an object](#binding-objects)). A binding made with another system than the configured one shows a
lock: it is kept, but can't be edited or exported.

Below the rows:

- **Precision**: the number of decimal places of a shown value, 0 to 10 (0 = unset).
- **Features**: the system's display features; tick the ones the item uses.
- **Component type**: the system's type the item is exported as (RSDU: `VS_TCOMP`). *By shape* (the default) takes the
  type that stands for the item's shape, or `bindings.rsdu.component_types` / `wire_types` from the
  [configuration](#configuration-bindings); RSDU has some types with no shape of their own (a kiosk substation, a
  cable joint, a point), which an [import](#bindings-import) sets here.
- **Remove all bindings** removes the item's bindings of the configured system, its precision and its features. It
  asks once more before it acts. Bindings of another system stay.

Every change is one step of [undo](#undo) and is saved with the diagram.

With nothing selected, the **Bindings** group shows the diagram's own **Scheme** (the system's scheme it is exported
to; link or change it there, see [RSDU schemes](#rsdu-schemes)) and **Object**: the object the whole diagram is bound to, for example its substation. Drop an object
on the **Object** row to set it; **×** clears it. **Refresh bindings** is there too (see
[Refreshing bindings](#bindings-refresh)).

#### Binding an object {#binding-objects}

Open the [Objects](#objects) panel and find the object in its tree, list or search.

- **Drop it on an element, digital device, text label or wire on the canvas.** The editor selects the item, reads the object from the
  database and opens **Bind object**. The window shows:
  - the object's name and type;
  - **Auto** (chosen when the system proposes anything): every binding the system proposes for the object, as RSDU's
    scheme editor's automatic choice does, each with a checkbox; untick the ones you don't want. See
    [Automatic binding](#binding-auto);
  - or one binding kind, with the system's suggestion marked:
    - equipment for an object of the equipment tree;
    - **Jumps** for a scheme, frame, panel or report;
    - **Parameters** for a measured value;
  - the **Option**, preset as the system's own scheme editor does: a complex object for equipment and jumps;
    instantaneous state for a state or enumeration value; instantaneous value otherwise. Choosing another kind resets
    the option to that kind's default.

  If the item already has a binding of a chosen kind, the window says which one **Bind** replaces. **Bind** writes
  every chosen binding in one step (one undo reverts it). **Cancel**,
  Escape or a click outside closes it without a change. Dropping anywhere else on the canvas does nothing.
- **Drop it on a row of the Bindings group** in Properties to bind it as that row's kind directly, without the
  window. The option is the suggested one when the kind matches, else the kind's default.

An object that can't be bound (a section of the tree) or can't be read shows the error, and nothing changes.

#### Automatic binding {#binding-auto}

**Auto** proposes what RSDU's scheme editor proposes with its automatic choice ("Автовыбор") for the dropped object:

| Dropped object | Proposed bindings |
|---|---|
| a scheme, frame, panel, report or journal (an information view or a device panel) | **Jumps**: the object |
| a switching device (a breaker, disconnector, grounding switch, recloser… or any switch type) | **Equipment**: the device; **Parameters**: its position; **Additional parameters**: its withdrawable part's position, when it has one |
| any other equipment | **Equipment**: the object |
| a switch position measurement | **Parameters**: the measurement; **Equipment**: its device; for a withdrawable device also **Additional parameters**: the withdrawable part's position |
| the position of a withdrawable part | **Additional parameters**: the measurement; **Equipment**: its device; **Parameters**: the device's position |
| another measurement | **Parameters**: the measurement |

Measurements get the option by their kind of value (state or enumeration: instantaneous state; otherwise
instantaneous value), equipment and jumps a complex object. A measurement listed in several measurement lists (for
example the switch positions and their archive) is taken from the first list, as RSDU's own schemes store it. For
an object without a type the system knows (for example a data acquisition parameter) **Auto** proposes nothing and
the window starts with a binding kind instead.

#### Refreshing bindings {#bindings-refresh}

A binding stores the object's name, type and identifier as they were when it was made. **Refresh bindings** (in the
diagram's Bindings group) reads every object bound in the diagram from the database again and updates them in one
step (one undo reverts it). It then reports how many objects it checked, how many bindings changed, and the bindings
whose object no longer exists, with the item and kind. **Select** selects that item to rebind or remove it. Refresh
never removes a binding. Objects are read table by table, so even a diagram with a thousand bindings takes seconds;
if the database doesn't answer within two minutes, Refresh stops with an error and changes nothing.

Copy, paste and Alt-drag keep bindings, precision and features: several pictures may show one object. A
[custom element](#custom-elements) never has them: saving a selection as a custom element and placing one from the
palette drop them.

#### Bindings overview {#bindings-overview}

The **Bindings overview** button on the left rail opens a table under the canvas. Drag its top edge to change its
height. It lists every element that is expected to be bound and every digital device, with the id, the name, the type
and, per binding kind, the name of the bound object (`—` when there is none). Drawing shapes and connection helpers
(lines, rectangles, circles, arcs, polygons, arrows, containers, pictures, roads, junction and connection points,
forks, wire jumps, cable connectors and joints, ground terminals, chassis) are not expected to be bound. They are
listed only when they carry a binding anyway, and so are text labels and wires.

The overview is there also when [bindings](#configuration-bindings) are off: it then lists the items with their id,
name and type only, without the binding columns and without the controls about gaps and removing bindings.

The two buttons beside the counts switch between two views:

- **Table**: one row per item.
- **Tree by hierarchy**: the items grouped by the diagram's functional hierarchy (see below).

#### Hierarchy tree {#hierarchy}

The tree view shows the functional hierarchy: voltage levels, in each the busbar systems and the **connections** (what
links one line, transformer, generator or other element to the busbars, with its breakers, disconnectors, instrument
transformers…), and under each connection its elements, as rows with the binding columns (hidden when bindings are off).
A group shows its **name** first (a connection is named after its line, transformer or generator; a busbar system after
its busbar; a level after its voltage class, with its busbar's name added when several levels share a class), and the
reference designation second, only in a diagram that uses designations. Items in no connection sit in their own group.
A transformer's two paired connections each sit in their own voltage level, pointing to the other side (`⇄`).

With no saved hierarchy the tree shows the **proposal** that **Build hierarchy** would make, marked *not saved*;
**Save hierarchy** (or **Build hierarchy** in the import log) writes it. Building creates levels, busbar systems and
connections and assigns the elements that belong to one; it renames nothing (it only fills the empty name of a level, busbar system or connection
that has elements, never a name that is set), never moves an element that already has a
connection (pinned or not), and where its proposal differs from what is saved it only lists the differences. Editing
is disabled until the hierarchy is saved.

Under each voltage level a group **Unassigned** appears, only while it holds elements: everything not in a connection (the shared runs of a
breaker-and-a-half diameter or a filter group, elements the topology can't place, elements you put there). Elements in no
voltage level have their own **Unassigned** group at the end of the tree. Hovering a row, or the group, marks the element
on the canvas, and selecting on the canvas opens the tree to it. Distribute the pool by dragging (all the selected
elements, when you drag a selected one): onto a connection, which moves them there. Dropping on a voltage level opens a
small menu at the drop point: **New connection from these…** (kind and name in the menu) or **Leave unassigned**. Each
drop pins only the dropped elements. Dropping on **Unassigned** puts them there, pinned without a connection, so **Build
hierarchy** leaves them alone; **Release pin** (right-click) returns them to normal. Everything has a menu too: an
element's (one or several selected) offers **Move to connection…**, **New connection from selected**, **Move to
Unassigned** and **Release pin**; a voltage level's offers **New connection…** (empty), **New connection from selected**
and **Delete empty connections**. The kind and name are asked in the menu itself. **New connection from selected** never guesses the voltage level: it is the level the elements are in; for elements in no level the form also asks for the level (preselected when some of the elements are in one level, for you to confirm); for elements in different levels it is refused (a connection belongs to one voltage level, and a transformer has a paired connection on each side).

The **Table** and **Tree** tabs switch the views. The overview and the canvas are separated by a splitter you can drag, so the diagram stays visible while you distribute.

- Rename a connection in place: double-click its row, or select it and press **F2** (Enter keeps the name, Esc drops
  it). Right-click a connection for **Kind, code, number…**, **Merge into…**, **Split off the selected elements** and
  **Delete**; right-click a voltage level for **Delete empty connections**. A merge is refused, with the reason, across
  levels, with a busbar system, and for a transformer's paired connection; Delete is refused while the connection holds
  elements (move or release them first). An empty connection you made or edited by hand stays, dimmed, until you delete
  it; an empty one nobody touched, or one holding only drawing helpers, is hidden and dropped by the next hierarchy edit
  or Save hierarchy. Opening the tree never changes the diagram. Drawing helpers (junction points, grounds,
  connectors) are not equipment and never belong to a connection: a saved function on one is ignored and cleared by the
  next hierarchy edit. The pool holds equipment only; a helper with a binding is listed, read-only, under the connection
  it touches, and one without a binding is not shown.
- **Move elements** by dragging them (all the selected ones, when you drag a selected one) onto a connection or a voltage
  level, or right-click → **Move to connection**. Moving never renames. In a diagram that uses designations you are asked
  whether to rename the moved elements the way Enumerate would; one with SCADA bindings, a CIM identity or an export
  behind it starts unchecked.
- A **guessed** feeder shows its mark with **Confirm** and **Flip incoming / outgoing**. Pinned rows show a pin; the pin
  on a connection releases all its pins; right-click → **Release pin** on an element.
- In a diagram that uses designations an element whose name doesn't start with its connection's designation is marked
  `≠` (see **Check names**). Names that aren't designations are never checked this way.


- **Unbound** chooses what counts as a gap: *no binding at all*, or no binding of one kind (for example no
  **Parameters**). The header counts the listed items and the gaps.
- **Unbound only** shows only the items with that gap; **Filter** keeps the rows whose id, name, type or a bound
  object's name contains the text.
- Click a column header to sort by it; click it again to reverse.
- **Highlight unbound** marks every visible item with the gap on the canvas with a dashed amber frame. The frames
  follow every edit and are never saved.
- Click a row to select the item and centre the canvas on it; Properties shows it, ready to bind. Ctrl-click (Cmd on
  macOS) adds a row to the selection or removes it. Rows of selected items are highlighted, also when you select on
  the canvas.
- **Remove** with the kinds ticked, then **from selected**, removes those kinds' bindings from every selected item in
  one step (one undo reverts it). Precision and features stay.
- **CSV** downloads the rows as shown (filtered and sorted) as a CSV file that spreadsheets open with Cyrillic intact.

#### Import bindings from RSDU {#bindings-import}

A diagram linked to an RSDU scheme (see [RSDU schemes](#rsdu-schemes)) can take the bindings that scheme holds, for
example after its `.xsde` was imported. **Import bindings from RSDU…** in the diagram's Bindings section reads them;
save the diagram first, since the link of the saved file is read. Nothing changes in RSDU.

Each scheme component is matched to the element, digital device, text label or wire whose id is the component's name. The component's
regime gives the kind (*Equipment*, *Parameters*, *Additional parameters*); a *Parameters* binding to a scheme, frame, panel or
report with the complex option is a **jump**. Its option, scale, precision, features and component type come along, and the object
names are read again. The scheme's own object becomes the diagram object.

The [Bindings overview](#bindings-overview) then shows what will change: only the items whose bindings differ, each
kind with RSDU's binding (with option and scale when it differs from the file's; amber when it differs), and
precision · features. The file's own bindings show in Properties when you select the item:

- **New**: the file has no RSDU binding for the item.
- **Differs**: both have bindings and they differ.
- **Not in RSDU**: the file binds an item the scheme has no component for; its RSDU bindings will be removed.
- A warning under the type shows when RSDU's component type is of another shape.

While the import is open, Properties of a selected element, digital device, text label or wire also shows **In RSDU
(import)**: its status and what RSDU holds for it per kind (name, ref, option, scale) with precision · features, the
values that differ from the file's in amber.

**Apply** makes the diagram's RSDU bindings, precision, features and diagram object those of RSDU, in one step (one
undo reverts it); other providers' bindings stay. **Cancel import** goes back to the overview and changes nothing. The summary link lists the components with no item of
their id in the diagram (for example a symbol the `.xsde` import doesn't convert yet) and the rows that were
skipped (a component name that is not an id, an unknown regime, a second binding of one kind, an object that no longer
exists).

### Layers and voltage classes {#layers}

With nothing selected, Properties shows the diagram's **Layers** and **Voltage classes** (name, colour, how many items
use it). An element or wire without a voltage class is drawn grey.

Layers group items so they can be shown or hidden together (for example disconnectors, ground switches or CTs) and
set what is drawn on top. Every element, wire, text label and digital device is on exactly one layer; the base layer
always exists.

- **Add**, rename or delete layers. Items on a deleted layer move to the base layer. The `#` column counts the items
  on each layer.
- **Z** is the drawing order: a layer with a higher Z is drawn over one with a lower Z, both on the canvas and in the
  saved SVG. Layers with the same Z (all of them start at 0) are drawn together as usual: devices, then wires, then
  indicators, then text.
- The eye button hides a layer while you edit: its items are not drawn and cannot be clicked, selected or wired to.
  This is only a view setting; it is not saved and does not change the export.
- **New items go on** picks the layer that newly drawn or placed items (including custom elements) start on. Copies
  keep the layer of their original.
- To move items to another layer, select them and pick the **Layer** in Properties; with several items selected it
  moves them all.

The saved SVG marks every item that is not on the base layer with `data-layer` and lists the layers in a `<metadata>`
block, as xsde2svg does, so a viewer such as ctrlroom can switch layers on and off. Importing an xsde2svg SVG keeps its
layers; a layer number the file uses without naming it is added as "Layer N".

### State colors {#state-colors}

**State colors**, after **Voltage classes**, sets the fill of switching devices in each state (Open, Close,
Intermediate, Faulty) for this diagram. The colors are saved in the diagram and used on the canvas and in the saved SVG
(`data-fill`). A diagram starts with the server's `state_colors` and takes a copy of them when it is first saved, so
changing the configuration later does not recolor it. A color that differs from the configured one is outlined in
amber; hovering it shows the configured color.
Fault passage indicator colors stay in the configuration. The saved SVG carries them for each state too, and a
power flow direction indicator carries its arrow for each direction, so a viewer such as rdss-dms can show their live
state.

## Settings {#settings}

Grid spacing, **Snap to grid**, **Show grid**, **Show nodes** and the diagram's default voltage. These are saved with
the diagram.

**Wire jumps at same-voltage crossings** (its default is `editor.jump_same_voltage` in
[sld-editor.yaml](#configuration-editor), off unless set) puts a **Wire jump** also where two buswork wires of the
same voltage class cross without a connection (see [Wiring](#wiring)). It applies to buswork drawn or changed from
then on: switching it on or off doesn't change anything already on the diagram.
Busbars, overhead and cable lines and links to object of the same voltage stay plain crossings.

![Settings panel](images/EditorSettings.png "The Settings panel")

## Configuration {#configuration}

These files are for whoever installs and runs the editor. `sld-editor.yaml` lives in the `config/` folder, the
converter's `xsde2svg.yml` and `workplace.xml` in `assets/` (`backend/config/` and `backend/assets/` in the source
tree). Relative paths inside them are resolved from the folder the editor is started in. The release archive comes
with a ready `config/sld-editor.yaml`; in the source tree it is not stored in git: copy `sld-editor.example.yaml` to
`sld-editor.yaml` next to it, then change the copy.

Behind a reverse proxy, run the proxy on the same machine and have it pass the client's address, so the history and
the "Also open by" message show real IP addresses instead of `127.0.0.1`. The editor trusts `X-Forwarded-For` /
`X-Real-IP` only from a proxy on the same machine. For nginx:

```nginx
location / {
    proxy_pass http://127.0.0.1:8099;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

### sld-editor.yaml {#configuration-editor}

The editor's own settings, read once at startup: restart the editor, then reload the page, after changing them. The
exceptions are `user_guide` and the two `xsde` files, which are read again on every use. A mistake in `palette`,
`hot_keys`, `letter_codes`, `designations`, `cim`, `line_halos`, `bar_instrument` or `bindings` stops the editor at startup with a message naming it.

| Key | What it sets |
|---|---|
| `server.bind` | Address and port the editor listens on, e.g. `0.0.0.0:8099`. |
| `logging.level` | Server log detail: `trace`, `debug`, `info`, `warn` or `error`. |
| `diagrams.dir` | Folder where diagrams are stored (the File panel's root), with their rendered `.svg` and [tracing images](#tracing-image). |
| `custom_elements.dir` | Folder whose `.xsld` files make the palette's **Custom elements** group. |
| `pscx.ports` | Port table of the PSCAD `.pscx` import: where each PSCAD library component connects. Checked at startup; empty = no table. |
| `pscx.import` | What each PSCAD component (`library:name`) becomes: `kind` (`transformer`, `source`, `load`, `capacitor`, or `placed`: the symbol alone, unconnected) and `shape`, the symbol's code. Checked at startup against the port table and the symbols. Components not listed aren't drawn. |
| `user_guide` | This guide's Markdown file; the Russian build shows `USER_GUIDE.ru.md` next to it. Empty hides **Help**. Pictures live in the `images/` folder next to it and are written `![alt](images/x.png "Caption")` (png, jpg, gif, webp or svg); the caption is optional. A translated guide shows `x.ru.png` in place of `x.png` when it exists, otherwise the shared picture. |
| `xsde.config` | `xsde2svg.yml` used by `.xsde` import (see below). Empty uses the converter's built-in copy. |
| `xsde.workplace` | `workplace.xml` used by `.xsde` import (see below). Empty: each file's own colors only. |
| `elements.libraries` | Element-library XML files (shapes, terminals), merged in order; a later file overrides a shape of an earlier one. |
| `editor.grid_spacing`, `snap`, `show_grid`, `background` | Defaults for a diagram that hasn't saved its own (see [Settings](#settings)). |
| `editor.voltage_order` | Order of voltage lists, by the voltage a class name reads as: `ascending` (also when absent) or `descending`. Names that aren't a voltage come last. Any other value stops the editor at startup. |
| `editor.jump_same_voltage` | Default of **Wire jumps at same-voltage crossings** (see [Settings](#settings)), `false` if absent. A new diagram keeps its own copy; an older or imported one without its own uses this value. |
| `voltage_colors` | Standard voltage classes (`name`, `color`) offered for new classes and by **Match preset colors…**. A CIM import can add to it ([Voltage classes of a CIM import](#cim-voltage-colors)). |
| `voltage_color_tolerance` | How close (RGB distance, 0–441) a color must be to a standard one to be offered for replacement; 0 = exact only. |
| `state_colors`, `fpi_state_colors` | Open / Close / Intermediate (and, for switching devices, Faulty) fill colors of switching devices and fault passage indicators. `state_colors` is only the starting colors of a diagram: see [State colors](#state-colors). |
| `line_halos` | Composite styles of a line drawn as a coloured halo under it, with their default colours: see [Line halos](#configuration-line-halos). |
| `bar_instrument` | Size, display options and colours of [bar instruments](#bar-instrument): see [Bar instrument](#configuration-bar-instrument). |
| `bindings` | Whether diagram items can be bound to a SCADA system, and the system's connection: see [Bindings](#configuration-bindings). |
| `position_states` | Labels of a withdrawable device's racking positions (Service / Normal / Test). |
| `indicators.default_fpi_text` | Text a fault passage indicator shows when it has none of its own. |
| `palette` | The Elements panel: groups (`name`, in display order) and their `items`, each an xsde2svg object type code. |
| `hot_keys` | Placement keys: a letter or digit → a palette item code (`r` and `m` are taken by rotate and mirror). |
| `letter_codes` | IEC 81346-2 letter codes for reference designations: an element shape code → 1 to 3 capital letters, never I or O (e.g. `"41": QA` breaker, `"162": QB` disconnector, `"54": QC` ground switch, `"47": TA` power transformer). A shape left out has no letter code. |
| `designations` | The letters of [reference designations](#designations): `voltage_levels`, a list of `{max_kv, code}` ascending by a positive `max_kv` (a voltage level up to `max_kv` gets `code`; the kV is read from the voltage class name); `fallback_voltage_code`, for a level no row matches; `end_classes`, the element classes a connection exists for (a list of class names; empty: the shipped list; a VT counts only when it is the part's only end), used by [Build hierarchy](#designations) to split a part with several ends; `units`, every unit kind (`incoming_feeder`, `outgoing_feeder`, `generator`, `transformer`, `bus_coupler`, `busbar`, `measuring`, `other`) → `{code, digits}`, `digits` 0 to 3 being the number's zero-padded width. Codes are 1 to 3 capital letters other than I and O. The shipped letters are this project's convention, not ISO/IEC 81346-10. |
| `name_check` | What [Check names](#check-names) leaves out: `skip_shapes`, a list of symbol shape codes (as in `palette`) whose elements' names are never reported as missing, not unique or mixing alphabets. Each must be in a loaded library, given once. Left out: `"7"` (junction point); an empty list checks every shape. |
| `cim.classes` | Export: a symbol shape code, as in `palette` (`"28"` is a link to object) → the CIM classes an element of that shape can stand for, its default first ([CIM export](#cim-export)). A symbol left out is not exported (the startup log names it). Only CIM classes exported alike can be chosen: switches, machines, injections, shunts, auxiliary equipment, or the symbol's own class (the file's comment lists them). |
| `cim.import` | Import: a CIM class → the symbol shape it is drawn with. `Class.variant` picks a symbol by the object's attributes: `SynchronousMachine.condenser`, `SynchronousMachine.motor`, `AsynchronousMachine.generator`, `LinearShuntCompensator.reactor`, `NonlinearShuntCompensator.reactor` (the file's comment says when each applies). A class left out is drawn as a red box with its name ([CIM import](#cim-import)). |

Most single values can also be set by an environment variable named after the key path in capitals, e.g.
`SERVER_BIND`, `DIAGRAMS_DIR`, `XSDE_CONFIG`, `XSDE_WORKPLACE`, `EDITOR_GRID_SPACING` (lists comma-separated, e.g.
`ELEMENTS_LIBRARIES`). The same variables can be written as `NAME=value` lines in a `.env` file in the folder the
editor is started in (blank lines and `#` comments allowed). The order is: `sld-editor.yaml`, then `.env`, then the
environment, each winning over the one before.

### Line halos (line_halos) {#configuration-line-halos}

A Modus `.xsde` line (type 1) can carry composite styles, e.g. `styles="[BadQuality,Перегрузка]"`. xsde2svg draws some
of them as a coloured halo: a wider line in the style's colour under the line itself. `line_halos` lists the styles the
editor draws this way and their default colours. A line gets its styles from an `.xsde`/`.svg` import or from
Properties → **Composite styles** (see [Properties](#properties)).

Each entry has these keys:

| Key | Required | What it sets |
|---|---|---|
| `style` | yes | The composite style name exactly as Modus writes it (case matters), e.g. `BadQuality`, `Перегрузка`. Must not contain `,` or `:`, and each style may be listed once. |
| `color` | yes | The halo's default colour: any SVG colour, e.g. `"#f7d047"` or `orange`. A line can change it for itself in Properties; the reset button there returns to this colour. |
| `gap` | no | `true` draws a stripe of the diagram's background colour inside the halo, so the halo looks like two thin lines along the line. Default `false`. |

The halo is 6 wider than the line (a line of width 1 gets a halo of width 7); the `gap` stripe is 2 wider than the line.
When a line has several halo styles, they are drawn in the order of the line's styles, the later one on top.

Shipped value (the six styles xsde2svg draws, in its colours):

```yaml
line_halos:
  - style: "BadQuality"
    color: "#f7d047"
  - style: "linked"
    color: "#4aa42e"
  - style: "not_linked"
    color: "#ec5d56"
  - style: "NotNormal"
    color: "#f6c560"
  - style: "Выделение"
    color: "#51b3b5"
  - style: "Перегрузка"
    color: "#0009f5"
    gap: true
```

- **Adding a style.** Any other Modus style can be listed, e.g. `- style: "В_ремонте"` with `color: "gray"`. Lines
  that already have it are drawn with the halo from then on, and **Add style…** offers it.
- **Removing a style.** Lines keep the style but show it as "not drawn", and **Add style…** no longer offers it.
- **Changing a colour.** Lines that haven't changed that colour themselves take the new one. Note that xsde2svg keeps
  drawing its own colours, so a saved `.svg` then differs from what xsde2svg draws for that style.
- **Saved data.** A line stores only its own colour changes, as `haloColors="BadQuality:#ff0000"` in the `.xsld`. On
  `.xsde`/`.svg` import a halo colour equal to the configured one is not stored.
- **Errors.** An entry without `style` or `color`, a style listed twice, or a style containing `,` or `:` stops the
  editor at startup with a message naming the entry. An empty or missing `line_halos` draws no halos.
- `line_halos` is read at startup only (restart the editor, then reload the page) and can't be set by an environment
  variable.

### Bar instrument (bar_instrument) {#configuration-bar-instrument}

How a new [bar instrument](#bar-instrument) looks, and the colours of one that has none of its own. Every key is
optional; an absent key takes the shipped value.

| Key | Shipped | What it sets |
|---|---|---|
| `length` | `80` | Length of a bar placed with a click; also of one whose file stores none. Must be positive. |
| `thickness` | `4` | Bar thickness; the track is 6 wider. Must be positive. |
| `value_size` | `12` | Font size of a new instrument's value text, px. Must be positive. |
| `show_value` | `true` | Whether a new instrument shows the value text. |
| `show_scale` | `false` | Whether a new instrument writes Min, Max and the origin along the track. |
| `show_zones` | `true` | Whether a new instrument draws the setpoint zones on the track. |
| `colors.track` | `"#3a3f47"` | The track. |
| `colors.normal`, `warning`, `alarm` | `lawngreen`, `"#c9a800"`, `red` | The bar and value text in each zone; the alarm colour also draws the overflow arrows. |
| `colors.bad` | `"#808080"` | The bar and value text when SCADA has no data or bad quality. |

A colour is any SVG colour and must not contain `;`, `:` or `"`. `length`, `thickness`, `value_size` and the three `show_` keys
are copied into an instrument when it is placed, so changing them later leaves existing instruments as they are. The colours
apply to every instrument that doesn't set its own in Properties, so changing them restyles those instruments (their
saved `.svg` on the next save). An `.svg` import keeps only the colours that differ from the configured ones. A negative size or a blank colour stops the editor at startup. `bar_instrument` is read at startup only
and can't be set by an environment variable.

### Bindings (bindings) {#configuration-bindings}

`bindings` turns on binding of diagram items to objects of a SCADA system (see [Bindings](#properties-bindings)) and
says which system and how to reach it. The shipped file has bindings off:

```yaml
bindings:
  provider: ""
```

| Key | Required | What it sets |
|---|---|---|
| `provider` | no | `""` or absent: bindings are off and the editor shows no binding controls. `rsdu`: objects come from an RSDU database. |
| `rsdu.driver` | with `rsdu` | The RSDU database: `oracle` or `postgres`. |
| `rsdu.schema` | no | The schema (owner) of RSDU's tables, not the database; default `rsduadmin`. On PostgreSQL it is a schema inside the database named in `database`. Letters, digits, `_` and `$` only. |
| `rsdu.dsn` | with `rsdu` | The connection to the RSDU database (keys below), for reading objects and for export. |
| `rsdu.export` | no | `true` enables export to RSDU and the [folder and new scheme actions](#rsdu-schemes); the `dsn` account must then be allowed to write (`VS_GROUP` included). Default `false`. |
| `rsdu.component_types` | no | The RSDU component type (`VS_TCOMP.ID`) an item of a shape is exported as when the scheme type has no type with that `MODUS_TYPE` and the item has no component type of its own (see [Bindings](#properties-bindings)): a map of shape code to a positive id, e.g. `"385": 2000023`. Default: none. |
| `rsdu.wire_types` | no | The RSDU component type (`VS_TCOMP.ID`) a bound wire of each kind is exported as, since wires have no Modus shape: a map of `BusWork`, `OverheadLine`, `CableLine`, `LinkToObject`, `BusbarWire` to a positive id. Absent: RSDU's standard types `BusWork: 1489`, `OverheadLine: 112`, `CableLine: 115`, `LinkToObject: 1014`, `BusbarWire: 113`; a configured map replaces them all, and a bound wire of a kind it lacks is skipped by the export. A text label is exported as the component type of shape 5. |
| `rsdu.sections` | no | The [Objects](#objects) tree is limited to these `SYS_TREE21` branches: a list of paths, each the node ids from a top node (`ID_PARENT` empty) down to the node wanted, e.g. `[ 1, 12, 120 ]`. Paths with a common beginning share it; a path's last node is shown with its whole subtree (nodes added in RSDU later included), a node on the way only with its children on a listed path; of `[1, 12]` and `[1, 12, 120]` the shorter wins. Checked at startup: every path non-empty, positive ids, no id twice in a path, no path twice. A path that does not match the database (an id missing, or not a child of the one before) is shown up to the break, without the subtree, with a warning in the log; no valid path gives an empty tree. Catalogs, lists, search inside a shown section and bindings to objects of hidden sections are not affected. Absent or empty: the tree from node 1. |
| `rsdu.scheme_type` | no | The RSDU scheme type of exported schemes (`VS_FORM.ID_TYPE`, `VS_TCOMP.ID_DTYP`), usually 518 (MODUS scheme): an element is exported only when `VS_TCOMP` has a row of this type for its shape. 0 or more, default 0 = not set; the [export check](#rsdu-export) then refuses the export. |
| `rsdu.svg.dir` | no | The folder ctrlroom reads scheme pictures from (its `backend.path_to_sld`); the export and later saves [deliver the SVG](#rsdu-svg) there. The editor needs write access to it. |
| `rsdu.svg.full_path` | no | As ctrlroom's `backend.use_full_path_for_sld`: `true`: ctrlroom finds a picture by the scheme's file path stored in RSDU, under `dir`; `false`: by its file name only, directly in `dir`. The same for the Minio object name. |
| `rsdu.svg.use_object_storage` | no | As ctrlroom's `backend.use_object_storage`: `minio` delivers the SVG to the Minio bucket below as well as to `svg.dir`; empty, `n`, `local` or `file`: no object storage. The `object_storage` lines are ctrlroom's own and can be copied from its configuration. |
| `rsdu.svg.object_storage.minio.endpoint` | with `minio` | The servers as a list of `host` and `port`; the first is used, as ctrlroom does. |
| `rsdu.svg.object_storage.minio.bucket.sld` | with `minio` | The bucket of scheme pictures. Other buckets (`avatar`, `report`) are ignored. |
| `rsdu.svg.object_storage.minio.user` (or ctrlroom's `username`), `…password` | `user` with `minio` | The access key and secret; better kept in `.env` (`BINDINGS_RSDU_SVG_OBJECT_STORAGE_MINIO_USER`, `BINDINGS_RSDU_SVG_OBJECT_STORAGE_MINIO_PASSWORD`). |
| `rsdu.svg.object_storage.minio.secure` | no | HTTPS: `y`/`n`, `yes`/`no` or `true`/`false`. Default no. |

The connection (`dsn`) has the same keys as an entry of ctrlroom's `database.dsn`, so the same lines can be copied
between the two files:

| Key | Required | What it sets |
|---|---|---|
| `host` | yes | Database server name or address. |
| `port` | yes | Port, e.g. `1521` (Oracle) or `5432` (PostgreSQL). |
| `user` | yes | Account name. |
| `password` | no | Password in plain text; better kept in `.env` (below). |
| `sid` / `database` | one of them | Which database to connect to. Oracle: the SID in `sid`, or the service name in `database`. PostgreSQL: the database name in `database` (a `sid` is taken as the database name when `database` is empty). |
| `engine` | no | If given, must equal `driver`. |
| `trace` | no | Accepted for compatibility with ctrlroom. |
| `password_encrypted` | no | Must be `false`: encrypted passwords are not supported. |

Examples, for each database:

```yaml
# Oracle: tables of schema rsduadmin, instance SID RSDU
bindings:
  provider: rsdu
  rsdu:
    driver: oracle
    schema: rsduadmin
    dsn:
      host: 10.0.0.5
      port: 1521
      sid: RSDU               # or, by service name: database: RSDU
    scheme_type: 518
    svg:
      dir: /opt/ctrlroom/sld
      full_path: true
```

```yaml
# PostgreSQL: tables of schema rsduadmin inside database rsdu
bindings:
  provider: rsdu
  rsdu:
    driver: postgres
    schema: rsduadmin
    dsn:
      host: 10.0.0.6
      port: 5432
      database: rsdu
    scheme_type: 518
    svg:
      dir: /opt/ctrlroom/sld
      full_path: true
```

with the credentials in `.env` next to it (in the folder the editor is started in):

```sh
BINDINGS_RSDU_DSN_USER=<user>
BINDINGS_RSDU_DSN_PASSWORD=<password>
```

- **`.env` and environment variables.** Every key can also be set as a variable named after its path in capitals,
  in `.env` or in the environment (which wins): `BINDINGS_PROVIDER`, `BINDINGS_RSDU_DRIVER`, `BINDINGS_RSDU_SCHEMA`,
  `BINDINGS_RSDU_EXPORT`, `BINDINGS_RSDU_SCHEME_TYPE`, `BINDINGS_RSDU_SVG_DIR`, `BINDINGS_RSDU_SVG_FULL_PATH`, and for
  the connection `BINDINGS_RSDU_DSN_HOST`, `_PORT`, `_USER`, `_PASSWORD`, `_SID`, `_DATABASE`, `_ENGINE`. Keep the user
  and password there, not in `sld-editor.yaml`; protect `.env` from other users of the machine.
- **Startup.** The settings are checked at startup; the database is not contacted then. An unknown `provider`, a
  missing or wrong `driver`, a missing `dsn`, the former `read`/`write` sections, a connection without `host`, `port`, `user` or `sid`/`database`, an
  `engine` other than `driver`, `password_encrypted: true`, a negative `scheme_type` or a `schema` that isn't a plain
  name stops the editor with a message naming the key. An unreachable database only makes the binding actions fail.
- **Database use.** The editor connects on the first binding action and keeps at most 4 connections open; after a lost
  connection the next action reconnects. A query still running after 30 seconds fails with an error. Oracle and
  PostgreSQL databases of RSDU give the same results.
- **Reference lists.** The binding kinds (`VS_REGIM`), value options (`SYS_GTOPT`) and display features
  (`VS_COMP_FEATURE`) are read once and kept until the editor is restarted, with their names as the database has
  them. After changing them in RSDU, open `/api/bindings/dictionaries?refresh=1` (or restart the editor) to re-read them.
- **Other systems' bindings.** A diagram keeps bindings made with another `provider`; they are shown with a lock and
  can't be edited or exported.
- `bindings` is read at startup only (restart the editor, then reload the page).

### xsde2svg.yml {#configuration-xsde}

Settings of the xsde2svg converter that `.xsde` import runs first (see [Importing](#import)). The bundled copy is the
one from the xsde2svg project; keep them in step when that project changes it.

| Key | What it sets |
|---|---|
| `colors` | The main table: a Modus color name (`черный`, `темно_голубой`, `10кВ`…) → an SVG color (`#962896`, `gray`). A color a diagram names but this table and the workplace don't know falls back to the default stroke. |
| `page.default.stroke` | Default line color when an object's own color can't be resolved. |
| `page.default.background` | Page background used when a page doesn't set its own color. |
| `page.default.width`, `high` | Not used: the page size comes from the objects themselves. |
| `page.grid.show`, `size` | Draws a grid into the converted page. Keep `show: false` for import. |
| `element_id_prefix` | Text put before every object id. **Keep it empty**: the import needs plain numeric ids. |
| `fonts` | Font substitution: a Modus font name → the font written into the SVG. |
| `units` | Measurement units grouped by quantity (`МОЩНОСТЬ`, `НАПРЯЖЕНИЕ`…), used by digital instruments (134). |

Besides these, a `.xsde` file brings its own color table (`<Styles>`): a color given there as `$BBGGRR` is used
directly, and a name it maps to another name is looked up in `colors`.

### workplace.xml {#configuration-workplace}

A Modus workplace style file (as saved by Modus GraphEditor), here only for its color palette: the `<Colors>` list of
`<Color name="…" value="…"/>`, e.g. the voltage classes under `КЛАСС_НАПР` (`0,4кВ`, `10кВ`, `110кВ`…). A `value` is
either `$BBGGRR` or a color name looked up in `xsde2svg.yml`'s `colors`. Other tables in the file are ignored.

When a diagram names a color that `colors` doesn't know, the converter looks it up here. A color the `.xsde` defines
itself replaces the workplace color of the same name. Without a workplace, diagrams that rely on the shared Modus
palette lose those colors (they fall back to the default stroke).

Colours matter to the editor: the import groups objects into **voltage classes** by color and names a class after the
`voltage_colors` entry of the same color (the first one when several share it: list the usual class of a color first). Wrong or missing colors show up as merged or unnamed voltage classes in the
import log. To match your Modus installation, replace `workplace.xml` with your own workplace file.

## Keyboard shortcuts {#shortcuts}

| Keys | Action |
| --- | --- |
| **Ctrl+C** / **Cmd+C** | Copy the selection |
| **Ctrl+X** / **Cmd+X** | Cut the selection |
| **Ctrl+V** / **Cmd+V** | Paste, offset from the original |
| **Ctrl+D** / **Cmd+D** | Duplicate the selection (Copy + Paste) |
| **Ctrl+F** / **Cmd+F** | Find items (Properties → Find) |
| **R** / **Shift+R** | Rotate the selected devices and labels 90° clockwise / counter-clockwise, each about its own anchor |
| **M** | Mirror the selected devices (on/off) |
| **Ctrl+G** / **Cmd+G** | Group the selection |
| **Ctrl+Shift+G** / **Cmd+Shift+G** | Ungroup the selected group(s) |
| A letter shown on a palette button (**T**, **C**, **D**, **B**, **W**…) | Arm that palette item; press again to disarm |
| **Ctrl+Z** / **Cmd+Z** | Undo the last change |
| **Ctrl+Shift+Z** / **Cmd+Shift+Z**, **Ctrl+Y** | Redo |
| **Delete** / **Backspace** | Delete the selection (or the selected bend of a wire, or point of a line or road) |
| **Esc** | Cancel the current tool or wire; otherwise clear the selection |
| **Space** (hold) | Pan by dragging, even while a tool is armed |
| **Enter** | Close the polygon being drawn, or finish the line or road being drawn |
| **Shift** / **Ctrl** / **Cmd** + click | Add or remove an item from the selection (on a Mac: **Shift** or **Cmd**) |
| **Ctrl** / **Cmd** + drag | Move the dragged item or selection; from empty canvas, draw a selection frame |
| **Alt** / **Option** + drag | Duplicate the dragged item or selection |

Shortcuts are ignored while typing in a text field.
