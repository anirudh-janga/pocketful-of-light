"""Inside the traveler's house: one large room with the walls nearest to you taken away. python room.py OUT [names]
The picture frames hang empty. What is in them is the player's to choose, so the game puts the pictures in."""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Vector

import stage
import fine
import furnish

R, board, rod, lathe, blob, plate, at = fine.R, fine.board, fine.rod, fine.lathe, fine.blob, fine.plate, fine.at
X, Y, HIGH = 3., 2.2, 1.75
OAK, PALE = ['#8a5f3c', '#96683f', '#7d5536', '#a07348', '#8f633e'], ['#c9a06c', '#c2976a', '#d0a976', '#b98d5e', '#cba574']
MAKE = {}


class Lights(list):
    """Lamps stand where they were made, also inside something that was turned or moved."""
    def append(self, lamp):
        super().append((fine.TOP[-1] @ Vector(lamp[0]), lamp[1]))


fine.LIGHTS = Lights()

# Each frame: the wall it hangs on (b: the back, l: the left), its middle along the wall and up, and how wide and high the picture in it is.
FRAMES = [
    ('b', -2.30, 1.22, .62, .46), ('b', -.17, 1.12, .32, .42), ('b', .82, 1.36, .66, .44), ('b', 1.63, 1.18, .34, .44),
    ('l', 1.28, 1.20, .36, .48), ('l', -1.30, 1.34, .50, .38), ('l', -1.30, .88, .50, .38),
]


def part(f):
    MAKE[f.__name__] = f
    return f


def wall(w, holes):
    """Plaster on a wall from 0 to w, with openings, laid on by hand."""
    plate('plaster', '#f3e6cb', [(0, 0), (w, 0), (w, HIGH), (0, HIGH)], .10, (0, 0, 0), ch=.003, holes=holes, tint=.01)


def panels(a, b):
    """Boards to the height of a chair's back, with a rail on top."""
    n = max(1, round((b - a) / .17))
    w = (b - a) / n
    for i in range(n):
        board('paint', R.choice(['#7f9a86', '#869f8b', '#78937f']), (a + (i + .5) * w, -.014, .30), (w - .004, .022, .56), ax=2, n=4, tint=.03, j=.0008)
    board('paint', '#8fa996', ((a + b) / 2, -.026, .595), (b - a, .050, .040), ax=0, n=6, tint=.02)
    board('paint', '#748e7b', ((a + b) / 2, -.024, .050), (b - a, .036, .100), ax=0, n=6, tint=.02)


def frame(x, z, w, h):
    """A picture frame of oak with a pale mount, and nothing in it yet."""
    t, m = .046, .030
    W, H = w / 2 + m, h / 2 + m
    c = R.choice(['#6d4329', '#8a5433', '#a9793f'])
    for s in (-1, 1):
        board('wood', c, (x + s * (W + t / 2), -.030, z), (t, .044, H * 2 + t * 2), ax=2, n=5, j=.0006, ch=.008, tint=.05)
        board('wood', c, (x, -.031, z + s * (H + t / 2)), (W * 2 + .002, .042, t), ax=0, n=5, j=.0006, ch=.008, tint=.05)
    board('lace', '#f4ecd8', (x, -.010, z), (W * 2, .012, H * 2), n=1, j=0, tint=0, ax=0)
    board('cloth', '#e6d8ba', (x, -.018, z), (w, .006, h), n=1, j=0, tint=0, ax=0)


def window(x, z, w, h):
    """Sashes in an opening, a deep sill with a pot on it, and curtains drawn back."""
    for s in (-1, 1):
        board('paint', '#f1e4c8', (x + s * (w / 2 + .035), -.02, z), (.07, .05, h + .14), ax=2, n=4)
        board('paint', '#f1e4c8', (x, -.02, z + s * (h / 2 + .035)), (w, .05, .07), ax=0, n=4)
        board('paint', '#f6ecd6', (x + s * (w / 2 - .016), .05, z), (.032, .034, h), ax=2, n=3)
        board('paint', '#f6ecd6', (x, .05, z + s * (h / 2 - .016)), (w, .034, .032), ax=0, n=3)
    board('paint', '#f6ecd6', (x, .05, z), (.034, .034, h), ax=2, n=3)
    for q in (-1, 1):
        board('paint', '#f6ecd6', (x, .05, z + q * h / 6), (w, .026, .018), ax=0, n=3)
    board('wood', PALE[0], (x, -.07, z - h / 2 - .05), (w + .20, .18, .034), ax=0, n=5)
    fine.drape(x - w / 2 - .06, x - .04, z - h / 2 - .02, z + h / 2 + .10, -.075, '#e9b7a0', 1)
    fine.drape(x + .04, x + w / 2 + .06, z - h / 2 - .02, z + h / 2 + .10, -.075, '#e9b7a0', -1)
    rod('brass', '#c9973f', [(x - w / 2 - .12, -.085, z + h / 2 + .11), (x + w / 2 + .12, -.085, z + h / 2 + .11)], .010, 9)


def cushion(x, y, z, w, d, h, c, turn=0.):
    n, V, F = 14, [], []
    for s in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1):
                a, b = i / n * 2 - 1, j / n * 2 - 1
                puff = ((1 - a ** 4) * (1 - b ** 4)) ** .5
                V.append((a * w / 2 * (1 - .05 * b * b), b * d / 2 * (1 - .05 * a * a), s * puff * h / 2 + .004 * math.sin(a * 9 + b * 7) * puff))
    for k in (0, 1):
        for j in range(n):
            for i in range(n):
                p = k * (n + 1) ** 2 + j * (n + 1) + i
                q = (p, p + 1, p + n + 2, p + n + 1)
                F.append(q if k == 0 else q[::-1])
    fine.piece(V, F, 'cloth', c, (x, y, z), (0, 0, turn), round_=True, tint=.03)


def vase(x, y, z, colors, c='#7fa3a8', s=1.):
    lathe('paint', c, [(.030 * s, 0), (.046 * s, .03 * s), (.044 * s, .07 * s), (.024 * s, .11 * s), (.030 * s, .13 * s), (.022 * s, .128 * s)], (x, y, z), seg=18)
    for i in range(13):
        a, t = R.uniform(0, math.tau), R.uniform(.02, .085) * s
        p = (x + math.cos(a) * t, y + math.sin(a) * t, z + R.uniform(.20, .28) * s)
        rod('leaf', '#5b8a3d', [(x, y, z + .11 * s), (x + math.cos(a) * t * .5, y + math.sin(a) * t * .5, z + .17 * s), p], .0025, 5)
        fine.flower_ball(np.array(p), R.uniform(.016, .026) * s, R.choice(colors), 14)
        fine.leaf((x + math.cos(a) * t * .8, y + math.sin(a) * t * .8, z + .16 * s), (R.uniform(-.5, .5), R.uniform(-.5, .5), a), .05 * s, R.choice(['#6d9a45', '#5b8a3d']), 'long')


def books(x0, x1, y, z, high):
    x = x0
    while x < x1 - .02:
        w, h = R.uniform(.018, .040), high * R.uniform(.68, .95)
        if R.random() < .1:
            x += .03
            continue
        c = R.choice(['#a8382d', '#3f7a7d', '#c9973f', '#5a6f4a', '#7c4a63', '#3a5577', '#d9c49a', '#8a5433'])
        board('cloth', c, (x + w / 2, y + R.uniform(-.008, .008), z + h / 2), (w, .13, h), (0, R.uniform(-.03, .03), 0), ax=2, n=1, ch=.003, tint=.08)
        board('brass', '#d9b25c', (x + w / 2, y - .0665, z + h * .78), (w * .8, .002, .006), n=1, ax=0)
        x += w + .002


def floor():
    y, k = -Y - .02, 0
    while y < Y:
        w = R.uniform(.15, .19)
        x = -X
        while x < X:
            long = min(R.uniform(1.1, 2.1), X + .02 - x)
            board('wood', R.choice(PALE), (x + long / 2, y + w / 2, -.02), (long - .004, w - .004, .04), ax=0, n=5, j=.0008, ch=.003, tint=.09)
            for e in (x + .04, x + long - .04):
                for s in (-1, 1):
                    fine.blob('iron', '#5b5049', (e, y + w / 2 + s * w * .28, .0005), (.005, .005, .002), seg=6)
            x += long
        y += w
        k += 1
    # the ground under the boards, and low stubs of the two walls that are taken away
    board('stone', '#8f8677', (0, 0, -.13), (X * 2 + .2, Y * 2 + .2, .18), n=1, ax=0)
    for a, b in ((-X - .1, 1.15), (2.05, X + .1)):
        board('plaster', '#e6d6b6', ((a + b) / 2, -Y - .05, .03), (b - a, .10, .12), ax=0, n=6)
    board('plaster', '#e6d6b6', (X + .05, 0, .03), (.10, Y * 2, .12), ax=1, n=6)


def rug(x, y, w, d, colors):
    n = 46
    for i in range(n):
        t = (i + .5) / n
        c = colors[int(abs(t - .5) * 2 * 9.99) % len(colors)]
        board('cloth', c, (x + (t - .5) * w, y, .006 + .0015 * math.sin(i * 1.9)), (w / n * 1.06, d * (1 + .004 * math.sin(i)), .011), ax=1, n=12, j=.0012, ch=.003, tint=.05)
        for s in (-1, 1):
            rod('cloth', '#f1e4c8', [(x + (t - .5) * w, y + s * d / 2, .008), (x + (t - .5) * w + R.uniform(-.006, .006), y + s * (d / 2 + .05), .004)], .0035, 5)


def stove():
    """A chimney breast of field stones with an open fire, an oak beam over it, and a kettle on its hook."""
    fine.rubble(.38, HIGH, (.82 - .62, -.20, 0), g=(.17, .12))
    fine.rubble(.38, HIGH, (.82 + .24, -.20, 0), g=(.17, .12))
    fine.rubble(.50, .88, (.82 - .25, -.20, .87), g=(.17, .12))
    for s in (-1, 1):
        fine.rubble(.20, HIGH, (.82 + s * .62, -.20 if s > 0 else 0, 0), (0, 0, s * math.pi / 2), g=(.12, .12))
    board('stone', '#3b322c', (.82, -.01, .40), (.50, .02, .86), n=1)
    board('stone', '#8f8677', (.82, -.34, .025), (1.34, .34, .05), ax=0, n=7, ch=.014, j=.004)
    board('wood', '#6d4329', (.82, -.27, .90), (1.36, .17, .10), ax=0, n=8, ch=.014, j=.004)
    for i in range(5):
        rod('bark', R.choice(['#6b4f3a', '#59412f']), [(.66 + i * .05, -.12 + (i % 2) * .05, .09 + (i % 3) * .05), (1.0 - i * .03, -.10 - (i % 2) * .05, .10 + (i % 2) * .05)], .032, 9)
    for _ in range(40):
        x, h = .82 + R.gauss(0, .07), R.uniform(.06, .20)
        rod('glow', R.choice(['#ffb347', '#ff8a2b', '#ffd27a']), [(x, -.11, .13), (x + R.uniform(-.02, .02), -.11, .13 + h * .5), (x + R.uniform(-.03, .03), -.11, .13 + h)], [.014, .011, .001], 6)
    rod('iron', '#2c2827', [(.82, -.12, .86), (.82, -.12, .58)], .006, 6)
    lathe('iron', '#2c2827', [(.02, 0), (.075, .015), (.085, .06), (.060, .11), (.022, .125), (.010, .145), (0, .147)], (.82, -.12, .42), seg=18)
    rod('iron', '#2c2827', [(.89, -.12, .48), (.94, -.12, .53)], .012, 7)
    vase(.34, -.27, .95, ['#f2c14e', '#f6e6e2', '#e8a33c'], '#d8cfba')
    fine.lantern((1.30, -.27, 1.03), .9, 5)
    fine.LIGHTS.append(((.82, -.50, .34), 22))


def door(x):
    """The door to the garden, of boards, with a small window and a coat beside it."""
    for s in (-1, 1):
        board('wood', '#7a4a2d', (x + s * .35, -.02, .68), (.085, .07, 1.36), ax=2, n=5)
    board('wood', '#7a4a2d', (x, -.02, 1.39), (.80, .07, .09), ax=0, n=4)
    for i in range(5):
        board('paint', '#3f7a7d', (x - .248 + i * .124, .01, .67), (.120, .034, 1.30), ax=2, n=4, ch=.005, tint=.05)
    for z in (.22, 1.14):
        board('paint', '#478488', (x, -.016, z), (.58, .022, .07), ax=0, n=3)
        fine.strap(x - .29, z, -.030, .40, 1, .018)
    board('paint', '#478488', (x, -.014, .88), (.30, .016, .32), n=2, ax=2)
    board('glow', '#ffe6b0', (x, -.024, .88), (.24, .004, .26), n=1)
    board('paint', '#478488', (x, -.028, .88), (.018, .010, .26), ax=2, n=1)
    board('paint', '#478488', (x, -.028, .88), (.24, .010, .018), ax=0, n=1)
    blob('brass', '#d9a94c', (x + .22, -.045, .66), (.020, .022, .020), seg=12)
    fine.mat_(x, -.22, .0)


def bed():
    with at((-2.33, 1.28, 0)):
        for y in (-.88, .82):
            for s in (-1, 1):
                board('wood', OAK[0], (s * .52, y, .30 if y < 0 else .40), (.08, .08, .60 if y < 0 else .80), ax=2, n=4, ch=.01)
                blob('wood', OAK[3], (s * .52, y, .63 if y < 0 else .83), .050, seg=14)
            for z in ((.34, .48) if y < 0 else (.44, .58, .72)):
                board('wood', R.choice(OAK), (0, y, z), (1.0, .035, .115), ax=0, n=4)
        for s in (-1, 1):
            board('wood', R.choice(OAK), (s * .52, -.03, .27), (.04, 1.66, .15), ax=1, n=5)
        cushion(0, -.03, .38, 1.04, 1.68, .24, '#f6ecd6')
        # a quilt of patches, each a cloth of its own
        cols = ['#c8503f', '#e9b7a0', '#f1e4c8', '#7fa3a8', '#d9a94c', '#8fa996']
        nx, ny = 9, 10
        for j in range(ny):
            for i in range(nx):
                V, F, m = [], [], 5
                for q in range(m + 1):
                    for p in range(m + 1):
                        u, v = (i + p / m) / nx * 2 - 1, (j + q / m) / ny
                        edge = max(0, abs(u) - .86) / .14
                        seam = min(p, m - p, 1) * min(q, m - q, 1)
                        V.append((u * .58, -.90 + v * 1.20, .505 + .035 * (1 - u * u) - .20 * edge ** 1.5 + .008 * seam + .007 * math.sin(u * 7 + v * 9)))
                for q in range(m):
                    for p in range(m):
                        a = q * (m + 1) + p
                        F.append((a, a + 1, a + m + 2, a + m + 1))
                fine.piece(V, F, 'cloth', cols[(i * 2 + j * 3 + (i * j) % 3) % 6], round_=True, tint=.05)
        cushion(-.24, .60, .56, .44, .34, .17, '#fbf4e4', .08)
        cushion(.25, .60, .56, .44, .34, .17, '#f6e6d2', -.06)


def shelf():
    """Shelves of books, and the small things one brings home."""
    x, w = 2.42, .92
    for s in (-1, 1):
        board('wood', OAK[1], (x + s * w / 2, -.12, .66), (.035, .24, 1.32), ax=2, n=5)
    for i, z in enumerate((.06, .38, .70, 1.00, 1.32)):
        board('wood', R.choice(OAK), (x, -.12, z), (w + .03, .25, .032), ax=0, n=5)
    board('wood', OAK[2], (x, -.005, .68), (w, .012, 1.30), ax=2, n=1)
    books(x - .43, x + .10, -.13, .395, .27)
    books(x - .10, x + .43, -.13, .715, .25)
    books(x - .43, x - .02, -.13, 1.015, .25)
    vase(x - .28, -.13, .716, ['#c78bc9', '#9b7fd6', '#f6e6e2'], '#c9973f', .8)
    furnish.pot(x + .25, -.13, .060)
    with at((0, 0, .33)):
        furnish.pot(x + .27, -.13, .055)
        fine.geranium((x + .27, -.13, .33 - .23), 4, '#d93a48', .6)
    for i in range(4):
        lathe('clay', ['#b9603d', '#d8cfba', '#7fa3a8', '#c9973f'][i], [(.03, 0), (.045, .04), (.040, .09), (.028, .10), (.032, .115), (.026, .113)], (x - .34 + i * .11, -.13, 1.017 if i > 4 else .076), seg=16)
    for i in range(3):
        cushion(x + .22, -.13, 1.05 + i * .045, .30, .18, .05, ['#e9b7a0', '#f1e4c8', '#8fa996'][i])
    vase(x + .1, -.13, 1.336, ['#f2a7b4', '#f7c6cc', '#fbe3df'], '#a9c4bd', 1.15)
    fine.lantern((x - .30, -.14, 1.41), 1, 5)


def chest():
    """A long chest under the window to sit on, with cushions."""
    board('wood', OAK[0], (0, -.21, .17), (1.24, .36, .26), ax=0, n=6, ch=.01)
    for i in range(4):
        board('wood', R.choice(OAK), (-.465 + i * .31, -.396, .17), (.27, .016, .20), ax=0, n=2, ch=.006)
    board('wood', OAK[3], (0, -.21, .32), (1.30, .42, .04), ax=0, n=6, ch=.01)
    cushion(0, -.21, .375, 1.22, .38, .09, '#8fa996')
    cushion(-.42, -.10, .50, .30, .28, .13, '#e9b7a0', .3)
    cushion(.40, -.12, .50, .28, .28, .13, '#f2c14e', -.2)


def desk():
    """Where the camera and the prints lie, by the door to the village."""
    with at((0, 0, 0)):
        for s in (-1, 1):
            for y in (-.44, -.06):
                board('wood', OAK[2], (s * .46, y, .24), (.055, .055, .48), ax=2, n=4)
        board('wood', OAK[1], (0, -.25, .44), (.94, .40, .09), ax=0, n=4)
        board('wood', OAK[3], (0, -.25, .505), (1.08, .54, .035), ax=0, n=7, ch=.008)
        for s in (-1, 1):
            blob('brass', '#d9a94c', (s * .22, -.46, .44), .014, seg=9)
        for i in range(6):
            board('lace', '#fbf6ea', (-.18 + R.uniform(-.14, .14), -.28 + R.uniform(-.10, .10), .526 + i * .002), (.15, .11, .0015), (0, 0, R.uniform(-.8, .8)), n=1, tint=.01)
        board('bark', '#6d4a35', (.24, -.24, .565), (.17, .07, .085), (0, 0, .3), n=2, ax=0, ch=.01)
        board('iron', '#c9c4ba', (.24, -.24, .613), (.165, .066, .016), (0, 0, .3), n=2, ax=0)
        with at((.25, -.275, .56), (math.pi / 2, 0, .3)):
            lathe('iron', '#3a3331', [(.030, 0), (.032, .05), (.026, .052), (.022, .04), (0, .04)], seg=20)
        vase(-.42, -.14, .523, ['#9b7fd6', '#6a8ae0', '#f6e6e2'], '#d8cfba', .9)
        fine.lantern((.44, -.14, .60), 1, 6)


@part
def room():
    floor()
    with at((-X, Y, 0)):
        wall(X * 2 + .1, [])
    with at((0, Y, 0)):
        panels(-X, -1.31), panels(-.53, .19), panels(1.45, X)
        door(-.92)
        stove()
        shelf()
        board('wood', OAK[0], (0, -.03, HIGH - .04), (X * 2, .08, .09), ax=0, n=12, j=.003)
        for wall_, x, z, w, h in FRAMES:
            if wall_ == 'b':
                with at((0, -.262 if .2 < x < 1.44 and z > 1.2 and x < 1 else 0, 0)):
                    frame(x, z, w, h)
    # the left wall, seen from inside: along it means toward you
    with at((-X, 0, 0), (0, 0, math.pi / 2)):
        with at((-Y - .1, 0, 0)):
            x, z, w, h = .0, 1.08, .86, .78
            wall(Y * 2 + .2, [[(x + Y + .1 - w / 2, z - h / 2), (x + Y + .1 + w / 2, z - h / 2), (x + Y + .1 + w / 2, z + h / 2), (x + Y + .1 - w / 2, z + h / 2)]])
        panels(-Y, Y)
        window(x, z, w, h)
        chest()
        with at((-1.42, 0, 0)):
            desk()
        board('wood', OAK[0], (0, -.03, HIGH - .04), (Y * 2, .08, .09), ax=0, n=9, j=.003)
        for wall_, x, z, w, h in FRAMES:
            if wall_ == 'l':
                frame(x, z, w, h)
    bed()
    rug(.75, .25, 2.3, 1.5, ['#c8503f', '#f1e4c8', '#3f7a7d', '#f1e4c8', '#d9a94c'])
    fine.mat_(1.6, -Y + .16, .0)


@part
def table():
    """A round table laid for tea."""
    lathe('wood', '#96683f', [(.0, 0), (.20, .0), (.17, .04), (.06, .09), (.045, .22), (.06, .34), (.14, .42), (0, .42)], seg=24)
    for i in range(7):
        y = -.42 + (i + .5) * .12
        long = 2 * math.sqrt(max(.01, .42 ** 2 - y ** 2))
        board('wood', R.choice(PALE), (0, y, .445), (long, .117, .036), ax=0, n=6, ch=.006)
    rod('wood', '#96683f', [(math.cos(a) * .415, math.sin(a) * .415, .443) for a in np.linspace(0, math.tau, 49)], .024, 8)
    lathe('cloth', '#f4ecd8', [(0, 0), (.25, 0), (.255, -.002)], (0, 0, .466), seg=40)
    lathe('paint', '#7fa3a8', [(.035, 0), (.075, .03), (.080, .07), (.050, .11), (.020, .118), (.012, .135), (0, .137)], (-.06, .06, .468), seg=24)
    rod('paint', '#7fa3a8', [(.01, .06, .51), (.05, .06, .55), (.065, .06, .575)], .010, 8)
    rod('paint', '#7fa3a8', [(-.125, .06, .55), (-.175, .06, .54), (-.170, .06, .50), (-.13, .06, .49)], .007, 7)
    for x, y in ((.18, -.14), (-.20, -.16)):
        lathe('paint', '#f6ecd6', [(.02, 0), (.055, .008), (.058, .012), (.02, .006)], (x, y, .467), seg=20)
        lathe('paint', '#f6ecd6', [(.018, 0), (.032, .02), (.036, .045), (.031, .043), (0, .036)], (x, y, .475), seg=20)
    blob('bread', '#b9783c', (.18, .15, .495), (.075, .060, .040), seg=18, rough=.02)


@part
def chair():
    """A chair of turned wood with a plaited seat."""
    for x in (-.15, .15):
        rod('wood', OAK[1], [(x, -.14, 0), (x, -.14, .30)], .017, 9)
        rod('wood', OAK[1], [(x, .14, 0), (x, .14, .30), (x * .98, .19, .66)], .018, 9)
    for z in (.10, .18):
        for s in (-1, 1):
            rod('wood', OAK[2], [(-.15, s * .14, z), (.15, s * .14, z)], .009, 7)
            rod('wood', OAK[2], [(s * .15, -.14, z + .03), (s * .15, .14, z + .03)], .009, 7)
    for i in range(13):
        board('bread', R.choice(['#d0ac6a', '#c49d58', '#dab878']), (0, -.155 + i * .026, .305), (.35, .025, .022), ax=0, n=5, ch=.005)
    for i, z in enumerate((.42, .51, .60)):
        rod('wood', OAK[3], [(-.15, .155 + i * .012, z), (0, .180 + i * .012, z + .008), (.15, .155 + i * .012, z)], .020, 8, .4)
    cushion(0, 0, .335, .32, .29, .05, '#c8503f')


@part
def armchair():
    """A deep chair by the fire."""
    c = '#6f8f97'
    cushion(0, 0, .17, .62, .56, .24, fine.shade(c, .85))
    cushion(0, -.03, .32, .48, .50, .16, c)
    with at((0, .24, .48), (1.32, 0, 0)):
        cushion(0, 0, 0, .62, .62, .20, c)
    for s in (-1, 1):
        with at((s * .31, -.02, .32), (0, 1.45, 0)):
            cushion(0, 0, 0, .34, .56, .16, fine.shade(c, .93))
        rod('wood', OAK[0], [(s * .24, -.22, 0), (s * .24, -.22, .08)], .022, 9)
    cushion(.08, .06, .46, .30, .26, .12, '#f2c14e', .4)


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    fine.BUILD.update(MAKE)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else MAKE:
        cam = stage.begin(int(os.environ.get('SAMPLES', 48)))
        had = set(bpy.data.objects)
        fine.assemble(name, bpy.context.scene)
        for p, e in fine.LIGHTS:
            stage.lamp(p, e)
        if name == 'room':
            stage.lamp((0, -.6, 2.6), 30, (1, .74, .46), .7)
        stage.picture(cam, name, out, [o for o in bpy.data.objects if o not in had and o.type == 'MESH'], ppu=int(os.environ.get('DOTS', 180)), shadow=name != 'room')
    json.dump([dict(wall=w, x=x, z=z, w=a, h=b, out=.262 if w == 'b' and .2 < x < 1 and z > 1.2 else 0) for w, x, z, a, b in FRAMES], open(f'{out}/frames.json', 'w'))
