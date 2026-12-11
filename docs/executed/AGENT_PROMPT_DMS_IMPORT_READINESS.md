# Agent prompt: make diagrams ready for import into rdss-dms

Repos: **sld-editor** and, where the model or the format changes, **slddoc** (`../slddoc`). Read `CLAUDE.md` of
both and follow them: describe briefly what you will do and **ask for consent before implementing**; i18n (en + ru);
user guide en + ru; `RELEASE.md`; Go 1.27, `go fix ./...`; few comments; check every caller when an API changes; no
real diagram names in code, tests or docs. Commits: you commit, the owner pushes; one commit per logical change per
repo, staging exactly its files, never `git add -A`, never amend / rebase / push.

Four phases. **Stop after each phase**, report what was done and wait for the owner's acceptance.

## Why (owner's decisions, 2026-12-11)

rdss-dms will import `.xsld` diagrams directly (its own prompt `docs/prompts/AGENT_PROMPT_XSLD_IMPORT.md` in
rdss-dms): topology, the functional hierarchy as its object tree, and the electrical parameters. For that a diagram
must carry:

- a **stable identity for every equipment item**: the DMS network is assembled from many diagrams, and the same
  equipment on two diagrams is recognised by the **same mRID**. The mRID is created by the editor, not written back
  by the DMS;
- **unique names**: preparing a diagram must make the names unique; the DMS only warns;
- a **functional hierarchy the user can correct**: voltage levels and the **connections** in them. `designate`
  already builds it (`internal/designate/parts.go`), but cases such as a breaker-and-a-half or ring scheme are
  ambiguous, and today there is no way to fix the result by hand except one element at a time in Properties.
  Ambiguous cases are **asked of the user, never guessed**.

**Terms (owner, 2026-12-11, from the standards):**

- A **connection** (Russian *присоединение*) is the set of switching devices and other equipment (breakers,
  disconnectors, instrument transformers, ...) that connect one line, transformer, generator or other element to the
  busbars and let it be controlled. It is a function: IEC 81346's function aspect (`=`). The editor's functional
  units (`<function>` of a kind other than `voltageLevel`) are connections, and the UI calls them so (en
  "Connection", ru "Присоединение"), not "unit" or "bay". The format keeps its names (`<function>`, `kind`).
- A **cell** (Russian *ячейка*) is a place: the part of a switchgear that holds all or part of one connection's
  equipment (a switchgear cubicle, a cabinet, a breaker-and-a-half diameter). One cell may hold parts of two
  connections and one connection may span several cells. It is IEC 81346's location aspect (`+`). **Not built
  now**; if needed later it starts as a "Cell no." attribute, not a second tree.

## Phase E1 — an mRID on every equipment item

1. **What gets one:** every element whose class has ports (equipment, not decorative shapes), every connector
   (`BusWork`, `OverheadLine`, `CableLine`, `LinkToObject`: rdss-dms makes equipment of every wire), and every
   transformer `<winding>`. Nodes and ports don't need one (rdss-dms merges nodes itself). Labels, digital devices,
   bar instruments: no.
2. **Format:** a new mRID is a UUID version 7, lower case (what rdss-dms itself generates). An mRID already present
   (from a CIM import, possibly not a UUID) is never replaced.
3. **When:** an item gets its mRID when it is created (placed, drawn, pasted, duplicated, inserted as a custom
   element, split off a wire). Copying keeps dropping the source's mRID (`XSLD_FORMAT.md` §4.9), so a copy gets a new
   one. Splitting a line: the piece that keeps the id keeps the mRID, the new piece gets a new one; say whether that
   matches §4.9's Terminal rule and update the doc.
4. **Old diagrams:** a slddoc function (e.g. `EnsureMRIDs(d) bool`, next to `EnsureIDs`) fills the missing ones;
   the editor runs it on open and on import, as it runs `EnsureIDs` / `Repair`, so the next save writes them. Say
   whether the diagram is then marked modified on open.
5. **Duplicates:** two items with the same mRID in one diagram (a hand-edited file) are reported in the import / open
   log like `Report.DuplicateIDs`, each editable; the later one gets a new mRID on repair, and the log says so.
6. **UI:** `MridRow` in Properties shows it read-only with a copy button; no editing in this phase.
7. **Docs:** `XSLD_FORMAT.md` §4.9 (who writes `mrid` now), README / user guide where mRID is described, slddoc
   tests (creation, backfill, duplicates, copy, split), CIM export unchanged in behaviour (it already uses `mrid`).

**Result:** every diagram in `diagrams/` opened and saved once has an mRID on every equipment item and wire; a CIM
export still validates (`docs/CIM_INTEROP.md`).

## Phase E1b — setting an mRID deliberately

Owner, 2026-12-11: an mRID is the item's primary key and never changes by itself, but the user may set it on purpose,
e.g. for equipment owned by another party whose mRID was given by its owner.

1. **Set mRID…** on one item (Properties, next to `MridRow`): a dialog with the current value, the new one, and a
   warning that the DMS will see the change on the next import and must be told whether it is the same equipment.
2. Checks: not empty; not used by another item of this diagram (refused); used by items in other diagrams of the store:
   listed, allowed (it may be the same shared equipment); not a UUID: allowed with a warning that rdss-dms accepts only
   UUIDs and will ignore it.
3. One undoable edit, recorded in the history revision's note (old → new). Never done by any bulk or automatic action.
4. Tests for the checks and the round trip; guide en + ru.

**Result:** an item's mRID can be replaced by an owner-given one, only by this explicit action.

## Phase E2 — name uniqueness check

1. **Rule:** an equipment item's name must be unique among the items of the same parent function (connection, or voltage
   level for items directly in one); in a diagram without `<functions>`, unique in the whole diagram. Empty names are
   reported separately ("no name"), not as duplicates. Connectors of kind `OverheadLine` / `CableLine` take part
   (their `name`); `BusWork` does not.
2. **Where:** a **Check names** command (menu, next to Enumerate elements) opens a list of the conflicts: name,
   scope, the items; a click selects and centres the item, its name editable in place. The same check runs at the
   end of Enumerate elements and on save, as a non-blocking warning in the status / log (saving is never refused).
3. Pure check in slddoc (e.g. `CheckNames(d) []NameConflict`) with tests; the frontend only displays it.

**Result:** opening a PSCAD import (several generators named alike) shows the conflicts and they can be fixed from
the list.

## Phase E3 — functional hierarchy tree panel

This is the TODO.md item "Functional hierarchy tree panel"; move it to RELEASE.md when done. Use the terms above
throughout the UI, the guide and i18n: "Connection" / "Присоединение" for every functional unit (rename the existing
strings that say "unit", e.g. in Properties and Enumerate elements, in the same phase).

1. A panel (like the layers / files panels) with the diagram's voltage levels → connections, a transformer's paired connections
   shown together, each connection's elements under it, and the items in no connection in their own group.
2. Actions: rename a connection (code / number / kind), create a connection, merge two connections, split a connection,
   delete an empty connection, move elements between connections by drag (and by a context menu for keyboard / touch). Selecting in the tree selects on
   the canvas and the reverse.
3. Changing a connection changes its elements' designations the way Enumerate elements does (the same slddoc code), undoable
   as one step. Elements with SCADA bindings or a CIM identity: the same warning Enumerate gives
   (`Row.Bound`, `MRID`, `Exported`).
4. A `guessed` feeder shows its mark; the user confirms or flips incoming / outgoing from the tree.

**Result:** a diagram's whole hierarchy can be built and corrected without opening Properties element by element.

## Phase E4 — ambiguous connections are asked, and hand decisions are kept

1. **Detection** in `designate` (slddoc, with tests): a part that holds more than one connection end (two lines, a line
   and a transformer, ...), and an element that traces from two connection ends reach (the middle breaker of a breaker-and-a-half diameter,
   ring). Return
   them in `Plan` as their own list with the reason.
2. **Enumerate elements** shows them as "Needs a decision", highlighted on the canvas. The user clicks an element on
   the diagram and picks its connection (an existing one or a new one), or picks a connection and adds elements to it by clicking
   or a rubber band. Enumeration can still be applied with undecided items left, with a warning.
3. **Pinned:** a connection assignment made by hand (here, in the tree panel, or in Properties) is marked, e.g.
   `pinned="true"` on the element (and on a function the user created or edited by hand). Enumerate, Renumber
   included, never moves a pinned element to another connection nor deletes a pinned function; it may renumber them. Add
   the attribute to `XSLD_FORMAT.md` §4.11 and to slddoc's model with tests (round trip, Renumber keeps pinned).
4. Confirming a `guessed` feeder (E3) clears `guessed`; it doesn't pin anything else.

**Result:** on a test diagram with a breaker-and-a-half diameter, Enumerate lists the shared breakers, the user assigns
them on the diagram, and a later Renumber keeps the assignment.

## Not in this prompt

- Picking DMS equipment (mRIDs) from the editor, and a multi-diagram project: the owner decided (2026-12-11) that
  diagrams are joined in rdss-dms; a project may come later.
- SCADA bindings to RDSS (a `rdss` binding provider): later.
- Exporting connections as CIM `Bay`: separate TODO item.
- Cells (the location aspect): not now, see Terms.

At the end: user guide en + ru, RELEASE.md, TODO.md updated; move this prompt to `docs/executed/` after the owner
accepts the last phase.
