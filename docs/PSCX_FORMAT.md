# PSCAD `.pscx` — format notes and import design

Import only: diagrams are read from PSCAD cases; nothing is written back. Investigated on four IEEE benchmark cases
(9, 30, 39 and 118 bus; PSCAD 4.5.3–4.5.5) and their technical notes. The cases are in slddoc,
`internal/pscx/testdata/`, with the reference values the tests take from the notes in `notes.json` there. The notes
themselves (MHI's PDFs, from the PSCAD knowledge base on pscad.com) are not kept in the repository. The reference
prototype `probe_topology.py` is in `docs/pscx/`; it reads the PDFs, so it runs only where they have been downloaded
into `docs/pscx/` (ignored by git). MHI publishes
no specification of the case XML; its Python package `mhi-xml` (`mhi.xml.pscad`) reads the same files and can be used
to check our reading.

The code is slddoc `internal/pscx` (parsing, topology, build, answers), sld-editor `backend/internal/api/pscx.go` and
`internal/pscximport`, and the data files `backend/assets/pscx_ports.yaml` and `pscx.import` in the configuration.

## 1. File structure

Plain XML (CRLF, UTF-8). A case is an EMT *simulation model drawn as a schematic*.

```
<project name version Target="EMTDC">
  <paramlist name="Settings">          simulation settings
  <hierarchy>                          module tree: Station → Main → (line modules → TLine rows)
  <definitions>                        local definitions only (master:* live in PSCAD's master.pslx, not here)
    StationDefn "Station"              top canvas, calls Main
    UserCmpDefn "Main"                 the main schematic (<schematic classid="UserCanvas">)
    UserCmpDefn "T6_11" …              a module: <svg> with <port name x y mode="Electrical"> + its own canvas
    RowDefn "TLine_12" …               line constants (Line_ManualYZ: R/X/B per metre, …)
```

Canvas items: `<User defn="lib:name" x y w h orient>` + `<paramlist>` (values as strings with units, `"100.0 [MVA]"`);
`<Wire classid="Bus">` (busbar: `Name`, `BaseKV`, 2 vertices); `<Wire classid="WireOrthogonal">` (wire, vertices
relative to x/y); `<Wire classid="TLine">` (a line drawn directly on the canvas, 118-bus style: its first and last
vertices are its two ends); `<Sticky>` (note). Coordinates are integers on an 18-unit grid.

## 2. Topology: there is none in the file — it is rebuilt from geometry

No node ids. Two things are connected when they meet:

1. wire vertices that coincide (wires join at vertices);
2. a point lying on a bus segment (a port, a wire vertex, a line end) — anywhere along the bus;
3. **a wire segment crossing a bus** (seen in the 9-bus case: a generator wire runs across a vertical bus);
4. component ports at their positions (below); a ground's port joins the ground node;
5. a multimeter is in series: its two ports are one node (sources reach their bus through one).

`orient` 0–7: rotation by `orient % 4` × 90° clockwise (screen coordinates, y down: `(x, y) → (-y, x)`), with a
mirror `x → -x` applied **before** rotating when `orient ≥ 4`. Confirmed on every type below.

### Port table (orient 0, PSCAD units, learned from the samples — master.pslx is not available)

Kept as data in `backend/assets/pscx_ports.yaml`.

| `defn` | Ports | Notes |
|---|---|---|
| `master:xfmr-3p2w` | W1 (−54, 0), W2 (36, 0), N (0, 36), Tap (−54, −54) | W1 is the `V1` winding, W2 `V2` (checked on all 24 units); N always goes to a ground; Tap is a signal port fed by a `const` |
| `master:source3` | P (36, 0), N (−36, 0) | P to the network (through a multimeter), N to ground |
| `master:source_3` | P (36, 0) | no neutral port: the star point is set by `Grnd` |
| `master:fixed_load` | P (0, −18) | |
| `master:capacitor` | A (36, 0), B (−18, 0) | one side on a bus, the other grounded or open (= grounded) |
| `master:ground` | G (0, 0) | |
| `master:multimeter` | A (−18, 0), B (18, 0) | pass-through |
| `master:const` | Out (0, 0) | signal |
| line module (local `UserCmpDefn`) | from its own `<svg><port>` | e.g. in (−36, 0), out (36, 0) |
| `Wire classid="TLine"` | first and last vertex | |

A wire that reaches a signal port is a signal wire: it takes no part in the bus rules (2 and 3), so a control signal
drawn across a bus never connects to it.

A local module is a **line** when its canvas holds a `TLine` wire, or a user component that is a coupled PI section
(30-bus `T21_22`: no row definition; its data is the local definition `T21_22_u`). A module without electrical ports
(`psse` in the 9, 30 and 39 samples) is not equipment.

Not seen yet (need samples): breakers, switches, 3-winding transformers, machines, faults, `xnode` / data labels
(named connections) on the main canvas.

### Check against the technical notes (`python3 docs/pscx/probe_topology.py`, with the PDFs downloaded)

| Case | Lines | Transformers | Loads | Sources |
|---|---|---|---|---|
| IEEE 9 | 6/6 | 3/3 | 3/3 | 3/3 |
| IEEE 30 | 37/37 (36 `TLine` modules + 1 coupled PI) | 4/4 | 21/21 | 6/6 |
| IEEE 39 | 34/34 | 12/12 | 19/19 | 10/10 |
| IEEE 118 | 171/172 | 9/9 | 91/91 on a bus (19 listed, all match) | 28/28 on a bus |

The prototype prints one line more for 9, 30 and 39: it counts the empty `psse` module. Lines are checked by their
names (`T6_11`, `TL_1_2_1`; the name is the wrapper's `Name`, not the module's), transformers against the IEEE branch
lists, loads by bus and P (the note's P [pu] × 100 / 3 = `PO` [MW per phase]). The one miss, `TL_57_56_1`, is drawn
ending on BUS54 in the file itself: the importer must follow the drawing and warn that name and connection disagree.
Two row definitions of the 30 sample are used by no line (`TLine_29`, `TLine_35`): their data is kept on the diagram.

## 3. Mapping to sld-editor

Which `defn` becomes what is `pscx.import` in the configuration; the shipped one:

| PSCAD | sld-editor | Data |
|---|---|---|
| `Bus` wire | Busbar section 24 | name; voltage class (§6, nodes) |
| `WireOrthogonal` | Buswork 21 where it joins equipment to a bus, or two buses of one node | |
| line module / `TLine` | Overhead line 22 between the two buses | length, R/X/B from the row definition or the coupled PI script |
| `xfmr-3p2w` | Power transformer 47 | §6 |
| `source3` / `source_3` | Generator 173 (the dialog can choose Network infeed 330002) | §6 |
| `fixed_load` | Load 330001 | §6 |
| `capacitor` | Capacitor 388 | §6 |
| `ground`, `multimeter`, `const` | not drawn | parameters kept on the equipment they are attached to |
| `annotation`, control blocks, signal wires | not drawn | components' parameters kept on the diagram; wires carry none |
| `Sticky` | Text label | its text and parameters on the label |

## 4. Layout

PSCAD's own coordinates are a hand-made layout and are kept: buses and equipment at their positions, symbols placed in
the matching orientation, and orthogonal connectors drawn from their terminals along the PSCAD wires to the buses.
There is no automatic layout.

## 5. Semi-automatic import

`POST /api/import/pscx/analyse` reads the case; the dialog asks about what it found; `POST /api/import/pscx?answers=`
builds it. Both take the file as the raw body (64 MB at most).

**Zip.** Both also take a zip, recognised by its `PK` signature, and read it in memory. Its cases are the `.pscx`
entries (hidden ones and `__MACOSX` aside; zips inside it are not opened; names not in UTF-8 are read as CP866). None is
an error. `?entry=<path in the zip>` picks one and a name the zip lacks is rejected; it may be left out when there is
only one. With several and no `entry`, `analyse` answers `{"cases": [{path, size}]}` and the build refuses. The 64 MB
limit also applies to the bytes the entry actually unpacks to, whatever size the zip states. The other files are named
in the import log. The browser reads the zip's list of names only to choose between the PSCAD and CIM imports.

`answers` is JSON holding only what differs from the defaults (64 KB at most); with none, the import is the default one:

| Field | Default | Meaning |
|---|---|---|
| `unknown` (`defn` → shape), `remember` | skipped | Place a component the port table lacks, unconnected. The shape must be equipment (of `cim.classes`, or of the palette groups Switching devices, Grounding, Transformers, Generation, Measurement, Other equipment, Protection) and neither a busbar nor a power transformer; `remember` appends it to `pscx.import` with kind `placed` |
| `sourceShape`, `sources` (key → shape) | `pscx.import` | Symbol of every source, or of one |
| `voltages` (bus key → kV) | none | Voltage of a bus the case gives none for |
| `followName` (line keys) | keep the drawing | Move the line end to the bus the name gives. Logged, and recorded on the line as a set with role `import-decision` (`end`, `fromBus`, `toBus`) |
| `scale` | 1 | Grid steps per PSCAD cell, 1–3 |
| `noNotes` | false | No labels from sticky notes (their text stays in the diagram's parameters) |

Keys are the ones the analysis returns: definition or wire name and PSCAD position, prefixed by the module for what
was inside one.

### Modules

A module holding busbars or equipment is flattened: its contents are drawn in a block of their own to the right, and
each of its ports is the same node as the `xnode` of that name inside it (assumed to connect at its own position).
A module holding only a line (and `xnode`s) is a line wrapper. The module's and its `xnode`s' parameters are kept on
the diagram.

### What is built

- Scale 1: 18 PSCAD units = one grid step; a margin of four steps. Transformers are drawn at size step −2 (×0.5),
  0 and 1 at scales 1, 2 and 3 (steps −2, 0, +1). Other symbols keep their size.
- Buses keep their names; equipment takes its `Name` parameter.
- Connectors follow the PSCAD wires, with corners added where our terminals are off them. Nothing is repaired
  afterwards, so items that merely touch are not joined.
- Values that are not plain numbers (expressions, `#NaN`, unknown units) stay raw, their field empty, and are logged.
  The completeness report lists, per item, the parameters that went into fields and those kept only as written.
- Sticky notes become text labels. Components not in `pscx.import`, unused line rows, the settings and the project
  name and version are kept in the diagram's own parameters.

## 6. Electrical data and the Power Grid Model mapping

The imported data feed the Power Grid Model fork (`PVKonovalov/power-grid-model`, input dataset JSON over gRPC; schema
in its `code_generation/data/attribute_classes/input.json`). Every PGM input attribute that PSCAD defines must be
recoverable from the imported diagram. SI units as PGM uses them (V, VA, W, var, Ω, S, F, A, rad).

Meanings marked **[A]** are assumptions: not stated by PSCAD's help and not proven by the samples (list in §7). The
help pages are under `https://www.pscad.com/webhelp/`:

| Key | Page |
|---|---|
| [line] | `Master_Library_Models/Transmission_Lines_Cables/Manual_Data_Entry/man_data.htm` |
| [xfmr] | `Master_Library_Models/Transformers/Classical/3p2w_tx.htm` |
| [tap] | `EMTDC/Transformers/The_Classical_Approach/more_classical_tx.htm` |
| [src1] | `Master_Library_Models/Sources/Voltage_Source_Model_1/3p_source.htm` |
| [src2] | `Master_Library_Models/Sources/Voltage_Source_Model_2/simp_3_source.htm` |

### Lines (`Line_ManualYZ`)

`PU` is the 0-based **Data Entry Method** [line]:

| `PU` | Method | Parameters | Import |
|---|---|---|---|
| 0 | R, Xl, Xc (pu) | `RPUP XLPUP XCPUP` (zero `…Z`) | structured |
| 1 | R, Xl, Xc (ohms) | `RP XLP XCP` (zero `…Z`) | structured |
| 2 | Surge impedance and travel time | `RTP TTP ZTP` (zero `…TZ`) | structured |
| 3 | R, X, B (pu/m), with its own rated voltage and MVA | `RPUP2 XLPUP2 BPUP2` (zero `…Z2`), `VR2`, `MVA2` | structured |
| 4, 5 | Y, Z (one / several frequencies) | data file | raw only, logged |

`Zb = V² / MVA` of the set in use: **`VR2`/`MVA2` for method 3** (the 30 sample has `VR`=230 [kV] beside `VR2`=33 or
132; the 118 sample 138 or 345), `VR`/`MVA` otherwise **[A]**. Only method 3 appears in the samples.

`Estim` is the **0 Sequence Data Representation** [line]: 0 enter, 1 estimate, 2 same as positive. With 1,
`REst` = R0/R1, `ZEst` = Zsurge0/Zsurge1, `TEst` = travel time0/travel time1 [line, ratio fields], and
`r0 = REst·r1`, `x0 = ZEst·TEst·x1`, `b0 = b1·TEst/ZEst`. These follow from the lossless-line relations, they are not a
PSCAD formula: the completeness report marks them **derived**. All samples have `Estim=1`, so their `…Z2` values are
inactive.

| PGM | From | Conversion (method 3) |
|---|---|---|
| `line.r1/x1` | `RPUP2/XLPUP2` | × `Zb` × length[m] |
| `line.c1` | `BPUP2` | `B = BPUP2 / Zb × length`; `c1 = B / (2π f)`, f = the wrapper's `Freq` |
| `line.r0/x0/c0` | per `Estim` | as above |
| `line.tan1/tan0`, `i_n` | not in PSCAD | 0 / nan |

The wrapper's `Length` (km, also written without a unit) is the length; its `VR` is 230 on every line of the 118 sample
and is not a base. Values without a unit (`Freq`=60, `VR2`=345.00) are in the parameter's own unit.

### Coupled PI section (30 sample, `T21_22`)

No row definition: the values are in the local definition's `Computations` script (`LS_ij` [H], `R2_ij` [Ω] series
matrices; `C_ij` [µF] shunt capacitance at **each** end, each an expression `number*len`), with `len` [m]. With 11 the
self and 12 the mutual term, ω = 2πf:

`x1 = ω(LS11 − LS12)`, `r1 = R11 − R12`, `x0 = ω(LS11 + 2·LS12)`, `r0 = R11 + 2·R12`,
`b1 = 2ω(C11 + 3·C12)·1e-6`, `b0 = 2ω·C11·1e-6` **[A]** (the matrix form of `b1`, `b0`).

Check against the note at 33 kV / 100 MVA (`Zb` = 10.89 Ω): R = 0.0116 pu, X = 0.0236 pu, B = 1e-4 pu. The script is
kept verbatim; a script of another form is raw only, logged.

### Transformers (`xfmr-3p2w`)

| PGM | From | Conversion |
|---|---|---|
| `transformer.u1/u2`, `sn` | `V1`, `V2` [kV], `Tmva` [MVA] | × 1e3, × 1e6 |
| `uk` | `Xl` [pu] (positive sequence leakage reactance), `CuL` [pu] (total copper losses) [xfmr] | `uk = sqrt(Xl² + CuL²)` |
| `pk` | `CuL` [xfmr] | × `sn` |
| `p0` | `NLL` [pu] (eddy current losses) [xfmr] | × `sn`; **0 when `Ideal=1`** |
| `i0` | `Im1` [%] (magnetizing current, % of primary current) [xfmr] | / 100; **0 when `Ideal=1`** (no magnetizing branch [xfmr]) |
| `winding_from/to`, `clock` | `YD1`, `YD2` (0 = Y, 1 = Δ), `Lead` (the Δ winding leads or lags the Y by 30° [xfmr]) | Y → `wye_n` when its N port reaches a ground, else `wye`; clock from Δ/Y and `Lead` (codes of `Lead` **[A]**) |
| `tap_*` | `Tap` = **Tap changer on winding**: 0 none, 1, 2 [xfmr]; the `const` feeding the tap port | the const is a per-unit ratio on that winding's voltage [tap] (the external input port itself is **[A]**) |
| `r/x_grounding_*` | ground on N | 0 |

Stored on the windings: `ratedU` (as PSCAD gives it, off-nominal or not), `ratedS`; on winding 1 `r = CuL·Zb`, `x = Xl·Zb`, `g = NLL·S/V1²`,
`b = −sqrt(i0² − NLL²)·S/V1²` (`Zb = V1²/S`; 0 when `Ideal=1`, and `b` = 0 when `i0 ≤ NLL`). `b` has CIM's
`PowerTransformerEnd.b` sign — negative for a magnetizing (inductive) branch; the editor's CIM import and export pass
it through unchanged (slddoc `internal/cim`). `YD1` = `YD2` gives clock 0 on winding 2; a Y–Δ unit's clock is left
empty **[A]**. `Tap` 1 or 2 marks that winding as having a tap changer, connected const or not.

**Only a connected const is applied** (its output on the tap port, directly or over a signal wire): that is what PSCAD
simulates, and results are compared with PSCAD. A const that stands beside a transformer without touching its tap
input has no effect: it is kept in the raw parameters of the nearest transformer with role `attached-unconnected`,
logged, and listed with the open ends in the import dialog and log. In the 39 sample these are 12–11 and 12–13 (1.006) and
6–31 (0.8571, where the IEEE data say 1.07).

Connected ratios: 9 sample 1.0 ×3; 30 sample 0.978, 0.969, 0.932, 0.968; 39 sample 2–30 1.025, 10–32 1.070,
19–20 1.060, 19–33 1.070, 20–34 1.009, 22–35 1.025, 23–36 1.0, 25–37 1.025, 29–38 1.025.

### Sources

Both models have **Specified Parameters**: *Behind Source Impedance* or *At the Terminal* [src1, src2]. The mode is
stored on the source: terminal values are **not** a PGM `source.u_ref`; the PGM builder turns a terminal-specified
generator into `sym_gen` + `voltage_regulator`, and only the slack into a `source`.

**`source3`** — Voltage Source Model 1 [src1]

| Parameter | Meaning |
|---|---|
| `Term` | Specified Parameters: 1 = at the terminal **[A]** (every sample has 1, and `Es`/`Ph` equal the notes' terminal V/δ) |
| `Vm` | base and rated voltage. `Vbase` (230 on every unit) is not the voltage base: `Es/Vm` gives the IEEE values |
| `Es`, `Ph` | voltage magnitude (L-L) and phase |
| `Imp` | impedance data format: 1 = polar `Z1`∠`Phi1` **[A]** (`Z1` matches the notes' 1 or 10 Ω; `R1s`, `R1p`, `L1p` do not). Any other value (lumped R, L): how `Type` combines them is unknown, so the impedance is left empty and logged |
| `Type` | source impedance type (R, L, R//L, R-R//L [src1]); 4 in every sample, coding **[A]**. With polar entry `Z1`∠`Phi1` is taken as the impedance at the fundamental whatever the type; 4 may be R-R//L, which polar entry does not define uniquely, and this is logged **[A]** |
| `ZSeq` | zero sequence differs from positive: 0 = no, so `Z0 = Z1` and the `Z0`/`Phi0` values are inactive **[A]** |
| `Pinit`, `Qinit` | terminal P, Q [pu of `MVA`], generation positive [src1] |
| `Vdes` | **[A]** voltage setpoint [pu], used by the source control |

**`source_3`** — Voltage Source Model 2 [src2]

| Parameter | Meaning |
|---|---|
| `Spec` | Specified Parameters: 1 = at the terminal **[A]** (`Vpu`, `PhT`, `Pinit`, `Qinit` equal the notes' Table 1) |
| `Vbase`, `Sbase` | base voltage and MVA at the terminal [src2]; `Vm` and `Ph` belong to behind-impedance mode |
| `Vpu`, `PhT` | terminal voltage [pu] and angle |
| `Pinit`, `Qinit` | terminal P, Q [pu] |
| `Type` | source impedance type, decoded below |
| `R`, `L`, `C` | values of the single-element and series R-L-C types; `Rs`, `Rp`, `Lp` of R-R//L [src2] |
| `Grnd` | star point grounded [src2] |

`source_3` `Type`, 1-based in the order below **[A]** (the help page lists the options in another order [src2]):

| `Type` | Impedance | Evidence | Import |
|---|---|---|---|
| 1 | Ideal | not in the samples | unconfirmed: impedance empty, logged |
| 2 | Resistive, `R` | all 28 units of the 118 sample: `Type`=2, `R`=1 Ω, the note says "1 Ohm" (`L`=0.1 H would be 37.7 Ω) | r = `R`, x = 0 |
| 3 | Inductive, `L` | not in the samples | unconfirmed: impedance empty, logged |
| 4 | Capacitive, `C` | not in the samples | unconfirmed: impedance empty, logged |
| 5 | Series R-L-C | not in the samples | unconfirmed: impedance empty, logged |
| 6 | R-R//L, `Rs`, `Rp`, `Lp` | not in the samples | unconfirmed: impedance empty, logged |

The source impedance is stored as `r`, `x` (and `r0`, `x0`) in Ω at the source's rated voltage `ratedU`; `sk`,
`rx_ratio` and `z01_ratio` are computed from them later. A source known to be ideal is marked `ideal` with
r = x = 0, so it is not read as missing data. `source3` `ZSeq`=0 gives `r0`/`x0` = `r`/`x`.

| PGM | From | Conversion |
|---|---|---|
| `source.u_ref`, `u_ref_angle` (behind impedance) | `Es/Vm`, `Ph` (model 1); `Vm/Vbase`, `Ph` (model 2) **[A]** | pu; rad |
| `source.sk`, `rx_ratio`, `z01_ratio` | stored `r`, `x`, `r0`, `x0`, `ratedU`; model 1: `r + jx` = `Z1`∠`Phi1` | `sk = ratedU² / \|r+jx\|`; `rx = r/x` (infinite for a resistive source); `z01 = \|r0+jx0\| / \|r+jx\|` |
| `sym_gen` + `voltage_regulator` | terminal V, δ, P, Q | P, Q × MVA base; u in pu |

**Sign.** The editor's `electrical.p`/`q` are positive when drawn from the network (CIM's load convention), so a
source's are `p = −Pinit × MVA`, `q = −Qinit × MVA`; loads keep their sign. A PGM export negates a generator's.

### Loads, capacitors, nodes

| PGM | From | Conversion |
|---|---|---|
| `node.u_rated` | bus `BaseKV` [kV] | × 1e3; when 0 (118 sample), in this order: line `VR2` on that bus, source `Vm` (model 1) / `Vbase` (model 2), transformer `V1`/`V2` — a winding voltage may hold an off-nominal ratio (118: 142.14 kV on a 138 kV bus) |
| `sym_load.p/q_specified` | `PO`, `QO` [MW, MVAR] **per phase** | × 3 × 1e6 |
| `sym_load.type` | `NP`, `NQ` (voltage exponents) | stored as `pExponent`, `qExponent`; for PGM 0 → const_power, 1 → const_current, 2 → const_impedance, other values have no PGM type |
| load rated voltage | `VBO` [kV] per phase | `nomU` = `VBO`·√3 |
| `shunt.b1/b0` | capacitor `C` [µF] per phase, grounded Y | `b1 = 2π f C`; `g1 = 0`; `b0 = b1` when grounded or open |

The case frequency `f` is the one its lines, sources, transformers and loads state most often (logged when they differ);
a line uses its wrapper's `Freq`.

### Check values

IEEE 39 line 6–11, 230 kV / 100 MVA, `Zb` = 529 Ω (`RPUP2`=0.0007, `XLPUP2`=0.0082, `BPUP2`=0.1389 pu/m over 1 m):
r1 = 0.3703 Ω, x1 = 4.3378 Ω, B = 2.6257e-4 S, c1 = 6.965e-7 F (60 Hz). With the row's `REst`=10.15, `ZEst`=1.915,
`TEst`=1.36: r0 = 3.758545 Ω, x0 = 11.29736632 Ω, b0 = 1.8647e-4 S (derived).
Capacitor 5.014 µF at 60 Hz: b1 = 1.8902e-3 S (≈ 100 Mvar at 230 kV). Load at bus 3: 3 × 107.3333 MW = 322.0 MW
(IEEE 3.22 pu). Source at bus 30: 240.925/230 = 1.04750 pu, −3.73° = −0.065101 rad (terminal values),
sk = 230e3² / 10 = 5.29e9 VA, rx = 1/tan 80° = 0.17633. IEEE 9 sources: `Es/Vm` = 1.040, 1.025, 1.025.

## 7. Assumptions

Not stated by PSCAD's help and not proven by the samples. Each is logged by an import that relies on it. Tests are in
slddoc `internal/pscx`.

| # | Assumption | Logged as | Covered by |
|---|---|---|---|
| 1 | Line methods 0–2 use `VR`/`MVA` as their base; no sample uses these methods | "data entry methods 0-2 use VR and MVA" | `assumptions_test.go` `TestLineMethods` (the three conversions, synthetic values) |
| 2 | Coupled PI: the matrix form of `b1`, `b0` | "susceptances of a coupled PI section are derived" | `build_test.go` `TestCoupledPIAndTaps` (r, x, b1 against the note; `b0` is not checkable) |
| 3 | The codes of `Lead` are unknown, so a Y–Δ clock number is left empty; every sample unit is Y-Y | "the codes of Lead are unknown" | `assumptions_test.go` `TestDeltaClockEmpty` |
| 4 | The external tap input port and its position; a const on it is the winding's per-unit ratio | "a const on a transformer's tap input" | `topology_test.go` `TestTaps` (ratios against the IEEE data), `build_test.go` `TestCoupledPIAndTaps` |
| 5 | `source3`: `Term`=1 is "at the terminal"; `Imp`=1 is polar entry, other codes leave the impedance empty; `Type` is not read, 4 may be R-R//L; `ZSeq`=0 means Z0 = Z1; `Vdes` is the voltage setpoint | "Term=1 …", "Imp=1 …", "Type=4 …", "ZSeq=0 …", "Vdes …" | `assumptions_test.go` `TestSourceModel1Codes`; `build_test.go` `TestElectricalAgainstNotes` (terminal values), `TestCheckValues` |
| 6 | `source_3`: `Spec`=1 is "at the terminal"; `Type` 1-based in the order of §6, only 2 confirmed; `Vm/Vbase` is the behind-impedance voltage | "Spec=1 …", "Type=2 is a resistive source", "impedance type … is not confirmed", "Vm/Vbase …" | `assumptions_test.go` `TestSourceModel2Codes`; `build_test.go` `TestElectricalAgainstNotes` (118) |
| 7 | A module's inner `xnode` connects at its own position; no sample has a module with equipment | "a module's inner xnode connects" | `answers_test.go` `TestFlattenedModule` (`testdata/synthetic.pscx`) |

## 8. Tests and the technical notes

| File (slddoc `internal/pscx`) | Covers |
|---|---|
| `topology_test.go` | §2: connections of the four cases, taps, orient codes, unknown components and signal wires, no `Main`, units, port table |
| `build_test.go` | every parameter kept after save and reload, built connections, values against the notes and §6, node voltages, off-nominal windings |
| `answers_test.go` | flattening, analysis, each answer, the recorded line move |
| `assumptions_test.go` | §7 |

In sld-editor: `backend/internal/api/pscx_test.go` (endpoints, limits, equipment shapes, "remember"), `pscx_zip_test.go` (zip uploads),
`internal/pscximport/ports_test.go` (shipped port table against the cases), `internal/config/pscx_import_test.go`
(writing `pscx.import`).

The tests take the notes' values from `testdata/notes.json`, so they need no PDF. Every line, load and source of the
notes is checked. The notes print rounded values, so they are met to their printed
digits; the conversions themselves are checked to 1e-9 against the case's parameters. One disagreement: the 39 note
prints line 28–29's B as 0.0249 pu/m where the case (and the IEEE data) say 0.249.
