# Lanternfall

*Planned, not started. All plans: [README.md](README.md). The other places: [ISLAND.md](ISLAND.md).*

**A town that hangs its lanterns over a waterfall.** It is story 7 of the island
plan, and the place to be after dark.

## The land

- A river has cut a deep gorge through green hills. It runs from north to south, falling about 11 units (33 m) on its way, and widens into a pool about 30 by 20 units in the middle: **the lantern pool**.
- The town stands on **ledges** down both sides, like broad steps. The first is about 3 units above the water, the next about 7 and the highest about 11, each wide enough for a street.
- Two thin waterfalls drop to the river: **the Veil** from the west, into the pool, and **the Ribbon** from the east, further upstream. Each falls about 9 units (27 m).
- Tall green towers of rock stand apart in the mist beyond the town, 30 to 50 units high.

## The line and the station

- The line crosses the gorge **once, straight over, on one high bridge**, about 14 units above sea level and 12 above the river. (An earlier sketch had a loop; the [railway plan](RAILWAY.md) replaces it.)
- The **station** is an open timber hall in the middle of that bridge, with a red lantern at every post.
- There must be a way off on foot at both ends of the bridge, down to the upper ledge.

## The buildings

Every one is new, and none is used anywhere else.

| Building | What makes it itself |
|---|---|
| Ledge tea house | Two floors on stone footings, a balcony over the drop, a lantern at each corner |
| Noodle shop | Long and low, blue cloth over the door, stools outside, steam at the back |
| Moon-door home | A round doorway, stone base, bamboo in pots |
| Lantern maker's workshop | A wide open front, with lanterns of every size hung up to dry |
| Red gate | Over the way to the pagoda, a stone lantern on each side |
| Seven-storey pagoda | The landmark. Each floor a little smaller, a small bell at every corner, a gold finial |
| Bridge station | See above |

**Roofs** sag in the middle and sweep up at the corners, with a dark ridge and
gold tips. They and the paper lanterns are shapes other places might use one
day, so they go in `lib/`.

**Colours.** Dark brown timber, warm paper windows with thin bars, tiles in slate
blue, grey-green and grey-violet. Red is kept for the lanterns and the gate.

## Lanes and viewpoints

- A street along each ledge on both sides, steps between them, and a low path round the southern side of the pool that joins the two halves of the town.
- **The lantern pool:** at the water's edge, looking up at the Veil.
- **The upper ledge:** across the gorge to the other half of town.
- **Under the bridge:** looking up as a train crosses.

## Night

Lanterns under every eave, along the bridge and down the lanes, hundreds in
all, doubled in the pool. The light is soft and never glares, and enough dark is
left for it to matter. A few paper lanterns float on the water.

## Living things

- **A panda** in the bamboo, found nowhere else: eating, rolling over, asleep against a rock. It holds up in close pictures, like the animals in [PHOTOGRAPHER.md](PHOTOGRAPHER.md).
- Bamboo groves, ferns by the falls, maples along the ledges, swans or ducks on the pool.
- A rowing boat on the pool.

## The stories

One story is one pull request.

- [ ] **1. The gorge.** *I want to stand in it and look up.*
  - River, pool, both waterfalls, ledges, rock towers, and the line over the bridge.
  - Streams stay in their banks, the pool holds water, and nothing spills. `npm test lanternfall` passes for land and water.
- [ ] **2. The town.** *I want to wander along the ledges.*
  - All seven designs, at least 40 buildings, lanes and steps.
  - Every door and viewpoint can be reached on foot from the platform.
  - The pagoda stands 28 to 46 m high. For comparison, [Horyu-ji's](https://en.wikipedia.org/wiki/H%C5%8Dry%C5%AB-ji) five floors make 32.5 m.
- [ ] **3. Lanterns.** *I want to be there after dark.*
  - Everything under Night above, still smooth, with no more than 3 in 100 dots of the picture burnt out to white.
- [ ] **4. Life, and opening the town.** *I want to find the panda.*
  - The panda, trees and flowers, the boat, a page in the journal, and three moments: the pagoda in golden light, the bridge with a train after dark, the panda at lunch.
  - Its picture on the island map, and the place opened.
  - Everything asked of every place in [ISLAND.md](ISLAND.md), and pictures by day, sunset and night from the train, on foot and from the water.

## Before starting

- Do the [railway](RAILWAY.md) stories 1 and 2 first, so the line is laid the right way once.
- Gather photographs of mountain tea houses, pagodas, gorge towns, lanterns and pandas into [references](../references/README.md). None have been gathered yet.
- Likely trouble: the way off the bridge on foot, streams where they go over the edge, and the cost of hundreds of lanterns on an ordinary laptop or a tablet.
- An early sketch of the code, never run, is in the git history at commit `2b91911`, under `plans/drafts/lanternfall`. It may save some time, but this plan is what counts.
