// Where Edelbrook's people chose to build.
const DESIGN = ['chalet', 'cottage', 'timber', 'chalet', 'cottage', 'chalet', 'timber'];
const hero = (HOMES) => (t) => ({ hero: HOMES.filter((h) => h.hero).length < 5 && t === 'chalet' });
export function settle({ build, fits, nearest, along: row, rnd, rr, HOMES, land }) {
  const { hAt, field, slope, dRail, dPath, RUNS } = land;
  const along = (p, from, to, want, gap, types = DESIGN) => row(p, from, to, want, gap, types, hero(HOMES));
  // the mill stands on the bank of its stream
  { const r = RUNS.find((q) => q.name === 'mill'); let best; r.path.forEach((p, i) => { if (i < 20 || i > r.path.length - 40) return; const q = r.path[i + 4], l = Math.hypot(q.x - p.x, q.z - p.z), nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l; for (const s of [-1, 1]) { const x = p.x + nx * s * (r.w + 1.75), z = p.z + nz * s * (r.w + 1.75); if (field(dRail, x, z) < 7.7 || hAt(x, z) > 9) continue; const w = slope(x, z, 2) + Math.abs(hAt(x, z) - p.y - 0.3) * 0.3; if (!best || w < best.w) best = { w, x, z, y: p.y, wx: p.x, wz: p.z, ry: Math.atan2(-nx * s, -nz * s) }; } }); build('mill', best.x, best.z, best.ry - Math.PI / 2, { y: best.y + 0.32, water: best }); }
  // a chapel on a rise above the village, with a long view
  { let best; for (let k = 0; k < 900; k++) { const x = rr(-104, -66), z = rr(28, 72); if (!fits(x, z, 2.3, 0.55)) continue; const n = nearest(x, z); if (n.d < 4 || n.d > 11) continue; const w = hAt(x, z) - Math.abs(hAt(x, z) - 14) * 0.6 - slope(x, z, 5) * 3; if (!best || w > best.w) best = { w, x, z }; } build('chapel', best.x, best.z, Math.atan2(5 - best.x, 22 - best.z)); }
  along(1, 0.02, 0.99, 9, 4.2); along(2, 0, 1, 4, 5); along(3, 0, 1, 4, 5); along(6, 0.05, 0.5, 3, 7, ['cottage', 'timber', 'chalet']); along(0, 0, 1, 7, 26, ['cottage', 'chalet', 'timber']); along(7, 0.2, 1, 3, 8, ['chalet', 'cottage']); along(4, 0.1, 0.6, 2, 12, ['cottage', 'chalet']); along(5, 0.3, 1, 2, 24, ['chalet', 'timber']);
  // two farms with their barns, and huts high on the summer pastures
  let farms = 0; for (let k = 0; k < 1500 && farms < 2; k++) { const x = rr(-100, 90), z = rr(-90, 100); if (hAt(x, z) > 13 || !fits(x, z, 2.4, 0.4) || nearest(x, z).d > 20 || nearest(x, z).d < 5) continue; const ry = Math.atan2(5 - x, 22 - z), bx = x + Math.cos(ry) * 7.2, bz = z - Math.sin(ry) * 7.2; if (!fits(bx, bz, 2.6, 0.45) || field(dPath, bx, bz) < 3.4 || HOMES.some((h) => h.type === 'farm' && Math.hypot(h.x - x, h.z - z) < 60)) continue; build('farm', x, z, ry); build('barn', bx, bz, ry - 0.3); farms++; }
  let huts = 0; for (let k = 0; k < 2500 && huts < 6; k++) { const x = rr(-125, 125), z = rr(-105, 105), y = hAt(x, z); if (y < 17 || y > 34 || !fits(x, z, 1.4, 0.6) || HOMES.some((h) => h.type === 'hut' && Math.hypot(h.x - x, h.z - z) < 34)) continue; build('hut', x, z, Math.atan2(5 - x, 22 - z)); huts++; }
}
