"""Everything in the garden that flies, seen from all around. python wings.py OUT [names]
Made from the photographs in references/garden: each kind by its own marks, a little larger than life so that it is seen."""
import math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

import stage
from life import ball, bead, blend, coat, colored, linear, obj, sheet, soft, speckle, step

PPU = 200
MAKE = {}


def flies(ways, cell):
    def keep(f):
        MAKE[f.__name__] = (f, ways, cell)
        return f
    return keep


def glass():
    """Clear wings: a shine, and little else."""
    m = bpy.data.materials.get('glass')
    if m:
        return m
    m = coat('glass', .25, .05, 60, .05)
    t = m.node_tree
    c = next(n for n in t.nodes if n.type == 'VERTEX_COLOR')
    t.links.new(c.outputs['Alpha'], t.nodes['Principled BSDF'].inputs['Alpha'])
    return m


def veil(points, faces, colors, alpha):
    o = sheet(points, faces, colors, 'veil', glass())
    a = o.data.color_attributes['Col']
    c = np.concatenate([np.asarray(colors, float), np.asarray(alpha, float)[:, None]], 1)
    a.data.foreach_set('color', c.astype(np.float32).ravel())
    return o


# ---- butterflies. They look along x; a wing is painted by how far out a spot is (0 to 1) and how far forward (-1 to 1).
def spots(r, t, places):
    """Round marks: where, how large."""
    k = np.zeros_like(r)
    for a, b, size in places:
        k = np.maximum(k, step(size * 1.25 - np.hypot(r - a, (t - b) * .5), 0, size * .35))
    return k


def band(x, a, b, soft=.03):
    return step(x, a - soft, a + soft) * (1 - step(x, b - soft, b + soft))


def swallowtail(r, t, front):
    cells = step(np.abs(np.sin((t + .05) * 9)), .16, .03) * step(r, .15, .2)
    if front:
        return blend(r, '#f6e08a', ('#1a1512', cells), ('#1a1512', step(r, .76, .80)), ('#f6e08a', spots(r, t, [(.89, b, .045) for b in np.linspace(-.85, .85, 7)])),
                     ('#1a1512', band(r, .30, .40) * step(t, .1, .2)), ('#1a1512', band(r, .54, .62) * step(t, .1, .2)))
    return blend(r, '#f6e08a', ('#1a1512', cells * .9), ('#1a1512', step(r, .66, .70)), ('#4a74c8', band(r, .74, .84) * .9), ('#f6e08a', spots(r, t, [(.94, b, .04) for b in np.linspace(-.7, .8, 5)])), ('#d8402a', spots(r, t, [(.74, -.85, .08)])))


def morpho(r, t, front):
    return blend(r, '#2f7ff0', ('#7fc4ff', band(r, .42, .74, .10) * .75), ('#1c3f9a', (1 - step(r, .05, .32)) * .8), ('#12121c', step(r, .84, .90)), ('#f2f6ff', spots(r, t, [(.94, b, .024) for b in np.linspace(-.9, .9, 8)])))


def painted_lady(r, t, front):
    patch = step(speckle(np.stack([r * .9, t * .5, t * 0], 1), .11, 7), .56, .68)
    tip = step(r + t * .22, .74, .82) if front else step(r, .90, .95)
    k = [('#8a5a34', (1 - step(r, .08, .30)) * .8), ('#1f1611', patch * step(r, .25, .35)), ('#1f1611', tip)]
    marks = [(.88, b, .045) for b in (.1, .42, .74)] + [(.78, .72, .05)]
    return blend(r, '#ee8a3c', *k, ('#fff6ea', spots(r, t, marks))) if front else blend(r, '#ee8a3c', *k, ('#1f1611', spots(r, t, [(.76, b, .035) for b in (-.6, -.2, .2, .6)])))


def brimstone(r, t, front):
    vein = step(np.abs(np.sin(t * 8)), .09, 0) * .25
    return blend(r, '#e6ea6a', ('#c3cf4a', vein), ('#f4f29a', (1 - step(r, .2, .7)) * .5), ('#e88a2e', spots(r, t, [(.52, .05, .042)])), ('#b4a83c', step(r, .955, .99) * .7))


def orange_tip(r, t, front):
    if not front:
        return blend(r, '#fbf9ee', ('#8f9a66', step(speckle(np.stack([r, t * .5, t * 0], 1), .09, 2), .62, .8) * .35), ('#3c3a40', (1 - step(r, .04, .16)) * .7))
    return blend(r, '#fbf9ee', ('#f58a1e', step(r, .54, .60)), ('#3a2c2a', step(r + t * .10, .90, .95)), ('#3a2c2a', spots(r, t, [(.50, .25, .035)])), ('#3c3a40', (1 - step(r, .04, .18)) * .7))


def peacock(r, t, front):
    eye = [(.74, .35, 1.)] if front else [(.70, .30, 1.)]
    at = lambda s: spots(r, t, [(a, b, s) for a, b, _ in eye])
    ring = ('#f6d27a', at(.21)) if front else ('#cfc2b0', at(.22))
    return blend(r, '#b8341e', ('#5a3a2c', step(r, .88, .94)), ('#5a3a2c', (1 - step(r, .06, .22)) * .7), ring, ('#1b1420', at(.165)), ('#6f8ff0', at(.095)), ('#e6eaff', at(.035)),
                 *([('#1b1420', spots(r, t, [(.42, .72, .09)])), ('#f6d27a', spots(r, t, [(.56, .82, .05)]))] if front else []))


def red_admiral(r, t, front):
    if front:
        return blend(r, '#2a1c18', ('#e8481f', band(r - t * .10, .44, .58)), ('#fdf8f0', spots(r, t, [(.76, .55, .07), (.86, .2, .035), (.88, .45, .035), (.88, -.05, .03)])), ('#5a3c2c', (1 - step(r, .1, .36)) * .6))
    return blend(r, '#33221b', ('#e8481f', band(r, .80, .95)), ('#1a1210', spots(r, t, [(.88, b, .026) for b in (-.6, -.2, .2, .6)])), ('#5a3c2c', (1 - step(r, .1, .5)) * .6))


def small_copper(r, t, front):
    if front:
        return blend(r, '#f5842a', ('#4a342a', step(r, .84, .89)), ('#1f1611', spots(r, t, [(.36, .3, .05), (.56, .45, .055), (.70, .1, .05), (.72, -.35, .05), (.70, .6, .045), (.48, -.3, .045)])))
    return blend(r, '#4f392e', ('#f5842a', band(r, .70, .88)), ('#1f1611', spots(r, t, [(.84, b, .035) for b in (-.7, -.35, 0, .35, .7)])))


def glasswing(r, t, front):
    vein = step(np.abs(np.sin(t * 7 + .4)), .11, .02) * step(r, .12, .2)
    rim = np.maximum(step(r, .88, .93), step(np.abs(t), .88, .97))
    c = blend(r, '#dfeaf0', ('#6a4a3a', vein * .9), ('#4a2c22', rim), ('#fdfbf6', (band(r - t * .05, .70, .80) * step(t, -.2, .1)) * (.95 if front else 0)), *([('#33201a', band(r, .60, .68) * step(t, 0, .2))] if front else []))
    return c, np.clip(.22 + .78 * np.maximum(np.maximum(vein * .8, rim), (band(r, .58, .82) * step(t, -.1, .2)) if front else 0), 0, 1)


LOOKS = (swallowtail, morpho, painted_lady, brimstone, orange_tip, peacock, red_admiral, small_copper, glasswing)


def butterfly(look, lift):
    body = {swallowtail: '#2a2018', morpho: '#1a1a24', brimstone: '#9aa05a', orange_tip: '#4a4a50'}.get(look, '#4a3226')
    made = [soft([ball((x, 0, 0), (.012, s, s)) for x, s in zip(np.linspace(-.034, .030, 8), (.003, .004, .005, .0055, .0058, .0068, .0068, .006))], lambda p: blend(p, body, ('#efe0c0', speckle(p, .006) * .25)), .0015, 2, 'body')]
    n, rings = 41, 16
    a = np.linspace(-.74, .74, n)
    for s in (-1, 1):
        for g in (-1, 1):  # feelers, each with its little knob
            made.append(soft([ball((.034 + k * .034, s * (.003 + k * .017), .002 + k * .012), .0011 if k < .95 else .0026) for k in np.linspace(0, 1, 16)], lambda p: blend(p, '#1a1410'), .0009, 1, 'feeler')) if g == s else None
        for front in (True, False):
            size, ahead, turn = (.086, .014, .60) if front else (.068, -.010, -.62)
            if look in (small_copper,):
                size *= .84
            r = np.repeat(np.linspace(0, 1, rings + 1)[1:], n)
            t = np.tile(a / .74, rings)
            edge = 1 + .10 * np.cos(t * 1.6) + (.10 * step(t, .1, 1) if front else 0) + .016 * np.sin(t * 20) * (r > .9)
            if look is brimstone:
                edge += .12 * np.exp(-((t - (.72 if front else -.10)) / .16) ** 2)
            if look in (glasswing, morpho) and front:
                edge += .10
            if look is swallowtail and not front:
                edge += .42 * np.exp(-((t + .74) / .09) ** 2) * (r > .8)
            R, A = size * r * edge, np.tile(a, rings) + turn
            P = np.stack([ahead + R * np.sin(A), R * np.cos(A), .004 * np.sin(t * 7) * r + .006 * r * r], 1)
            got = look(r, t, front)
            C, clear = got if isinstance(got, tuple) else (got, None)
            C = C * (.93 + .09 * np.cos(t * 26) ** 2)[:, None]
            P, C = np.concatenate([[(ahead, 0, 0)], P]), np.concatenate([C[:1], C])
            F = [(0, i, i + 1) for i in range(1, n)] + [(1 + q * n + i, 1 + (q + 1) * n + i, 2 + (q + 1) * n + i, 2 + q * n + i) for q in range(rings - 1) for i in range(n - 1)]
            o = sheet(P, F, C, 'wing') if clear is None else veil(P, F, C, np.concatenate([[1], clear]))
            o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift + (.06 if front else 0), 4, 'X')
            made.append(o)
    return made


@flies(8, (.34, .32, .14))
def butterflies2():
    return [lambda c=c, a=a: butterfly(c, a) for c in LOOKS for a in (-.20, .5, 1.22)]


# ---- bees
@flies(8, (.20, .20, .09))
def bees2():
    def bee(kind, lift):
        big = kind == 'bumble'
        k = 1.25 if big else 1.
        parts = [ball((-.018, 0, 0), (.028, .021 if big else .016, .020 if big else .016)), ball((.016, 0, .003), (.019, .019, .019)), ball((.037, 0, -.001), (.011, .013, .012))]

        def paint(p):
            x = p[:, 0]
            if big:
                return blend(p, '#1b1613', ('#f2b92a', band(x, .018, .030, .002)), ('#f2b92a', band(x, -.018, -.007, .002)), ('#f7f0e2', 1 - step(x, -.040, -.036)), ('#4a3c30', speckle(p, .004) * .3))
            return blend(p, '#c4642a', ('#2c1a14', (1 - step(x, -.040, -.034)) * .9), ('#e0a25a', band(x, .0, .030, .004)), ('#3a261c', step(x, .030, .034)), ('#f6e2b8', step(x, .043, .046) * .8), ('#8a4420', step(np.cos(x * 520), .3, .8) * (x < -.004) * .7), ('#f2c98a', speckle(p, .004) * .35))
        made = [soft(parts, paint, .0016, 2, 'bee', coat('fuzz', .95, .6, 260, .30))]
        for s in (-1, 1):
            made.append(bead((.042, s * .009, .003), (.004, .003, .005), '#0e0b0a'))
            for ahead, size in ((.008, 1.), (-.004, .74)):
                q = np.linspace(0, 2 * math.pi, 18, endpoint=False)
                P = [(ahead, 0, .014)] + [(ahead - .014 * math.cos(a) * size - .008, (.024 + .022 * math.sin(a)) * size, .016) for a in q]
                o = veil(P, [(0, i, i % 18 + 1) for i in range(1, 19)], [linear('#e9f1f6')] * 19, [.5] + [.42] * 18)
                o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift, 4, 'X')
                made.append(o)
        for o in made:
            o.matrix_world = Matrix.Scale(k, 4) @ o.matrix_world
        return made
    return [lambda c=c, a=a: bee(c, a) for c in ('bumble', 'mason') for a in (-.35, .7)]


# ---- dragonflies
DRAGONS = dict(
    azure=dict(long=.105, thick=.0042, body='#4aa8ee', rings='#121a24', thorax='#3f9ce8', stripe='#141c26', eye='#4aa8ee', slim=True),
    chaser=dict(long=.085, thick=.0115, body='#a9c4dc', rings='#6f8aa6', thorax='#5a3c24', stripe='#8a6a3c', eye='#3a2418', root='#3a2414'),
    darter=dict(long=.085, thick=.0058, body='#d8341c', rings='#8a1c10', thorax='#8a4a26', stripe='#d9a04a', eye='#7a2a1c', root='#d98a3a'),
    emperor=dict(long=.120, thick=.0068, body='#3f8ce6', rings='#16243a', thorax='#6fae4a', stripe='#4a8a34', eye='#3f78b8'))


@flies(8, (.40, .36, .14))
def dragonflies():
    def dragon(d, lift):
        slim = d.get('slim')
        n = 16
        xs = np.linspace(-.012, -d['long'], n)
        fat = [d['thick'] * (1.15 if i < 3 else .82 if i < 6 else 1 if i < 13 else .9 - (i - 13) * .15) for i in range(n)]
        if d is DRAGONS['chaser']:
            fat = [d['thick'] * math.sin(.55 + 2.3 * i / n) for i in range(n)]
        L = d['long']
        rings = lambda p: step(np.cos((p[:, 0] + .012) / L * 2 * math.pi * 9), .62, .9)
        made = [soft([ball((x, 0, .004 + .004 * math.sin(i / n * 3)), (L / n * 1.0, f, f * .8)) for i, (x, f) in enumerate(zip(xs, fat))],
                     lambda p: blend(p, d['body'], (d['rings'], rings(p) * .85), (d['rings'], np.exp(-((p[:, 1]) / .0016) ** 2) * (.7 if not slim else .3)), (d['rings'], (1 - step(p[:, 0], -L * .97, -L * .90)) * .8)), .0014, 2, 'tail', coat('shell', .35, .05, 80, .08)),
                soft([ball((.004, 0, .008), (.017, .0085 if slim else .012, .011 if slim else .014)), ball((.016, 0, .005), (.010, .007, .009))],
                     lambda p: blend(p, d['thorax'], (d['stripe'], step(np.cos(p[:, 1] * (700 if slim else 480)), .2, .6) * .8)), .0014, 2, 'chest', coat('shell', .35, .05, 80, .08))]
        for s in (-1, 1):
            made.append(bead((.030, s * (.0085 if slim else .0062), .009), (.006, .0055, .0065) if slim else (.0085, .0075, .0085), d['eye'], .2))
            for ahead, size, back in ((.012, 1., .10), (-.002, .97, -.16)):
                m, w = 24, (.0085 if slim else .0135 if ahead > 0 else .0175)
                span = (.088 if slim else .112) * size
                u = np.linspace(0, 1, m)
                half = w * np.sin(np.clip(u * 1.04 + .05, 0, 1) * math.pi) ** .42 * (.45 + .55 * step(u, 0, .35))
                P = np.concatenate([np.stack([ahead + e * half + back * u * span * .4, .006 + u * span, .013 + .004 * np.sin(u * 3)], 1) for e in (1, .33, -.33, -1)])
                U, E = np.tile(u, 4), np.repeat([1, .33, -.33, -1], m)
                C = blend(U, '#e6f0f2', ('#3a2c22', (np.abs(E) > .9) * .9), ('#2a1c14', band(U, .86, .94, .01) * (E > 0)), (d.get('root', '#e6f0f2'), (1 - step(U, .10, .22)) * .95))
                clear = .26 + .5 * (np.abs(E) > .9) + .74 * band(U, .86, .94, .01) * (E > 0) + (.6 * (1 - step(U, .10, .22)) if 'root' in d else 0)
                F = [(q * m + i, q * m + i + 1, (q + 1) * m + i + 1, (q + 1) * m + i) for q in range(3) for i in range(m - 1)]
                o = veil(P, F, C, np.clip(clear, 0, 1))
                o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift * (1 if ahead > 0 else -1) + (.6 if slim else .08), 4, 'X')
                made.append(o)
        for o in made:
            o.matrix_world = Matrix.Scale(1.15, 4) @ o.matrix_world
        return made
    return [lambda d=d, a=a: dragon(d, a) for d in DRAGONS.values() for a in (-.22, .28)]


# ---- birds
def feather(points, width, color, tip=None, thick=.0035):
    """A row of feathers laid along a line, as one soft blade."""
    return soft([ball(p, (width * 1.3, width * k, thick), (0, 0, 0)) for p, k in points], lambda q: blend(q, color, (tip or color, speckle(q, .006) * .3)), .0026, 3, 'feather')


BIRDS = dict(
    robin=dict(long=1., back='#8a6f4a', belly='#f3ead8', bib='#e8692a', bill='#3a2c22', leg='#7a4a34', wing='#7a6242', tail='#7a6242'),
    bluetit=dict(long=.86, back='#7f9a52', belly='#f2d24a', bib=None, bill='#2a2622', leg='#5a6a7a', wing='#4f86c6', tail='#4a80c0', bar='#f4f6f2'),
    sparrow=dict(long=1., back='#9a6a3c', belly='#d9cfbc', bib=None, bill='#3a3028', leg='#b07a5a', wing='#8a5a34', tail='#6a4a30', bar='#f2e6cc'),
    goldfinch=dict(long=.92, back='#b98a5a', belly='#f4ead6', bib=None, bill='#f0d8b8', leg='#c89a84', wing='#1a1714', tail='#1a1714', bar='#f6c81e'),
    blackbird=dict(long=1.35, back='#332e33', belly='#3c363a', bib=None, bill='#f2a01e', leg='#3a2c26', wing='#2a262a', tail='#2a262a'))


def bird(name, pose):
    d = BIRDS[name]
    H = Vector((.046, 0, .098))
    body = [ball((0, 0, .058), (.052, .036, .037), (0, -.45, 0)), ball((.016, 0, .066), (.036, .034, .036)), ball(H, (.0265, .0255, .0250)), ball((.032, 0, .084), (.026, .026, .026)), ball((-.044, 0, .038), (.030, .017, .014), (0, -.5, 0))]
    flying = pose in ('up', 'down')

    def paint(p):
        x, y, z = p.T
        q = p - np.array(H)
        head = step(z - (x - .046) * -.3, .078, .084)
        under = np.clip((x * .55 - (z - .058)) / .03 + .45, 0, 1)
        c = [(d['belly'], under), (d['back'], speckle(p, .007) * .0)]
        eye = np.exp(-((q[:, 2] - .003) / .0034) ** 2)
        side = np.abs(y)
        if name == 'robin':
            c += [(d['bib'], step(x - np.abs(z - .088) * .55, .018, .026) * step(z, .046, .058)), (d['back'], head * step(q[:, 2] - q[:, 0] * .5, .004, .009)), ('#b9b6a6', band(side, .018, .034, .004) * step(z, .06, .08) * (1 - step(x, .03, .045)) * .6)]
        if name == 'bluetit':
            c += [('#fbfaf4', head), ('#3f86d0', head * step(q[:, 2], .011, .014)), ('#1f2c44', head * eye * step(side, .004, .008)), ('#1f2c44', head * band(q[:, 2], -.022, -.016, .002)), ('#1f2c44', step(x, .060, .066) * band(z, .070, .090, .003) * (1 - step(side, .006, .010)))]
        if name == 'sparrow':
            c += [('#e9e2d2', head), ('#8f8a82', head * step(q[:, 2], .013, .016)), ('#8a4a24', head * band(q[:, 2], .002, .015, .003) * (1 - step(q[:, 0], .0, .016))), ('#1d1815', step(x, .040, .050) * band(z, .060, .090, .004) * (1 - step(side, .012, .018))), ('#1d1815', head * eye * step(q[:, 0], .008, .014)), ('#4a2f1c', (1 - under) * step(speckle(p, .009, 4), .55, .75) * (1 - head) * .8)]
        if name == 'goldfinch':
            c += [('#fbf7ee', head), ('#16120f', head * step(q[:, 2] - q[:, 0] * .4, .010, .014)), ('#16120f', head * band(q[:, 0], -.022, -.013, .002) * step(q[:, 2], -.012, -.006)), ('#d0202a', head * step(q[:, 0], .006, .010)), ('#b98a5a', band(z, .050, .074, .006) * step(side, .012, .024) * under * .8)]
        if name == 'blackbird':
            c += [('#4a444a', speckle(p, .01) * .35)]
        return blend(p, d['back'], *c)
    made = [soft(body, paint, .0024, 6, 'bird', coat('down', .85, .35, 160, .14))]
    long = .030 if name == 'blackbird' else .016
    made.append(soft([ball(H + Vector((.024 + k * long, 0, -.002 - k * .002)), (.0045, .0055 * (1 - k * .8), .0052 * (1 - k * .8))) for k in np.linspace(0, 1, 7)], lambda p: blend(p, d['bill']), .0012, 1, 'bill', coat('bill', .35, .05, 40, .05)))
    for s in (-1, 1):
        e = H + Vector((.010, s * .0228, .004))
        made += [bead(e, (.0044, .0030, .0046), '#0d0a09', .1), bead(e + Vector((.0014, s * .0022, .0016)), .0013, '#ffffff', .6)]
        if name == 'blackbird':
            made.append(soft([ball(e + Vector((math.cos(a) * .0052, -s * .0006, math.sin(a) * .0052)), .0011, seg=12) for a in np.linspace(0, 6.3, 16)], lambda p: blend(p, '#f2a01e'), .0008, 1, 'ring'))
    for s in (-1, 1) if not flying else ():
        for j, (w, lift) in enumerate(((.017, 0), (.012, .004), (.008, .007))):  # folded, each row of feathers over the one below
            at = [((.022 - k * (.082 - j * .020), s * (.0335 - k * k * .020 + .0015 * j), .066 + lift - k * (.030 - j * .004)), 1.1 - k * .75) for k in np.linspace(0, 1, 10)]
            c = d['wing'] if j != 1 else d.get('bar', d['wing'])
            made.append(soft([ball(p, (.012, .0042, w * 1.05 * f), (0, -.35, 0)) for p, f in at], lambda p, c=c, j=j: blend(p, c, ('#1c1612', step(np.cos((p[:, 2] + p[:, 0] * .4) * 1500), .5, .9) * .35), (d['bar'] if 'bar' in d and j == 0 else c, (1 - step(p[:, 0], -.050, -.044)) * (.0 if name != 'goldfinch' else .0))), .0020, 3, 'wing', coat('down', .85, .35, 160, .14)))
        legs = [Vector((.002, s * .014, .032)), Vector((-.004, s * .014, .014)), Vector((.006, s * .014, .002))]
        made.append(soft([ball(legs[i].lerp(legs[i + 1], k), .0019, seg=12) for i in (0, 1) for k in np.linspace(0, 1, 8)] + [ball((.006 + math.cos(a) * r, s * .014 + math.sin(a) * r, .0018), .0016, seg=12) for a in (-.45, 0, .45, 3.14) for r in np.linspace(0, .014, 6)], lambda p: blend(p, d['leg']), .0012, 1, 'leg'))
    if flying:
        up = .75 if pose == 'up' else -.40
        for s in (-1, 1):
            n, m = 34, 9
            u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m))
            u, v = u.ravel(), v.ravel()
            chord = .050 * (1 - u ** 3 * .55) * (1 + .07 * np.sin(u * 46) * v)
            P = np.stack([.030 + .016 * np.sin(u * 3) - u * u * .030 - v * chord, .022 + u * .118, .074 + .010 * np.sin(u * 3) - v * v * .006], 1)
            C = blend(P, d['wing'], ('#1c1612', step(np.cos(u * 120), .6, .95) * step(v, .35, .6) * .45), (d.get('bar', d['back']), band(v, .30, .46, .03) * (.9 if 'bar' in d else .3)), (d['back'], (1 - step(v, .1, .28)) * (.9 if name != 'goldfinch' else 0)))
            o = sheet(P, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(m - 1) for i in range(n - 1)], C, 'wing', coat('vane', .8, .2, 160, .12))
            pivot = Matrix.Translation((0, 0, .072))
            o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ pivot @ Matrix.Rotation(up, 4, 'X') @ pivot.inverted()
            made.append(o)
    spread = .24 if flying else .07
    for k in (-1, -.5, 0, .5, 1):
        a = k * spread
        made.append(soft([ball((-.055 - t * .062 * math.cos(a), t * .062 * math.sin(a) + k * .004, .030 - t * .026 + .001 * abs(k)), (.010, .0052 + t * .0016, .0016)) for t in np.linspace(0, 1, 9)], lambda p: blend(p, d['tail'], ('#1c1612', speckle(p, .01) * .3)), .0016, 2, 'tail', coat('vane', .8, .2, 160, .12)))
    m = Matrix.Scale(d['long'] * 1.12, 4)
    if pose == 'peck':
        m = m @ Matrix.Translation((.004, 0, .034)) @ Matrix.Rotation(.95, 4, 'Y') @ Matrix.Translation((-.004, 0, -.034))
    if flying:
        m = m @ Matrix.Translation((0, 0, .0)) @ Matrix.Rotation(.35, 4, 'Y')
    for o in made:
        if pose == 'peck' and o.name.startswith('leg'):
            o.matrix_world = Matrix.Scale(d['long'] * 1.12, 4)
        else:
            o.matrix_world = m @ o.matrix_world
    return made


@flies(12, (.58, .50, .20))
def songbirds():
    return [lambda b=b, p=p: bird(b, p) for b in BIRDS for p in ('stand', 'peck', 'up', 'down')]


HUMMERS = dict(ruby=('#3f9a4a', '#f0ece0', '#d81f3a'), violet=('#1f8a6a', '#2a7ab0', '#5a3cc0'), rufous=('#d9782e', '#f6e6cc', '#f0481c'), emerald=('#1fae6a', '#3cc48a', '#25b8a0'))


@flies(8, (.36, .34, .14))
def hummingbirds():
    def hummer(look, lift):
        back, belly, throat = HUMMERS[look]
        tilt = .55
        shine = coat('shimmer', .3, .2, 200, .22)
        body = [ball((0, 0, 0), (.036, .0155, .0165)), ball((.016, 0, .002), (.022, .0165, .0175)), ball((.042, 0, .009), (.0140, .0130, .0130)), ball((-.030, 0, -.003), (.022, .010, .009))]

        def paint(p):
            x, y, z = p.T
            under = step(-(z - (x * .12)), -.004, .004)
            return blend(p, back, (belly, under), (throat, under * band(x, .026, .050, .002)), ('#ffffff', speckle(p, .004) * .05))
        made = [soft(body, paint, .0016, 4, 'hummer', shine)]
        made.append(soft([ball((.054 + k * .040, 0, .008 - k * .002), (.004, .0014, .0014), seg=12) for k in np.linspace(0, 1, 14)], lambda p: blend(p, '#1c1614'), .0009, 1, 'bill'))
        for k in (-1, -.4, .4, 1):
            made.append(soft([ball((-.046 - t * .034, k * (.003 + t * .011), -.004), (.007, .0036, .0011), seg=16) for t in np.linspace(0, 1, 7)], lambda p: blend(p, back, ('#2a2420', step(-p[:, 0], .062, .074) * .8)), .0012, 1, 'tail', shine))
        for s in (-1, 1):
            e = Vector((.047, s * .0120, .0115))
            made += [bead(e, (.0026, .0018, .0027), '#0b0908', .1), bead(e + Vector((.001, s * .0013, .001)), .0008, '#ffffff', .6)]
            n = 22
            u = np.linspace(0, 1, n)
            half = .0125 * np.sin(np.clip(u * .96 + .04, 0, 1) * math.pi) ** .5
            P = np.concatenate([np.stack([.016 - u * u * .020 + e * half, .010 + u * .078, .010 + u * 0], 1) for e in (1, 0, -1)])
            C = blend(np.tile(u, 3), '#8f8a88', (back, np.tile(1 - step(u, .05, .25), 3)))
            o = veil(P, [(q * n + i, q * n + i + 1, (q + 1) * n + i + 1, (q + 1) * n + i) for q in range(2) for i in range(n - 1)], C, np.tile(.42 + .5 * (1 - step(u, .05, .3)), 3))
            o.matrix_world = Matrix.Diagonal((1, s, 1, 1)) @ Matrix.Rotation(lift, 4, 'X')
            made.append(o)
        for o in made:
            o.matrix_world = Matrix.Scale(1.18, 4) @ Matrix.Rotation(-tilt, 4, 'Y') @ o.matrix_world
        return made
    return [lambda c=c, a=a: hummer(c, a) for c in HUMMERS for a in (-.45, .65)]


def fireflies(out):
    """Not an animal at all from this far, only its light: bright in the middle, and soft all round."""
    import json
    from PIL import Image
    n = 64
    y, x = np.mgrid[:n, :n] - (n - 1) / 2
    r = np.hypot(x, y) / (n / 2)
    core, halo = np.exp(-(r / .12) ** 2), np.clip(1 - r, 0, 1) ** 2.6 * .55
    c = np.array([.84, .98, .42]) * (1 - core[..., None]) + np.array([1, 1, .86]) * core[..., None]
    a = np.clip(core + halo, 0, 1)
    Image.fromarray((np.dstack([c, a]) * 255).astype(np.uint8), 'RGBA').save(f'{out}/fireflies.png')
    json.dump(dict(w=n, h=n, x=n / 2, y=n / 2, ways=1, rows=1, ppu=PPU), open(f'{out}/fireflies.json', 'w'))


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    fireflies(out)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else MAKE:
        f, ways, cell = MAKE[name]
        cam = stage.begin(int(os.environ.get('SAMPLES', 64)))
        ppu = int(os.environ.get('PPU', PPU))
        ways = int(os.environ.get('WAYS', ways))
        stage.around(cam, name, out, f(), ways, cell, ppu)
