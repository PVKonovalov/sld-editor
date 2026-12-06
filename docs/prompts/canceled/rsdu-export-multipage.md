> **On hold (2026-12-05): draft notes, not a task to run.** The multi-page design is not decided. This draft
> stores page titles in `vs_form_iniparams` (`VS_FORM_PAGES`), which the agent's findings ruled out (a borrowed
> `SYS_PARAM_TYPES` id, `VAL` limited to 255 characters). Other options considered: a new table
> `ctrlroom_sld_page (id_form, page_no, title)`, or one `vs_form` row per page of a new scheme type.

# Task: "Export to RSDU" for multi-page schemes (pages of one .xsde)

Read `CLAUDE.md` (and the backend/frontend ones if present). Describe your plan briefly and wait for my
consent before writing code. i18n (en, ru), `RELEASE.md` record. Don't commit.

## Background
An .xsde can hold several pages. Import makes one document per page: `X`, `X_1`, `X_2`… (page N+1 gets the
suffix `_N`, `frontend/src/lib/importDiagram.ts`, xsde2svg's own naming), and the saved SVGs are `X.svg`,
`X_1.svg`, `X_2.svg`. In RSDU the whole scheme is ONE `VS_FORM` row (as SchemeViewer shows it from the .xsde):
all pages' elements are `VS_COMP` rows of that one form, `FILE_NAME` names the scheme (page 1's file).
sld-viewer will read the pages (their titles, and so their number) from a scheme option and open `X.svg`,
`X_1.svg`, … as pages, naming each page by its title in its menu and as the diagram's title.

Today each page document exports on its own. Deletes are already safe (only rows the document's statuses
name are touched, `rsdu/export.go` `flagged`), but the form row is rewritten from the exported document:
exporting page 2 would set `VS_FORM.NAME` / `FILE_NAME` to the page's and could register a second form.

## Where the pages go (no schema change)
RSDU's per-scheme options: `VS_FORM_PARAMTYPE` (catalogue: `ID, NAME, DEFINE_ALIAS, ID_ENUM, ID_UNIT,
DESCRIPTION`) and `VS_FORM_INIPARAMS` (`ID_FORM, ID_PARAM_TYPE, VAL`, VAL a string). SchemeViewer's library
reads them (`RSDU.BusinessLogic.Impl/Visualization/VisualSchemeOptions.cs` in RSDUWin.hg). Use the option type
`DEFINE_ALIAS = 'VS_FORM_PAGES'`, name «Страницы схемы», VAL = the page titles in page order as a JSON array of
strings, e.g. `["Title 1","Title 2","Title 3","Title 4"]`. The page count is the array's length.
The titles come from the .xsde: `<Pages><Page title="Title 1">…</Page><Page title="Title 2">…</Page>…</Pages>`.
Check that xsde2svg's page `Title` is exactly that attribute (fix or extend xsde2svg if not); an empty or missing
attribute gives `""` in the array. xsde2svg can also save the title in the page SVG's `<metadata>` block: find
that option and its format, turn it on wherever the editor saves page SVGs, and when a page is imported from an
xsde2svg `.svg` (not from the `.xsde`), take its title from that `<metadata>`.
Check the real column types and lengths (especially `VS_FORM_INIPARAMS.VAL`) and the ID sequence of
`VS_FORM_PARAMTYPE` on both databases (Oracle and PostgreSQL) before writing; no DDL. Tell me the VAL length:
if the titles of real schemes don't fit, we'll use a small new table instead (`ctrlroom_sld_page (id_form,
page_no, title)`), so don't build that yet.

## What to do
1. Pages belong together. A document that is a page of a multi-page scheme records it (in the diagram
   document's metadata, kept on save): the scheme key (the base name `X`), its page number, the page count and
   the page title (the .xsde `Page title`). The .xsde import sets it for every page; a single-page import sets
   nothing. All pages of a scheme link to the same RSDU scheme (the same `SchemeRef`): linking or registering
   from any page applies to all of them.
2. Export of a page writes to the scheme's one form: never registers a second form, and keeps the form's
   `NAME`, `ALIAS` and `FILE_NAME` as page 1 has them (`FILE_NAME` = page 1's file). Its components and
   bindings are written as today.
3. New export step "pages": in the same transaction,
   - ensure the `VS_FORM_PAGES` option type exists (insert it once if missing);
   - set the scheme's `VS_FORM_INIPARAMS` row to the JSON array of all its page titles (insert or update);
   - if the JSON doesn't fit `VAL`, refuse the export with a message naming the scheme and the length;
   - a scheme that is not multi-page has no such row (delete it if a former multi-page export left one).
   The export preview lists this step like the other changes.
4. File names: each page's SVG keeps its name (`X.svg`, `X_1.svg`, …). Refuse the export with a clear message if a page's file name equals
   the `FILE_NAME` of another `VS_FORM` row (a separate scheme really named `X_1`).
5. Export of one page while other pages of the scheme were never exported: allowed; the option holds all the
   scheme's page titles (from step 1), not only the pages exported so far. Report in the result which pages of
   the scheme have unexported changes, so the user can export them too (optional: an "export all pages"
   action, if it fits the existing export dialog — tell me before building it).
6. Tests (both dialects where the code is dialect-specific): page 2 export keeps the form's name and file;
   the option type is created once and reused; the titles row is inserted, updated (a title changed), and
   removed for a single-page scheme; titles with quotes and non-Latin text round-trip; too long → refused; the file-name clash is refused; the preview lists the step.

## Done when
Builds, vet/type-check, lint and tests pass; `RELEASE.md` record. Report what I should check against a test
RSDU database, including that SchemeViewer still opens the scheme.
