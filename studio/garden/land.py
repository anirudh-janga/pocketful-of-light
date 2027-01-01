"""The garden's ground: a lawn, turned soil, a gravel path and the pebbles of a pond's bed. python land.py OUT [names]
Each is a piece that meets itself on every side, so that a garden of any size can be covered with it."""
import math, os, sys
import bpy
import numpy as np

import stage
import paint

TAU = math.tau
# (wide in the picture, high in the picture), in the village's units
LARGE, SMALL = (12.8, 6.4), (6.4, 3.2)
PPU = 160


def waves(x, y, size, seed, many=7):
    """Slow changes over the ground that come round again at its edges."""
    r = np.random.RandomState(seed)
    out = 0
    for _ in range(many):
        i, j = r.randint(-3, 4), r.randint(-3, 4)
        out = out + np.sin(TAU * (i * x / size[0] + j * y / size[1]) + r.uniform(0, TAU))
    return out / math.sqrt(many / 2)


def place(u, g, z):
    """Right and away, as the eye sees the ground, to where that is."""
    c, s = math.cos(stage.PSI), math.sin(stage.PSI)
    return np.stack([u * c - g * s, u * s + g * c, z], -1)


def mesh(name, v, tris, tone, m):
    me = bpy.data.meshes.new(name)
    v, tris = v.reshape(-1, 3), tris.reshape(-1, 3)
    me.vertices.add(len(v))
    me.vertices.foreach_set('co', v.astype(np.float32).ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set('vertex_index', tris.astype(np.int32).ravel())
    me.polygons.add(len(tris))
    me.polygons.foreach_set('loop_start', np.arange(0, tris.size, 3, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(tris), bool))
    me.attributes.new('tone', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[tone.reshape(-1, 3), np.ones(len(v))].astype(np.float32).ravel())
    me.materials.append(m)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def skin(name, thin=0., rough=.8, grain=0., wet=.2):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b, out = t.nodes['Principled BSDF'], t.nodes['Material Output']
    tone = t.nodes.new('ShaderNodeAttribute')
    tone.attribute_name = 'tone'
    t.links.new(tone.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value, b.inputs['Specular IOR Level'].default_value = rough, wet
    if thin:
        glow, mix = t.nodes.new('ShaderNodeBsdfTranslucent'), t.nodes.new('ShaderNodeMixShader')
        t.links.new(tone.outputs['Color'], glow.inputs[0])
        mix.inputs[0].default_value = thin
        t.links.new(b.outputs[0], mix.inputs[1])
        t.links.new(glow.outputs[0], mix.inputs[2])
        t.links.new(mix.outputs[0], out.inputs[0])
    return m


def round_again(u, g, size, margin):
    """Everything near an edge is there once more beyond the other edge."""
    pick, du, dg = [], [], []
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            a, b = u + i * size[0], g + j * size[1]
            k = np.nonzero((a > -margin) & (a < size[0] + margin) & (b > -margin) & (b < size[1] + margin))[0]
            pick.append(k)
            du.append(a[k])
            dg.append(b[k])
    return np.concatenate(pick), np.concatenate(du), np.concatenate(dg)


def plane(size, color, m, z=0., uneven=0., seed=1):
    n = 260 if uneven else 2
    u, g = np.meshgrid(np.linspace(-1, size[0] + 1, n), np.linspace(-1, size[1] + 1, n))
    h = z + uneven * waves(u, g, size, seed, 14)
    i = np.arange(n * n).reshape(n, n)
    a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()
    tone = np.tile(paint.linear(color), (n * n, 1))
    return mesh('plane', place(u.ravel(), g.ravel(), h.ravel()), np.stack([a, b, c, a, c, d], 1), tone, m)


def blades(size, many, tall, wide, colors, seed=3, lean=.5):
    """Grass, blade by blade: each bends its own way, paler toward its tip, in soft tufts of one tone."""
    r = np.random.RandomState(seed)
    u, g = r.rand(many) * size[0], r.rand(many) * size[1]
    # blades stand in little tufts
    u, g = u + .035 * np.sin(g * 43 + u * 17), g + .035 * np.sin(u * 47 - g * 19)
    mood = waves(u, g, size, seed + 1)
    h = tall * r.uniform(.55, 1.15, many) * (1 + .16 * waves(u, g, size, seed + 2))
    way = r.rand(many) * TAU
    bend = h * lean * r.uniform(.3, 1.5, many)
    tint = np.array([paint.linear(c) for c in colors])
    k = np.clip((mood * .22 + .5 + r.normal(0, .2, many)) * (len(tint) - 1), 0, len(tint) - 1.001)
    i = k.astype(int)
    tone = tint[i] * (1 - (k - i))[:, None] + tint[i + 1] * (k - i)[:, None]
    tone = tone * r.uniform(.86, 1.14, many)[:, None]
    old = r.rand(many) < .018
    tone[old] = paint.linear('#b9a860')
    pick, u, g = round_again(u, g, size, .3)
    h, way, bend, tone = h[pick], way[pick], bend[pick], tone[pick]
    n = len(pick)
    w = wide * r.uniform(.7, 1.2, n) / 2
    dx, dg, sx, sg = np.cos(way), np.sin(way), -np.sin(way), np.cos(way)
    pts, cols = [], []
    for t, half in ((0, .8), (.35, 1), (.7, .72), (1, 0)):
        for side in ((-1, 1) if half else (0,)):
            out = bend * t * t
            pts.append(place(u + dx * out + sx * w * half * side, g + dg * out + sg * w * half * side, h * (t - .18 * t * t)))
            cols.append(tone * (.34 + .80 * t ** .8))
    f = np.array([[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4], [4, 5, 6]])
    tris = (np.arange(n)[:, None, None] * 7 + f)
    return mesh('grass', np.stack(pts, 1), tris, np.stack(cols, 1), skin('grass', .35, .55, wet=.25))


def stones(size, many, small, large, flat, colors, seed=5, sunk=.3, angular=.0, name='stones', wet=.25):
    """Pebbles or clods strewn so that the large lie first and the small fill in between."""
    r = np.random.RandomState(seed)
    q = np.geomspace(large, small, many) * r.uniform(.8, 1.2, many)
    u, g = r.rand(many) * size[0], r.rand(many) * size[1]
    kept = []
    cell = {}
    step = large * 1.6
    for i in range(many):
        a, b = int(u[i] // step), int(g[i] // step)
        near = [k for x in (-1, 0, 1) for y in (-1, 0, 1) for k in cell.get((a + x, b + y), ())]
        if all((u[i] - u[k]) ** 2 + (g[i] - g[k]) ** 2 > ((q[i] + q[k]) * .78) ** 2 for k in near):
            kept.append(i)
            cell.setdefault((a, b), []).append(i)
    kept = np.array(kept)
    tint = np.array([paint.linear(c) for c in colors])
    tone = tint[r.randint(len(tint), size=len(kept))] * r.uniform(.82, 1.16, len(kept))[:, None]
    pick, pu, pg = round_again(u[kept], g[kept], size, .5)
    rad, tone = q[kept][pick], tone[pick]
    shape = r.uniform(.78, 1.2, (len(kept), 2))[pick]
    turn = (r.rand(len(kept)) * TAU)[pick]
    lump = r.uniform(0, TAU, (len(kept), 3))[pick]
    m, s = 6, 12
    th, ph = np.meshgrid(np.linspace(0, math.pi * .62, m), np.arange(s) * TAU / s, indexing='ij')
    th, ph = th.ravel(), ph.ravel()
    # a stone is smooth on top: what makes it uneven fades toward its crown
    far = np.sin(th) ** 2
    bump = 1 + far * (.10 * np.sin(ph * 2 + lump[:, :1]) + .07 * np.sin(ph * 3 + th * 2 + lump[:, 1:2]) + angular * np.sin(ph * 5 + th * 4 + lump[:, 2:]))
    x, y = np.sin(th) * np.cos(ph) * bump * shape[:, :1], np.sin(th) * np.sin(ph) * bump * shape[:, 1:]
    c, d = np.cos(turn)[:, None], np.sin(turn)[:, None]
    z = (np.cos(th) * flat * bump - sunk * flat) * rad[:, None]
    v = place(pu[:, None] + (x * c - y * d) * rad[:, None], pg[:, None] + (x * d + y * c) * rad[:, None], z)
    i = np.arange(m * s).reshape(m, s)
    a, b, e, f = i[:-1], i[1:], np.roll(i[1:], -1, 1), np.roll(i[:-1], -1, 1)
    tris = np.stack([a, b, e, a, e, f], -1).reshape(-1, 3)
    shade = tone[:, None] * (1 - .22 * (th / th.max())[None, :, None])
    return mesh(name, v, np.arange(len(pick))[:, None, None] * (m * s) + tris, shade, skin(name, 0, .75, wet=wet))


def lawn(size):
    plane(size, '#2c4a1e', skin('earth'))
    blades(size, 250000, .085, .0135, ['#3f7a2c', '#568f36', '#6fa63f', '#8dbb4e'])


def soil(size):
    plane(size, '#4f3a2b', skin('earth'), 0, .0015)
    stones(size, 40000, .006, .042, .8, ['#665040', '#55402f', '#745c49', '#48362a', '#806650'], 5, .25, .12, 'clods', .1)
    stones(size, 120, .012, .03, .6, ['#a69a88', '#8d8271', '#b7a98f'], 8, .1, 0, 'bits')


def path(size):
    plane(size, '#a08a68', skin('sand'), 0, .001)
    stones(size, 60000, .007, .034, .55, ['#d9c39a', '#c8ae80', '#b99c72', '#e4d4b2', '#a88f6c', '#cfc0a6'], 7, .25, .05, 'gravel')


def bed(size):
    plane(size, '#a8966a', skin('sand'), 0, .004)
    stones(size, 22000, .012, .13, .5, ['#8d9a8e', '#a7a692', '#75857f', '#b9ae92', '#6a746c', '#9a8c74', '#c9c2ac'], 9, .2, .02, 'pebbles', .5)


LANDS = dict(lawn=(lawn, LARGE), soil=(soil, SMALL), path=(path, SMALL), bed=(bed, SMALL))

if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else LANDS:
        make, (w, h) = LANDS[name]
        cam = stage.begin(int(os.environ.get('SAMPLES', 40)))
        bpy.context.scene.render.film_transparent = False
        make((w, h / stage.SP))
        stage.light('day')
        stage.aim(cam, 0, 0, w, h, PPU)
        paint.shoot(f'{out}/{name}.png')
        print('DONE', name, flush=True)
