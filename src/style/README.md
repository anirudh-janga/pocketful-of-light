# The art style

A hand-drawn 1970s Alpine animation: clear colour, fine pencil outlines, warm light and blue
shade, and grass you can lie down in. This folder holds all of it and nothing of the game.

See it at [style.html](https://anirudh-janga.github.io/pocketful-of-light/style.html).

## Use it in another project

1. Add [Three.js](https://threejs.org), version 0.188. The style changes a few lines inside it, and says so plainly if a newer version no longer fits.
2. Copy `src/style/` and `src/lib/` side by side. Nothing else is needed. They are TypeScript files that import each other by their `.ts` names, which Vite understands as it is.
3. Draw:

```ts
import * as THREE from 'three';
import { Painter, Sky, dressed, plainRenderer, setSeason } from './style/index.ts';

const renderer = plainRenderer(canvas);
const scene = new THREE.Scene();
const sky = new Sky(scene); // sun, moon, stars, clouds, shadows and mist
const painter = new Painter(renderer); // pencil lines and colour

scene.add(dressed(new THREE.BoxGeometry(1, 1, 1), { color: '#b5aa9a', kind: 'stone' }));

setSeason(1); // 0 spring, 1 summer, 2 autumn, 3 winter; and, if you like, how much of the water is ice, 0 to 1
sky.set(17.5, 1); // the hour, and the season
sky.follow(camera.position);
painter.render(scene, camera, { w: 1440, h: 900, lamp: sky.now.lamp });
```

[sample.ts](sample.ts) is a whole small scene: every surface, leaves, a meadow with a lane, and a pond.
One unit is about 3 metres, and marks such as bricks are sized for that.

## What is in it

| You want | Use |
|---|---|
| Any solid shape, made of something | `dressed(shape, { color, kind })`. Kinds: plain, stone, boards, plaster, shingle, glass, metal, lamp, fur, stem, rock. `pied` is fur with patches: its `mark` says how far inside one a spot is |
| Boughs of maple, birch, spruce and larch, small round leaves, blossom | `foliage(cards, color, picture, year)` |
| Grass that moves in the wind and parts at your feet | `Meadow`, on a `Field`. Neighbours lie and sway together, and close by you see the veins of real blades ([veins.ts](veins.ts)). Its `FieldCover` says where lanes and floors end: grass hangs over a lane, and none grows through a floor |
| Ground, mountains, still and running water | `groundMaterial`, `mountainMaterial`, `lakeMaterial`, `streamMaterial` |
| Reflections in water | `Mirror` |
| The hour, the season, the sun and moon | `Sky`, `setSeason`, `daylight`, `sunAt`, `moonAt` |
| Thousands of shapes, finer as you come closer | `solidMaterial` and `leafMaterial`, as `src/draw/crowd.ts` in the game does |

## What makes it this style

- **Pencil, not ink:** thin, warm brown lines where one thing stands before another. Always on the nearer thing and never on what is behind it, where it
  would look like a dark glow. Never on grass or thin stems, and fainter far away.
- **Light has an edge.** Sunlit and shaded sides meet clearly, and shade is blue, never grey or black.
- **Everything throws its own shadow.** Near you they are drawn finely enough for the ears of a hare. The game holds them against Blender's.
- **Surfaces have drawn marks,** never photographs. Marks fade before they are too small to see.
- **Night is blue.** Lamps are warm and soft, and only a little of their light spreads.
- **No brush strokes, blur or grain** on the picture.

## How it is kept

- `npm test` (`test/style.ts`): the folder needs nothing from the game, nobody outside it makes a look of their own, no colour is black or harsh, and shade is blue at every hour.
- `npm run check -- style` (after `npm run build`): draws the scene in 11 ways and compares each with the picture kept in `check/style/`. If one is refused, what was drawn is put in `check/style/now/`.
- **To change the style on purpose:** run `npm run style:keep`, look at every picture, and link before and after pictures for agent review in the PR. Never do it only to get a check to pass.
