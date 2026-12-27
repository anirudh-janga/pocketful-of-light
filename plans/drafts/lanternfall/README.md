# Lanternfall, first draft

*The design is in [ISLAND.md](../../ISLAND.md). Nothing here has been run, tested or looked at.*

| File | What it is | Where it would go |
|---|---|---|
| `land.js` | The gorge, two waterfalls, the pool, the line, paths and viewpoints | `valley/src/isles/lanternfall/land.js` |
| `homes.js` | The six buildings and the bridge station | `valley/src/isles/lanternfall/homes.js` |
| `eaves.js` | Roofs that curl at the corners, and paper lanterns | `valley/src/lib/eaves.js` |

Still to write: `layout.js` if the place needs one, and `index.js` with building
positions, the panda, lanterns along the bridge and paths, sights, moments,
colours and trees. Copy the shape of `valley/src/isles/coppermill/index.js`.

The line in `land.js` is a ring. Lay it again as [RAILWAY.md](../../RAILWAY.md)
says. Expect trouble with: gradients where the line crosses the gorge (at most 7%),
the way off the bridge station on foot, and streams at the top of the falls.
Delete this folder when the place is built.
