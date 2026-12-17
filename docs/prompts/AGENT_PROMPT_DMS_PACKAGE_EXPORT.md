# Agent prompt: "Package for DMS (.zip)" export

Repo: **sld-editor** (slddoc only if needed: say so first). Read `CLAUDE.md` and follow it: describe briefly what
you will do and **ask for consent before implementing**; i18n (en + ru); user guide en + ru; `RELEASE.md`; Go 1.27,
`go fix ./...`; few comments; check every caller when an API changes; no real diagram names in code, tests or docs;
UI actions follow the context-menu / existing-control conventions in CLAUDE.md. Commits: you commit, the owner
pushes; stage exactly your files. Any check on real data: a scratch copy of `diagrams/`, its path verified at startup.
One phase; stop and report.

## Why (owner, 2026-12-13)

rdss-dms imports a diagram from its `.xsld` (topology, hierarchy, mRIDs, parameters) and shows the `.svg` the editor
renders (prompt `rdss-dms/docs/prompts/AGENT_PROMPT_XSLD_IMPORT.md`). The editor stores both in its own directory,
which the DMS can't reach, and Export offers one format at a time, so a user would have to download two files and keep
them matched by hand. The DMS must never render the SVG itself (it would need the editor's symbol library and
rendering settings). So the editor exports **one package** with both files of the same version.

## What to build

1. **Export format** "Package for DMS (.zip)" next to the existing ones (Properties → Export; same control, same
   Download button). A backend route like the other exports (e.g. `POST /api/export/dms?name=`), taking the diagram
   the client sends, as the other exports do.
2. **Contents** of `<diagram name>.zip` (file name per the editor's rules for names):
   - `<diagram name>.xsld`: the diagram as `Save` writes it (same serializer, history included);
   - `<diagram name>.svg`: `Render` in `Static` mode, exactly as the saved `.svg`;
   - `manifest.json`: `format` (`"sld-editor-dms-package"`), `formatVersion` (1), `diagram` (its path in the
     editor, folders included), `title`, `exportedAt` (RFC 3339, UTC), `editorVersion`, the slddoc version / commit if
     the build knows it, and the SHA-256 of the two files. A render warning (`X-Render-Warning` today) goes into
     `manifest.json` as `renderWarning`. Exact shape (rdss-dms already reads it so; keep the keys):

     ```json
     {
       "format": "sld-editor-dms-package",
       "formatVersion": 1,
       "diagram": "folder/name",
       "title": "…",
       "exportedAt": "2026-12-13T08:00:00Z",
       "editorVersion": "…",
       "slddoc": "…",
       "sha256": { "xsld": "<hex>", "svg": "<hex>" },
       "warnings": ["…"],
       "renderWarning": "…"
     }
     ```

     `sha256` values are lower-case hex of the exact bytes in the zip; `slddoc`, `warnings`, `renderWarning` are
     omitted when empty.
3. **Unsaved changes:** the package must match what is stored. If the diagram has unsaved changes, the export asks
   "Save first" (saves, then exports) or Cancel; never packages an unsaved state silently.
4. **Checks before packaging** (non-blocking warnings in the download result, listed in the manifest as `warnings`
   too): items without an mRID or duplicate mRIDs (E1), names that aren't unique (Check names), windings out of
   order, no saved hierarchy, equipment in no connection. The package is still produced; the DMS repeats the same
   checks with slddoc. A warning may carry `items` (`kind`, `id`) naming the elements/connectors found (mRID checks,
   no connection); the UI lists them as links that highlight the item.
5. **Docs:** guides en + ru (Export: what the package holds, that it is what rdss-dms imports, that the DMS needs both
   files from one package), README if it lists the export formats, RELEASE.md.

**Ids (owner's rule, 2026-12-13):** an element's id never changes once given: between saves, exports and packages
ids are only added (new items) or removed (deleted items), never renumbered or reused for another item. rdss-dms relies
on it (`sld_element.element_id` = xsld id). **A deleted item's id is never given to another item.** For that the
`.xsld` always stores the id counter (`<diagram lastId>`, XSLD_FORMAT.md §2): the next new item gets `lastId + 1`,
and `lastId` only ever grows, also when the newest item is deleted. Check and fix what's needed:
- every save and every package writes `lastId` (make it required in the format; today it is optional);
- the counter the client uses (`IdSequence`) and the saved `lastId` never disagree: an id handed out and then deleted
  before saving still raises the saved `lastId`;
- on load, `lastId` = max(stored `lastId`, highest id in use) (today `EnsureIDs` only fills it when it is 0, so a
  stored value below an id in use is not corrected); a file whose stored `lastId` is below an id in use gets a note
  in the open / import log;
- nothing in the export path (EnsureIDs, Repair, Render) renumbers an existing item; say where ids could change at
  all today (e.g. EnsureIDs on a collision in a hand-edited file) and keep it to that.

## Tests

- Ids: a package exported after edits keeps every surviving item's id and class; delete the newest item, save,
  reload, add an item: it gets a new id, never the deleted one; a stored `lastId` below an id in use is raised on load
  with a note; the manifest's diagram carries `lastId`.

- Go: the zip holds exactly the three files; the `.xsld` round-trips through `slddoc.Load` to the same diagram; the
  `.svg` equals `Render(Static)` of it byte for byte; the manifest hashes match the files; unsaved-state refusal (if
  enforced on the server) or the client flow; warnings listed.

**Result:** one download per diagram gives rdss-dms everything it needs, both files of the same version with their
hashes.

Move this prompt to `docs/executed/` after the owner accepts it.
