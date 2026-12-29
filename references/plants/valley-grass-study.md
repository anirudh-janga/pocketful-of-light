# Grass in the valley (`land-meadow`): study for POL-11

A study only (POL-3). Nothing that draws grass was changed. It covers what the blade study
([grass-study.md](grass-study.md)) and the meadow study ([meadow-study.md](meadow-study.md)) leave open:
how deep grass looks on a **slope** and in **shade**, and how it sways, parts and recovers **in place**.
Our own drawing was looked at on `main` at `3497de1`. Places are `(x%, y%)` from the top left of a picture.

## In short

1. **Shade in grass is dark green, never brown.** At the roots of a real tuft light falls to about a quarter, and the
   green stays the same green. Bare soil is orange even in shade. Ours falls only to about half.
2. **How dark our roots are depends on how near you stand.** Real shade belongs to the tuft. This is the
   "shade painted onto the camera" to look for.
3. **A wide tuft sheet can stand clear of steep ground** on its downhill side: by sums, 1.6 cm close by and
   4.5 cm further off on a slope of 22°.
4. **Our sway leans as far as real grass, but slower.** The film goes through a gust and back in 1.4 s. Ours is still bending at 1.5 s.
5. **In the game, trodden grass recovers in jumps,** and behind you, if you stand still, it never recovers.

## The pictures

| Picture | Angle, scale, light | What it is for |
|---|---|---|
| [valley-1](valley-1.jpg), [marked](valley-1-marked.jpg) | Looking **uphill**, 3 to 200 m, sun | Turf against bare soil |
| [valley-2](valley-2.jpg), [marked](valley-2-marked.jpg) | Looking **across** the same mountain, 0.5 to 200 m, sun | Long blades that hide their roots |
| [valley-3](valley-3.jpg), [marked](valley-3-marked.jpg) | One pasture, half in tree **shade**, 2 to 300 m | What shade changes |
| [valley-4](valley-4.jpg), [marked](valley-4-marked.jpg) | One mat-grass tuft from the **side**, about 0.5 m, soft light | Where stems meet ground |
| [valley-5](valley-5.jpg) | Another mat-grass tuft from **above**, about 0.5 m | Second angle on the roots |
| [valley-6](valley-6.jpg) | Tufts on a steep bank, side on, about 0.5 m, sun | Roots on a slope |
| [valley-7](valley-7.jpg), [marked](valley-7-marked.jpg) | Grass pressed flat, from standing height | Parting |
| [valley-8](valley-8.jpg) | A walked line through long grass, 2 to 50 m, overcast | Parting from far off |
| [valley-9](valley-9.jpg) | Eight frames of a film, 0.2 s apart | Wind |

Makers, licences and links are in the [index](../README.md). All may be shared, so none is link-only. The
two papers on wind there are link-only. No maker gives a scale: distances are judged by eye.

## Uphill and across

**Uphill, valley-1.** The turf at `(62–95, 62–80)` is a close, even skin: stems cannot be told apart. The soil at
`(17–39, 61–79)` is a smooth orange patch with a ragged turf lip hanging over its top edge. At `(30–50, 47–54)` the
turf is broken and soil shows between the pieces.

**Across, valley-2.** The hill climbs to the left at `(2–42, 12–28)`. A whole tuft stands out at `(0–13, 43–52)`, a round
cushion with a dark foot. The gap at `(20–34, 56–63)` is dark and green. At `(28–58, 72–96)` long blades cross
each other and no root can be seen.

These two differ in grass length as well as in direction, so they do not prove what direction alone does. What follows is geometry:

- Stems grow **up**, not square to the slope. Looking uphill they lean away from you against the ground; looking
  across they lean to the uphill side of the picture. On valley-6 `(42–62, 45–80)` the stems leave a steep bank and turn up, while old blades hang down it.
- Our blades also stand upright, and are spread evenly over the **map**. A slope has more ground than its map shows, so the grass thins by the cosine
  of the slope: 2% fewer to a square metre at 10.6°, 7% at 22°, 24% at 40°. Half of our grass is on ground steeper than 17°.

## Roots, crowding and shade

Brightness is the mean light of a patch (1 is white), worked out from the picture. **Red to green** tells
grass from soil: below 1 is green, above 1 is brown. Cameras change contrast, so trust the order and the colour more than the exact figure.

| Where | Brightness | Red to green |
|---|---|---|
| valley-4, lit blades `(25–75, 35–55)` | 0.34 | 0.82 |
| valley-4, where blades crowd `(25–75, 62–72)` | 0.23 (two thirds) | 0.82 |
| valley-4, roots `(25–60, 84–96)` | 0.08 (a quarter) | 0.86 |
| valley-2, dark between tufts `(21–33, 57–62)` | 0.17 | 0.78 |
| valley-3, pasture in sun `(14–48, 48–52)` | 0.39 | 0.87 |
| valley-3, the same pasture in shade `(10–90, 70–94)` | 0.014 | 0.62 |
| valley-1, **soil** in sun `(20–37, 68–78)` | 0.28 | **1.38** |
| valley-1, **soil** in the shade of its lip `(15–18, 69–73)` | 0.14 | **1.29** |
| valley-5, **bare ground** `(2–18, 15–45)` | 0.26 | **1.09** |

- **Where stems meet ground.** On valley-4 they gather into a foot about a third as wide as the top, `(29–62, 84–96)`.
  From above, valley-5 shows that foot at `(38–62, 42–72)`: green in the middle, a ring of dead straw blades round it, then litter and soil.
- **Where blades darken the base.** The dark starts where blades overlap, not at a fixed height. It is deepest in the middle of a tuft and open at its rim.
- **What shade changes.** Tree shade darkens the whole blade, tip and root, and turns it bluer. Single blades still
  show. The edge of the shade lies along the ground, `(64–98, 53–59)`. It is a second darkness, on top of the one at the roots.
- **Shadow or soil?** Look at the colour. Shadow keeps the green and has blades in it. Soil is brown, has grains and no blades, and stays brown in shade.

**Why examples differ.** Grazed turf (valley-1) is short, so little is hidden and it is even. Ungrazed grass (valley-2)
is long and falls over. Mat-grass (valley-4, 5) has stiff thread-like leaves in tight tufts and keeps its dead ones, so its foot is pale outside and dark inside. On the thin soil of a bank (valley-6) tufts stand apart with bare earth between.

## From far to close

| Level | Slope | Shade |
|---|---|---|
| 1. Far, over 18 m | An even skin; soil only as orange patches | Whole tree shadows, blue-green |
| 2. Middle, 6 to 18 m | Tufts as cushions, dark on the side away from the sun | Green dark between tufts |
| 3. Near, 1.5 to 6 m | Blades turn up from the slope; old ones hang down it | Tip, crowded part and root, about 1 : 0.7 : 0.25 |
| 4. Close, under 1.5 m | Narrow foot, ring of dead blades, litter, soil | Blades cast thin shadows on each other |

## Sizes

One unit is 3 m. Proposed for `test/standards.ts` when the drawing is changed:

| Grass | Real size | Units | Source |
|---|---|---|---|
| Mat-grass, *Nardus stricta*: height | 10–30 cm | 0.033–0.100 | [Info Flora](https://www.infoflora.ch/en/flora/nardus-stricta.html) |
| False oat-grass, *Arrhenatherum elatius*: height | 50–120 cm, at most 150 | 0.167–0.400 | [Info Flora](https://www.infoflora.ch/en/flora/arrhenatherum-elatius.html) |
| The same: blade width | 4–8 mm | 0.0013–0.0027 | the same page |
| Yorkshire fog, *Holcus lanatus*: height | 30–100 cm | 0.100–0.333 | [US Forest Service](https://research.fs.usda.gov/feis/species-reviews/hollan) |
| The same: blade | 5–20 cm long, 4–12 mm wide | 0.017–0.067, 0.0013–0.0040 | the same page |

## Movement

**How it is described.** Origin: the root of a blade. Up is +y. Lean is the angle from upright, positive with the wind (which blows towards
x 0.92, z 0.39) or away from a foot. Time is simulated seconds. The root is fixed; only what is above it bends. A foot's hold on a blade runs from 0, free, to 1, fully held.

### Wind: the action "Sway in the wind"

Measured from two CC0 films by AnRo0002: [Yorkshire fog](https://commons.wikimedia.org/wiki/File:20150509Holcus_lanatus5.ogv), 9.0 s,
and [false oat-grass](https://commons.wikimedia.org/wiki/File:20150516Arrhenatherum_elatius.ogv), 17.0 s. The lean is the main direction of
all edges in the grass, taken ten times a second. The films are held by hand, the wind was not measured, and normal playing speed is assumed.

| Frame of valley-9 | 0.0 s | 0.2 | 0.4 | 0.6 | 0.8 | 1.0 | 1.2 | 1.4 |
|---|---|---|---|---|---|---|---|---|
| Mean lean | 22° | 28° | 37° | 39° | 46° | 39° | 33° | 20° |
| What happens | rest | gust comes | bending | | furthest | springing back | | back |

- Yorkshire fog leans 28° on average, and between 19° and 39° for eight tenths of the time. It sways mostly 0.7 to 1.0 times a second.
- False oat-grass, taller, leans 30° on average (14° to 48°) and sways about 0.5 times a second. Taller is slower.
- **Ours, measured the same way** from the side: 25° to 42°, a good match. But it went from 25° to 42° in 1.5 s with no spring back. Its own sway
  is 2.3 radians a second, 0.37 times a second. Its gusts cross the land at 7.2 and 4.2 m/s.
- In the films neighbours are out of step and heads trail behind their stems. The feet do not slide.

### Parting: the first half of "Part as somebody walks"

No film of this that may be shared was found. The shape comes from valley-7 and valley-8; the times are **choices, not measurements**.

| Order | What is seen | Seen in |
|---|---|---|
| 1. Before | Tips up, no gap | valley-7 `(8–52, 82–96)` |
| 2. Pushed | Blades lean away from the foot, those at the edge least | valley-7 `(46–57, 42–52)` |
| 3. Held | They lie along the ground one way, in a sheaf. Pale backs show: 0.25 bright against 0.14 for standing grass. No soil shows | valley-7 `(50–78, 56–69)` |
| 4. From far off | A narrow line of another tone | valley-8 `(54–64, 60–85)` |

Ours, in the catalogue, at one spot on the path every 0.2 s: hold 0.10, 0.30, 0.69, 1.00. It opens smoothly in about 0.6 s and shows dark in the middle.

### Recovery: the second half of the same action

valley-7 shows that grass trodden hard **stays down**. Grass only brushed springs back: after its gust the film came from 46° to 20° in 0.6 s.
No measured time for trodden meadow grass was found. Proposed choice: rim first, in about 0.6 s; the middle in 2 to 4 s; always by the clock, never by steps.

| Order | Catalogue, one spot | The game, walking past at 60 frames a second |
|---|---|---|
| 1. Held | 1.00 for 1.6 s | 1.00 for 0.8 s |
| 2. Rising | 0.84, 0.56, 0.34, 0.17, 0.06 every 0.2 s: smooth | 0.88, 0.60, 0.33, 0.10: **steps**, up to 0.27 in one frame |
| 3. Free | 0 after about 1.2 s | 0 after 1.6 s, if you keep walking |

The game counts footprints, not time (`src/player/explorer.ts`, `tread`). Each new print makes all older ones weaker at once. Stand still and a
blade 0.9 units (2.7 m) behind you stays 0.65 held for ever. On boarding, the hold fades by a fixed amount each frame, so faster screens fade it sooner. The catalogue uses its own path and shows none of this.

## What would give it away

| Fault | What to look for | Ours |
|---|---|---|
| **Floating roots** | On a slope, look across at 0.1 units: light or soil under the downhill edge of a tuft | Blades are safe: sunk 6 cm. The widest tuft sheet is flat along its foot. On 22° its downhill root is clear by 1.6 cm at 2 units and 4.5 cm at 16. On 10.6° it is still buried. **By sums, not yet seen** |
| **Sliding roots** | Mark a foot, then run wind and parting: it must not move | The middle stays put. Sheets partly turn to face you beyond 1 unit, so their feet swing a little as you walk round |
| **Shade painted onto the camera** | Hold time still and walk from 3.5 units to 0.5: the root of one tuft must keep its tone | Root to tip goes from 0.45 to 0.52 (`src/style/shaders/grass.ts`, the `smoothstep(3.,.8,R)` in `vG`). Grass also grows shorter as you come near |
| **Soil for shadow** | Red to green in the dark places must stay below 1 | Not measured |
| **One darkness for two** | In tree shade the tips must darken too | Not measured |

## For POL-11

**The proposal, to be checked against both angles** (valley-4 from the side, valley-5 from above): a foot a third as wide as the top; light at tip,
crowded part and root of 1 : 0.7 : 0.25 with red to green within 0.05 of the tip's; a ring of straw blades outside a green middle; blades upright on any slope.

It held on valley-5, which was not used to write it, for the green middle (red to green 0.90) and the straw ring (1.06). The brightness of the roots cannot be
checked from above, because the light falls straight into them. A second tuft from the side is still wanted.

1. Compare uphill and across at `(-75, 30)`, slope 10.6°, uphill towards `(-0.87, -0.49)`, eyes at 0.55. The scene of `#land-meadow` itself is almost flat (2.3°) and cannot show a floating root. Use ground of 22° too, such as `(60, -60)`.
2. Tie the dark to the tuft, not to the distance `R`.
3. Seat each foot of a sheet on the ground, or sink the sheet by its width and the slope.
4. Add a quicker spring back to the sway: 0.7 to 1.0 times a second for knee-high grass, slower for taller.
5. Let footprints fade by the clock, and make the catalogue action use the same code as the game.
6. Keep `#land-meadow` and both actions where they are.
