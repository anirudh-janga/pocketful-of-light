"""What grows or lies in a garden without being planted: stones by the water, and grass left long."""
import math
import bpy
import numpy as np
from mathutils import noise, Vector

import land
import paint

TAU = math.tau


def stone(seed, loc=(0, 0, 0), size=(.3, .22, .17), color='#9a958a', moss=.35):
    """A boulder rounded by ice and rain: broad faces, worn edges, moss where the sun does not dry it."""
    import bmesh
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=6, radius=1)
    me = bpy.data.meshes.new('stone')
    b.to_mesh(me)
    b.free()
    v = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', v)
    v = v.reshape(-1, 3)
    r = np.random.RandomState(seed)
    # worn flat where it once broke
    for _ in range(9):
        n = r.normal(size=3)
        n /= np.linalg.norm(n)
        over = np.maximum(v @ n - r.uniform(.66, .9), 0)
        v -= np.outer(over * .86, n)
    at = Vector(r.uniform(0, 90, 3))
    rough = np.array([noise.fractal(Vector(p) * 1.7 + at, .9, 2.1, 6) for p in v])
    v *= (1 + .085 * rough)[:, None]
    base = paint.linear(color)
    fleck = np.array([noise.noise(Vector(p) * 9 + at) for p in v])
    tone = base * (1 + .20 * rough + .14 * fleck)[:, None]
    grown = np.array([noise.noise(Vector(p) * 2.3 + at * 2) for p in v]) + v[:, 2] * .5 - v[:, 0] * .25
    k = np.clip((grown - (1 - moss * 1.4)) * 5, 0, 1)[:, None] * .85
    tone = tone * (1 - k) + paint.linear('#7f9443') * (1 + .5 * fleck)[:, None] * k
    v = v * np.array(size)
    a = r.rand() * TAU
    c, s = math.cos(a), math.sin(a)
    v = np.stack([v[:, 0] * c - v[:, 1] * s, v[:, 0] * s + v[:, 1] * c, v[:, 2] + size[2] * .42], 1) + np.array(loc)
    tris = np.empty(len(me.polygons) * 3, np.int32)
    me.polygons.foreach_get('vertices', tris)
    bpy.data.meshes.remove(me)
    keep = tris.reshape(-1, 3)
    return land.mesh('stone', v, keep[(v[keep][:, :, 2] > -.03).any(1)], np.clip(tone, 0, 1), land.skin('stone', 0, .85, wet=.15))


GREY = ['#a39d90', '#8f8b82', '#b3ab9b', '#9a9488']


def stone_a():
    return [stone(3, size=(.40, .27, .24), color=GREY[0])]


def stone_b():
    return [stone(8, size=(.25, .21, .15), color=GREY[1]), stone(9, (.27, -.10, 0), (.12, .10, .08), GREY[2], .2)]


def stone_c():
    return [stone(k, p, s, GREY[k % 4], .2) for k, p, s in ((21, (0, 0, 0), (.17, .13, .09)), (22, (.20, .05, 0), (.10, .09, .07)), (23, (-.16, -.08, 0), (.09, .08, .05)))]


def step():
    """A flat stone to step on, sunk into the lawn."""
    return [stone(31, (0, 0, -.045), (.27, .20, .045), GREY[2], .1)]


def tuft(seed, many, wide, tall, colors, seeds=0):
    """Grass nobody has mown: blades from one root that bend outward, with a few stalks in seed."""
    r = np.random.RandomState(seed)
    pts, cols, tris, n = [], [], [], 0
    tint = [paint.linear(c) for c in colors]
    steps = np.linspace(0, 1, 7)
    for i in range(many + seeds):
        way, far = r.rand() * TAU, math.sqrt(r.rand()) * wide
        root = np.array([math.cos(way) * far, math.sin(way) * far, 0])
        lean = way + r.normal(0, .8)
        seedy = i >= many
        h = tall * (r.uniform(1.25, 1.6) if seedy else r.uniform(.5, 1.1)) * (1 - .35 * far / wide)
        out = h * (r.uniform(.05, .22) if seedy else r.uniform(.12, .75))
        d, side = np.array([math.cos(lean), math.sin(lean), 0]), np.array([-math.sin(lean), math.cos(lean), 0])
        half = (.0035 if seedy else .0075) * r.uniform(.8, 1.25)
        c = paint.linear('#c9b478') if seedy else tint[r.randint(len(tint))] * r.uniform(.85, 1.15)
        for t in steps:
            w = half * ((1 - t) ** .6 + .02)
            if seedy and t > .7:
                w = .011 * math.sin((t - .7) / .3 * math.pi) + .002
            p = root + d * out * t ** 1.9 + np.array([0, 0, h * (t - .22 * t ** 3 * (out / h))])
            pts += [p - side * w, p + side * w]
            cols += [c * (.42 + .72 * t ** .7)] * 2
        for j in range(len(steps) - 1):
            a = n + j * 2
            tris += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
        n += len(steps) * 2
    return land.mesh('tuft', np.array(pts), np.array(tris), np.clip(np.array(cols), 0, 1), land.skin('tuft', .4, .5, wet=.25))


GREENS = ['#4f8a33', '#659c3c', '#7cae47', '#93bd58']
MAKE = dict(
    stone_a=stone_a, stone_b=stone_b, stone_c=stone_c, step=step,
    tuft_a=lambda: [tuft(1, 130, .10, .20, GREENS)],
    tuft_b=lambda: [tuft(2, 90, .07, .15, GREENS)],
    tuft_c=lambda: [tuft(3, 200, .15, .30, GREENS, 9)],
    tuft_d=lambda: [tuft(4, 260, .24, .24, GREENS, 14)],
)
