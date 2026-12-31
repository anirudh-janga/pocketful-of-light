// What check/shadows.cjs runs in the page.

const REACH = 36; // units: further from you our shadows fade away on purpose
exports.REACH = REACH;

/** Shows one thing from almost above, hides all of it but its shadow, and tells Blender how to do the same. */
exports.ours = async ({ id, hour, reach }) => {
  const { stage, choose } = catalogue;
  choose(id);
  stage.step(0.01);
  stage.draw();
  await stage.made.ready?.();
  stage.made.detail?.(4);
  stage.step(0.01);
  stage.draw();
  await stage.made.ready?.();
  Object.assign(stage, { hour, turn: 0, high: 1.45, dist: stage.dist * 1.6 });
  // The shadows are drawn around the camera, which in the game is near the ground. Here it is far above.
  const { sky, target } = stage;
  sky.follow = () => Object.getPrototypeOf(sky).follow.call(sky, target);
  stage.draw();
  const { cam, floor, painter, sky: { sun }, renderer: { domElement } } = stage;
  const corners = [];
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const materials = new Set();
  let leaves = false;
  const v = cam.position.clone();
  stage.made.object.traverseVisible((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const { position, grow, card, aNow, aK, uv } = g.attributes;
    const cut = card || (aK && uv); // leaves: cut out by a picture and turned to the sun, which Blender is not told
    if (cut || o.userData.air || o.material.blending > 1) { // or smoke, or a beam of light
      leaves ||= !!cut;
      o.layers.disableAll();
      return;
    }
    for (const m of [o.material].flat()) materials.add(m);
    if (g.attributes.kind) { // as if made of nothing in particular, so that no wind leans it over, which Blender is not told
      g.attributes.kind.array.fill(0);
      g.attributes.kind.needsUpdate = true;
    }
    const end = Math.min(g.index ? g.index.count : position.count, g.drawRange.start + g.drawRange.count);
    for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
      const m = o.matrixWorld.clone();
      if (o.isInstancedMesh) {
        const own = m.clone();
        o.getMatrixAt(n, own);
        m.multiply(own);
      }
      const detail = aNow ? aNow.getX(aNow.isInstancedBufferAttribute ? n : 0) : 4;
      for (let k = g.drawRange.start; k < end; k += 3) {
        const three = [0, 1, 2].map((i) => {
          const at = g.index ? g.index.getX(k + i) : k + i;
          v.fromBufferAttribute(position, at);
          if (grow?.itemSize === 4 && grow.getW(at) >= 1.5) { // finer parts grow out of a root, as in src/style/surfaces.ts
            const there = smooth(grow.getW(at) - 1, grow.getW(at), detail);
            v.set(...['x', 'y', 'z'].map((c, j) => grow.getComponent(at, j) * (1 - there) + v[c] * there));
          }
          return v.applyMatrix4(m).toArray().map((c) => Math.round(c * 1e5) / 1e5);
        });
        if (String(three[0]) !== String(three[1]) || String(three[1]) !== String(three[2])) corners.push(...three.flat());
      }
    }
  });
  const kept = [...materials].map((m) => [m, m.colorWrite, m.depthWrite]);
  for (const m of materials) m.colorWrite = m.depthWrite = false;
  const { opacity } = floor.material;
  floor.material.opacity = 1;
  painter.shade = false;
  const take = () => {
    stage.draw();
    return domElement.toDataURL();
  };
  const picture = take();
  floor.visible = false;
  const bare = take();
  floor.visible = true;
  floor.material.opacity = opacity;
  painter.shade = true;
  delete sky.follow;
  for (const [m, color, depth] of kept) Object.assign(m, { colorWrite: color, depthWrite: depth });
  return {
    picture, bare, corners, leaves, size: [domElement.width, domElement.height], field: cam.fov, camera: cam.matrixWorld.toArray(),
    sun: sun.position.clone().sub(sun.target.position).normalize().toArray(), floor: floor.position.y, middle: [target.x, target.z],
    wide: Math.min(floor.scale.x, reach),
  };
};

/** How far two shadows agree: the dots both have, over the dots either has. Not counted where the thing itself hides the floor. */
exports.compare = async (urls) => {
  const [mine, bare, theirs] = await Promise.all(urls.map(async (u) => {
    const i = await createImageBitmap(await (await fetch(u)).blob());
    const g = new OffscreenCanvas(i.width, i.height).getContext('2d');
    g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height);
  }));
  const map = document.createElement('canvas');
  [map.width, map.height] = [mine.width, mine.height];
  const g = map.getContext('2d');
  const drawn = g.createImageData(mine.width, mine.height);
  let [both, either] = [0, 0];
  // Light, and not what the screen is told, or an edge would seem to lie too far in. Mist makes a shadow less than black,
  // so its edge is where half of the darkest one is reached.
  const darker = (k) => (bare.data[k + 1] / 255) ** 2.2 - (mine.data[k + 1] / 255) ** 2.2;
  let deep = 0;
  for (let k = 0; k < mine.data.length; k += 4) deep = Math.max(deep, darker(k));
  const cut = Math.max(deep / 2, 0.03);
  // A low sun lights the floor little, so Blender's shadow too is what is darker than half of its lit floor.
  let lit = 0;
  for (let k = 0; k < theirs.data.length; k += 4) if (theirs.data[k + 3] > 250) lit = Math.max(lit, theirs.data[k + 1]);
  for (let k = 0; k < mine.data.length; k += 4) {
    const clear = theirs.data[k + 3] > 250;
    const a = clear && darker(k) > cut;
    const b = clear && theirs.data[k + 1] < Math.min(60, lit / 2);
    both += a && b;
    either += a || b;
    drawn.data.set(clear ? [a * 255, b * 255, b * 255, 255] : [40, 40, 40, 255], k);
  }
  g.putImageData(drawn, 0, 0);
  return { right: either > mine.width * mine.height * 0.001 ? both / either : null, map: map.toDataURL() };
};

/** How much floor is in shadow, in squares as wide as a hundredth of the picture is high. Blender is not asked. */
exports.shaded = async ([picture, bare]) => {
  const [mine, without] = await Promise.all([picture, bare].map(async (u) => {
    const i = await createImageBitmap(await (await fetch(u)).blob());
    const g = new OffscreenCanvas(i.width, i.height).getContext('2d');
    g.drawImage(i, 0, 0);
    return g.getImageData(0, 0, i.width, i.height);
  }));
  let dots = 0;
  for (let k = 1; k < mine.data.length; k += 4) dots += mine.data[k] < without.data[k] * 0.7;
  return dots / (mine.height / 100) ** 2;
};
