import { BLADE_F, FINE_F, FINE_V, FLORA_F, FLORA_V, FULL_V, GRASS_V, INK_F, SKY_F, SOIL_F, SOIL_V, SOLID_F, SOLID_V, TRAIN_F, TRAIN_V, TREE_F, TREE_V } from '../camera/shaders.js';
import { artOf, makeReaders } from '../camera/readers.js';
import { hang, program, sheet, UNIT } from './chip.ts';
import type { Program, Sheet } from './chip.ts';
import { makeGround } from './ground.ts';
import { air, basis, lens, LIGHTS, NORTH, PAINTED_SUN, stands, village } from './look.ts';
import type { Box, Eye, Light } from './look.ts';
import type { Item, Look } from './list.ts';
import { makePerson } from './person.ts';
import type { MOODS } from './person.ts';
import { list, makePieces } from './pieces.ts';
import type { Kind, Thing } from './pieces.ts';
import { makeWood } from './wood.ts';
// Draws one thing on its patch of meadow, with the camera's own shaders, so that it looks here as it does in the game.
const COPY_F = `#version 300 es
precision highp float;in vec2 q;uniform sampler2D shot;out vec4 o;void main(){o=vec4(textureLod(shot,q*.5+.5,0.).rgb*(1.-.07*dot(q,q)),1);}`;
/** Rows of grass around the eye: how many, how far apart, and where the thinner ones begin. */
const ROWS = [[200, .08, 0], [190, .25, 8]] as const;

interface Canvas4 { w: number; h: number; many: WebGLFramebuffer; color: WebGLRenderbuffer; depth: WebGLRenderbuffer; shot: Sheet; deep: Sheet }

export interface Shown { box: Box; triangles: number; bytes: number }

export async function makeStage(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })!;
  if (!gl) throw new Error('This browser cannot draw in 3D.');
  const P: Record<Kind | 'sky' | 'ink' | 'soil' | 'grass' | 'copy', Program> = {
    solid: program(gl, SOLID_V, SOLID_F), fine: program(gl, FINE_V, FINE_F), train: program(gl, TRAIN_V, TRAIN_F), tree: program(gl, TREE_V, TREE_F),
    flora: program(gl, FLORA_V, FLORA_F), sky: program(gl, FULL_V, SKY_F), ink: program(gl, FULL_V, INK_F), soil: program(gl, SOIL_V, SOIL_F),
    grass: program(gl, GRASS_V, BLADE_F), copy: program(gl, FULL_V, COPY_F),
  };
  const flat = (corners: number[]): WebGLVertexArrayObject => {
    const o = gl.createVertexArray();
    gl.bindVertexArray(o);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    return o;
  };
  const all = flat([-1, -1, 3, -1, -1, 3]), square = flat([0, 0, 1, 0, 0, 1, 1, 1]), blade = flat([-1, 0, 1, 0, -1, .55, 1, .55, 0, 1]);
  const read = makeReaders(gl), ground = makeGround(gl), pieces = makePieces(gl);
  let changed = true;
  const person = makePerson(gl, () => { changed = true; });

  // ---- what everything here needs: the far country, drawn leaves, and the drawn surfaces of wood, stone and cloth
  const plain = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
  const fetched = async (file: string): Promise<ImageBitmap> => {
    const r = await fetch(artOf(file));
    if (!r.ok) throw new Error(`${file} did not come`);
    return createImageBitmap(await r.blob(), plain);
  };
  const [hills, hillsB, leaves, skin] = await Promise.all(['solid/hills.webp', 'solid/hillsB.webp', 'solid/leaves.webp', 'fine/skin.jpg'].map(fetched));
  const always = ([[UNIT.hills, hills], [UNIT.hillsB, hillsB], [UNIT.leaves, leaves]] as const).map(([unit, im]) => (
    [unit, read.pictureOf(im, unit, true)] as const));
  const wood = await makeWood(gl, (await list('solid')).flora);
  const surfaces = gl.createTexture();
  {
    const n = skin.width, layers = skin.height / n, c = new OffscreenCanvas(n, n).getContext('2d', { willReadFrequently: true })!;
    hang(gl, UNIT.real, surfaces, gl.TEXTURE_2D_ARRAY);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(n)) + 1, gl.RGBA8, n, n, layers);
    for (let k = 0; k < layers; k++) {
      c.drawImage(skin, 0, -k * n);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, n, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.getImageData(0, 0, n, n));
    }
    skin.close();
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const finer = gl.getExtension('EXT_texture_filter_anisotropic');
    if (finer) gl.texParameterf(gl.TEXTURE_2D_ARRAY, finer.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }

  // ---- the sheet it is drawn on, smoothed at its edges
  let on: Canvas4 | null = null;
  function paper(w: number, h: number): Canvas4 {
    if (on?.w === w && on.h === h) return on;
    if (on) {
      for (const f of [on.many, on.shot.frame, on.deep.frame]) gl.deleteFramebuffer(f);
      for (const r of [on.color, on.depth]) gl.deleteRenderbuffer(r);
      for (const s of [on.shot, on.deep]) gl.deleteTexture(s.picture);
    }
    const shot = sheet(gl, UNIT.shot, w, h, gl.RGBA8), deep = sheet(gl, UNIT.deepness, w, h, gl.DEPTH_COMPONENT24, 1, false);
    const many = gl.createFramebuffer(), color = gl.createRenderbuffer(), depth = gl.createRenderbuffer();
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    gl.bindFramebuffer(gl.FRAMEBUFFER, many);
    for (const [b, kind, where] of [[color, gl.RGBA8, gl.COLOR_ATTACHMENT0], [depth, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, b);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, kind, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, where, gl.RENDERBUFFER, b);
    }
    return on = { w, h, many, color, depth, shot, deep };
  }
  const copied = (from: WebGLFramebuffer, to: WebGLFramebuffer, { w, h }: Canvas4, what: number): void => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, what, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, from);
  };

  // ---- what stands here now
  let thing: Thing | null = null, who = false, look: Look | undefined;
  const state = { light: LIGHTS[0], mood: 'Calm' as (typeof MOODS)[number], rolled: 0, time: 0 };
  const isTree = (k: Kind): boolean => k === 'tree' || k === 'flora';
  const here = new Float32Array([0, 0, 0, 1]);

  function drawPieces(set: (p: Program) => void, which: (k: Kind) => boolean, glass = false): void {
    for (const q of thing?.pieces ?? []) {
      if (!which(q.kind) || !!q.glass !== glass) continue;
      const p = P[q.kind];
      set(p);
      q.skins.forEach((t, k) => hang(gl, UNIT.skinD + k, t));
      const s = { ...q, ...q.go?.(state.rolled) };
      gl.uniform3f(p.at('org'), ...s.at);
      gl.uniform1f(p.at('glass'), glass ? 1 : 0);
      if (q.kind === 'train') gl.uniform4f(p.at('spin'), Math.cos(s.roll), Math.sin(s.roll), q.turn, q.mirror);
      else gl.uniform2f(p.at('spin'), 1, 0);
      gl.uniform2f(p.at('yaw'), 1, 0);
      gl.uniform2f(p.at('roll'), q.kind === 'fine' ? Math.cos(s.roll) : 1, q.kind === 'fine' ? Math.sin(s.roll) : 0);
      gl.uniform3f(p.at('face_'), 1, 0, 1);
      gl.uniform1f(p.at('roam'), 1);
      gl.uniform3f(p.at('dS'), 1, 0, 0); // every door is shut
      gl.uniform1f(p.at('pale'), q.pale ? 1 : 0);
      gl.uniform1f(p.at('bark'), q.pale ? 0 : 1);
      gl.uniform4f(p.at('show'), -9, 99, 0, 0);
      gl.bindVertexArray(q.model.o);
      if (q.model.put) {
        gl.bindBuffer(gl.ARRAY_BUFFER, q.model.put);
        gl.bufferData(gl.ARRAY_BUFFER, here, gl.STATIC_DRAW);
        gl.drawElementsInstanced(gl.TRIANGLES, q.model.ni, q.model.type, 0, 1);
      } else gl.drawElements(gl.TRIANGLES, q.model.ni, q.model.type, 0);
    }
  }

  /** From far away you look through the wood from outside, so what stands on your side of the thing is left out. */
  function open(places: Float32Array, [x, y]: readonly number[], far: number): Float32Array {
    if (far < 24) return places;
    return places.filter((_, k) => places[k - k % 4] * x + places[k - k % 4 + 1] * y < 0);
  }
  function drawWood(set: (p: Program) => void, e: Eye): void {
    const from = village(stands(e));
    const p = P.flora;
    set(p);
    gl.uniform4f(p.at('show'), -9, 999, 0, 0);
    for (const { model, kind, places } of wood) {
      gl.uniform1f(p.at('pale'), kind === 'birch' ? 1 : 0);
      gl.bindVertexArray(model.o);
      gl.bindBuffer(gl.ARRAY_BUFFER, model.put!);
      const seen = open(places, from, e.far);
      gl.bufferData(gl.ARRAY_BUFFER, seen, gl.DYNAMIC_DRAW);
      gl.drawElementsInstanced(gl.TRIANGLES, model.ni, model.type, 0, seen.length / 4);
    }
  }

  function draw(e: Eye): void {
    const s = paper(canvas.width, canvas.height), b = basis(e), eye = stands(e), ly = lens(), { light } = state, { haze, top, sunny } = air(light);
    const set = (p: Program): void => {
      gl.useProgram(p.g);
      gl.uniform3f(p.at('eye'), ...eye);
      gl.uniformMatrix3fv(p.at('turn'), false, b.nine);
      gl.uniform4f(p.at('lens'), ly * s.h / s.w, ly, 0, 0);
      gl.uniform2f(p.at('north'), ...NORTH);
      gl.uniform1f(p.at('dusk'), light.dusk);
      gl.uniform1f(p.at('time'), state.time % 3600);
      for (const [k, v] of [['day', light.day], ['haze', haze], ['top', top], ['sunny', sunny]] as const) gl.uniform3f(p.at(k), ...v);
    };
    for (const [unit, t] of always) hang(gl, unit, t);
    hang(gl, UNIT.real, surfaces, gl.TEXTURE_2D_ARRAY);
    hang(gl, UNIT.shot, s.shot.picture);
    hang(gl, UNIT.deepness, s.deep.picture);
    ground.hang();

    gl.bindFramebuffer(gl.FRAMEBUFFER, s.many);
    gl.viewport(0, 0, s.w, s.h);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    drawPieces(set, (k) => !isTree(k));
    ink(s, ly, light);
    drawPieces(set, isTree);
    drawWood(set, e);

    set(P.grass);
    const [x, y] = village(eye);
    gl.uniform2f(P.grass.at('mid'), x, y);
    gl.bindVertexArray(blade);
    for (const [row, apart, ring] of ROWS) {
      gl.uniform1i(P.grass.at('row'), row);
      gl.uniform1f(P.grass.at('S'), apart);
      gl.uniform1f(P.grass.at('ring'), ring);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, row * row);
    }
    set(P.soil);
    gl.uniform2f(P.soil.at('px'), 1 / s.w, 1 / s.h);
    gl.uniform4f(P.soil.at('has'), ...ground.has);
    gl.bindVertexArray(square);
    for (let j = -4; j < 4; j++) {
      for (let i = -4; i < 4; i++) {
        gl.uniform3f(P.soil.at('tile'), i * 13, j * 13, 13);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    if (who) person.draw(set, e, look?.pose ?? 'idle', state.mood, false);
    set(P.sky);
    gl.bindVertexArray(all);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // glass and soft edges leave the distances alone, which the fourth channel keeps
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.colorMask(true, true, true, false);
    drawPieces(set, () => true, true);
    if (who) {
      person.shadow(set, [PAINTED_SUN[0], PAINTED_SUN[1]]);
      person.draw(set, e, look?.pose ?? 'idle', state.mood, true);
    }
    gl.depthMask(true);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    copied(s.many, s.shot.frame, s, gl.COLOR_BUFFER_BIT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(P.copy.g);
    hang(gl, UNIT.shot, s.shot.picture);
    gl.bindVertexArray(all);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
  /** The dark line round what is built; grass and leaves come later and lie over it. */
  function ink(s: Canvas4, ly: number, light: Light): void {
    copied(s.many, s.deep.frame, s, gl.DEPTH_BUFFER_BIT);
    const p = P.ink;
    gl.useProgram(p.g);
    hang(gl, UNIT.deepness, s.deep.picture);
    gl.uniform2f(p.at('px'), 1 / s.w, 1 / s.h);
    gl.uniform1f(p.at('fat'), Math.max(1, Math.min(s.w, s.h) / 620));
    gl.uniform1f(p.at('angle'), 2 / (ly * s.h));
    gl.uniform1f(p.at('dusk'), light.dusk);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.colorMask(true, true, true, false);
    gl.bindVertexArray(all);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
  }

  let asked = 0;
  return {
    state,
    /** True once since something arrived that changes the picture. */
    changed: (): boolean => { const was = changed; changed = false; return was; },
    /** Brings an entry here in the place of the last one. Null when another was asked for meanwhile. */
    async show(item: Item, now: Look | undefined, e: Eye): Promise<Shown | null> {
      const turn = ++asked;
      const isPerson = item.made.as === 'person';
      let next: Thing | null = null, box: Box;
      if (item.made.as === 'person') {
        box = await person.meet(item.made.id, e, now);
        if (turn !== asked) return null;
      } else {
        next = await pieces(item, now);
        if (turn !== asked) { next.drop(); return null; }
        box = next.box;
        person.leave();
      }
      thing?.drop();
      thing = next;
      who = isPerson;
      look = now;
      const wide = Math.max(...[0, 1].map((k) => Math.max(Math.abs(box.low[k]), Math.abs(box.high[k])))) + box.high[2] * 1.9;
      ground.lay(thing?.pieces.filter((p) => !p.glass) ?? [], all, wide * 2 + 1, { bed: thing?.track ? 1.25 : 0, tall: Math.max(.35, Math.min(1, box.high[2] / 2.2)) });
      changed = true;
      return { box, triangles: next?.triangles ?? 2, bytes: next?.bytes ?? person.bytes };
    },
    draw,
    /** True when nothing more has to come for this view. */
    whole: (e: Eye): boolean => !who || person.ready(e, look?.pose ?? 'idle'),
    /** How far away the thing is that the last picture shows at a spot (-1 to 1), or the nearest thing `round` about it. Null where there is only sky. */
    deep(x: number, y: number, round = 0): number | null {
      if (!on) return null;
      const { w, h } = on, n = Math.max(1, Math.round(round * h)), dots = new Uint8Array(4 * n * n);
      const at = (v: number, most: number): number => Math.round(Math.min(most - n, Math.max(0, (v * .5 + .5) * most - n / 2)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, on.shot.frame);
      gl.readPixels(at(x, w), at(y, h), n, n, gl.RGBA, gl.UNSIGNED_BYTE, dots);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      const nearest = dots.reduce((a, v, k) => (k % 4 === 3 && v < a ? v : a), 255);
      return nearest > 250 ? null : .4 * 2 ** (nearest / 255 * 8);
    },
  };
}
export type Stage = Awaited<ReturnType<typeof makeStage>>;
