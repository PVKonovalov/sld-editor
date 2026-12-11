// Renaming a voltage class from the import log; run with `npm run test:voltage`.
import * as ops from '../src/lib/diagramOps'

let failed = 0
const check = (ok: boolean, msg: string) => { if (!ok) { failed++; console.log('FAIL', msg) } else console.log('ok  ', msg) }
const d: any = { voltageClasses: [{ id: 1, name: '10 kV', color: '#962896' }, { id: 2, name: '35 kV', color: '#965000' }], elements: [{ id: 5, voltage: 1 }] }

const r = ops.renameVoltageClass(d, 1, '17 kV')
check(r.voltageClasses[0].name === '17 kV' && r.voltageClasses[0].color === '#962896', 'rename keeps the color')
check(r.voltageClasses[1] === d.voltageClasses[1] && r.elements === d.elements, 'nothing else is touched')
check(ops.renameVoltageClass(d, 1, '10 kV') === d, 'the same name changes nothing')
check(ops.renameVoltageClass(r, 1, '10 kV').voltageClasses[0].name === '10 kV', 'renaming back restores it')
process.exit(failed ? 1 : 0)
