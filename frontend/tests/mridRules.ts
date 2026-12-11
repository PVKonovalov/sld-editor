// The mRID rules of the editor (XSLD_FORMAT.md 4.9) on diagramOps; run with `npm run test:mrid`.
import * as ops from '../src/lib/diagramOps'
import { newMrid } from '../src/lib/mrid'

let failed = 0
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.log('FAIL', msg) } else console.log('ok  ', msg) }
const base: any = { width: 500, height: 500, lastId: 20, layers: [{ id: 1, name: 'Base' }], voltageClasses: [], nodes: [], elements: [], connectors: [], labels: [], digitalDevices: [], barInstruments: [], groups: [] }
const el = (id: number, mrid?: string): any => ({ id, class: 'Breaker', shape: '41', layer: 1, x: 100, y: 100, ports: [{ name: '1', node: 0 }, { name: '2', node: 0 }], mrid })

check(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(newMrid()), 'newMrid is a lower-case UUID v7')

// lowest id keeps, whatever the order
let d = ops.ensureMrids({ ...base, elements: [el(9, 'same'), el(3, 'same')] })
check(d.elements[1].mrid === 'same' && d.elements[0].mrid !== 'same' && !!d.elements[0].mrid, 'duplicates: id 3 keeps, id 9 gets a new mRID')
// unique present mRID kept, reference kept when nothing changes
const stable = { ...base, elements: [el(1, 'a'), el(2, 'b')] }
check(ops.ensureMrids(stable) === stable, 'nothing missing: same diagram object')
d = ops.ensureMrids({ ...base, elements: [el(1)] })
check(!!d.elements[0].mrid, 'missing mRID assigned')
// a class/shape change keeps the mRID (ensureMrids never touches a present unique one)
const changed = ops.ensureMrids({ ...d, elements: [{ ...d.elements[0], class: 'Disconnector', shape: '42' }] })
check(changed.elements[0].mrid === d.elements[0].mrid, 'class/shape change keeps mRID')

// copy vs move
const src = ops.ensureMrids({ ...base, elements: [{ ...el(1), x: 100, y: 100 }] })
const sel = new Map([[1, 'element' as const]])
const copyT = ops.extractSelection(src, sel, 10)!
const cutT = ops.extractSelection(src, sel, 10, false, true)!
check(copyT.elements[0].mrid === undefined, 'copy template drops mRID')
check(cutT.elements[0].mrid === src.elements[0].mrid, 'cut template keeps mRID')
const sym: any[] = [{ shape: '41', class: 'Breaker', terminals: [{ x: 0, y: -10 }, { x: 0, y: 10 }] }]
const copied = ops.placeCustomElement(src, copyT, { x: 200, y: 200 }, sym)
check(copied.elements.length === 2 && copied.elements[1].mrid === undefined, 'paste of a copy has no mRID (ensureMrids gives a new one)')
const afterCopy = ops.ensureMrids(copied)
check(afterCopy.elements[1].mrid !== afterCopy.elements[0].mrid && !!afterCopy.elements[1].mrid, 'copy gets a new mRID')
// move within one diagram: source removed
const removed = { ...src, elements: [] }
const moved = ops.placeCustomElement(removed, cutT, { x: 200, y: 200 }, sym, p => p, undefined, false, false, true)
check(moved.elements[0].mrid === src.elements[0].mrid, 'cut + paste keeps mRID when the source is gone')
// move into a diagram that holds it: new one
const clash = ops.ensureMrids(ops.placeCustomElement(src, cutT, { x: 200, y: 200 }, sym, p => p, undefined, false, false, true))
check(clash.elements[1].mrid !== clash.elements[0].mrid && clash.elements[0].mrid === src.elements[0].mrid, 'paste of a cut into a diagram holding the mRID gets a new one')
// splitting a wire: the first piece keeps the id, mrid and fromMrid and loses toMrid; the new piece gets a new mrid and
// the old toMrid, and no fromMrid
const wire: any = { id: 5, kind: 'BusWork', layer: 1, from: 1, to: 2, points: [{ x: 0, y: 0 }, { x: 100, y: 0 }], mrid: 'wire-m', fromMrid: 'from-t', toMrid: 'to-t' }
const split = ops.splitWireAt({ ...base, nodes: [{ id: 1, x: 0, y: 0 }, { id: 2, x: 100, y: 0 }, { id: 3, x: 50, y: 0 }], connectors: [wire] }, wire, 0, { x: 50, y: 0 }, 3)
const first = split.connectors.find((c: any) => c.id === 5)!
const second = split.connectors.find((c: any) => c.id !== 5)!
check(first.mrid === 'wire-m' && first.fromMrid === 'from-t' && first.toMrid === undefined, 'split: the piece keeping the id keeps mrid and fromMrid, loses toMrid')
check(second.toMrid === 'to-t' && second.fromMrid === undefined && second.mrid === undefined, 'split: the new piece has the old toMrid, no fromMrid and no mrid yet')
const assigned = ops.ensureMrids(split).connectors.find((c: any) => c.id !== 5)!
check(!!assigned.mrid && assigned.mrid !== 'wire-m', 'split: the new piece is given a new mrid')
// Set mRID: the only deliberate change; recorded, refused when empty or held by another item, undoable by value
const two = ops.ensureMrids({ ...base, elements: [el(1, 'a'), el(2, 'b')], connectors: [{ ...wire, id: 7, mrid: 'w' }] })
const set = ops.setItemMrid(two, { kind: 'element', id: 1 }, '  owner-given ')
check(set.elements[0].mrid === 'owner-given' && set.elements[1].mrid === 'b', 'set mRID: the element gets the trimmed value, others keep theirs')
check(JSON.stringify(set.mridChanges) === JSON.stringify([{ item: 1, from: 'a', to: 'owner-given' }]), 'set mRID: the change is recorded with from and to')
check(ops.setItemMrid(two, { kind: 'element', id: 1 }, 'b') === two && ops.mridRefusal(two, { kind: 'element', id: 1 }, 'b') === 'taken', 'set mRID: one another item holds is refused')
check(ops.mridRefusal(two, { kind: 'element', id: 1 }, '  ') === 'empty' && ops.setItemMrid(two, { kind: 'element', id: 1 }, '') === two, 'set mRID: empty is refused')
check(ops.setItemMrid(two, { kind: 'element', id: 1 }, 'a') === two, 'set mRID: the same value changes nothing')
const wired = ops.setItemMrid(two, { kind: 'connector', id: 7 }, 'owner-wire')
check(wired.connectors[0].mrid === 'owner-wire' && wired.mridChanges![0].item === 7, 'set mRID: a connector')
const tr: any = { ...el(3, 'tr'), windings: [{ mrid: 'w0' }, { mrid: 'w1' }] }
const wset = ops.setItemMrid({ ...base, elements: [tr] }, { kind: 'element', id: 3, winding: 1 }, 'w1-new')
check(wset.elements[0].windings![1].mrid === 'w1-new' && wset.elements[0].windings![0].mrid === 'w0' && wset.mridChanges![0].winding === 2, 'set mRID: a winding, recorded by its 1-based end number')
check(ops.ensureMrids(set) === set, 'a deliberately set mRID is never replaced afterwards')
const named = ops.setItemName(two, 'element', 1, 'QF1')
check(named.elements[0].name === 'QF1' && named.elements[1] === two.elements[1] && ops.setItemName(named, 'element', 1, 'QF1') === named, 'setItemName: renames one element and changes nothing for the same name')
check(ops.setItemName(two, 'connector', 7, 'L1').connectors[0].name === 'L1', 'setItemName: a connector')
const slotted: any = [{ slot: 3 }, { slot: 1 }, { slot: 2 }]
check(JSON.stringify(ops.compactWindingSlots(slotted.slice(0, 2))) === JSON.stringify([{ slot: 2 }, { slot: 1 }]), 'winding slots: dropping the last winding renumbers the others in order')
check(ops.compactWindingSlots([{}, {}] as any).length === 2 && ops.compactWindingSlots([{}, {}] as any)[0].slot === undefined, 'winding slots: none written for a transformer drawn in order')
process.exit(failed ? 1 : 0)
