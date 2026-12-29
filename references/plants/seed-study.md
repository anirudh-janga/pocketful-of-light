# Grass seed head · POL-5 to POL-13

At f49d43a, `git grep -n grass-seed -- src legacy` finds no entry or sketch. In
[src/style/grass.ts](../../src/style/grass.ts) Meadow feeds gusts to
[BLADE](../../src/style/shaders/grass.ts), which draws a leaf. There is no separate head to compare.
Keep this gap as the baseline for VALLEY 1 and ENGINE 2. POL-13 owns the first
`catalogue.html#grass-seed` view. All close views below are study views outside the game.

## Where to look

In [meadow-2](meadow-2.jpg) look across the pink flowers on the left towards the green hill.
A few dark strokes clear the flower tops. Across the hollow they disappear into a yellow-green band.
Use this for spacing only. Try cock’s-foot on the uncut, moist hay side of the path where the
stems can rise clear of the leaves. Keep the worn centre open.
[Picture credits and originals](../README.md#plants) cover this view, the five below and the wind strip.

## One stem, from the last leaf to the tip

Use the following marks on the unaltered views. Coordinates count percent from left and top.
The photographs show different plants. Carry the same attachment order through both views.

- **J, the last leaf joint.** In [Thomé’s plate](seed-1.jpg) use B, the diagonal stem,
  starting at (63,85). A folded leaf wraps the joint and turns up on the right. Follow the
  thin line up left through the crossings to (32,38). The long bare stretch above the sheath
  belongs to the stem (culm). The upright spike on the right is A, another species.
  Extend this construction beneath the photographs. Their lower leaf joints are hidden.
- **P, first branch.** In B go left from (32,38) to the hanging pair, then up the original
  axis to (29,26) and right. These are branch junctions within the head (panicle).
  At each follow the bare arm to smaller forks, then tight groups of pointed packets
  (spikelets) on one side. Each packet holds overlapping scales. See enlargement 1.
- **Side, [seed-2](seed-2.jpg).** Enter at (41,99). Stay on the dark stem past the pale
  crossing behind it. At (42,77) follow the left fan to (17,57), then return to the axis.
  At (46,59) the next long arm ends upper right. The intervals shorten towards (47,9).
  Bright edges separate the outer scales while the centre stays dark.
- **Backlit from below, [seed-3](seed-3.jpg).** Enter from lower left near (16,69).
  Follow the arch through (43,49) to (59,45) and the hooked end near (88,47).
  The fork at (43,49) rises to two bunches against blue. The next has a hanging group
  below the line. The side view predicts exposed lengths between bunches. They survive here
  as blue wedges even where the tip overlaps itself. A chain of evenly spaced beads would
  lose both the wedges and the fork. Check this risk when the drawing exists.
- **Stage.** In [seed-4](seed-4.jpg) follow the dark stem at (55,99) past the small left
  bunch and larger right one to the closed point at (49,31). Use this tight silhouette for
  an immature head. In [seed-5](seed-5.jpg) the pink stem forks left at (60,76).
  Loose dangling anthers break the outline of the flowering head. For a mature, spent head
  keep the forks, lose the anthers and let a few dry straw tips fray or shed packets unevenly.
  Those last wear marks are proposals. Colour or spread alone cannot date a plant.
  [Kew](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:397309-1/general-information)
  describes both tight and separated branches.

## Scale and what merges first

[NSW Flora Online](https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?lvl=sp&name=Dactylis~glomerata&page=nswfl)
gives a 15–30 cm panicle and 5–9 mm spikelets. Use this long-headed range in
[COCKSFOOT](../../test/standards.ts) for these examples. Kew includes shorter heads down to 2 cm.
Measure along the curved axis from P to the end, never the vertical shadow of a leaning head.
At 3 m per unit divide metres by three once. The ranges are 0.05–0.10 and 0.00167–0.003 units.

For a side-on 210 mm head and 7 mm packet in the same plane, one packet spans 1/30 of
the head length. Frame the **head** at the sizes below, keeping the forks fixed through zoom.

| Pixels along head | Pixels per packet | What to keep |
|---|---|---|
| 1,200 | 40 | Overlapping pointed scales, pale margins and a few hanging anthers at flowering |
| 320 | 10.7 | Separate packets with ragged ends, merge the fine hairs and seams first |
| 60 | 2 | Merge packets into uneven fans, keep sky between them |
| 25 | 0.83 | Keep only the bent stroke, off-centre masses and strongest notch |

## One breeze, two loads

[Valley-9](valley-9.jpg) and its [measurements](valley-grass-study.md#wind-the-action-sway-in-the-wind)
give the order and timing of a real gust in Yorkshire fog. The first row tracks the whole
field of edges. The two lower rows are drawing trials for cock’s-foot under the same gust.
The photographs support an arc but cannot tell how much came from weight, growth or wind.

| Simulation seconds | 0 | 0.2 | 0.4 | 0.6 | 0.8 | 1.0 | 1.2 | 1.4 |
|---|---|---|---|---|---|---|---|---|
| Film lean in degrees | 22 | 28 | 37 | 39 | 46 | 39 | 33 | 20 |
| Bare stem tip in radians | 0 | .08 | .18 | .25 | .30 | .18 | .06 | 0 |
| Loaded tip in radians | .10 | .13 | .21 | .30 | .38 | .40 | .27 | .10 |

Hold the root at the origin. Measure the tip tangent from +y towards +x (downwind),
about −z. Keep the same stem length for both trials. Use the shared gust at the root,
with the loaded end hanging further over at rest and turning back one sample later.
Interpolate smoothly between poses. Bend gradually along the stem, with angle proportional
to distance along it. At 1 s halfway up, expect .09 rad bare and .20 rad loaded.
Carry every fork and its packets with the parent tangent. On release the bare tip returns
upright while the loaded tip keeps its resting bow. For a mirrored trial reverse the signs.

For POL-13 replay the side and low silhouettes at equal simulation times, including slow
playback and a pause. Compare the fork positions against seed-2 and the open spaces against
seed-3. Reject a detached packet or a stem that changes its bow as the camera turns.
