import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  ListTree,
  Pin,
  Search,
  Table,
  X,
} from "lucide-react";
import { t, type TranslationKey } from "../i18n";
import * as api from "../lib/api";
import * as diagramOps from "../lib/diagramOps";
import {
  BINDING_KINDS,
  isUnbound,
  nodeKeys,
  nodeRows,
  overviewCsv,
  overviewRows,
  hierarchyTree,
  overviewTypeNames,
  type GapKind,
  type OverviewNode,
  type OverviewRow,
} from "../lib/bindingOverview";
import { useBindingDictionaries } from "../lib/bindingDictionaries";
import { downloadText } from "../lib/fileTransfer";
import {
  useDiagramContext,
  type SelectionKind,
} from "../state/useDiagramContext";
import { BindingImportView } from "./BindingImportView";
import { HierarchyBar } from "./HierarchyToolbar";
import { FunctionMenu } from "./FunctionMenu";
import { useHierarchyActions } from "./useHierarchyActions";
import { NewConnectionForm } from "./NewConnectionForm";
import { FUNCTION_KIND_LABEL } from "../lib/functionKinds";
import { isConnection, nameMismatch } from "../lib/hierarchy";
import { GuideButton } from "./GuideButton";
import type {
  BindingKind,
  DiagramElement,
  Diagram,
  DiagramFunction,
  HierarchyProposal,
} from "../types";

const MIN_HEIGHT = 120;
const DEFAULT_HEIGHT = 240;
const HEIGHT_KEY = "sld-editor.overviewHeight";
const VIEW_KEY = "sld-editor.overviewView";
const INDENT = 14;
const DRAG_TYPE = "application/x-sld-elements";
const IS_MAC =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad/.test(navigator.platform);

type SortKey = "id" | "name" | "type" | BindingKind;
type View = "table" | "tree";

function storedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "tree" ? "tree" : "table";
  } catch {
    return "table";
  }
}

function storedHeight(): number {
  try {
    const n = Number(localStorage.getItem(HEIGHT_KEY));
    return n >= MIN_HEIGHT ? n : DEFAULT_HEIGHT;
  } catch {
    return DEFAULT_HEIGHT;
  }
}

/** The hierarchy BuildHierarchy proposes for diagram while enabled: one request at a time, never cancelled; a diagram
 * edited meanwhile is built once the request ends. */
function useHierarchyProposal(
  diagram: Diagram | null,
  enabled: boolean,
): { proposal: HierarchyProposal | null; error: string | null } {
  const [proposal, setProposal] = useState<HierarchyProposal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef({ diagram, enabled });
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { diagram, enabled };
    if (busy.current) return;
    const run = () => {
      const { diagram: d, enabled: on } = latest.current;
      if (!d || !on) return;
      busy.current = true;
      api
        .buildHierarchy(d)
        .then(
          (p) => {
            setProposal(p);
            setError(null);
          },
          (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
        )
        .finally(() => {
          busy.current = false;
          if (latest.current.diagram !== d) run();
        });
    };
    run();
  }, [diagram, enabled]);

  useEffect(
    () => () => {
      latest.current = { diagram: null, enabled: false };
    },
    [],
  );

  return { proposal, error };
}

function cellText(r: OverviewRow, key: SortKey): string {
  if (key === "id") return String(r.id);
  if (key === "name") return r.name;
  if (key === "type") return r.typeName;
  const b = r.bindings[key];
  return b ? b.name || b.ref : "";
}

/** The bindings overview docked under the canvas: every element expected to be bound and every digital device, with
 * the bound object's name per kind when bindingsOn, as a table or as a tree of the designation hierarchy. Sorting, a
 * text filter and an "unbound only" filter by gap; a click selects the item (a tree node: every item below it) and
 * centres the canvas on it, Ctrl/Cmd-click adds it to the selection. highlight / onHighlight is the canvas's unbound
 * marking; gap is the kind the filter and the marking look at. */
export function BindingsOverview({
  bindingsOn,
  gap,
  onGap,
  highlight,
  onHighlight,
  onClose,
}: {
  bindingsOn: boolean;
  gap: GapKind;
  onGap: (gap: GapKind) => void;
  highlight: boolean;
  onHighlight: (on: boolean) => void;
  onClose: () => void;
}) {
  const {
    diagram,
    diagramName,
    elements,
    selection,
    selectMany,
    toggleSelection,
    focusItem,
    updateDiagram,
    bindingImport,
    setAttention,
  } = useDiagramContext();
  const { dict } = useBindingDictionaries(bindingsOn);
  const [height, setHeight] = useState(storedHeight);
  const [view, setView] = useState<View>(storedView);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState("");
  const [unboundOnly, setUnboundOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: "id",
    desc: false,
  });
  const [resetKinds, setResetKinds] = useState<Set<BindingKind>>(
    () => new Set(),
  );
  const resizing = useRef<{ y: number; height: number } | null>(null);

  const kinds = bindingsOn
    ? BINDING_KINDS.filter((k) => !dict || dict.kinds.some((i) => i.kind === k))
    : [];
  const all = useMemo(
    () => (diagram ? overviewRows(diagram, elements, overviewTypeNames()) : []),
    [diagram, elements],
  );
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = all.filter(
      (r) =>
        (!bindingsOn || !unboundOnly || isUnbound(r.bindings, gap)) &&
        (!q ||
          [
            String(r.id),
            r.name,
            r.typeName,
            ...Object.values(r.bindings).map((b) => b?.name ?? ""),
          ].some((s) => s.toLowerCase().includes(q))),
    );
    const dir = sort.desc ? -1 : 1;
    return shown.sort((a, b) =>
      sort.key === "id"
        ? (a.id - b.id) * dir
        : cellText(a, sort.key).localeCompare(
            cellText(b, sort.key),
            undefined,
            { numeric: true },
          ) * dir || a.id - b.id,
    );
  }, [all, query, bindingsOn, unboundOnly, gap, sort]);
  const hierarchy = useHierarchyProposal(diagram, view === "tree");
  const proposal = hierarchy.proposal;
  const saved = (diagram?.functions?.length ?? 0) > 0;
  const designated = !!diagram && diagramOps.usesDesignations(diagram);
  const [active, setActive] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; ids: number[] } | null>(null);
  const [dropOn, setDropOn] = useState<string | null>(null);
  const actions = useHierarchyActions();
  const [fnMenu, setFnMenu] = useState<{ x: number; y: number; id: number } | null>(null);
  const [renaming, setRenaming] = useState<number | null>(null);
  const [creating, setCreating] = useState<{ level: number; ids: number[] } | null>(null);
  // The level an element was in when the user put it in the pool, until the next proposal says where the pool is.
  const [poolHint, setPoolHint] = useState<ReadonlyMap<number, number>>(new Map());
  const [reveal, setReveal] = useState<number | null>(null);
  const tree = useMemo(() => {
    if (view !== "tree" || !diagram) return [];
    const pool = new Map([
      ...poolHint,
      ...(proposal?.pool ?? []).map((p): [number, number] => [p.element, p.function]),
    ]);
    if (saved) return hierarchyTree(diagram.functions ?? [], new Map(), rows, pool);
    if (!proposal) return [];
    return hierarchyTree(
      proposal.functions,
      new Map(proposal.assign.map((a) => [a.element, a.function])),
      rows,
      pool,
    );
  }, [view, diagram, saved, proposal, rows, poolHint]);
  const kindName = (k: DiagramFunction["kind"]) =>
    t(FUNCTION_KIND_LABEL[k] as TranslationKey);
  const functions = diagram?.functions ?? [];
  const fnTitle = (id: number) => {
    const f = functions.find((g) => g.id === id);
    return f ? diagramOps.functionTitle(f, kindName(f.kind)) : String(id);
  };
  const levelOfElement = (id: number): number => {
    let f = functions.find((g) => g.id === diagram?.elements.find((e) => e.id === id)?.function);
    for (let n = 0; f && n < 8; n++) {
      if (f.kind === "voltageLevel") return f.id;
      f = functions.find((g) => g.id === f?.parent);
    }
    return 0;
  };
  const moveTo = (ids: number[], target: number) => {
    if (target === 0) {
      setPoolHint((h) => new Map([...h, ...ids.map((id): [number, number] => [id, levelOfElement(id)])]));
    }
    actions.moveTo(ids, target);
  };
  const buildHierarchy = () => {
    if (proposal) updateDiagram((d) => diagramOps.applyHierarchy(d, proposal));
  };
  useEffect(() => {
    if (!menu && !fnMenu) return;
    const close = () => {
      setMenu(null);
      setFnMenu(null);
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", close);
    };
  }, [menu, fnMenu]);
  // Opening the tree drops the empty connections nobody made by hand (one undoable edit).
  useEffect(() => {
    if (view !== "tree" || !saved || !diagram) return;
    if (diagramOps.pruneEmptyConnections(diagram) !== diagram) {
      updateDiagram(diagramOps.pruneEmptyConnections);
    }
  }, [view, saved, diagram, updateDiagram]);
  useEffect(() => {
    if (view !== "tree" || !saved || active === null) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (e.key !== "F2" || target?.closest("input, textarea, select")) return;
      e.preventDefault();
      setRenaming(active);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, saved, active]);
  const firstSelected = [...selection].find(([, kind]) => kind === "element")?.[0] ?? null;
  useEffect(() => setReveal(firstSelected), [firstSelected]);
  useEffect(() => {
    if (reveal === null || view !== "tree") return;
    const path: string[] = [];
    const find = (list: OverviewNode[], trail: string[]): boolean =>
      list.some((n) => {
        if (n.rows.some((r) => r.kind === "element" && r.id === reveal)) {
          path.push(...trail, n.key);
          return true;
        }
        return find(n.children, [...trail, n.key]);
      });
    if (!find(tree, [])) return;
    if (path.some((k) => collapsed.has(k))) {
      setCollapsed((c) => new Set([...c].filter((k) => !path.includes(k))));
      return;
    }
    document.querySelector(`[data-element="${reveal}"]`)?.scrollIntoView({ block: "nearest" });
    setReveal(null);
  }, [reveal, tree, collapsed, view]);
  const unboundCount = useMemo(
    () => all.filter((r) => isUnbound(r.bindings, gap)).length,
    [all, gap],
  );
  const selected = all.filter((r) => selection.get(r.id) === r.kind);

  function click(e: ReactMouseEvent, r: OverviewRow) {
    if (IS_MAC ? e.metaKey : e.ctrlKey || e.metaKey) {
      toggleSelection(r.id, r.kind);
      return;
    }
    selectMany(new Map<number, SelectionKind>([[r.id, r.kind]]));
    focusItem(r.id, r.kind);
  }

  function clickNode(e: ReactMouseEvent, n: OverviewNode) {
    const items = nodeRows(n).map((r): [number, SelectionKind] => [
      r.id,
      r.kind,
    ]);
    if (IS_MAC ? e.metaKey : e.ctrlKey || e.metaKey) {
      selectMany(new Map([...selection, ...items]));
      return;
    }
    selectMany(new Map(items));
  }

  function toggleNode(key: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function chooseView(v: View) {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      // per-viewer convenience only
    }
  }

  function resetSelected() {
    const targets = selected.map((r) => ({ kind: r.kind, id: r.id }));
    updateDiagram((d) =>
      diagramOps.removeBindingKinds(d, targets, [...resetKinds]),
    );
  }

  function exportCsv() {
    const header = [
      t("overview.id"),
      t("overview.name"),
      t("overview.type"),
      ...kinds.map((k) => t(`bindings.kind.${k}` as TranslationKey)),
    ];
    downloadText(
      `${(diagramName || "diagram").split("/").pop()}-bindings.csv`,
      overviewCsv(rows, kinds, header),
      "text/csv;charset=utf-8",
    );
  }

  function startResize(e: ReactMouseEvent) {
    e.preventDefault();
    resizing.current = { y: e.clientY, height };
    const move = (ev: MouseEvent) => {
      if (!resizing.current) return;
      const max = window.innerHeight - 160;
      setHeight(
        Math.min(
          max,
          Math.max(
            MIN_HEIGHT,
            resizing.current.height + resizing.current.y - ev.clientY,
          ),
        ),
      );
    };
    const up = () => {
      resizing.current = null;
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      setHeight((h) => {
        try {
          localStorage.setItem(HEIGHT_KEY, String(h));
        } catch {
          // per-viewer convenience only
        }
        return h;
      });
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  }

  if (!diagram) return null;

  const columns = 3 + kinds.length;

  const editable = view === "tree" && saved;
  const elementById = new Map(diagram.elements.map((e) => [e.id, e]));
  const selectedElementIds = [...selection]
    .filter(([, kind]) => kind === "element")
    .map(([id]) => id);
  const dragIds = (r: OverviewRow) =>
    selection.get(r.id) === "element" ? selectedElementIds : [r.id];
  const dropProps = (key: string, target: number) =>
    editable
      ? {
          onDragOver: (ev: React.DragEvent) => {
            if (ev.dataTransfer.types.includes(DRAG_TYPE)) {
              ev.preventDefault();
              setDropOn(key);
            }
          },
          onDragLeave: () => setDropOn((d) => (d === key ? null : d)),
          onDrop: (ev: React.DragEvent) => {
            setDropOn(null);
            const raw = ev.dataTransfer.getData(DRAG_TYPE);
            if (!raw) return;
            ev.preventDefault();
            if (target < 0) setCreating({ level: -target, ids: JSON.parse(raw) as number[] });
            else moveTo(JSON.parse(raw) as number[], target);
          },
        }
      : {};

  const row = (r: OverviewRow, depth: number) => {
    const isSelected = selection.get(r.id) === r.kind;
    const el: DiagramElement | undefined =
      r.kind === "element" ? elementById.get(r.id) : undefined;
    const want = designated && el ? nameMismatch(diagram, el) : null;
    const inTree = editable && !!el;
    return (
      <tr
        key={`${r.kind}-${r.id}`}
        data-element={r.kind === "element" ? r.id : undefined}
        onClick={(e) => click(e, r)}
        aria-selected={isSelected}
        draggable={inTree}
        onMouseEnter={el ? () => setAttention(new Set([r.id])) : undefined}
        onMouseLeave={el ? () => setAttention(new Set()) : undefined}
        onDragStart={
          inTree
            ? (ev) => {
                ev.dataTransfer.setData(DRAG_TYPE, JSON.stringify(dragIds(r)));
                ev.dataTransfer.effectAllowed = "move";
              }
            : undefined
        }
        onContextMenu={
          inTree
            ? (ev) => {
                ev.preventDefault();
                setMenu({ x: ev.clientX, y: ev.clientY, ids: dragIds(r) });
              }
            : undefined
        }
        className={`cursor-pointer border-t border-surface-700 ${isSelected ? "bg-accent/30" : "hover:bg-surface-700"}`}
      >
        <td
          className="px-2 py-0.5 text-gray-400 tabular-nums"
          style={depth ? { paddingLeft: 8 + depth * INDENT + 16 } : undefined}
        >
          {r.id}
        </td>
        <td className="px-2 py-0.5 max-w-48 truncate" title={r.name}>
          {r.name}
          {el?.pinned && (
            <Pin
              size={10}
              className="inline ml-1 text-gray-400"
              aria-label={t("hierarchy.pinned")}
            />
          )}
          {want && (
            <span
              className="ml-1 text-amber-300"
              title={t("hierarchy.mismatch", { name: want })}
            >
              ≠
            </span>
          )}
        </td>
        <td
          className="px-2 py-0.5 max-w-48 truncate text-gray-400"
          title={r.typeName}
        >
          {r.typeName}
        </td>
        {kinds.map((k) => {
          const b = r.bindings[k];
          return (
            <td
              key={k}
              className="px-2 py-0.5 max-w-56 truncate"
              title={b ? `${b.name ?? ""} (${b.ref})` : undefined}
            >
              {b ? b.name || b.ref : <span className="text-gray-600">—</span>}
            </td>
          );
        })}
      </tr>
    );
  };

  const node = (n: OverviewNode, depth: number): ReactNode[] => {
    const open = !collapsed.has(n.key);
    const below = nodeRows(n);
    const allSelected = below.length > 0 && below.every((r) => selection.get(r.id) === r.kind);
    const dropTarget =
      n.create !== undefined
        ? -n.create
        : n.pool !== undefined || n.fn?.kind === "voltageLevel"
          ? 0
          : n.fn && isConnection(n.fn)
            ? n.fn.id
            : null;
    const poolIds = n.pool !== undefined ? below.filter((r) => r.kind === "element").map((r) => r.id) : [];
    return [
      <tr
        key={n.key}
        data-function={n.fn?.id}
        onClick={(e) => {
          if (n.create !== undefined) {
            if (editable) setCreating({ level: n.create, ids: [] });
            return;
          }
          clickNode(e, n);
          setActive(n.fn?.id ?? null);
        }}
        onContextMenu={
          editable && n.fn
            ? (ev) => {
                ev.preventDefault();
                setActive(n.fn!.id);
                setFnMenu({ x: ev.clientX, y: ev.clientY, id: n.fn!.id });
              }
            : undefined
        }
        onMouseEnter={poolIds.length > 0 ? () => setAttention(new Set(poolIds)) : undefined}
        onMouseLeave={poolIds.length > 0 ? () => setAttention(new Set()) : undefined}
        aria-selected={allSelected}
        aria-expanded={open}
        {...(dropTarget === null ? {} : dropProps(n.key, dropTarget))}
        className={`cursor-pointer border-t border-surface-700 ${n.fn && below.length === 0 && n.fn.kind !== "voltageLevel" ? "opacity-60" : ""} ${dropOn === n.key ? "bg-accent/30" : allSelected ? "bg-accent/30" : active !== null && active === n.fn?.id ? "bg-surface-600" : "hover:bg-surface-700"}`}
      >
        <td
          colSpan={columns}
          className="px-2 py-0.5 whitespace-nowrap"
          style={{ paddingLeft: 8 + depth * INDENT }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleNode(n.key);
            }}
            aria-label={open ? t("overview.collapse") : t("overview.expand")}
            className="inline-flex align-middle mr-1 text-gray-400 hover:text-white"
          >
            {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
          {n.create !== undefined ? (
            creating?.level === n.create ? (
              <NewConnectionForm
                count={creating.ids.length}
                onCancel={() => setCreating(null)}
                onCreate={(kind, name) => {
                  actions.create(creating.level, kind, name, creating.ids);
                  setCreating(null);
                }}
              />
            ) : (
              <span className="text-gray-300" title={t("hierarchy.newConnectionHint")}>
                {t("hierarchy.newConnection")}
              </span>
            )
          ) : n.pool !== undefined ? (
            <span className="text-amber-200" title={t("hierarchy.poolHint")}>
              {n.pool ? t("hierarchy.pool") : t("hierarchy.poolNoLevel")}
            </span>
          ) : n.fn ? (
            <span className={n.fn.id < 0 ? "italic" : undefined}>
              {renaming === n.fn.id ? (
                <input
                  autoFocus
                  onFocus={(e) => e.currentTarget.select()}
                  defaultValue={n.fn.name ?? ""}
                  placeholder={diagramOps.functionTitle(n.fn, kindName(n.fn.kind))}
                  aria-label={t("hierarchy.name")}
                  className="bg-surface-900 border border-surface-500 rounded px-1 py-0 w-44 text-gray-100"
                  onClick={(e) => e.stopPropagation()}
                  onDoubleClick={(e) => e.stopPropagation()}
                  onBlur={() => setRenaming(null)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Escape") setRenaming(null);
                    if (e.key === "Enter") {
                      const v = e.currentTarget.value.trim();
                      if (v !== (n.fn!.name ?? "")) actions.patch(n.fn!.id, { name: v || undefined });
                      setRenaming(null);
                    }
                  }}
                />
              ) : (
                <span
                  className="text-gray-100"
                  onDoubleClick={editable ? (e) => { e.stopPropagation(); setRenaming(n.fn!.id); } : undefined}
                >
                  {diagramOps.functionTitle(n.fn, kindName(n.fn.kind))}
                </span>
              )}{" "}
              {designated && (
                <span className="font-mono text-gray-400">
                  {diagramOps.functionDesignation(functions, n.fn.id) ||
                    n.segment}
                </span>
              )}{" "}
              <span className="text-gray-500">{kindName(n.fn.kind)}</span>
              {n.fn.pair && (
                <span
                  className="ml-1 text-gray-400"
                  title={t("hierarchy.otherSideHint")}
                >
                  ⇄ {fnTitle(n.fn.pair)}
                </span>
              )}
              {n.fn.guessed && saved && (
                <span className="ml-2 text-amber-300">
                  {t("hierarchy.guessed")}{" "}
                  <button
                    type="button"
                    className="underline"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      actions.confirm(n.fn!);
                    }}
                  >
                    {t("properties.functionConfirm")}
                  </button>{" "}
                  {(n.fn.kind === "incomingFeeder" ||
                    n.fn.kind === "outgoingFeeder") && (
                    <button
                      type="button"
                      className="underline"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        actions.flip(n.fn!);
                      }}
                    >
                      {t("hierarchy.flip")}
                    </button>
                  )}
                </span>
              )}
              {saved &&
                (n.fn.pinned ||
                  n.rows.some((r) => elementById.get(r.id)?.pinned)) && (
                  <button
                    type="button"
                    className="ml-1 text-gray-400 hover:text-white"
                    title={t("hierarchy.releaseAll")}
                    aria-label={t("hierarchy.releaseAll")}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      updateDiagram((d) =>
                        diagramOps.releasePins(
                          d,
                          new Set(n.rows.map((r) => r.id)),
                          new Set([n.fn!.id]),
                        ),
                      );
                    }}
                  >
                    <Pin size={10} className="inline" />
                  </button>
                )}
            </span>
          ) : (
            <span className="text-gray-400">{t("overview.noFunction")}</span>
          )}
          {n.create === undefined && (
            <span className="text-gray-500"> ({below.length})</span>
          )}
        </td>
      </tr>,
      ...(open
        ? [
            ...n.children.flatMap((c) => node(c, depth + 1)),
            ...n.rows.map((r) => row(r, depth + 1)),
          ]
        : []),
    ];
  };

  const viewButton = (v: View, label: string, Icon: typeof Table) => (
    <button
      type="button"
      onClick={() => chooseView(v)}
      title={label}
      aria-label={label}
      aria-pressed={view === v}
      role="tab"
      aria-selected={view === v}
      className={`flex items-center gap-1 px-2 py-0.5 ${view === v ? "bg-accent text-white" : "hover:bg-surface-600"}`}
    >
      <Icon size={12} />
      {label}
    </button>
  );

  const header = (key: SortKey, label: string) => (
    <th
      key={key}
      className="sticky top-0 bg-surface-700 px-2 py-1 text-left font-medium text-gray-300 whitespace-nowrap"
    >
      <button
        type="button"
        className="inline-flex items-center gap-0.5 hover:text-white"
        onClick={() =>
          setSort((s) => ({ key, desc: s.key === key ? !s.desc : false }))
        }
      >
        {label}
        {sort.key === key &&
          (sort.desc ? <ArrowDown size={11} /> : <ArrowUp size={11} />)}
      </button>
    </th>
  );

  return (
    <section
      aria-label={t("overview.title")}
      className="relative shrink-0 flex flex-col border-t border-surface-600 bg-surface-800 text-xs text-gray-200"
      style={{ height }}
    >
      <div
        role="separator"
        aria-orientation="horizontal"
        title={t("overview.resize")}
        onMouseDown={startResize}
        className="h-1.5 shrink-0 cursor-row-resize bg-surface-600 hover:bg-accent"
      />
      {bindingsOn && bindingImport ? (
        <BindingImportView
          key={bindingImport.scheme.ref}
          scheme={bindingImport}
          onClose={onClose}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1.5 border-b border-surface-600">
            <span className="font-medium text-gray-100">
              {t("overview.title")}
            </span>
            <GuideButton topic="bindings-overview" />
            <span className="text-gray-400">
              {bindingsOn
                ? t("overview.counts", {
                    total: all.length,
                    unbound: unboundCount,
                  })
                : t("overview.total", { total: all.length })}
            </span>
            <div role="tablist" className="flex rounded border border-surface-500 overflow-hidden">
              {viewButton("table", t("overview.viewTable"), Table)}
              {viewButton("tree", t("overview.viewTree"), ListTree)}
            </div>
            {view === "tree" && (
              <>
                <button
                  type="button"
                  onClick={() => setCollapsed(new Set())}
                  title={t("overview.expandAll")}
                  aria-label={t("overview.expandAll")}
                  className="text-gray-400 hover:text-white"
                >
                  <ChevronsUpDown size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setCollapsed(new Set(nodeKeys(tree)))}
                  title={t("overview.collapseAll")}
                  aria-label={t("overview.collapseAll")}
                  className="text-gray-400 hover:text-white"
                >
                  <ChevronsDownUp size={14} />
                </button>
              </>
            )}
            <div className="relative">
              <Search
                size={12}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("overview.filter")}
                aria-label={t("overview.filter")}
                className="w-44 bg-surface-900 border border-surface-600 rounded pl-6 pr-1.5 py-0.5"
              />
            </div>
            {bindingsOn && (
              <>
                <label className="flex items-center gap-1">
                  <span className="text-gray-400">{t("overview.gap")}</span>
                  <select
                    value={gap}
                    onChange={(e) => onGap(e.target.value as GapKind)}
                    className="bg-surface-900 border border-surface-600 rounded px-1 py-0.5"
                  >
                    <option value="any">{t("overview.gapAny")}</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {t(`bindings.kind.${k}` as TranslationKey)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={unboundOnly}
                    onChange={(e) => setUnboundOnly(e.target.checked)}
                  />
                  {t("overview.unboundOnly")}
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={highlight}
                    onChange={(e) => onHighlight(e.target.checked)}
                  />
                  {t("overview.highlight")}
                </label>
                <div className="flex items-center gap-1.5 border-l border-surface-600 pl-3">
                  <span className="text-gray-400">{t("overview.reset")}</span>
                  {kinds.map((k) => (
                    <label
                      key={k}
                      className="flex items-center gap-0.5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={resetKinds.has(k)}
                        onChange={(e) =>
                          setResetKinds((prev) => {
                            const next = new Set(prev);
                            if (e.target.checked) next.add(k);
                            else next.delete(k);
                            return next;
                          })
                        }
                      />
                      {t(`bindings.kind.${k}` as TranslationKey)}
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={resetSelected}
                    disabled={selected.length === 0 || resetKinds.size === 0}
                    className="rounded border border-surface-500 px-2 py-0.5 hover:bg-surface-600 disabled:opacity-40"
                  >
                    {t("overview.resetSelected", { count: selected.length })}
                  </button>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={exportCsv}
              disabled={rows.length === 0}
              className="flex items-center gap-1 rounded border border-surface-500 px-2 py-0.5 hover:bg-surface-600 disabled:opacity-40"
            >
              <Download size={12} />
              {t("overview.csv")}
            </button>
            <button
              type="button"
              onClick={onClose}
              title={t("common.close")}
              aria-label={t("common.close")}
              className="ml-auto text-gray-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>
          {view === "tree" &&
            (saved ? (
              <HierarchyBar
                proposal={proposal}
                onBuild={buildHierarchy}
                note={actions.note ?? actions.error}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2 px-2 py-1 border-b border-surface-600 text-amber-300">
                <span>{t("hierarchy.notSaved")}</span>
                <button
                  type="button"
                  disabled={!proposal || proposal.functions.length === 0}
                  onClick={buildHierarchy}
                  title={t("hierarchy.saveHint")}
                  className="rounded border border-surface-500 px-2 py-0.5 text-gray-100 hover:bg-surface-600 disabled:opacity-40"
                >
                  {t("hierarchy.save")}
                </button>
                <span className="text-gray-500">{t("hierarchy.editDisabled")}</span>
              </div>
            ))}
          <div className="flex-1 min-h-0 overflow-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  {header("id", t("overview.id"))}
                  {header("name", t("overview.name"))}
                  {header("type", t("overview.type"))}
                  {kinds.map((k) =>
                    header(k, t(`bindings.kind.${k}` as TranslationKey)),
                  )}
                </tr>
              </thead>
              <tbody>
                {view === "tree"
                  ? tree.flatMap((n) => node(n, 0))
                  : rows.map((r) => row(r, 0))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className="px-2 py-3 text-gray-500">{t("overview.empty")}</p>
            )}
            {view === "tree" && hierarchy.error && (
              <p className="px-2 py-3 text-red-400">
                {t("overview.hierarchyError", { error: hierarchy.error })}
              </p>
            )}
            {view === "tree" &&
              !proposal &&
              !hierarchy.error &&
              rows.length > 0 && (
                <p className="px-2 py-3 text-gray-500">
                  {t("overview.hierarchyLoading")}
                </p>
              )}
          </div>
        </>
      )}
      {actions.dialog}
      {fnMenu && functions.find((f) => f.id === fnMenu.id) && (
        <FunctionMenu
          key={fnMenu.id}
          fn={functions.find((f) => f.id === fnMenu.id)!}
          x={fnMenu.x}
          y={fnMenu.y}
          actions={actions}
          onRename={() => setRenaming(fnMenu.id)}
          onClose={() => setFnMenu(null)}
        />
      )}
      {menu && (
        <div
          className="fixed z-50 max-h-72 overflow-auto rounded border border-surface-600 bg-surface-700 shadow-lg py-1 text-xs"
          style={{ left: menu.x, top: menu.y }}
        >
          <div className="px-3 py-1 text-gray-400">{t("hierarchy.moveTo")}</div>
          {functions.filter(isConnection).map((f) => (
            <button
              key={f.id}
              type="button"
              className="block w-full text-left px-3 py-1 hover:bg-surface-600"
              onClick={() => moveTo(menu.ids, f.id)}
            >
              {diagramOps.functionTitle(f, kindName(f.kind))} — {kindName(f.kind)}
            </button>
          ))}
          <button
            type="button"
            className="block w-full text-left px-3 py-1 hover:bg-surface-600 border-t border-surface-600"
            onClick={() => moveTo(menu.ids, 0)}
          >
            {t("hierarchy.moveToPool")}
          </button>
          {diagram.elements.some((e) => menu.ids.includes(e.id) && e.pinned) && (
            <button
              type="button"
              className="block w-full text-left px-3 py-1 hover:bg-surface-600"
              onClick={() => {
                updateDiagram((d) =>
                  diagramOps.releasePins(d, new Set(menu.ids), new Set()),
                );
                setMenu(null);
              }}
            >
              {t("hierarchy.release")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
