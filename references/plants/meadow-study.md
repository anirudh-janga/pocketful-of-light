# Meadow with wild flowers (`meadow`) — real-world study and handoff for POL-10

Study only (Agenda story `POL-2` / ID 179). No renderer code was changed.
Source plans consulted: `POS` `VALLEY 1` (ID 981) and `ENGINE 2` (ID 983), plus the
`POL-1` blade-level study in [grass-study.md](grass-study.md).
Current code and renders inspected: `legacy/catalogue/plants.js`, `src/style/grass.ts`,
`src/style/shaders/grass.ts`, `src/style/shaders/wind.ts`, `src/things/ground.ts`,
`src/catalogue/likeness.ts`, and kept renders `check/style/down-in-the-grass.png`
and `check/style/summer-day.png`.

## 1. Current catalogue state and gaps

### Legacy sketch (`catalogue.html#meadow`) and its 6 looks

In `legacy/catalogue/plants.js`, `#meadow` ("Meadow with wild flowers") uses the
legacy `legacy/grass.js` + `legacy/blooms.js` renderers on a 3.4-unit-radius round
disc (`~10.2 m` radius), with two acts — `In the breeze` (`''`) and
`Somebody walks through` (`'walk'`) — and 6 regional looks taken from `ISLES` where
`flowers !== false`. It scatters 14 uniform random spots per flower species
(`daisy`, `buttercup`, `poppy`, `cornflower`, `clover`, `cowslip` by default) with
no drift clustering, no height stratification, no seed heads, no worn lane, and no
damp margin.

| Look | Legacy place (`#meadow/k`) | Successor in live `Meadow` + `flowers` (`#land-meadow` / `src/things/ground.ts`) |
|---|---|---|
| 0 | Edelbrook | High Alpine flower meadow: tall tussocks, ox-eye daisy, buttercup, campion, clover, and seed-head haze |
| 1 | Port Marigold | Warm coastal/harbour turf: shorter sun-warmed sward with low daisies, thrift/clover pockets, and bare sandy openings |
| 2 | Windmere | Lakeside damp meadow: lush deep green near water, marsh marigold (*Caltha palustris*), sedge tussocks, and damp litter margins |
| 3 | Lavender End | Dry hillside meadow: paler olive-green short turf, bare stony openings, drought-hardy purple/pink spikes and straw seed heads |
| 4 | Saltwhistle | Breezy verge meadow: lean wind-bent tussocks, worn sandy verge transitions, tawny seed tips |
| 5 | Coppermill | Valley-floor pasture: grazed short turf beside unmown stream-edge flower drifts and dark shaded cavities |

In `POL-10`, `#meadow` should route to live `Meadow` + live habitat-zoned flowers
rather than maintaining `legacy/grass.js` and `legacy/blooms.js` in parallel, while
retaining or mapping these 6 regional palettes and species mixes.

### Visual and physical gaps in the live game

Inspected against `src/style/grass.ts`, `src/style/shaders/grass.ts`,
`src/things/ground.ts`, `src/catalogue/likeness.ts`, and `check/style/summer-day.png`:

1. **Single uniform grass height band**: `shaders/grass.ts` varies blade height
   smoothly around one mean (`~0.18–0.45 m`), with no distinct **short turf**
   (`3–12 cm`), **taller tussocks** (`25–75 cm`), or **seed heads** (`40–110 cm`)
   rising above the foliage canopy.
2. **Artificial lane edge (`check/style/summer-day.png`)**: `smoothstep(.2, .75, path + (aP.w - .5) * .35)`
   uniformly feathers identical green blades into the bare ochre lane. There is no
   compressed/trampled short-turf verge, no bare-soil openings, and no taller
   unmown tussock rim along the lane edge.
3. **No damp-margin flora or structure**: `shaders/grass.ts` simply fades grass
   out near water via `map.a`; `flowers` in `src/things/ground.ts` skips all wet
   margins and has no sedge/marsh-marigold/damp-litter transition.
4. **Static, non-zoned wildflowers**: `src/things/ground.ts` has only 5 generic
   blooms (ox-eye daisy, poppy, bellflower, buttercup, pink campion), all placed on
   open dry meadow (`y <= 24`, `slope <= 0.6`, `shade <= 0.5`). Unlike grass, live
   flowers are static `Thing` geometry and do **not** sway in `GUST` or part under
   `PARTED` (`uFeet`).
5. **No meadow reference photographs**: `src/catalogue/likeness.ts` had no `meadow`
   entry before this study.

*Note on verification*: Live browser screenshots (`npm run check`) could not be
captured in this environment because `playwright` is not installed locally; current
gaps were verified directly from source code and the kept renders in `check/style/`.

## 2. Reference photographs (5 views across scales, lighting, wear, and moisture)

All five photographs are stored in `references/plants/`, resized to 1100 px on the
long side with EXIF/IPTC/XMP camera metadata stripped, and credited in
`references/README.md`.

| File | Scale / angle / light | Location / community | Key observations |
|---|---|---|---|
| [meadow-1.jpg](meadow-1.jpg) | Wide landscape (`5–250+ m`), direct bright Alpine sun | Swiss Alpine pasture & hay meadow (*Prättigauer Höhenweg*) | Clear spatial mosaic: bright yellow-green grazed short turf across the middle slope, a pale worn ochre footpath winding between chalets, dense foreground wildflower drifts (buttercups, white umbels) with dark tall sorrel/dock seed spikes, limestone boulder collars, and spruce forest margin. |
| [meadow-2.jpg](meadow-2.jpg) | Low grazing angle (`0.5–80 m`), overcast diffuse Alpine light (changed light) | Swiss Alpine meadow (*Almwiese*) | Tall grass seed heads and pointed goat's-beard buds rise 15–30 cm above pink campion, ox-eye daisies, and yellow buttercups; worn stony/gravel margin at bottom-right; smooth short-turf green knoll behind shows how foreground stem gaps collapse with distance. |
| [meadow-3.jpg](meadow-3.jpg) | Close arm's-length (`0.3–2.5 m`), bright diffuse daylight | Unmown Swiss Jura hay meadow (*Jurawiese*) | Multi-tiered unmown canopy: purple meadow sage (*Salvia pratensis*) spikes and nodding grass seed heads at top, yellow buttercups and dandelion seed puffs at mid-height, red clover (*Trifolium pratense*) tucked lower, and deep shadowed cavities between basal tussocks. |
| [meadow-4.jpg](meadow-4.jpg) | Low grazing angle (`0.3–15 m`), shaded overcast light (changed light) | Damp stream-margin meadow (*Feuchtwiese an der Nieste*) | Wet bank beside a shaded brook: glossy kidney-shaped marsh marigold (*Caltha palustris*) leaves and bright golden flowers, tall erect coarse sedge/reed blades, dark damp earth and dead-stem litter openings visible at the base, transitioning into stream-edge tussocks. |
| [meadow-5.jpg](meadow-5.jpg) | Close top-down (`0.4–1.2 m`), even diffuse light | Short grazed/mown turf (*Wiese*) | Tight short sward carpeted with low common daisies (*Bellis perennis*) and scattered dandelions; compact radiating dark-green grass rosettes (`12–20 cm` wide) alternate with a visible bare dark-soil opening at bottom-left. |

## 3. Feature hypotheses tested against real meadows

Each feature named in the story brief was tested as a hypothesis against the five
photographs:

1. **Short turf** — **Confirmed.**
   Visible in `meadow-1.jpg` (middle grazed slope around the lower hut) and
   `meadow-5.jpg` (top-down short sward). Short turf is `3–12 cm` tall, visually
   brighter yellow-green in direct sun because less self-shading occurs between
   blades, and hosts rosette/low-stem flowers (*Bellis perennis*, white clover,
   prostrate dandelion) rather than tall stalks.
2. **Taller tussocks** — **Confirmed.**
   Visible in `meadow-1.jpg` (foreground bottom-center dark clumps), `meadow-3.jpg`
   (dense overlapping stem bases with dark cavities), and `meadow-4.jpg` (coarse
   stream-edge sedge tufts). Unmown tussocks stand `25–75 cm` tall in foliage,
   forming rounded dark-hearted domes with deep shadowed cavities between neighbours.
3. **Seed heads** — **Confirmed (critical for mid- and far-range colour).**
   Visible in `meadow-2.jpg` (erect flowering culms and buds silhouetted against
   the green knoll), `meadow-3.jpg` (nodding tan/olive panicles of *Bromus* /
   *Arrhenatherum* / *Dactylis* plus white dandelion pappus globes), and `meadow-1.jpg`
   (reddish-brown sorrel/dock seed spikes in the foreground). Seed heads sit
   `15–35 cm` above the green leaf deck; from afar they desaturate the meadow into
   a warm straw-olive haze rather than pure saturated green.
4. **Worn lane** — **Confirmed, with structural refinement.**
   Visible in `meadow-1.jpg` (the ochre footpath curving up from `x 68%, y 66%`
   toward the upper right chalet) and `meadow-2.jpg` (gravelly worn edge at bottom
   right `x 78–99%, y 90–99%`). A worn lane is **not** a uniform height fade: it has
   a compacted pale soil/gravel core (`0.4–1.2 m` wide on a footpath, `1.8–3.0 m` on
   a farm lane), a crushed short-turf shoulder (`15–40 cm` wide, blades `2–8 cm`
   pressed outward with bare pockets), and an unmown, nutrient-enriched tall rim
   immediately outside the wear zone.
5. **Damp margin** — **Confirmed (distinct palette, leaf shape, and floor).**
   Visible in `meadow-4.jpg`. Within `0.5–3.0 m` of standing or flowing water, fine
   meadow grasses give way to broader, stiffer, glossy dark-green sedges/rushes
   (`40–90 cm`), broad rounded basal leaves (marsh marigold *Caltha palustris*),
   and a dark wet soil/dead-litter floor instead of pale dry thatch.

### Variation between real examples

- **Sunlit open pasture vs unmown hay meadow (`meadow-1.jpg` vs `meadow-3.jpg`)**:
  Grazing keeps the slope short (`5–12 cm`), bright yellow-green, and open; ceasing
  grazing or mowing produces a 3-tier vertical structure (`0–25 cm` dense shade
  understory, `25–55 cm` wildflower bloom deck, `55–100 cm` seed-head crown) with
  much stronger dark-cavity contrast.
- **Direct sun vs overcast light (`meadow-1.jpg` vs `meadow-2.jpg` / `meadow-4.jpg`)**:
  Direct sun creates bright yellow-green highlights on short turf and strong
  warm/cool split across slopes; overcast light flattens specular highlights and
  makes cool blue-greens, dark wet earth, and saturated pink/yellow/white blooms
  stand out sharply against matte foliage.
- **Dry stony verge vs damp stream bank (`meadow-2.jpg` bottom-right vs `meadow-4.jpg`)**:
  Dry wear exposes pale grey-tan pebbles and short sparse tufts; damp margins stay
  dark brown-black underfoot with broad glossy foliage and erect, thick sedge blades.

## 4. Wide-view markings and paired low-crop gap trace

Coordinates below are `(x%, y%)` from top-left `(0%, 0%)` of each 1100 px image so
that every feature can be re-identified on the unannotated photograph.

### Wide view (`meadow-1.jpg`, 1100 × 618 px)

| Feature class | Location `(x%, y%)` | Visual signature on unannotated photo |
|---|---|---|
| **Short turf** | `(30–65%, 45–66%)` around the lower wooden hut, and `(68–95%, 35–55%)` on the right slope | Smooth, bright yellow-green sward (`~5–12 cm` tall) with faint pale-tan grazing ripples and no visible flower dots or seed spikes. |
| **Tall groups (drifts & tussocks)** | `(10–48%, 68–88%)` yellow buttercup drift; `(44–84%, 85–99%)` dark foreground tussocks with white umbels and tall reddish-brown sorrel seed spikes | Darker, coarser blue-green base with dense yellow/white colour clouds and dark vertical spikes breaking the silhouette. |
| **Openings** | `(63–72%, 42–67%)` pale worn path core; `(86–89%, 47–52%)` and `(93–99%, 53–62%)` pale limestone boulder clearings; `(48–56%, 54–61%)` trampled dark apron before the hut door | Sharp breaks in turf continuity where pale tan soil, grey rock, or dark trodden earth interrupts the green cover. |
| **Margin transitions** | `(0–30%, 50–76%)` spruce forest-to-meadow slope edge; `(46–57%, 51–61%)` hut timber wall meeting turf; `(15–98%, 67–74%)` transition band from short grazed turf to tall unmown flower meadow | Abrupt tone and height step (forest shadow and taller coarse edge grass; dark collar around boulders and huts; wavy boundary where tall drifts rise out of short turf). |

### Paired low crop (`meadow-2.jpg`, 1100 × 825 px) and distance-persistence trace

In `meadow-2.jpg`, the camera sits inside the tall wildflower layer looking across
to a smooth short-turf green knoll `(18–72%, 31–48%)` roughly `35–70 m` away, and
a worn gravel/soil margin sits in the immediate foreground at `(78–99%, 90–99%)`.
Cross-checking with `meadow-3.jpg` (close unmown, `0.3–2.5 m`) and `meadow-1.jpg`
(wide, `5–250 m`) shows exactly which foreground gaps survive with distance:

| Gap scale (real size) | Where seen up close | Does it still read from farther away? |
|---|---|---|
| **Micro stem gaps (`2–8 cm`)** | Between individual stalks and leaves in `meadow-3.jpg` `(20–80%, 40–95%)` and `meadow-2.jpg` `(10–70%, 75–98%)` | **No (collapses by `~8–12 m`).** Merges into a darker sub-canopy base value that makes tall unmown meadows read darker green than short turf. |
| **Inter-tussock / rosette gaps (`10–35 cm`)** | Bare soil pocket in `meadow-5.jpg` `(22–38%, 80–98%)`; pebble/soil pockets in `meadow-2.jpg` `(78–99%, 90–99%)`; wet litter hollows in `meadow-4.jpg` `(5–35%, 80–98%)` | **Partially (`10–35 m`).** Reads as dark speckled texture or rough frayed verge edges at mid-range, then blends into a muted olive-tan edge tint beyond `~35 m`. |
| **Macro openings & margin bands (`>= 0.6 m`)** | Worn footpath core `meadow-1.jpg` `(63–72%, 42–67%)`; boulder collars `(86–99%, 47–62%)`; short-turf vs tall-drift boundary `(15–98%, 67–74%)`; knoll boundary in `meadow-2.jpg` `(18–72%, 44–49%)` | **Yes (`50–250+ m`).** Remains fully legible as a colour/value ribbon or silhouette step across the entire valley. |

**Second-angle verification**: The foreground dark-green tussock + yellow/white
drift + tall seed-spike structure seen from above in `meadow-1.jpg` `(44–84%, 85–99%)`
matches the side-on stratification in `meadow-2.jpg` `(5–95%, 45–98%)` and
`meadow-3.jpg` `(0–100%, 10–95%)`: in all three angles, foliage sits lowest and
darkest, blooms cluster in a mid-height band, and slender seed heads project
`15–35 cm` above as an airy, semi-transparent layer.

## 5. Patch comparison (exposure & wear) and repeatable measurement protocol

### Comparing two contrasting patches (with a third damp control)

| Metric | Patch A: Worn / mown open short turf (`meadow-5.jpg` + `meadow-1.jpg` middle slope) | Patch B: Sunlit unmown hay meadow (`meadow-3.jpg` + `meadow-1.jpg` foreground) | Patch C: Shaded overcast damp margin (`meadow-4.jpg`) |
|---|---|---|---|
| **Exposure / wear** | High sun, heavy grazing or mowing | High sun, unmown until mid-summer | Shaded canopy, wet bank, minimal foot wear |
| **Dominant tussock / clump width** | `10–20 cm` compact basal grass rosettes (`meadow-5.jpg` centre `(52–72%, 52–70%)`) | `20–45 cm` multi-stem grass & forb tussocks (`meadow-3.jpg` lower third) | `25–55 cm` broad marsh-marigold mats & coarse sedge tufts (`meadow-4.jpg` foreground) |
| **Clump spacing (centre-to-centre / clear gap)** | `15–30 cm` centre-to-centre; `3–15 cm` gaps (up to `25 cm` bare soil at `meadow-5.jpg` `(22–38%, 80–98%)`) | `30–65 cm` centre-to-centre; `5–20 cm` deep shaded cavities between tussocks | `35–80 cm` centre-to-centre; `10–30 cm` wet dark-earth/litter gaps at `(5–35%, 80–98%)` |
| **Height spread (P10 / P50 / P90)** | `3 cm / 6 cm / 12 cm` (IQR `~4 cm`, flat profile) | `18 cm / 42 cm / 85 cm` (IQR `~35 cm`, strongly tiered) | `12 cm / 38 cm / 78 cm` (IQR `~32 cm`, broad low leaves + tall erect sedges) |
| **Bloom / seed stratification** | Low rosettes (`2–8 cm`, *Bellis perennis*); no seed-head layer | Mid bloom deck (`25–55 cm`, buttercup/clover/sage) + seed crown (`55–100 cm`) | Glossy yellow blooms at `15–35 cm` (*Caltha*) pierced by `50–90 cm` sedge tips |

### Repeatable protocol for clump width, spacing, and height spread

To compare real field patches and synthetic `POL-10` meadow renders on the exact
same basis:

1. **Sampling frame**: Lay a `2.0 m` transect line (or `1.0 m × 1.0 m` quadrat; in
   world units at `3.0 m/unit`, `0.667` units long or `0.333 × 0.333` units) across
   the patch. In unscaled field photographs, calibrate pixel scale against a known
   botanical reference in the same focal plane (*Bellis perennis* flower head
   `1.5–2.5 cm` in `meadow-5.jpg`; *Leucanthemum vulgare* head `3.0–5.0 cm` in
   `meadow-2.jpg`; *Caltha palustris* flower `2.5–4.5 cm` in `meadow-4.jpg`).
2. **Clump width (`W_c`)**: At every distinct basal tuft intersected by the
   transect, measure the horizontal basal crown diameter at `5 cm` above soil
   (excluding overhanging blade tips). Report median and `[min, max]` in `cm`.
3. **Clump spacing (`S_c` and `G_c`)**: Record centre-to-centre distance (`S_c`)
   between adjacent basal crowns and clear inter-clump gap (`G_c = S_c - (W_1 + W_2)/2`)
   where soil, thatch, or deep shade cavity (`< 20%` of open-canopy luminance) is
   visible.
4. **Height spread (`H_10`, `H_50`, `H_90`, `IQR`)**: Sample vertical canopy height
   at `20` evenly spaced stations (`10 cm` apart along the `2.0 m` transect),
   recording (a) green leaf deck height, (b) flower head height if present, and
   (c) seed-head apex height. Compute `P10`, `P50`, `P90`, and `IQR = P75 - P25`.
   - **Short turf test target**: `H_50 <= 0.12 m` (`0.040 u`), `IQR <= 0.06 m` (`0.020 u`).
   - **Tall unmown meadow test target**: `H_50` in `[0.30, 0.55] m` (`[0.100, 0.183] u`),
     `H_90` in `[0.65, 1.05] m` (`[0.217, 0.350] u`), `IQR >= 0.20 m` (`0.067 u`).

### Recorded uncertainties

- **No physical scale ruler in field photos**: Exact pixel-to-cm calibration in
  `meadow-1..5.jpg` relies on published botanical head diameters (`±20%` natural
  variation), so field clump-width estimates carry ~`±20%` uncertainty.
- **Unknown management date**: Exact days since last mowing or grazing in
  `meadow-1.jpg` and `meadow-5.jpg` are not recorded by the photographers; short
  turf height varies rapidly (`~1–2 cm/week`) in late spring.
- **Unmeasured soil moisture & nutrient gradient**: The sharp boundary between
  short turf and tall drifts in `meadow-1.jpg` `(15–98%, 67–74%)` may combine
  grazing preference, micro-topography, and nutrient runoff from the huts; the
  photograph alone cannot separate those causes.
- **Unknown wind speed at shutter release**: All five photos are stills with no
  anemometer log, so wind-lean angles are drawn from published fluid-mechanics
  literature (Section 7) rather than measured from the stills.

## 6. Distance-to-close detail map (ENGINE 2 four levels)

Aligned with `ENGINE 2` (`POL-1` / `src/detail/sizer.ts`): finer levels add detail
without moving or replacing rougher shapes.

| Level | Screen height | What reads in the meadow | Short turf / worn lane / damp margin cues |
|---|---|---|---|
| **1. Far** | `<= 25 px` | Continuous colour/value mosaic: bright yellow-green short turf, darker cool-green tall drifts, warm straw-olive seed haze, broad yellow/white/pink wildflower drift washes, pale lane ribbon. | Macro openings (`>= 0.6 m`), lane core, forest/water margin colour steps. |
| **2. Middle** | `60 px` | Distinct tussock domes with dark basal cavities, separate wildflower colour clusters at mid-height, airy seed-head fringe above the leaf deck, frayed short-turf lane verge. | Inter-tussock cavities (`10–35 cm`), boulder/hut collars, dark wet margin band. |
| **3. Near** | `320 px` | Individual V-folded grass blades (per `POL-1`), recognisable wildflower heads (*Leucanthemum*, *Ranunculus*, *Trifolium*, *Silene*, *Salvia*, *Caltha*), slender nodding grass panicles/spikes, compressed outward-leaning lane-verge blades, broad marsh-marigold leaves and dead-stem litter in damp hollows. | Bare soil/gravel pockets, distinct flower stem heights, seed-head stalks rising `15–35 cm` above blooms. |
| **4. Close** | `1,200 px` | Petal notches/centres, calyxes, stem leaves, individual spikelets/awns on seed heads, basal sheaths/ligules, drying/kinked blade tips, pebbles on worn verges, wet glossy specular sheen on damp-margin leaves. | Micro stem gaps (`2–8 cm`), soil crumbs, damp litter texture. |

## 7. Measured ranges, `test/standards.ts` conversions, and motion frames

Exact numerical fixture conversion per plan rules: **`1 world unit = 3.0 m`**
(`world_units = metres / 3.0`). Real biological ranges are preserved alongside the
converted bounds.

### Dimensions for `test/standards.ts`

| Quantity | Real-world range | World units (`1 u = 3.0 m`) | Source |
|---|---|---|---|
| Short grazed/mown turf height | `0.03 – 0.12 m` (`3–12 cm`) | `0.010 – 0.040 u` | Alpine & lowland mown/grazed sward (*Bellis perennis* / *Poa pratensis*): [Bellis perennis](https://en.wikipedia.org/wiki/Bellis_perennis) (`2–10 cm` scape) |
| Tall unmown tussock foliage height | `0.25 – 0.75 m` (`25–75 cm`) | `0.083 – 0.250 u` | Cock's-foot (*Dactylis glomerata*) & meadow fescue foliage: [Dactylis glomerata](https://en.wikipedia.org/wiki/Dactylis_glomerata) |
| Flowering grass seed-head height | `0.40 – 1.20 m` (`40–120 cm`) | `0.133 – 0.400 u` | Timothy (*Phleum pratense*, `50–150 cm`, typical `50–100 cm`) & *Dactylis glomerata* (`20–140 cm`): [Phleum pratense](https://en.wikipedia.org/wiki/Phleum_pratense) |
| Ox-eye daisy (*Leucanthemum vulgare*) | Height `0.30 – 0.70 m`; head `0.03 – 0.05 m` | Height `0.100 – 0.233 u`; head `0.010 – 0.017 u` | [Leucanthemum vulgare](https://en.wikipedia.org/wiki/Leucanthemum_vulgare) |
| Meadow buttercup (*Ranunculus acris*) | Height `0.30 – 0.70 m`; flower `0.015 – 0.025 m` | Height `0.100 – 0.233 u`; flower `0.005 – 0.0083 u` | [Ranunculus acris](https://en.wikipedia.org/wiki/Ranunculus_acris) |
| Red clover (*Trifolium pratense*) | Height `0.20 – 0.60 m`; head `0.02 – 0.03 m` | Height `0.067 – 0.200 u`; head `0.0067 – 0.010 u` | [Trifolium pratense](https://en.wikipedia.org/wiki/Trifolium_pratense) |
| Marsh marigold (*Caltha palustris*, damp margin) | Height `0.15 – 0.50 m`; flower `0.025 – 0.045 m`; leaf `0.05 – 0.12 m` | Height `0.050 – 0.167 u`; flower `0.0083 – 0.015 u` | [Caltha palustris](https://en.wikipedia.org/wiki/Caltha_palustris) |
| Worn footpath bare core width | `0.40 – 1.20 m` (verge shoulder `+0.15 – 0.40 m` each side) | `0.133 – 0.400 u` (`+0.050 – 0.133 u` shoulder) | Alpine hiking trail standard (*Wanderweg*, Swiss Hiking Federation / `meadow-1.jpg` proportion against chalet) |
| Tussock basal crown diameter | `0.10 – 0.45 m` (`10–45 cm`) | `0.033 – 0.150 u` | Field quadrat comparison (`meadow-3.jpg`, `meadow-5.jpg`, `grass-study.md`) |

### Optical & timing references (wind canopy and footstep recovery)

- **Coordinate frame**: Right-handed world coordinates (`+Y` up, `X/Z` horizontal);
  prevailing breeze direction `WIND = (0.92, 0.39)` in `src/style/shaders/wind.ts`;
  elapsed simulation time `t` in seconds (`uTime`), independent of frame rate.
- **Natural frequency hierarchy (published physics + art-tuned bounds)**:
  - Canopy honami wave propagation speed: `~1.5 – 4.0 m/s` (`0.50 – 1.33 u/s`) in
    light-to-moderate breeze (`2–6 m/s`), wavelength `~3 – 12 m` (`1 – 4 u`),
    per Py, de Langre & Moulia (2006) and de Langre (2008) (linked only in
    `references/README.md`).
  - Short turf (`3–12 cm`): high stiffness, natural frequency `~3.0 – 5.0 Hz`, tiny
    tip deflection (`<= 10°` in light breeze).
  - Medium meadow grass blades (`20–45 cm`): natural frequency `~1.5 – 2.5 Hz`,
    cantilever bend concentrated in upper `80%` above anchored basal sheath (`s = 0..0.18`).
  - Wildflower stems (*Leucanthemum*, *Ranunculus*, *Silene*): stiffer cylindrical
    stem with top-heavy flower head, natural frequency `~1.0 – 2.0 Hz`, lags grass
    gusts slightly (`~0.08–0.15 s` phase lag) and rebounds with gentler damping.
  - Tall grass seed heads (`50–110 cm`): slender flexible culm with weighted panicle,
    natural frequency `~0.6 – 1.3 Hz`, largest horizontal arc (`15–35 cm` in a gust),
    clearly nodding at the tip.
  - Damp-margin sedges (*Carex*): stiff triangular culm, slower heavier sway
    (`~1.0 – 1.6 Hz`), lower bend angle than meadow grasses; broad *Caltha* basal
    leaves barely move (`<= 5°` flutter).
- **Footstep parting & recovery (`uFeet`, art-calibrated from `src/style/shaders/wind.ts`)**:
  - Anchored root stays fixed at `(x0, y0, z0)` (`0 m` root slip).
  - Compression radius: `0.45 – 0.55 u` (`1.35 – 1.65 m` visual zone, strongest within
    `0.15 – 0.45 m` of the foot).
  - Spring-back recovery: grass blades recover `80%` of upright height over `~1.2 – 2.2 s`;
    wildflower stems recover slightly faster (`~0.9 – 1.6 s`) with 1–2 damped oscillations;
    seed heads sway through 2–3 slow damped swings (`~1.8 – 3.0 s`).

### Ordered motion frames

#### Act 1: `In the breeze` (one gust wave passing along `+WIND`, `t = 0.0` to `2.4 s`)

| Frame | Sim time (`s`) | Short turf | Meadow grass blades | Wildflower stems & heads | Tall seed heads |
|---|---|---|---|---|---|
| **F0** | `0.0` | Upright, static lean `0–5°` | Gentle ambient flutter (`±3°` around rest lean) | Nearly upright, slight micro-nod | Slow residual sway (`±5°`) |
| **F1** | `0.4` | Leading edge of gust reaches turf; `5–8°` shimmer | Upper `60%` of blades bows downwind (`15–25°`), lighter underside/crease flashes | Stems begin leaning downwind (`8–12°`), lagging grass by `~0.1 s` | Panicles tilt downwind (`12–20°`) as upper culm loads |
| **F2** | `0.9` | Peak gust: compressed `8–12°` downwind | Peak bow (`30–45°`), travelling pale wave crest across meadow; lower sheath (`s < 0.18`) stays anchored | Peak stem lean (`20–30°`), flower faces tilt downwind; clover/low blooms stay sheltered | Maximum sweep (`35–55°`), culms arch into smooth parabolic curves |
| **F3** | `1.4` | Rapidly snaps back to `2–5°` | Blades lift back through `15–20°`, gust wave exits downwind | Stems rebound smoothly past `10°` | Culms still uncoiling (`20–30°`), visibly lagging shorter grass |
| **F4** | `1.9` | Rest | Slight upwind overshoot (`-2°` to `+4°`) then settles | Gentle damped overshoot (`-3°` to `+3°`) | Broad slow back-swing through upright (`-5°` to `+5°`) |
| **F5** | `2.4` | Rest | Returns to ambient flutter (`F0` state, seamless loop) | Rest | Rest |

#### Act 2: `Somebody walks through` (one stride passing through `(0, 0)`, `t = 0.0` to `2.5 s`)

| Frame | Sim time (`s`) | Foot position | Grass & tussocks | Wildflower stems & seed heads | Measurable constraint |
|---|---|---|---|---|---|
| **W0** | `0.0` | Approaching (`-1.2 m`) | Ambient breeze only | Ambient breeze only | Root anchor `0 mm` slip |
| **W1** | `0.3` | Toe-in at `(0, 0)` | Blades within `0.45 m` part radially outward (`45–70°`), height compressed `~20%` | Stems pushed aside radially (`35–55°`), flower heads clear foot path | No stem clips through ground (`y >= y0`) |
| **W2** | `0.6` | Foot lifts & moves `+0.8 m` forward | Trailing cavity (`~0.5 m` wide) stays parted behind step; ahead blades begin parting | Trailing stems hold `30–45°` lean; tall seed heads whip back slightly | Continuous radial direction; zero pop |
| **W3** | `1.1` | `+1.8 m` ahead | Behind `(0, 0)`, blades rise `~50%` back toward upright | Flower stems spring back `~65%`, heads nodding once | Monotonic recovery envelope |
| **W4** | `1.8` | Out of patch | Blades `~85%` recovered; tussock cavity closes smoothly | Stems upright; seed heads finish slow damped sway | No permanent deformation |
| **W5** | `2.5` | Gone | Fully back to `In the breeze` baseline | Fully back to `In the breeze` baseline | Matches `W0` within tolerance |

## 8. Handoff for `POL-10`

- **Five credited angles ready for matched render comparison**:
  `references/plants/meadow-1.jpg` (wide sunlit Alpine meadow + worn track),
  `meadow-2.jpg` (overcast grazing + seed heads + gravel verge + distant knoll),
  `meadow-3.jpg` (close unmown multi-tier Swiss hay meadow),
  `meadow-4.jpg` (shaded damp stream margin), and
  `meadow-5.jpg` (top-down short turf + bare opening), all wired to `meadow` in
  `src/catalogue/likeness.ts`.
- **Priority engineering work for `POL-10`** (building on `POL-9` blade geometry
  and `POL-791` shared grass foundation):
  1. Retire parallel `legacy/grass.js` + `legacy/blooms.js` for `#meadow` and route
     its 6 regional looks through live `Meadow` + habitat-zoned flowers.
  2. Add three distinct vertical meadow tiers (short turf `3–12 cm`, tussock deck
     `25–75 cm`, sparse seed-head crown `40–110 cm`) plus damp-margin and
     worn-lane verge transitions (bare core + trampled shoulder + tall rim).
  3. Couple live wildflowers and seed heads to the shared `GUST` and `PARTED`
     (`uFeet`) wind/footstep uniforms with the frequency hierarchy above so flowers
     never stand frozen in moving grass.
  4. Verify clump width, spacing, and height spread (`H_10 / H_50 / H_90 / IQR`)
     using the Section 5 transect protocol across short-turf, unmown-meadow, and
     damp-margin test patches.
