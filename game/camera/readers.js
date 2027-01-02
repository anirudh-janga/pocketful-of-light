// Reads the camera's art: models that were packed corner by corner, and their pictures.
// Where the store lays the camera's art out (art/manifest.json): the land and the train, the faces of the people, and the houses.
// A house is a pack of its own, so that one more house, or a better one, doesn't send the others again.
const SHELF = { solid: 'land', train: 'land', folk: 'faces', selfie: 'faces' };
const OUTSKIRTS = ['cottage', 'barn', 'chapel', 'boathouse', 'wheel'];
export function artOf(file) {
  const [dir, name] = file.split('/');
  if (dir !== 'fine') return `art/lantern-halt-${SHELF[dir]}/${file}`;
  const house = name.split('.')[0];
  return `art/lantern-halt-${OUTSKIRTS.includes(house) ? 'outskirts' : 'houses'}/${house}/${name}`;
}

// many small files travel together in packs: 'pack:from:length'
const PACK = new Map();
export async function part(f, dir) {
  const [name, from, len] = f.split(':'), get = async (u) => { const r = await fetch(artOf(u)); if (!r.ok) throw Error(u); return r.arrayBuffer(); };
  if (!len) return get(dir + f);
  if (!PACK.has(name)) { const q = get(name); PACK.set(name, q); q.catch(() => PACK.delete(name)); }
  return (await PACK.get(name)).slice(+from, +from + +len);
}
export const open_ = (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();

/** What makes models and pictures on this graphics chip. Each model is { o, ni, type }: its corners, how many, and how they are counted. */
export function makeReaders(gl) {
  // the files hold differences from one corner to the next, which makes them small
  function unpack(raw, nv, ni) {
    const b = new Uint8Array(raw), v = new ArrayBuffer(nv * 16), s = new Int16Array(v), c = new Uint8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    for (let k = 0; k < 3; k++) { const o = k * nv * 2; let a = 0; for (let i = 0; i < nv; i++) { a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; s[i * 8 + k] = a; } }
    for (let m = 0; m < 2; m++) for (let k = 0; k < 3; k++) { const o = nv * 6 + (m * 3 + k) * nv; let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 8 + m * 4 + k] = a = (a + b[o + i]) & 255; }
    for (let k = 0; k < 2; k++) { const o = nv * (12 + k); let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 11 + k * 4] = a = (a + b[o + i]) & 255; }
    const o = nv * 14; let a = 0;
    for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
    return [v, x];
  }
  function solidOf(raw, nv, ni, many) {
    const [v, x] = unpack(raw, nv, ni), o = gl.createVertexArray();
    gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0);
    for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.UNSIGNED_BYTE, true, 16, 4 + k * 4); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW);
    let put = null;
    if (many) { put = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, put); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(3, 1); }
    gl.bindVertexArray(null);
    return { o, ni, put, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  function pictureOf(im, unit, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close?.();
    for (const [k, v] of [[gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  // a grown tree: one shape, with the light of its three turns
  function floraOf(raw, nv, ni) {
    const b = new Uint8Array(raw); let at = 0; const s16 = () => { const o = new Int16Array(nv); let a = 0; for (let i = 0; i < nv; i++) o[i] = a = (a + (b[at + i] | b[at + nv + i] << 8)) << 16 >> 16; at += nv * 2; return o; }, u8 = () => { const o = new Uint8Array(nv); let a = 0; for (let i = 0; i < nv; i++) o[i] = a = (a + b[at + i]) & 255; at += nv; return o; };
    const P = [s16(), s16(), s16()], K = u8(), N = [u8(), u8(), u8()].map((a) => new Int8Array(a.buffer)), G = [s16(), s16()], C = []; for (let i = 0; i < 18; i++) C.push(u8());
    const x = new Uint32Array(ni); let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[at + i] | b[at + ni + i] << 8 | b[at + 2 * ni + i] << 16 | b[at + 3 * ni + i] << 24)) | 0;
    const ib = gl.createBuffer(), put = gl.createBuffer(), out = [];
    for (let t = 0; t < 3; t++) {
      const v = new ArrayBuffer(nv * 24), S = new Int16Array(v), B = new Uint8Array(v), I8 = new Int8Array(v), c = Math.cos(t * Math.PI * 2 / 3), s = Math.sin(t * Math.PI * 2 / 3);
      for (let i = 0; i < nv; i++) { const j = i * 12, k = i * 24; S[j] = P[0][i] * c - P[1][i] * s; S[j + 1] = P[0][i] * s + P[1][i] * c; S[j + 2] = P[2][i]; B[k + 6] = K[i]; I8[k + 8] = N[0][i] * c - N[1][i] * s; I8[k + 9] = N[0][i] * s + N[1][i] * c; I8[k + 10] = N[2][i]; S[j + 6] = G[0][i]; S[j + 7] = G[1][i]; for (let q = 0; q < 3; q++) { B[k + 16 + q] = C[t * 6 + q][i]; B[k + 20 + q] = C[t * 6 + 3 + q][i]; } }
      const o = gl.createVertexArray(); gl.bindVertexArray(o); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 24, 6); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.BYTE, false, 24, 8); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.SHORT, false, 24, 12);
      for (const q of [4, 5]) { gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 3, gl.UNSIGNED_BYTE, true, 24, q * 4); }
      gl.bindBuffer(gl.ARRAY_BUFFER, put); gl.enableVertexAttribArray(6); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(6, 1);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (!t) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null); out.push({ o, ni, put, type: gl.UNSIGNED_INT, fine: true });
    }
    return out;
  }
  // a fine house: its corners, what each is made of, and where its picture lies
  function homeOf(raw, at, nv, ni) {
    const b = new Uint8Array(raw, at), v = new ArrayBuffer(nv * 20), s = new Int16Array(v), c = new Int8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const wide = (o, k) => { let a = 0; for (let i = 0; i < nv; i++) s[i * 10 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; }, thin = (o, k) => { let a = 0; for (let i = 0; i < nv; i++) c[i * 20 + k] = a = (a + b[o + i]) << 24 >> 24; };
    for (let k = 0; k < 3; k++) wide(nv * 2 * k, k); thin(nv * 6, 6); for (let k = 0; k < 3; k++) thin(nv * (7 + k), 8 + k); for (let k = 0; k < 4; k++) wide(nv * (10 + 2 * k), 6 + k);
    const o = nv * 18; let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
    const q = gl.createVertexArray(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 20, 0); gl.vertexAttribIPointer(1, 1, gl.UNSIGNED_BYTE, 20, 6); gl.vertexAttribPointer(2, 3, gl.BYTE, false, 20, 8); gl.vertexAttribPointer(3, 2, gl.UNSIGNED_SHORT, true, 20, 12); gl.vertexAttribPointer(4, 2, gl.SHORT, false, 20, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { o: q, ni, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  // a carriage, a wheel or a rod of the train
  function carOf(raw, at, nv, ni) {
    const b = new Uint8Array(raw, at), v = new ArrayBuffer(nv * 16), s = new Int16Array(v), u = new Uint16Array(v), c = new Int8Array(v), x = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    for (let k = 0; k < 3; k++) { const o = k * nv * 2; let a = 0; for (let i = 0; i < nv; i++) s[i * 8 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) << 16 >> 16; }
    for (let k = 0; k < 3; k++) { const o = nv * (6 + k); let a = 0; for (let i = 0; i < nv; i++) c[i * 16 + 8 + k] = a = (a + b[o + i]) << 24 >> 24; }
    for (let k = 0; k < 2; k++) { const o = nv * (9 + k * 2); let a = 0; for (let i = 0; i < nv; i++) u[i * 8 + 6 + k] = a = (a + (b[o + i] | b[o + nv + i] << 8)) & 65535; }
    const o = nv * 13; let a = 0; for (let i = 0; i < ni; i++) x[i] = a = (a + (b[o + i] | b[o + ni + i] << 8 | b[o + 2 * ni + i] << 16 | b[o + 3 * ni + i] << 24)) | 0;
    const q = gl.createVertexArray(); gl.bindVertexArray(q); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, false, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { o: q, ni, type: nv > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  }
  return { solidOf, floraOf, homeOf, carOf, pictureOf };
}
