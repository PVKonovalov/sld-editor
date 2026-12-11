// The hierarchy edits (connections: create, move, merge, split, delete) and the tree; run with `npm run test:hierarchy`.
import * as ops from '../src/lib/diagramOps'
import { hierarchyTree, helperHomes, levelsOfIds, newConnectionLevel, nodeRows } from '../src/lib/bindingOverview'
import { buildHierarchy, isConnection, nameMismatch } from '../src/lib/hierarchy'

let failed = 0
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.log('FAIL', msg) } else console.log('ok  ', msg) }
const el = (id: number, name: string, fn?: number): any => ({ id, class: 'Breaker', shape: '41', layer: 1, x: 0, y: 0, name, function: fn, ports: [] })
const fns: any[] = [
  { id: 1, kind: 'voltageLevel', code: 'E', number: 1 },
  { id: 2, kind: 'voltageLevel', code: 'E', number: 2 },
  { id: 3, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 1, digits: 2 },
  { id: 4, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 2, digits: 2 },
  { id: 5, parent: 1, kind: 'transformer', code: 'T', number: 1, pair: 6 },
  { id: 6, parent: 2, kind: 'transformer', code: 'T', number: 1, pair: 5 },
  { id: 7, parent: 1, kind: 'busbar', code: 'W', number: 1 },
]
const base: any = {
  width: 500, height: 500, lastId: 30, layers: [], voltageClasses: [], nodes: [], connectors: [], labels: [], digitalDevices: [], barInstruments: [], groups: [],
  functions: fns,
  elements: [el(10, '=E1=H01-QA1', 3), el(11, '=E1=H01-QB1', 3), el(12, '=E1=H02-QA1', 4), el(13, '=E1=T1-QA1', 5), el(14, '=E2=T1-QA1', 6), el(15, 'QF9'), el(16, '=E1-QA9', 1), el(17, '=E1=H03-QA2', 4)],
}

// tree
const tree = buildHierarchy(base)
check(tree.length === 3 && tree[2].fn === null, 'tree: two levels and a group for what is in none')
check(tree[0].connections.map(c => c.fn.id).join() === '3,4,5' && tree[0].busbars.map(c => c.fn.id).join() === '7', 'tree: busbar systems apart from connections, in designation order')
check(tree[0].connections[2].other?.fn.id === 6 && tree[1].connections[0].other?.fn.id === 5, 'tree: a transformer pair shows under both levels, each pointing to the other side')
check(tree[0].loose.length === 1 && tree[0].loose[0].id === 16 && tree[2].loose[0].id === 15, 'tree: elements in a level only, and in nothing, are in their own groups')
check(isConnection(fns[2]) && !isConnection(fns[6]) && !isConnection(fns[0]), 'a busbar system and a level are not connections')
check(nameMismatch(base, base.elements[6]) === null && nameMismatch(base, base.elements[7]) === '=E1=H02' && nameMismatch(base, base.elements[5]) === null, 'name mismatch: only a designation that starts with another connection')

// move keeps names, never prunes an emptied connection
let d = ops.moveElementsToFunction(base, new Set([10, 11]), 4)
check(d.elements[0].function === 4 && d.elements[0].name === '=E1=H01-QA1' && d.functions.some((f: any) => f.id === 3), 'move: function changes, name stays, the emptied connection stays')
check(ops.moveElementsToFunction(base, new Set([10]), 3) === base, 'move to where it already is changes nothing')

// create
let r = ops.addFunction(base, 1, 'outgoingFeeder', 'H', 2)
check(r.diagram.functions.at(-1).number === 3 && r.diagram.functions.at(-1).parent === 1 && r.diagram.elements === base.elements, 'create: numbered after the highest of its code in the level, empty is kept')
r = ops.addFunction(base, 1, 'other', 'X', 0, [10])
check(r.diagram.elements[0].function === r.id, 'create from elements moves them')

// merge
check(ops.mergeRefusal(base, 3, 3) === 'self' && ops.mergeRefusal(base, 3, 1) === 'kind' && ops.mergeRefusal(base, 3, 7) === 'kind', 'merge refused: itself, a level, a busbar system with a connection')
check(ops.mergeRefusal(base, 5, 6) === 'paired' && ops.mergeRefusal(base, 3, 5) === 'paired', 'merge refused: a transformer pair')
check(ops.mergeRefusal({ ...base, functions: [...fns, { id: 8, parent: 2, kind: 'outgoingFeeder', code: 'H', number: 9 }] }, 3, 8) === 'level', 'merge refused: another level')
d = ops.mergeFunctions(base, 3, 4)
check(!d.functions.some((f: any) => f.id === 3) && d.elements[0].function === 4 && d.elements[1].function === 4, 'merge: elements move, the merged connection goes')
check(ops.mergeFunctions(base, 3, 5) === base, 'a refused merge returns the same diagram')

// split
check(ops.splitRefusal(base, 3, new Set()) === 'nothing' && ops.splitRefusal(base, 3, new Set([10, 11])) === 'all' && ops.splitRefusal(base, 3, new Set([12])) === 'nothing', 'split refused: nothing chosen, everything, other connection\'s element')
const s = ops.splitFunction(base, 3, new Set([11]))
const nf = s.diagram.functions.find((f: any) => f.id === s.id)
check(s.id > 0 && nf.parent === 1 && nf.kind === 'outgoingFeeder' && nf.number === 3 && s.diagram.elements[1].function === s.id && s.diagram.elements[0].function === 3, 'split: a new connection of the same kind in the same level')

// delete
check(ops.deleteRefusal(base, 3) === 'notEmpty' && ops.deleteRefusal(base, 1) === 'notEmpty' && ops.deleteFunction(base, 3) === base, 'delete refused while it holds elements or functions')
d = ops.deleteFunction(ops.moveElementsToFunction(base, new Set([10, 11]), 4), 3)
check(!d.functions.some((f: any) => f.id === 3), 'delete: an empty connection goes')
d = ops.deleteFunction({ ...base, elements: base.elements.filter((e: any) => e.function !== 5) }, 5)
check(d.functions.find((f: any) => f.id === 6).pair === undefined, 'delete: the paired connection becomes unpaired')

// rename of a connection renames only the chosen elements
d = ops.updateFunction(base, 3, { number: 7 }, new Set([10]))
check(d.elements[0].name === '=E1=H07-QA1' && d.elements[1].name === '=E1=H01-QB1', 'rename: only the accepted elements are renamed')
d = ops.updateFunction(base, 3, { number: 7 })
check(d.elements[1].name === '=E1=H07-QB1', 'rename: all elements when none are excluded')

// pinned: a hand decision, kept by Enumerate
d = ops.moveElementsToFunction(base, new Set([10]), 4)
check(d.elements[0].pinned === true && d.elements[1].pinned === undefined, 'move pins the moved elements only')
const pooled = ops.moveElementsToFunction(d, new Set([10]), 0)
check(pooled.elements[0].function === undefined && pooled.elements[0].pinned === true, 'a drop on the pool: no connection, pinned (the user decided)')
check(ops.moveElementsToFunction(pooled, new Set([10]), 0) === pooled, 'a second drop on the pool changes nothing')
check(ops.releasePins(pooled, new Set([10])).elements[0].pinned === undefined && ops.releasePins(pooled, new Set([10])).elements[0].function === undefined, 'Release pin: back to normal, still unassigned')
check(ops.setElementFunction(base, 10, 4).elements[0].pinned === true, 'Properties: choosing a connection pins')
r = ops.addFunction(base, 1, 'outgoingFeeder', 'H', 2, [10])
check(r.diagram.functions.at(-1).pinned === true && r.diagram.elements[0].pinned === true, 'create pins the connection and its elements')
check(ops.mergeFunctions(base, 3, 4).functions.find((f: any) => f.id === 4).pinned === true && ops.mergeFunctions(base, 3, 4).elements[0].pinned === true, 'merge pins the target and the moved elements')
check(ops.updateFunction(base, 3, { number: 7 }).functions[2].pinned === true, 'a changed number pins the connection')
const guessedBase = { ...base, functions: base.functions.map((f: any) => (f.id === 3 ? { ...f, guessed: true } : f)) }
const confirmed = ops.updateFunction(guessedBase, 3, { guessed: undefined })
check(confirmed.functions[2].guessed === undefined && confirmed.functions[2].pinned === undefined, 'confirming a guessed feeder pins nothing')
check(ops.updateFunction(guessedBase, 3, { kind: 'incomingFeeder', code: 'N' }).functions[2].pinned === true, 'flipping a feeder pins it')
const emptyPlan = (fs: any[]) => ({ functions: fs, rows: [], unplaced: [], levels: [], decisions: [] })
const withEmpty = { ...base, functions: [...fns, { id: 40, parent: 1, kind: 'other', code: 'X', number: 1 }, { id: 41, parent: 1, kind: 'other', code: 'X', number: 2, pinned: true }] }
const applied = ops.applyDesignations(withEmpty, emptyPlan(withEmpty.functions), new Set(), new Map(), 'D', 'full')
check(!applied.functions.some((f: any) => f.id === 40) && applied.functions.some((f: any) => f.id === 41), 'Enumerate drops an empty connection, never a pinned one')
const released = ops.releasePins(ops.moveElementsToFunction(withEmpty, new Set([10]), 4))
check(released.elements[0].pinned === undefined && released.functions.find((f: any) => f.id === 41).pinned === undefined, 'release all pins')
const one = ops.releasePins(ops.moveElementsToFunction(ops.moveElementsToFunction(withEmpty, new Set([10]), 4), new Set([11]), 4), new Set([10]), new Set())
check(one.elements[0].pinned === undefined && one.elements[1].pinned === true && one.functions.find((f: any) => f.id === 41).pinned === true, 'release only the chosen ones')
check(ops.releasePins(base) === base, 'nothing pinned: same diagram')

// the hierarchy is not the designations
const plain: any = { ...base, editor: undefined, elements: base.elements.map((e: any) => ({ ...e, ports: [{ name: '1' }], name: 'QF' + e.id })) }
check(!ops.usesDesignations(plain), 'plain equipment names: no designations')
check(ops.usesDesignations({ ...base, elements: base.elements.map((e: any) => ({ ...e, ports: [{ name: '1' }] })) }), 'names starting with = : designations (the fallback)')
check(ops.usesDesignations({ ...plain, editor: { designationFormat: 'full' } }), 'designationFormat set: designations')
const proposal: any = {
  functions: [{ id: -1, kind: 'voltageLevel', code: 'E', number: 1, name: '110 kV' }, { id: -2, parent: -1, kind: 'outgoingFeeder', code: 'H', number: 1, name: 'Line A' }, { id: 3, parent: 1, kind: 'other', code: 'X', number: 9 }],
  assign: [{ element: 15, function: -2 }, { element: 10, function: -2 }, { element: 16, function: 3 }],
  unplaced: [], decisions: [], differences: [],
}
const bare: any = { ...plain, functions: undefined, elements: plain.elements.map((e: any) => ({ ...e, function: undefined, pinned: undefined })) }
const built = ops.applyHierarchy(bare, proposal)
check(built.lastId === bare.lastId + 2 && built.functions.length === 3 && built.functions[1].parent === built.functions[0].id, 'build: new functions get ids, parents re-pointed')
check(built.elements.find((e: any) => e.id === 15).function === built.functions[1].id, 'build: an element without a function gets one')
check(built.elements.every((e: any, i: number) => e.name === bare.elements[i].name), 'build: no element name changes')
check(built.labels === bare.labels, 'build: labels untouched')
const keep = ops.applyHierarchy({ ...bare, functions: [{ id: 3, kind: 'other', code: 'X', number: 9 }], elements: bare.elements.map((e: any) => (e.id === 10 ? { ...e, function: 3 } : e)) }, proposal)
check(keep.elements.find((e: any) => e.id === 10).function === 3, 'build: an element that has a function is never moved')
const tr = hierarchyTree(built.functions, new Map(), plain.elements.map((e: any) => ({ id: e.id, kind: 'element', name: e.name, typeName: '', bindings: {}, function: built.elements.find((x: any) => x.id === e.id).function })))
const lvl = tr.find((n: any) => n.fn?.name === '110 kV')
const conn = lvl?.children.find((n: any) => n.fn?.name === 'Line A')
check(!!conn && conn.rows.length === 2 && tr.at(-1).pool === 0, 'tree: levels, connections, their rows; the rest in the top pool')
check(lvl.children.every((n: any) => n.pool === undefined), 'tree: an empty Unassigned pool is not shown')
check(lvl.children.every((n: any) => n.create === undefined), 'tree: no + New connection rows, new connections come from the menus')
const poolRows = [{ id: 15, kind: 'element', name: 'a', typeName: '', bindings: {} }, { id: 16, kind: 'element', name: 'b', typeName: '', bindings: {}, function: lvl.fn.id }, { id: 17, kind: 'element', name: 'c', typeName: '', bindings: {} }]
const poolTree = hierarchyTree(built.functions, new Map(), poolRows as any, new Map([[15, lvl.fn.id]]))
const poolNode = poolTree.find((n: any) => n.fn?.name === '110 kV').children.find((n: any) => n.pool !== undefined)
check(poolNode.rows.map((r: any) => r.id).join() === '15,16', 'tree: an element the topology puts in a level, and one saved directly under it, are in its pool')
check(poolTree.at(-1).pool === 0 && poolTree.at(-1).rows.map((r: any) => r.id).join() === '17', 'tree: an element in no level is in the top pool')
const withEmptyTree = hierarchyTree([...built.functions, { id: 99, parent: built.functions[0].id, kind: 'busbar', code: 'W', number: 1, pinned: true }], new Map(), [])
const kids = withEmptyTree.find((n: any) => n.fn?.kind === 'voltageLevel').children
check(kids[0].fn.kind === 'busbar' && kids.length === 1, 'tree: empty pinned functions stay, busbar systems first among them')
check(ops.functionTitle({ id: 1, kind: 'outgoingFeeder', code: 'H', number: 3, name: '' } as any, 'Feeder') === 'Feeder 3' && ops.functionTitle({ id: 1, name: 'Line A' } as any, 'Feeder') === 'Line A', 'title: name first, else kind and number')
check(ops.updateFunction(base, 3, { name: 'Line A' }, new Set()).elements[0].name === '=E1=H01-QA1' && ops.updateFunction(base, 3, { name: 'Line A' }, new Set()).functions[2].pinned === true, 'naming a connection renames nothing and pins it')

// empty connections
const fnsE: any[] = [
  { id: 1, kind: 'voltageLevel', code: 'E', number: 1 },
  { id: 2, parent: 1, kind: 'other', code: 'X', number: 1 },
  { id: 3, parent: 1, kind: 'other', code: 'X', number: 2, pinned: true },
  { id: 4, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 1, pair: 2 },
  { id: 5, parent: 6, kind: 'other', code: 'X', number: 3 },
  { id: 6, kind: 'voltageLevel', code: 'E', number: 2 },
]
const holder: any = { ...plain, functions: fnsE, elements: plain.elements.map((e: any, i: number) => ({ ...e, function: i === 0 ? 4 : undefined })) }
const tidy = ops.pruneEmptyConnections(holder)
check(tidy.functions.map((f: any) => f.id).join() === '1,3,4,6', 'tidy: empty unpinned connections go, pinned empty and used ones and levels stay')
check(tidy.functions.find((f: any) => f.id === 4).pair === undefined, 'tidy: the pairing of a removed connection is cleared')
check(ops.pruneEmptyConnections(tidy) === tidy, 'tidy: nothing to do changes nothing')
const emptied = ops.pruneEmptyConnections(ops.moveElementsToFunction(holder, new Set([holder.elements[0].id]), 0))
check(emptied.functions.every((f: any) => f.id !== 4) && emptied.elements[0].function === undefined && emptied.elements[0].pinned === true, 'a move that empties an unpinned connection drops it; the element is pinned in the pool')
const swept = ops.deleteEmptyConnections(holder, 1)
check(swept.functions.map((f: any) => f.id).join() === '1,4,5,6', 'Delete empty connections: pinned empty ones too, only in that level')
check(ops.deleteRefusal(holder, 4) === 'notEmpty' && ops.deleteRefusal(holder, 3) === null && ops.deleteFunction(holder, 3).functions.every((f: any) => f.id !== 3), 'delete: refused while it holds elements, an empty pinned one can be deleted by hand')
const saved: any = ops.applyHierarchy(bare, { ...proposal, functions: [...proposal.functions, { id: -9, parent: -1, kind: 'other', code: 'X', number: 1 }] })
check(saved.functions.length === 3, 'Save hierarchy drops the empty unpinned connections of the proposal')

// drawing helpers never belong to a connection
const helperFns: any[] = [
  { id: 1, kind: 'voltageLevel', code: 'E', number: 1 },
  { id: 2, parent: 1, kind: 'other', code: 'X', number: 1 },
  { id: 3, parent: 1, kind: 'other', code: 'X', number: 2, pinned: true },
  { id: 4, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 1 },
]
const junction = (id: number, fn: number): any => ({ ...el(id, '', fn), class: 'JunctionPoint', shape: '7' })
const helped: any = { ...plain, functions: helperFns, elements: [junction(50, 2), junction(51, 3), { ...el(52, 'Q1', 4) }, junction(53, 4)] }
check(ops.deleteBlockers(helped, 3).length === 0 && ops.deleteRefusal(helped, 3) === null, 'a connection held only by helpers is empty and deletable, pinned or not')
check(ops.deleteBlockers(helped, 4).map((e: any) => e.id).join() === '52', 'the delete blockers are the visible elements only')
const swept2 = ops.pruneEmptyConnections(helped)
check(swept2.functions.map((f: any) => f.id).join() === '1,3,4' && swept2.elements.find((e: any) => e.id === 50).function === undefined, 'a connection of helpers only is dropped with the next tidy, its helpers lose the function')
check(ops.pruneEmptyConnections(helped).elements.find((e: any) => e.id === 53).function === 4, 'tidy alone keeps a helper function inside a live connection')
check(ops.clearHelperFunctions(helped).elements.every((e: any) => e.class !== 'JunctionPoint' || e.function === undefined) && ops.clearHelperFunctions(plain) === plain, 'every hierarchy edit clears the helper functions')
check(ops.deleteFunction(helped, 3).elements.find((e: any) => e.id === 51).function === undefined && ops.deleteFunction(helped, 3).functions.every((f: any) => f.id !== 3), 'deleting a helper-only connection clears the helpers pointing to it')
const rowsH: any[] = [{ id: 53, kind: 'element', name: '', typeName: 'J', bindings: {}, function: 4, helper: true }, { id: 52, kind: 'element', name: 'Q1', typeName: 'B', bindings: {}, function: 4 }]
const treeH = hierarchyTree(helperFns, new Map([[53, 4]]), rowsH)
check(nodeRows(treeH[0].children.find((n: any) => n.fn?.id === 4)).map((r: any) => r.id).join() === '52', 'tree: a helper row is not in the connection its function names')

// helpers: not in the pool, shown under the connection they touch, hidden when unbound; the view never edits
const blankNode = () => ({ key: '', fn: null, segment: '', children: [] as any[], rows: [] as any[] })
const hq = (id: number, cls: string, fn: number | undefined, nodes: number[]): any => ({ id, class: cls, shape: cls === 'JunctionPoint' ? '7' : '41', layer: 1, x: 0, y: 0, name: cls === 'Breaker' ? `Q${id}` : '', function: fn, ports: nodes.map((n, i) => ({ name: String(i + 1), node: n })) })
const topo: any = {
  ...plain,
  functions: [{ id: 1, kind: 'voltageLevel', code: 'E', number: 1 }, { id: 2, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 1 }, { id: 3, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 2 }, { id: 4, parent: 1, kind: 'other', code: 'X', number: 1 }],
  elements: [hq(10, 'Breaker', 3, [1, 2]), hq(11, 'Breaker', 2, [4, 5]), hq(20, 'JunctionPoint', 4, [2, 3]), hq(21, 'JunctionPoint', undefined, [5]), hq(22, 'JunctionPoint', undefined, [99])],
  connectors: [{ id: 30, kind: 'BusWork', layer: 1, from: 3, to: 4, points: [] }],
}
const homes = helperHomes(topo)
check(homes.get(20) === 3 && homes.get(21) === 2 && !homes.has(22), 'helper homes: the nearest equipment by topology, through wires; none when it touches nothing')
const rowsT: any[] = [
  { id: 10, kind: 'element', name: 'Q10', typeName: 'B', bindings: {}, function: 3 },
  { id: 11, kind: 'element', name: 'Q11', typeName: 'B', bindings: {}, function: 2 },
  { id: 20, kind: 'element', name: '', typeName: 'J', bindings: {}, function: 4, helper: true },
  { id: 21, kind: 'element', name: '', typeName: 'J', bindings: {}, helper: true },
  { id: 22, kind: 'element', name: '', typeName: 'J', bindings: {}, helper: true },
]
const treeT = hierarchyTree(topo.functions, new Map(), rowsT, new Map(), homes)
const topLevel = treeT.find((n: any) => n.fn?.kind === 'voltageLevel')
const byFn = (id: number) => topLevel.children.find((n: any) => n.fn?.id === id)
check(byFn(3).rows.map((r: any) => r.id).join() === '10,20' && byFn(2).rows.map((r: any) => r.id).join() === '11,21', 'tree: a helper with bindings is under the connection it touches')
check(byFn(4) === undefined, 'tree: an unpinned connection with only helpers is hidden')
check(nodeRows({ ...blankNode(), children: treeT }).every((r: any) => r.id !== 22) && !topLevel.children.some((n: any) => n.pool !== undefined && n.rows.some((r: any) => r.helper)), 'tree: a helper that touches nothing is not shown and no pool holds helpers')
const before = JSON.stringify(topo)
hierarchyTree(topo.functions, new Map(), rowsT, new Map(), homes)
check(JSON.stringify(topo) === before && ops.clearHelperFunctions(topo) !== topo, 'opening the tree reads the diagram only; the edit that clears helpers is a separate one')
const pinnedEmpty = hierarchyTree([...topo.functions.slice(0, 3), { ...topo.functions[3], pinned: true }], new Map(), rowsT, new Map(), homes)
check(pinnedEmpty.find((n: any) => n.fn?.kind === 'voltageLevel').children.some((n: any) => n.fn?.id === 4), 'tree: a pinned empty connection stays')

// the level of a new connection from the selected elements is never guessed
const lvFns: any[] = [
  { id: 1, kind: 'voltageLevel', code: 'E', number: 1 },
  { id: 2, kind: 'voltageLevel', code: 'E', number: 2 },
  { id: 3, parent: 1, kind: 'outgoingFeeder', code: 'H', number: 1 },
  { id: 4, parent: 2, kind: 'incomingFeeder', code: 'H', number: 2 },
]
const lvRows: any[] = [10, 11, 12, 13].map(id => ({ id, kind: 'element', name: `Q${id}`, typeName: 'B', bindings: {}, function: id === 10 || id === 11 ? 3 : id === 12 ? 4 : undefined }))
const lvTree = hierarchyTree(lvFns, new Map(), lvRows)
const pick = (ids: number[]) => { const r = levelsOfIds(lvTree, ids); return newConnectionLevel(r.levels, r.noLevel) }
check(levelsOfIds(lvTree, [10, 11]).levels.join() === '1' && !levelsOfIds(lvTree, [10, 11]).noLevel, 'levels of ids: elements of one level')
check(JSON.stringify(pick([10, 11])) === JSON.stringify({ mode: 'one', level: 1 }), 'new connection, one level: that level')
check(JSON.stringify(pick([13])) === JSON.stringify({ mode: 'ask', initial: undefined }) && levelsOfIds(lvTree, [13]).noLevel, 'new connection, elements in no level: asks, nothing preselected')
check(pick([10, 12]).mode === 'refuse', 'new connection, several levels: refused')
check(JSON.stringify(pick([10, 13])) === JSON.stringify({ mode: 'ask', initial: 1 }), 'new connection, one level plus none: asks with the one known level preselected')
check(pick([]).mode === 'ask', 'new connection from nothing: asks')

process.exit(failed ? 1 : 0)
