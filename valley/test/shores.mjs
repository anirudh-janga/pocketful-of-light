// Is water where water should be? Looks over a place's lakes, sea and streams for
// land standing in a lake, streams shut off from the lake they run to, and
// water spilling over ground that ought to be dry. Returns a list of [name, problem].
export function shores(L, fleet, f1) {
  const spot = (q) => `${f1(q[0])},${f1(q[1])}`, tell = (l) => l.length && `${l.length} spots, first ${l.slice(0, 4).map(spot).join(' | ')}`;
  const still = (x, z) => { const q = L.standing(x, z); return [q.e, q.y]; };
  const land = [], dry = []; for (let x = -140; x <= 140; x += 0.7) for (let z = -116; z <= 116; z += 0.7) { const [e, y] = still(x, z), h = L.hAt(x, z); if (e < -1.2 && h > y - 0.03) land.push([x, z]); if (e > 0.3 && e < (y ? L.SHORE : 4) && h < y - 0.1 && L.field(L.dWater, x, z) > 0.5) dry.push([x, z]); }
  const shut = [], buried = []; for (const r of L.RUNS) { r.path.forEach((p, i) => { if (i % 3 === 0 && Math.abs(p.x) < 145 && Math.abs(p.z) < 120 && still(p.x, p.z)[0] > 0 && L.hAt(p.x, p.z) > p.y - 0.1) buried.push([p.x, p.z]); }); for (const [end, step] of [[r.path.length - 1, -1], [0, 1]]) { const q = r.path[end]; if (Math.max(Math.abs(q.x) - 140, Math.abs(q.z) - 116) > 0) continue; let near = 99; for (let i = end, n = 0; n < 20 && r.path[i]; n++, i += step) near = Math.min(near, still(r.path[i].x, r.path[i].z)[0]); if (near < 6 && still(q.x, q.z)[0] > -0.8) shut.push([q.x, q.z]); } }
  const aground = []; for (const f of fleet) for (let k = 0; k < 300; k++) { const p = f.way.getPointAt(k / 300); if (L.hAt(p.x, p.z) > -0.3) { aground.push([p.x, p.z]); break; } }
  // scraps: patches of dry land smaller than about 200 square metres with water all round
  const G = 0.6, w = Math.floor(280 / G), d = Math.floor(230 / G), up = new Uint8Array(w * d), scraps = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const x = i * G - 140, z = j * G - 115; if (L.field(L.dWater, x, z) > 0.05 || L.hAt(x, z) > still(x, z)[1] - 0.02) up[j * w + i] = 1; }
  for (let k = 0; k < up.length; k++) { if (up[k] !== 1) continue; const list = [k]; up[k] = 2; for (let q = 0; q < list.length; q++) for (const o of [1, -1, w, -w]) { const m = list[q] + o; if (m >= 0 && m < up.length && up[m] === 1 && Math.abs((m % w) - (list[q] % w)) < 2) { up[m] = 2; list.push(m); } } if (list.length * G * G * 9 < 200) scraps.push([(k % w) * G - 140, Math.floor(k / w) * G - 115]); }
  return [['no land stands in a lake or the sea', tell(land)], ['every stream runs into its lake', tell(shut)], ['no stream is buried', tell(buried)], ['no lake spills over dry ground', tell(dry)], ['no scrap of land is left in the water', tell(scraps)], ['no boat sails over land', tell(aground)]];
}
