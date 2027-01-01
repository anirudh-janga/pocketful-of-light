"""The animals of the garden, each seen from all around. python life.py OUT [names]
One picture holds them all: a row for each coat and pose, and a column for each way they face, counted from east against the clock."""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

import stage

PPU = 200
MAKE = {}


def animal(ways, cell):
    """`cell` is how wide and high a picture is, and how far above its foot edge the animal stands, in units."""
    def keep(f):
        MAKE[f.__name__] = (f, ways, cell)
        return f
    return keep


def linear(h):
    v = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(v > .04045, ((v + .055) / 1.055) ** 2.4, v / 12.92)


def coat(name, rough=.75, bump=.25, grain=90., streak=.16):
    """Painted fur or feathers: the colors laid on by hand, a little lighter and darker along fine strokes."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    n, l = t.nodes, t.links
    b = n['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    c = n.new('ShaderNodeVertexColor')
    c.layer_name = 'Col'
    at = n.new('ShaderNodeTexCoord')
    long = n.new('ShaderNodeMapping')
    long.inputs['Scale'].default_value = (.32, 1, 1)
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = grain
    noise.inputs['Detail'].default_value = 3
    l.new(at.outputs['Object'], long.inputs[0])
    l.new(long.outputs[0], noise.inputs['Vector'])
    span = n.new('ShaderNodeMapRange')
    span.inputs['From Min'].default_value, span.inputs['From Max'].default_value = .3, .7
    span.inputs['To Min'].default_value, span.inputs['To Max'].default_value = 1 - streak, 1 + streak
    l.new(noise.outputs[0], span.inputs[0])
    mix = n.new('ShaderNodeVectorMath')
    mix.operation = 'SCALE'
    l.new(c.outputs[0], mix.inputs[0])
    l.new(span.outputs[0], mix.inputs['Scale'])
    l.new(mix.outputs[0], b.inputs['Base Color'])
    l.new(mix.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = .10
    hill = n.new('ShaderNodeBump')
    hill.inputs['Strength'].default_value, hill.inputs['Distance'].default_value = bump, .004
    l.new(noise.outputs[0], hill.inputs['Height'])
    l.new(hill.outputs[0], b.inputs['Normal'])
    return m


def obj(mesh, name):
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def colored(mesh, c):
    a = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([c, np.ones((len(c), 1))], 1).astype(np.float32).ravel())


def ball(at, r, turn=(0, 0, 0), seg=40):
    """An egg: its middle, its three half-lengths, and how it is turned."""
    return dict(at=np.array(at, float), r=np.array(r if hasattr(r, '__len__') else (r,) * 3, float), turn=np.array(Euler(turn).to_matrix()), seg=seg)


def soft(parts, paint, fine=.0045, blur=7, name='soft', mat=None):
    """Melts eggs into one body, and paints it: `paint` gets every point of it and gives back colors."""
    V, F = [], []
    for p in parts:
        n = p['seg']
        a, b = np.meshgrid(np.linspace(0, 2 * math.pi, n, endpoint=False), np.linspace(0, math.pi, n // 2 + 1))
        q = np.stack([np.cos(a) * np.sin(b), np.sin(a) * np.sin(b), np.cos(b)], -1).reshape(-1, 3) * p['r'] @ p['turn'].T + p['at']
        o = len(V) and sum(map(len, V))
        V.append(q)
        F += [(o + j * n + i, o + (j + 1) * n + i, o + (j + 1) * n + (i + 1) % n, o + j * n + (i + 1) % n) for j in range(n // 2) for i in range(n)]
    m = bpy.data.meshes.new(name)
    m.from_pydata(np.concatenate(V).tolist(), [], F)
    o = obj(m, name)
    melt = o.modifiers.new('melt', 'REMESH')
    melt.mode, melt.voxel_size, melt.use_smooth_shade = 'VOXEL', fine, True
    even = o.modifiers.new('even', 'SMOOTH')
    even.factor, even.iterations = .5, blur
    made = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    p = np.empty(len(made.vertices) * 3, np.float32)
    made.vertices.foreach_get('co', p)
    colored(made, paint(p.reshape(-1, 3)))
    made.polygons.foreach_set('use_smooth', [True] * len(made.polygons))
    made.materials.clear()
    made.materials.append(mat or coat('coat'))
    return obj(made, name)


def bead(at, r, color, shine=.15):
    """An eye, or anything else small, round and shiny."""
    return soft([ball(at, r, seg=24)], lambda p: np.tile(linear(color), (len(p), 1)), .0012 if np.min(r) < .01 else .003, 2, 'bead', coat(f'shine{shine}', shine, 0, 20, 0))


def sheet(points, faces, colors, name='sheet', mat=None):
    """Something thin, like a wing or a fin."""
    m = bpy.data.meshes.new(name)
    m.from_pydata([tuple(p) for p in points], [], faces)
    colored(m, np.asarray(colors, float))
    m.materials.append(mat or coat('thin', .6, .1, 60, .12))
    m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return obj(m, name)


def blend(p, base, *spots):
    """A color all over, with others laid over it. A spot is a color and how strong it is at every point, from 0 to 1."""
    c = np.tile(linear(base), (len(p), 1))
    for color, k in spots:
        k = np.clip(k, 0, 1)[:, None]
        c = c * (1 - k) + linear(color) * k
    return c


step = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)


def speckle(p, size, seed=0):
    """Soft spots all over, from 0 to 1."""
    R = np.random.RandomState(seed)
    w = R.normal(size=(9, 3)) / size
    return .5 + .5 * np.tanh(2.2 * np.sin(p @ w.T + R.uniform(0, 6.3, 9)).sum(1) / 3)


# ---- ducks. They look along x, and the water is at z = 0.
def duck(look, dip=False):
    small = look == 'duckling'
    k = .58 if small else 1.
    body = [ball((0, 0, .045), (.150, .088, .070)), ball((.075, 0, .050), (.085, .078, .066)), ball((-.11, 0, .070), (.075, .052, .036), (0, .42, 0)),
            ball((-.175, 0, .104), (.045, .030, .012), (0, .55, 0))]
    neck = [ball((.118, 0, .100), (.040, .036, .060), (0, .15, 0)), ball((.128, 0, .150), (.034, .032, .050))]
    hx, hz = .142, .202
    head = [ball((hx, 0, hz), (.052, .043, .043)), ball((hx + .016, 0, hz - .010), (.045, .037, .032))]
    if small:
        body = [ball((0, 0, .050), (.125, .095, .078)), ball((-.10, 0, .078), (.045, .035, .020), (0, .6, 0))]
        neck = [ball((.085, 0, .105), (.055, .052, .060))]
        hx, hz = .105, .175
        head = [ball((hx, 0, hz), (.075, .068, .066))]

    def paint(p):
        x, y, z = p.T
        up = step(z, .05, .115)
        on_head = step(z, .15, .165) * step(x, .03, .07) if not small else step(z, .12, .15) * step(x, 0, .04)
        if look == 'drake':
            ring = step(z, .128, .134) * (1 - step(z, .146, .152)) * step(x, .06, .09)
            return blend(p, '#d9d4c8', ('#a39a8c', up * .9), ('#8a7f70', speckle(p, .010) * up * .5), ('#6d3a24', step(x, .075, .11) * (1 - step(z, .125, .135))),
                         ('#2a2b28', step(-x, .115, .135)), ('#f4efe2', step(-x, .165, .18)), ('#1f6b48', step(z, .148, .153) * step(x, .05, .08)), ('#2f8f6a', on_head * step(z, .2, .24) * .6), ('#faf5e8', ring))
        if look == 'hen':
            return blend(p, '#b98f5e', ('#7a5636', speckle(p, .012) * .75), ('#d9b98a', (1 - step(z, .01, .05)) * .8), ('#c9a06c', on_head * .7),
                         ('#5f4530', on_head * (np.exp(-((z - hz - .006) / .007) ** 2) * .8 + step(z, hz + .025, hz + .035) * .8)))
        if look == 'white':
            return blend(p, '#fbf6ea', ('#e6dcc6', (1 - step(z, 0, .05)) * .6), ('#efe7d5', speckle(p, .02) * .5))
        return blend(p, '#f6d35c', ('#8a6a38', up * step(.06 - x, 0, .04) * .75), ('#ffe58a', (1 - step(z, .02, .07)) * .7), ('#8a6a38', on_head * step(z, hz + .025, hz + .05) * .8))

    made = [soft(body + neck + head, paint, .0042, 9)]
    bill = '#e8a33a' if look in ('drake', 'white') else '#d98a3c' if look == 'hen' else '#e0913a'
    s = .85 if small else 1
    made.append(soft([ball((hx + .066 * (1.2 if small else 1), 0, hz - .014), (.034 * s, .022 * s, .0075 * s), (0, .12, 0)), ball((hx + .048 * (1.3 if small else 1), 0, hz - .008), (.018 * s, .020 * s, .014 * s))],
                     lambda p: blend(p, bill, ('#8a5a20', step(p[:, 0], hx + .09, hx + .105) * .5)), .002, 4, 'bill', coat('bill', .35, .05, 40, .05)))
    for side in (-1, 1):
        r = .0115 if small else .0085
        e = (hx + (.040 if small else .024), side * (.053 if small else .0365), hz + .010)
        made += [bead(e, (r, r * .7, r), '#17120f'), bead((e[0] + .003, e[1] + side * r * .55, e[2] + r * .45), r * .34, '#ffffff', .6)]
        if not small:
            # the folded wing: three rows of feathers, each over the next
            cols = dict(drake=('#a79f91', '#8b8172', '#5d554b'), hen=('#a87f50', '#8a6440', '#6a4a30'), white=('#fffaf0', '#f2eada', '#e6dcc8'))[look]
            for row, (x, z, long, c) in enumerate([(-.105, .083, .078, cols[2]), (-.055, .078, .085, cols[1]), (.000, .074, .080, cols[0])]):
                made.append(soft([ball((x, side * (.066 + row * .008), z), (long, .017, .034), (side * -.25, .13, side * .13))],
                                 lambda p, c=c: blend(p, c, ('#2f5aa8' if look != 'white' else c, (row == 0) * np.exp(-((p[:, 0] + .09) / .016) ** 2) * .9), ('#3a2c20', speckle(p, .008, 3) * .25)), .003, 4, 'wing'))
            if look == 'drake' and side == 1:
                made.append(soft([ball((-.165 - .012 * math.cos(t), 0, .125 + .014 * math.sin(t)), .0055) for t in np.linspace(-1, 2.6, 9)], lambda p: blend(p, '#20211f'), .002, 2, 'curl'))
    m = Matrix.Scale(k * 1.12, 4)
    if dip:  # head under, tail up
        m = Matrix.Translation((.05, 0, -.03)) @ Matrix.Rotation(1.25, 4, 'Y') @ Matrix.Translation((-.03, 0, -.02)) @ m
    for o in made:
        o.matrix_world = m
    return made


@animal(16, (.56, .50, .17))
def ducks():
    return [lambda l=l, d=d: duck(l, d) for l in ('drake', 'hen', 'white', 'duckling') for d in (False, True)]


# ---- rabbits
def rabbit(c, pose):
    brown = c == 'brown'
    main, dark, pale = ('#a97c50', '#7d5836', '#ecd9bb') if brown else ('#f1e9dc', '#cdbfae', '#fffaf1')
    if pose == 'sit':
        body = [ball((-.05, 0, .085), (.090, .070, .083)), ball((.035, 0, .085), (.062, .054, .064)), ball((-.065, .048, .055), (.058, .030, .050)), ball((-.065, -.048, .055), (.058, .030, .050))]
        feet = [ball((.055, s * .030, .018), (.038, .017, .016)) for s in (-1, 1)] + [ball((-.03, s * .060, .014), (.062, .020, .015)) for s in (-1, 1)]
        head, ear = Vector((.092, 0, .165)), .1
    elif pose == 'stretch':
        body = [ball((-.055, 0, .115), (.095, .062, .066), (0, -.1, 0)), ball((.050, 0, .125), (.080, .052, .056), (0, -.25, 0))]
        feet = [ball((.155, s * .025, .075), (.062, .015, .015), (0, .5, 0)) for s in (-1, 1)] + [ball((-.165, s * .035, .070), (.075, .018, .018), (0, -.5, 0)) for s in (-1, 1)]
        head, ear = Vector((.145, 0, .185)), -.75
    else:
        body = [ball((-.040, 0, .100), (.085, .066, .075), (0, .3, 0)), ball((.030, 0, .090), (.062, .052, .056))]
        feet = [ball((.060, s * .026, .025), (.030, .015, .030)) for s in (-1, 1)] + [ball((.015, s * .060, .022), (.060, .019, .017), (0, .15, 0)) for s in (-1, 1)]
        head, ear = Vector((.100, 0, .150)), -.35
    ears = []
    for s in (-1, 1):
        way = Vector((math.sin(ear) * 1. - .12, s * .22, math.cos(ear))).normalized()
        turn = way.to_track_quat('Z', 'X').to_euler()
        ears.append((head + Vector((-.028, s * .022, .035)) + way * .058, turn, s))
    parts = body + feet + [ball(head, (.056, .048, .049)), ball(head + Vector((.033, 0, -.012)), (.032, .031, .026))]
    parts += [ball(e, (.013, .021, .066), t) for e, t, _ in ears] + [ball((-.140 if pose != 'stretch' else -.150, 0, .085 if pose == 'sit' else .14), .030)]
    tail = np.array(parts[-1]['at'])

    def paint(p):
        x, y, z = p.T
        k = blend(p, main, (dark, step(z, .11, .17) * .35 * (x < .06)), (pale, (1 - step(z, .03, .07)) * .8), (pale, np.exp(-(((p - np.array(head + Vector((.055, 0, -.022)))) / .026) ** 2).sum(1)) * .9),
                  (pale, np.exp(-(((p - tail) / .032) ** 2).sum(1)) * 1.6), (dark, speckle(p, .009) * .22))
        for e, t, s in ears:
            q = (p - np.array(e)) @ np.array(t.to_matrix())
            inner = np.exp(-((q[:, 1] / .012) ** 2 + (q[:, 2] / .05) ** 2)) * (np.abs(q[:, 0]) < .03) * step(x, e[0] - .002, e[0] + .004)
            k = k * (1 - inner[:, None] * .75) + linear('#eaa69a') * inner[:, None] * .75
        return k
    made = [soft(parts, paint, .0040, 5)]
    for s in (-1, 1):
        e = head + Vector((.030, s * .0415, .010))
        made += [bead(e, (.0105, .0075, .0115), '#1a1210'), bead(e + Vector((.004, s * .0055, .005)), .0036, '#ffffff', .6)]
    made.append(bead(head + Vector((.066, 0, -.004)), (.006, .009, .006), '#c9776e', .4))
    m = Matrix.Scale(1.1, 4)
    for o in made:
        o.matrix_world = m
    return made


@animal(16, (.50, .50, .13))
def rabbits():
    return [lambda c=c, p=p: rabbit(c, p) for c in ('brown', 'white') for p in ('sit', 'tuck', 'stretch')]


# ---- goldfish, seen through the water
def fish(c, bend):
    main, spot = dict(gold=('#f08a2c', '#f9b54a'), koi=('#fbf1e2', '#e2552c'), dark=('#3e4a58', '#7d8a94'))[c]
    line = lambda x: bend * .035 * math.sin(-x * 16)
    n = 9
    parts = [ball((x, line(x) * (x < .03), 0), (.030, .030 * math.sin((i + 1.2) / (n + 1.6) * math.pi) ** .7, .034 * math.sin((i + 1.2) / (n + 1.6) * math.pi) ** .7)) for i, x in enumerate(np.linspace(-.085, .085, n))]
    made = [soft(parts, lambda p: blend(p, main, (spot, step(speckle(p, .035, 5), .55, .7) * (1 if c == 'koi' else .5)), ('#fff3da', (1 - step(p[:, 2], -.02, 0)) * .5)), .003, 5, 'fish', coat('scales', .3, .1, 120, .10))]
    thin = blend(np.zeros((1, 3)), main if c != 'koi' else '#fbe3d0')[0]
    tail = [(-.100, line(-.1), 0)] + [(-.100 - .085 * math.cos(a), line(-.15) * 1.6 + .072 * math.sin(a), .018 * math.sin(a * 2)) for a in np.linspace(-.85, .85, 9)]
    tail[5] = (-.145, line(-.14) * 1.5, 0)
    made.append(sheet(tail, [(0, i, i + 1) for i in range(1, 9)], [thin] * 10))
    for s in (-1, 1):
        fin = [(.045, s * .024, -.008), (.015, s * .024, -.008), (-.014, s * .070, -.016), (.014, s * .078, -.014)]
        made.append(sheet(fin, [(0, 1, 2, 3)], [thin] * 4))
        made.append(bead((.085, s * .020, .010), .0065, '#15120f'))
    made.append(sheet([(.030, 0, .030), (-.050, 0, .024), (-.060, 0, .052), (-.005, 0, .060)], [(0, 1, 2, 3)], [thin] * 4))
    return made


@animal(16, (.44, .36, .16))
def fishes():
    return [lambda c=c, b=b: fish(c, b) for c in ('gold', 'koi', 'dark') for b in (-1, 0, 1)]


# ---- butterflies and bees
def butterfly(c, lift):
    main, rim, dot = dict(orange=('#f0892b', '#2a1a14', '#fff6e0'), blue=('#5b9be6', '#22315c', '#eef6ff'), cream=('#fff6dc', '#6b5a48', '#f2b13c'), rose=('#e66a8a', '#4a1e34', '#ffe3ea'))[c]
    made = [soft([ball((x, 0, 0), (.012, .0055, .0055)) for x in np.linspace(-.030, .026, 7)], lambda p: blend(p, '#3a2a22'), .0016, 2, 'body')]
    for s in (-1, 1):
        for front in (True, False):
            size, ahead, turn = (.078, .012, .62) if front else (.062, -.010, -.62)
            n, P, C = 22, [(ahead, 0, 0)], [linear(main) * .8]
            for ring in (.35, .7, .88, 1):
                for a in np.linspace(-.72, .72, n):
                    r = size * ring * (1 + .10 * math.cos(a * 2.2)) * (1 + (.035 * math.sin(a * 17) if ring == 1 else 0))
                    P.append((ahead + r * math.sin(a + turn), r * math.cos(a + turn), .004 * math.sin(a * 9) * ring))
                    edge = ring > .8 and front or ring == 1
                    C.append(linear(dot if ring == .88 and int((a + .8) * 8) % 3 == 0 else rim if edge else main) * (.9 + .2 * math.cos(a * 20) ** 2))
            F = [(0, i, i + 1) for i in range(1, n)] + [(1 + r * n + i, 1 + (r + 1) * n + i, 2 + (r + 1) * n + i, 2 + r * n + i) for r in range(3) for i in range(n - 1)]
            o = sheet(P, F, C, 'wing')
            o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift + (.06 if front else 0), 4, 'X')
            made.append(o)
    return made


@animal(8, (.30, .30, .13))
def butterflies():
    return [lambda c=c, a=a: butterfly(c, a) for c in ('orange', 'blue', 'cream', 'rose') for a in (-.25, .5, 1.25)]


@animal(8, (.16, .16, .07))
def bees():
    def bee(lift):
        made = [soft([ball((-.012, 0, 0), (.026, .016, .016)), ball((.018, 0, .002), (.016, .015, .015)), ball((.036, 0, 0), (.010, .011, .010))],
                     lambda p: blend(p, '#f6b93a', ('#2c1c12', np.maximum(step(np.cos(p[:, 0] * 420), .1, .5) * (p[:, 0] < .006), step(p[:, 0], .025, .029))), ('#ffdf8a', np.exp(-((p[:, 0] - .015) / .009) ** 2))), .0016, 3)]
        for s in (-1, 1):
            P = [(.008, 0, .010)] + [(.002 - .012 * math.cos(a) - .010, .022 + .020 * math.sin(a), .012) for a in np.linspace(0, 2 * math.pi, 12, endpoint=False)]
            o = sheet(P, [(0, i, i % 12 + 1) for i in range(1, 13)], [linear('#eef4f8')] * 13)
            o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift, 4, 'X')
            made.append(o)
        return made
    return [lambda a=a: bee(a) for a in (-.35, .7)]


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else MAKE:
        f, ways, (w, h, foot) = MAKE[name]
        cam = stage.begin(int(os.environ.get('SAMPLES', 64)))
        rows = f()
        wide, far = .8, .8  # so far apart that none throws its shadow on another
        for j, make in enumerate(rows):
            first = make()
            bpy.context.view_layer.update()
            for i in range(ways):
                # every one is as far from the eye as the others
                to = Matrix.Translation(stage.RIGHT * (i * wide) + stage.UP * (-j * far)) @ Matrix.Rotation(i / ways * 2 * math.pi, 4, 'Z')
                if name == 'ducks':  # what is under the water is not seen
                    m = bpy.data.meshes.new('water')
                    m.from_pydata([(-.34, -.34, 0), (.34, -.34, 0), (.34, .34, 0), (-.34, .34, 0)], [], [(0, 1, 2, 3)])
                    water = obj(m, 'water')
                    water.is_holdout, water.visible_shadow = True, False
                    water['to'] = [v for r in to for v in r]
                for o in first:
                    c = o if i == ways - 1 else bpy.data.objects.new(o.name, o.data)
                    if i < ways - 1:
                        bpy.context.scene.collection.objects.link(c)
                    c['to'] = [v for r in to @ o.matrix_world for v in r]
            bpy.context.view_layer.update()
        for o in bpy.context.scene.objects:
            if 'to' in o:
                v = list(o['to'])
                o.matrix_world = Matrix([v[k:k + 4] for k in range(0, 16, 4)])
        stage.light('day')
        from PIL import Image
        cw, ch = round(w * PPU), round(h * PPU)
        sheet_ = Image.new('RGBA', (cw * ways, ch * len(rows)))
        stage.aim(cam, -wide / 2, -far * (len(rows) - .5), wide * (ways - .5), far / 2, PPU)
        stage.paint.shoot(f'{out}/{name}.all.png')
        a = Image.open(f'{out}/{name}.all.png')
        for j in range(len(rows)):
            for i in range(ways):
                x, y = (i * wide + wide / 2 - w / 2) * PPU, (far / 2 + j * far - (h - foot)) * PPU
                sheet_.paste(a.crop((round(x), round(y), round(x) + cw, round(y) + ch)), (i * cw, j * ch))
        sheet_.save(f'{out}/{name}.png')
        os.remove(f'{out}/{name}.all.png')
        json.dump(dict(w=cw, h=ch, x=cw / 2, y=round((h - foot) * PPU), ways=ways, rows=len(rows), ppu=PPU), open(f'{out}/{name}.json', 'w'))
        print('DONE', name, sheet_.size, flush=True)
