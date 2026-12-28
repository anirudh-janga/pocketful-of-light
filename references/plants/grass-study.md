# Patch of grass (`grass`) — real-world study and handoff for POL-9

Study only (Agenda story `POL-1` / ID 178). No renderer code was changed.
Source plans consulted: `POS` `VALLEY 1` (ID 981) and `ENGINE 2` (ID 983).
Current renderer inspected: `src/style/grass.ts`, `src/style/shaders/grass.ts`,
`src/style/shaders/wind.ts`, `legacy/catalogue/plants.js`, `legacy/grass.js`,
and kept renders `check/style/down-in-the-grass.png`, `summer-day.png`, and `autumn-day.png`.

## 1. Current catalogue state and gaps

### Legacy sketch (`catalogue.html#grass`) and its 6 looks

In `legacy/catalogue/plants.js`, `#grass` ("Patch of grass") uses the legacy
`legacy/grass.js` renderer (a parallel renderer to live `src/style/grass.ts`),
with two acts — `In the breeze` (`''`) and `Somebody walks through` (`'walk'`) —
and 6 regional looks taken from `ISLES` where `flowers !== false`:

| Look | Legacy place (`#grass/k`) | Successor in live `Meadow` (`src/style/grass.ts` / `#land-meadow`) |
|---|---|---|
| 0 | Edelbrook | High Alpine meadow (`coverOf` lush green, unmown clumps + wildflowers) |
| 1 | Port Marigold | Warm coastal/harbour turf (shorter, sun-warmed yellow-green sward) |
| 2 | Windmere | Lakeside meadow (damp deep green near shore, wind-swept waves) |
| 3 | Lavender End | Dry hillside grass (paler olive/straw-tipped tufts with bare gaps) |
| 4 | Saltwhistle | Salt-marsh / breezy verge grass (lean, wind-bent, tawny tips) |
| 5 | Coppermill | Valley-floor pasture (rich dark green, grazed/trampled variation) |

In `POL-9`, `#grass` and `#meadow` should lead to live `Meadow` examples rather than
maintaining `legacy/grass.js` as a parallel renderer, while preserving or mapping
these 6 place palettes through the live land cover (`tCol` / `tMap`).

### Visual and physical gaps in live `src/style/grass.ts` and `shaders/grass.ts`

Inspected against `check/style/down-in-the-grass.png` and `summer-day.png`:

1. **Constant upward normal (`objectNormal = vec3(0., 1., 0.)`)**: Every blade gets
   nearly identical top-down Lambertian lighting regardless of lean, twist, or fold.
   This produces the flat, uniformly bright green ribbons seen in `down-in-the-grass.png`.
2. **Oversized blade width**: Near camera, `w = 0.0056 * (0.75..1.25) * 2` in world
   units (`1 unit ≈ 3 m`) gives full blade widths of **25–42 mm** — roughly **4× to 8×
   wider** than real Alpine meadow grass (`2–9 mm`).
3. **View-influenced billboarding (`sd = normalize(rt + ... * 0.45)`)**: Blades turn
   broadside toward the camera, hiding true edge-on thinness and natural foreshortening
   when orbiting or looking across a tuft.
4. **No structural anatomy**: Blades emerge from `y0 - 0.02` as single flat ribbons with
   no tubular root sheath or collar, no V-fold cross-section, no midrib crease, and no
   split, kinked, or drying tips (every tip tapers to a bright yellow-green point).
5. **Weak clumping and missing negative space**: Blades are scattered uniformly inside
   4-unit cells; `cell` (`0.4` units = `1.2 m`) only nudges height and lean. Real meadows
   grow in tight basal tussocks (`8–30 cm` across) with dark shaded cavities and soil/thatch
   visible between clumps.
6. **No reference photographs**: Neither `#grass` nor `#land-meadow` had entries in
   `references/README.md` or `src/catalogue/likeness.ts` before this study.

*Note on verification*: Headless browser capture (`npm run check`) could not be run
in this environment because `playwright` is not installed locally; visual gaps were
verified directly from the kept renders in `check/style/` and shader math in `src/style/`.

## 2. Reference photographs (5 views, 2 Alpine meadow grass genera)

All five photographs are stored in `references/plants/`, resized to 1100 px on the
long side with EXIF/IPTC/XMP camera metadata stripped, and credited in `references/README.md`.

| File | Scale / angle / light | Species | Key observations |
|---|---|---|---|
| [grass-1.jpg](grass-1.jpg) | Wide landscape (`1–200+ m`), partly cloudy Alpine daylight | Mixed Alpine hay meadow | Tall unmown dark blue-green clumps by the barn (deep dark cavities between tufts) contrast with a bright yellow-green mown strip and straw-topped uncut hay meadow beyond. |
| [grass-2.jpg](grass-2.jpg) | Grazing arm's-length (`0.3–1.2 m`), direct high sun | Cock's-foot (*Dactylis glomerata*) | Broad strongly V-folded blades (`4–10 mm` wide): one half of the fold catches intense specular sun while the other sits in deep shade; pale central keel; blades arch out from overlapping basal sheaths; mix of smooth undamaged arches and sharply kinked/weathered blades. |
| [grass-3.jpg](grass-3.jpg) | Close macro (`0.1–0.3 m`), backlit (changed light) | Meadow grass (*Poaceae*) | Translucent yellow-green subsurface glow reveals fine parallel veins and a prominent midrib that projects off-centre when viewed obliquely; overlapping blades cast crisp dark-green shadows onto neighbours; twisted blades narrow to razor-thin bright rims. |
| [grass-4.jpg](grass-4.jpg) | Macro detail (`0.05–0.15 m`), soft daylight | Alpine meadow-grass (*Poa alpina*) | Tubular sheath clasps the culm tightly, terminating at a crisp white membranous ligule where the tightly V-folded, parallel-veined, boat-shaped blade separates upward to a reddish-purple drying tip. |
| [grass-5.jpg](grass-5.jpg) | Low grazing angle (`0.2–0.6 m`), overcast Alpine light (changed light) | Alpine meadow-grass (*Poa alpina*) | Sparse Alpine tuft on bare gravel/soil: multiple narrow blades (`2–4 mm`) emerge from a shared reddish-tan basal sheath crown, overlap tightly at the base, fan outward, and show yellowing/tan dried tips on older outer blades beside fresh green inner blades. |

## 3. Feature hypotheses tested against real grass

Each feature proposed in the story brief was tested as a hypothesis against the five
reference views:

1. **Root sheath (basal sheath & collar/ligule)** — **Confirmed.**
   Visible in `grass-4.jpg` (tight tubular sheath clasping the culm, white membranous
   ligule at the collar junction) and `grass-5.jpg` (reddish-tan basal sheaths binding
   neighbouring tillers at soil level). The lower `15–25%` of a shoot is a stiffer,
   paler or brownish-red cylinder; the open blade only begins above the collar.
2. **Folded blade (V-channel / keeled cross-section)** — **Confirmed (highest visual impact).**
   Clearly visible in `grass-2.jpg` (*Dactylis glomerata*) and `grass-4.jpg` (*Poa alpina*).
   Blades fold along the midrib into a V-trough (`60°–140°`, tighter near the sheath,
   opening flatter toward mid-blade). Because the two halves face different directions,
   one half reflects bright sky/sunlight while the other sits in cool shade — breaking
   the uniform flat-ribbon look immediately.
3. **Off-centre vein (midrib / keel)** — **Refined hypothesis.**
   Anatomically, the primary midrib/keel runs down the **centre** of the blade (`grass-2.jpg`,
   `grass-4.jpg`), flanked by evenly spaced parallel veins (`grass-3.jpg`). However, because
   the blade is V-folded and often twisted, viewing it obliquely (`grass-3.jpg`, centre-right)
   projects the keel **visibly off-centre** (roughly 35–45% across the apparent width) with
   unequal lit and shaded halves. **Design takeaway**: keep the anatomical keel centred on a
   folded cross-section (or use a view-dependent normal/crease offset if simplified to a flat
   quad), rather than placing an asymmetrical vein on a flat ribbon.
4. **Split and drying tips** — **Confirmed, with age variation.**
   Older outer blades develop tan/straw or reddish-purple drying tips (`grass-4.jpg` prow tip;
   `grass-5.jpg` yellow-tan outer blades), sharp mid-blade fold kinks (`grass-2.jpg`), or
   longitudinal splits along parallel veins. Younger inner blades remain intact, sharply
   tapered green points (`grass-3.jpg`). Only a minority (`~15–30%` in summer, rising in
   late summer/autumn) should show dried or kinked tips so the meadow stays fresh.

### Variation between real examples

- **Broad tussock grass (*Dactylis glomerata*, `grass-2.jpg`)**: Wide (`2–9 mm`), bluish-green,
  strongly keeled blades arching cleanly out of dense tufts; strong specular contrast between
  fold halves; tall flowering culms (`30–120 cm`).
- **Compact Alpine tuft grass (*Poa alpina*, `grass-4.jpg`, `grass-5.jpg`)**: Narrow (`2–5 mm`),
  short (`3–15 cm`), tightly folded boat-tipped blades with prominent pale membranous ligules,
  purplish-reddish drying tips, and reddish-tan basal sheaths emerging from bare Alpine gravel.
- **Lowland / valley sward grass (*Poa pratensis*, flora reference)**: Narrow (`1–5 mm`),
  darker green blades (`10–20 cm`, up to `45 cm`) forming dense rhizomatous swards in valley-floor
  pastures like the mown/grazed zones of `grass-1.jpg`.
- **Meadow-scale variation (`grass-1.jpg`)**: Unmown edge clumps are taller, darker, and
  deeply shadowed between tufts; grazed/mown tracks are shorter and brighter yellow-green;
  uncut hay meadows carry a warm straw haze of seed heads above the green leaf layer.

## 4. Three-blade structural trace and second-angle comparison

Coordinates below are `(x%, y%)` from top-left `(0%, 0%)` of each 1100 px image so that
every feature can be re-located on the unannotated photograph.

### Primary trace: `grass-2.jpg` (*Dactylis glomerata*, grazing sunlit clump)

Three neighbouring blades emerging from the central tussock crown around `(50%, 88%)`:

- **Blade A (left-arching, undamaged)**:
  - *Emergence & base*: Rises from the shadowed central basal sheath cluster at `(50%, 88%)`,
    overlapping behind the upright flowering culm through `(46%, 72%)`.
  - *Separation*: Separates cleanly leftward at `(42%, 70%)` into a smooth convex arch
    crossing `(30%, 71%)`.
  - *Fold*: Open V-channel with bright sunlit upper plane and shaded lower plane separated
    by a pale central keel along `(28–42%, 71%)`.
  - *Tip & damage*: **Undamaged** — continuous parallel margins tapering smoothly to an
    intact pointed tip curving down toward `(18%, 79%)`.
- **Blade B (right-arching, undamaged)**:
  - *Emergence & base*: Emerges from the same basal cluster at `(52%, 90%)`, overlapping
    Blade A's lower sheath/stem across `(50–55%, 78–88%)`.
  - *Separation*: Separates rightward at `(56%, 76%)`, sweeping upward-right across
    `(65%, 67%)` toward `(82%, 62%)`.
  - *Fold*: Strong V-fold; between `(68–76%, 64–67%)` the upper-facing half reflects
    intense specular white-green sunlight while the far half beyond the pale central midrib
    sits in deep olive shade.
  - *Tip & damage*: **Undamaged** along its full visible arch out to `(92%, 65%)`, with
    clean waxy margins.
- **Blade C (central upright, kinked / weathered)**:
  - *Emergence & base*: Emerges from the same crown at `(51%, 86%)` with a tight tubular
    sheath clasping the culm up to `(51%, 70%)`, overlapping behind Blade B's arch.
  - *Separation*: Rises steeply past `(52%, 52%)`, separating above both arching neighbours.
  - *Fold*: Deep V-trough on the upright lower section; at `(56%, 47%)` the V-fold buckles
    into a sharp mechanical crease.
  - *Tip & damage*: **Damaged / weathered** — bends sharply downward-right from the crease
    at `(56%, 47%)` to a worn, slightly pale-tipped distal end near `(75%, 56%)`.

### Second-angle comparison

- **Close backlit macro (`grass-3.jpg`)**: Three neighbouring blades in the centre
  (`x = 25–75%`) show the same emergence/overlap/separation geometry from a steep close-up
  backlit angle:
  - *Left blade*: Rises from `(26%, 95%)` to an **undamaged** acute tip at `(33%, 35%)`,
    twisting near the top so its folded edge presents a razor-thin bright silhouette.
  - *Centre blade*: Rises from `(30%, 95%)` through `(48%, 45%)` to `(60%, 0%)`, overlapping
    behind a crossing stem that casts a sharp dark diagonal shadow across its translucent
    parallel veins; its keel projects slightly off-centre due to the oblique viewing angle.
  - *Right blade*: Emerges behind the centre blade near `(38%, 95%)` and separates rightward
    across `(62%, 50%)` to `(92%, 0%)`, showing fine parallel venation and intact smooth edges.
- **Low overcast Alpine tuft (`grass-5.jpg`)**: From a low grazing angle on bare gravel,
  three+ neighbouring *Poa alpina* blades emerge from one shared reddish-tan basal sheath
  crown at `(25–33%, 88%)`, overlap tightly at the collar, and separate radially. Older outer
  blades at `(26%, 91%)` show **yellowing/tan drying tips**, directly beside fresh
  **undamaged** green inner blades at `(32%, 82%)`.

## 5. Distance-to-close detail mapping (cumulative levels)

Follows `AGENTS.md` / `ENGINE 2`: finer detail adds without replacing or shifting coarser
shape, colour, or position, and scales by screen size (zoom included), never view direction.

| Level | Apparent distance | What is visible (cumulative) |
|---|---|---|
| 1 — Far | `> 18 m` (`> 6` units) | Clump-scale colour patches (deep unmown green vs mown yellow-green vs straw hay), travelling wind-wave sheen (*honami*), soft horizon silhouette. No sheaths, veins, or split tips. |
| 2 — Middle | `6–18 m` (`2–6` units) | Distinct tussock/clump domes (`8–30 cm` across), dark negative-space cavities between clumps, arching cantilever curves, two-tone sunlit vs shaded blade faces (replacing constant up-normal). |
| 3 — Near | `1.5–6 m` (`0.5–2` units) | V-folded blade normals (lit half vs shaded half along midrib), dark basal crown shading, `15–30%` tan/ochre drying or kinked tips mixed with intact green tips, reduced view-billboarding so edge-on blades thin naturally. |
| 4 — Close | `0.3–1.5 m` (`0.1–0.5` units) | Distinct basal root sheath + collar tint/stiffness (`t = 0..0.2`), fine parallel veins / midrib crease faded via `fine()` to prevent shimmer, translucent yellow-green backlighting toward the sun, split/boat-shaped tips, individual blade parting and elastic recovery. |

## 6. Measured dimensions and `test/standards.ts` conversions

Project scale: **1 world unit ≈ 3 metres** (`AGENTS.md`).

| Measurement | Real-world range (SI) | World units (`÷ 3`) | Source |
|---|---|---|---|
| *Dactylis glomerata* blade width | `2–9 mm` (extreme `1.5–14 mm`) | `0.00067–0.0030` (ext. `0.0005–0.0047`) | Wikipedia / NZ Flora / Burke Herbarium (`https://en.wikipedia.org/wiki/Dactylis_glomerata`) |
| *Dactylis glomerata* blade length | `0.10–0.45 m` (extreme `0.07–0.55 m`) | `0.033–0.150` (ext. `0.023–0.183`) | Same |
| *Poa pratensis* blade width | `1–5 mm` (`0.4–4.5 mm`) | `0.00033–0.00167` | Wikipedia / Burke Herbarium (`https://en.wikipedia.org/wiki/Poa_pratensis`) |
| *Poa pratensis* basal blade length | `0.10–0.20 m` (up to `0.45 m`) | `0.033–0.067` (up to `0.150`) | Wikipedia / Minnesota Wildflowers (`https://en.wikipedia.org/wiki/Poa_pratensis`) |
| *Poa alpina* blade width / length | `2–5 mm` wide; `0.03–0.15 m` long | `0.00067–0.00167` wide; `0.010–0.050` long | Alpine flora (`https://en.wikipedia.org/wiki/Poa_alpina`) |
| Basal root sheath height | `0.02–0.08 m` (`~15–25%` of blade) | `0.0067–0.0267` | Observed in `grass-4.jpg`, `grass-5.jpg` and Poaceae morphology |
| Meadow tussock / clump diameter | `0.08–0.30 m` | `0.027–0.100` | Observed in `grass-2.jpg`, `grass-5.jpg` |

**Proposed entry for `test/standards.ts`** (for `POL-9`, not added here since renderer is unchanged):
- `grass: { high: [0.10, 0.55], wide: [0.002, 0.012], source: 'Alpine meadow grasses (Dactylis glomerata 2-9 mm wide, 10-45 cm long; Poa pratensis 1-5 mm wide, 10-20 cm long). https://en.wikipedia.org/wiki/Dactylis_glomerata https://en.wikipedia.org/wiki/Poa_pratensis' }`
- Note: Even with stylized hand-drawn readability (slightly wider than botanical minimum so blades do not alias below 1 px), near-camera blades in `POL-9` should be brought down from the current `25–42 mm` toward `6–14 mm` (`0.002–0.0047` units), compensating coverage with tuft structure and dark ground contrast rather than oversized ribbons.

## 7. Motion mechanics: anchored vs bending parts, timing, and ordered frames

### Coordinate frame and mechanical model

- **Frame**: Right-handed world space (`+y` up from local ground `y0`, horizontal wind vector `W` in `xz` plane, radial contact vector `r = (xz - foot.xz)` in `xz` plane).
- **Inputs & units**: Elapsed simulation time `t` (seconds), wind gust amplitude `G ∈ [0, 1]` (dimensionless), blade arc parameter `s ∈ [0, 1]` from root (`0`) to tip (`1`), blade length `L` (m), bend angle `θ(s)` (radians, positive in direction of `W` or `r`).
- **Anchored vs bending zones**:
  - **Root crown (`s = 0`)**: Fixed in soil (`Δx = Δy = Δz = 0`). Never slides or lifts.
  - **Tubular basal sheath (`s ∈ [0, 0.18]`)**: Clasped around tiller/culm; closed circular/keeled section has high area moment of inertia `I`, so it stays **anchored / nearly rigid** (`θ < 5°` in a gust; `< 15°` under direct foot contact).
  - **Collar / ligule hinge (`s ≈ 0.18–0.25`)**: Cross-section opens from closed tube to open V-blade; main compliant pivot where bending begins.
  - **Mid-blade (`s ∈ [0.25, 0.75]`)**: Flexible cantilever curving smoothly with **arc-length preservation** (`∫ ds = L`, so horizontal deflection lowers tip height `y` naturally without stretching the blade).
  - **Distal tip (`s ∈ [0.75, 1.0]`)**: Lowest stiffness; aligns nearly parallel to strong gusts (`θ` up to `60°–80°`) and trails behind a passing foot; creased/damaged blades (`grass-2.jpg` Blade C) hinge more sharply at the kink.

### Observed / published timing vs estimates

- **Published measured physics** (Py, de Langre & Moulia 2006, *J. Fluid Mech.* 568:425–449; de Langre 2008, *Annu. Rev. Fluid Mech.* 40:141–168):
  - Fundamental cantilever natural frequency of grass/cereal stalks (`0.6–1.0 m` tall): **$f_n \approx 1.0\text{–}3.0\text{ Hz}$** (period `0.33–1.0 s`).
  - Travelling canopy wind waves (*honami*) lock near the canopy natural frequency, sweeping across a meadow at wind-advection speed (`~2–6 m/s` in a light-to-moderate breeze).
- **Explicit estimates** (not directly measured from high-speed video here; to be tuned visually in `POL-9`):
  - Shorter Alpine meadow blades (`0.15–0.35 m` tall): estimated flutter frequency **$1.5\text{–}4.0\text{ Hz}$** (current shader uses `2.3 rad/s ≈ 0.37 Hz`, which is a slow stylized sway; keeping low-frequency gust sweep `0.5–1.2 Hz` + subtle higher-frequency tip flutter `1.5–2.5 Hz` avoids jitter while feeling alive).
  - Post-footstep elastic recovery: estimated **`1.5–4.0 s`** exponential return (`τ ≈ 1.0–1.5 s`) for fresh turgid blades after foot clearance; dry/creased outer blades recover more slowly or stay slightly leaned.

### Ordered motion frames

#### Act group 1: `In the breeze` / `Sway in the wind`

1. **Frame 0 — Calm / resting arch (`G ≈ 0.1`, `t = 0.0 s`)**: Root crown and sheath (`s ≤ 0.18`) vertical and anchored; blades hold their seeded natural lean (`10°–35°`) radiating from their tuft centre; gentle low-amplitude tip tremor (`±2°`).
2. **Frame 1 — Gust front arrives (`G → 0.7`, `t ≈ 0.4 s`)**: Travelling wave front reaches upwind edge of tuft first; collar hinge (`s ≈ 0.2`) yields downwind; upper blade (`s > 0.3`) sweeps downwind (`+25°–45°`), exposing brighter sunlit upper-blade faces and creating a moving highlight band (*honami*).
3. **Frame 2 — Gust peak (`G ≈ 1.0`, `t ≈ 0.8 s`)**: Mid-blade and tip align strongly downwind (`45°–70°`), tip height drops by `15–30%` preserving arc length; basal sheath stays upright and anchored (`< 5°`); upwind cavities between clumps briefly open wider.
4. **Frame 3 — Gust subsides & elastic overshoot (`G → 0.2`, `t ≈ 1.4 s`)**: Blades spring back upwind past rest by a small damped overshoot (`~5°–10°`) with per-blade phase offset (no lock-step unison), settling back to Frame 0 by `t ≈ 2.0 s`.

#### Act group 2: `Somebody walks through` / `Part as somebody walks`

1. **Frame 0 — Pre-contact (`|r| > 0.6 m`, `t = 0.0 s`)**: Tuft moves only with ambient wind; blades upright in resting arch.
2. **Frame 1 — Approach & radial parting (`|r| ≈ 0.3–0.5 m`, `t ≈ 0.2 s`)**: Blades within step radius bend **radially outward** away from foot centre `foot.xz`; sheath stays anchored at `(x, z)` while blade pivots above collar (`s > 0.18`), parting a clear dark pocket where the step lands.
3. **Frame 2 — Direct tread / maximum compression (`|r| < 0.25 m`, `t ≈ 0.4 s`)**: Blades directly under the stride flatten to `70°–85°` along the walk direction/outward normal; tip height drops to `~20–30%` of rest height without sinking below `y0` or stretching.
4. **Frame 3 — Foot lifts / trailing wake (`t ≈ 0.8–1.5 s`)**: Trailing footprints hold a decaying depression (`f.z` fading smoothly over `~1.5–3.0 s` as a trail behind the walker, rather than popping back immediately); outer blades rebound first while innermost crushed blades lag.
5. **Frame 4 — Recovery (`t ≈ 2.5–4.0 s`)**: Blades return smoothly to their wind-driven resting arch with no phase reset, snap, or residual offset.

## 8. Handoff checklist for POL-9 (Improve Patch of grass)

1. **Test the 4 shader hypotheses with controlled before/after comparisons** before adding more blades:
   - Replace constant `vec3(0., 1., 0.)` normal with **curved + V-folded blade normals** (two angled halves across the midrib).
   - Reduce **view-influenced billboarding** near camera so blades foreshorten naturally.
   - Introduce **tight clump/tussock origins** (`8–30 cm`) with visible dark negative space between tufts instead of uniform 4-unit scatter.
   - Narrow near-camera blades from `25–42 mm` toward `6–14 mm`, add **basal sheath tint/rigidity** (`s < 0.18`) and **`15–30%` drying/kinked tips**.
2. **Preserve arc length** during gust and footstep bending so blades never stretch or clip under `y0`, and keep `s < 0.18` anchored.
3. **Retire the parallel legacy grass renderer**: route `#grass` (and its 6 place looks) through live `Meadow` examples.
4. **Add `grass` to `test/standards.ts`** with the cited *Dactylis glomerata* / *Poa pratensis* ranges above and test geometry/shader scale against it.
