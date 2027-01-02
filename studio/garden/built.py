"""What can be set up in the garden, each seen from as many sides as it can be turned. python built.py OUT [names]
A row for each way it is turned, a column for each of its looks. Lines, such as fences, are made in lengths that are laid along a stroke."""
import math, os, sys
import numpy as np

import stage
import fine
import furnish
import nature
import things

R, tau = fine.R, math.tau
LONG = .6
BARK = ['#7c6450', '#8a705a', '#6e5845']
GREY = ['#a8a29a', '#8d8680', '#b8b0a4', '#9c9288', '#b3a48f', '#a69a86']
MAKE = {}


def built(ways=1, looks=1, turn=tau, cell=(1, 1, .3), lit=False):
    """`ways` pictures over `turn`; `cell` is how wide and high a picture is, and how far its foot is above its lower edge."""
    def keep(f):
        MAKE[f.__name__] = dict(make=f, ways=ways, looks=looks, turn=turn, cell=cell, lit=lit)
        return f
    return keep


def same(seed):
    """What stands where two lengths meet is the same in both."""
    R.seed(seed)


@built(16, 2, math.pi, (.86, 1.12, .28))
def picket(look):
    for x in (-LONG / 2, LONG / 2):
        same(4)
        with fine.at((x, 0, 0)):
            furnish.post(0, .03, .62, .075)
    R.seed(20 + look)
    for z in (.16, .41):
        fine.board('wood', R.choice(furnish.WHITE), (0, .020, z), (LONG, .028, .05), ax=0, n=4, j=.002, tint=.05)
    for i in range(4):
        furnish.paling(-LONG / 2 + .125 + i * .117, .54)


@built(16, 2, math.pi, (1.06, 1.16, .32))
def rustic(look):
    for x in (-LONG / 2, LONG / 2):
        same(7)
        fine.rod('bark', BARK[0], [(x, 0, -.03), (x + .006, .004, .3), (x, 0, .60)], [.048, .044, .042], 14)
        fine.lathe('end', '#cdb486', [(.041, 0), (.030, .012), (0, .016)], (x, 0, .598), seg=14)
    R.seed(30 + look)
    for z in (.22, .46):
        b = R.uniform(-.018, .018)
        fine.rod('bark', R.choice(BARK), [(-LONG / 2 - .05, -.045, z), (0, -.045 + b * .4, z + b), (LONG / 2 + .05, -.045, z)], [.030, .027, .031], 12)
        for x in (-LONG / 2, LONG / 2):
            for k in range(3):
                fine.lathe('end', '#c3a878', [(.050, -.008), (.057, 0), (.050, .008)], (x, -.006, z - .014 + k * .014), (.05, 0, 0), 14)
    if look:
        with fine.at((0, -.055, 0), k=.7):
            fine.vine([(-.32, 0, .0), (-.15, 0, .28), (.08, 0, .58), (.3, 0, .68)], 80)


@built(1, 3, cell=(.96, 1.06, .36))
def hedge(look):
    R.seed(50 + look)
    fine.blob('leaf', '#35662a', (0, 0, .30), (.21, .21, .29), seg=16, rough=.05)
    for i in range(2600):
        z = (i + .5) / 2600
        a = i * 2.39996
        # a clipped hedge: upright sides, and a round top
        d, up = ((1, 0) if z < .68 else (math.sqrt(max(0, 1 - (z - .68) / .32)), 1))
        high = .05 + z / .68 * .46 if z < .68 else .51 + .11 * math.sqrt(1 - d * d)
        k = .262 * d * R.uniform(.88, 1.06)
        tilt = R.uniform(.5, 1.25) if not up else R.uniform(.5, 1.25) * d + R.uniform(-.3, .3)
        fine.leaf((math.cos(a) * k, math.sin(a) * k, high + R.uniform(-.015, .02)), (math.pi / 2 - tilt, R.uniform(-.6, .6), a - math.pi / 2 + R.uniform(-.8, .8)), R.uniform(.055, .085),
                  R.choice(['#4f8636', '#5d963a', '#437a30', '#6ea544', '#3c6e2c', '#7cae4c']), 'long')


@built(16, 3, math.pi, (.90, .86, .28))
def wall(look):
    R.seed(60 + look)
    z, row = 0, 0
    while z < .34:  # courses of field stone on both faces
        high = R.uniform(.07, .115)
        for side in (-1, 1):
            x = -LONG / 2 - (.06 if row % 2 else .0)
            while x < LONG / 2 - .03:
                w = R.uniform(.11, .24)
                fine.board('stone', R.choice(GREY), (x + w / 2, side * (.085 - z * .05), z + high / 2), (w * .97, .15, high * .96), (R.uniform(-.04, .04), R.uniform(-.05, .05), R.uniform(-.06, .06)),
                           ch=.022, n=3, j=.010, ax=0, tint=.12)
                x += w
        z += high * .95
        row += 1
    x = -LONG / 2
    while x < LONG / 2 - .03:  # flat stones along the top
        w = R.uniform(.13, .22)
        fine.board('stone', R.choice(GREY), (x + w / 2, 0, z + .03), (w * .98, .32, .055), (R.uniform(-.04, .04), R.uniform(-.05, .05), R.uniform(-.05, .05)), ch=.018, n=3, j=.008, ax=0, tint=.12)
        x += w


@built(1, 5, cell=(1.0, .80, .30))
def rock(look):
    return [nature.stone(40 + look * 7, size=[(.34, .25, .22), (.22, .19, .15), (.28, .20, .30), (.18, .15, .10), (.38, .28, .16)][look], color=GREY[look], moss=.35)]


@built(8, 1, cell=(1.5, 1.5, .46))
def bench(look):
    fine.bench_(0, 0, 0, 1.15)


@built(4, 1, math.pi, (2.0, 2.4, .54))
def arch(look):
    furnish.arch()


@built(1, 1, cell=(.9, 1.5, .28), lit=True)
def lamp(look):
    furnish.lamp()


@built(1, 1, cell=(.9, .9, .30))
def pots(look):
    furnish.pots()


@built(1, 1, cell=(.9, 1.1, .32))
def hive(look):
    furnish.hive()


@built(8, 1, cell=(.7, 1.72, .24))
def birdhouse(look):
    """A little house for birds on a tall post."""
    fine.board('wood', '#8a6a4c', (0, 0, .48), (.06, .06, .96), ax=2, n=7, ch=.008)
    for s in (-1, 1):
        fine.rod('wood', '#7a5a40', [(0, 0, .80), (s * .09, 0, .95)], .016, 7)
    wall_, roof = '#e9dcc0', ['#7fa3a8', '#8cb0b2', '#739a9f']
    fine.board('wood', '#8a6a4c', (0, 0, .965), (.30, .28, .022), ax=0, n=3)
    for y, hole in ((-.10, True), (.10, False)):
        fine.plate('wood', wall_, [(-.11, .975), (.11, .975), (.11, 1.14), (0, 1.25), (-.11, 1.14)], .018, (0, y, 0), ch=.004, ax=2, tint=.04)
        if hole:
            fine.lathe('iron', '#1d1511', [(0, 0), (.030, 0), (.030, .004)], (0, y - .004, 1.115), (math.pi / 2, 0, 0), 20)
            fine.lathe('wood', '#b08a63', [(.030, 0), (.040, 0), (.040, .010), (.030, .010)], (0, y - .001, 1.115), (math.pi / 2, 0, 0), 20)
            fine.rod('wood', '#9a7350', [(0, y, 1.045), (0, y - .07, 1.045)], .008, 8)
    for s in (-1, 1):
        fine.board('wood', wall_, (s * .115, 0, 1.06), (.016, .20, .17), ax=1, n=3, tint=.04)
        for i in range(4):
            for j in range(4):
                t = (i + .5) / 4
                fine.board('wood', R.choice(roof), (s * (.165 - t * .155), -.126 + j * .084, 1.125 + t * .148 + .004 * (j % 2)), (.060, .082, .012), (0, s * .76, 0), ax=0, n=2, ch=.003)
    fine.board('wood', roof[2], (0, 0, 1.285), (.05, .36, .018), ax=1, n=3)


@built(1, 1, cell=(1.3, 2.4, .28))
def flag(look):
    """A garden flag on a white pole. There is no wind, so it hangs in folds."""
    fine.lathe('wood', furnish.WHITE[0], [(.05, 0), (.05, .03), (.026, .06), (.018, 1.95), (0, 1.95)], seg=18)
    fine.blob('brass', '#d2a548', (0, 0, 1.98), .036, seg=18)
    n, m = 90, 70
    V, F, C = [], [], []

    def cloth(s, t):
        """A daisy on cream, with a green hem."""
        if min(s * .4, t * .46, (1 - s) * .4, (1 - t) * .46) < .03:
            return '#5f9a5c'
        x, y = (s - .5) * .40, (t - .5) * .46
        d, a = math.hypot(x, y), math.atan2(y, x)
        return '#f2b632' if d < .035 else '#ef9fb0' if d < .085 + .045 * math.cos(a * 8) else '#fbf1da'
    for i in range(n + 1):
        for j in range(m + 1):
            s, t = i / n, j / m
            x = .02 + s * .40 * (1 - .22 * t) + .012 * math.sin(s * 19)
            V.append((x, .045 * math.sin(s * 15 + .5) * (.3 + s), 1.88 - t * .46 - s * s * .17 - .012 * math.sin(s * 14)))
            C.append(fine.lin(cloth(s, t)) * (1 + .1 * math.sin(s * 15)))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            F.append((a, a + 1, a + m + 2, a + m + 1))
    fine.piece(V, F, 'cloth', '#ffffff', C=np.array(C), tint=0)


@built(1, 1, cell=(.8, 1.7, .26))
def chimes(look):
    """Wind chimes on an iron crook."""
    pts = [(0, 0, 0), (0, 0, 1.15)] + [(.15 - .15 * math.cos(a), 0, 1.15 + .15 * math.sin(a)) for a in np.linspace(.2, math.pi + .5, 12)]
    fine.rod('iron', '#3a3331', pts, .013, 10)
    x = pts[-1][0]
    fine.rod('end', '#cdb486', [(x, 0, 1.10), (x, 0, 1.0)], .003, 5)
    fine.lathe('wood', '#9a6e48', [(0, 0), (.062, 0), (.066, .008), (.05, .02), (0, .024)], (x, 0, .99), seg=24)
    for i in range(6):
        a = i * tau / 6
        long = .22 + .035 * i
        px, py = x + math.cos(a) * .046, math.sin(a) * .046
        fine.rod('end', '#cdb486', [(px, py, .99), (px, py, .94)], .002, 4)
        fine.lathe('brass', '#cfd4d2' if i % 2 else '#d8b25a', [(.0095, 0), (.0095, long)], (px, py, .94 - long), seg=12)
    fine.rod('end', '#cdb486', [(x, 0, .99), (x, 0, .58)], .002, 4)
    fine.blob('wood', '#9a6e48', (x, 0, .80), (.026, .026, .010), seg=14)
    fine.leaf((x, 0, .60), (-math.pi / 2 - .1, 0, 0), .11, '#6ea544', 'long')


def summerhouse(part):
    """An octagonal summer house, open toward the front, in two pictures: what is behind you when you stand in it, and what is before you."""
    r, n = 1.22, 8
    at = lambda k, rr=r: (math.sin((k + .5) * tau / n) * rr, -math.cos((k + .5) * tau / n) * rr)
    R.seed(90)
    if part == 'back':
        for i in range(18):  # the floor
            y = -1.13 + i * .133
            half = min(1.12, 1.127 * math.sqrt(2) - .05 - abs(y))
            fine.board('wood', R.choice(furnish.WOOD), (0, y, .05), (half * 2, .127, .03), ax=0, n=6, j=.002, tint=.10)
        for k in range(n):
            a = k * tau / n  # a wide board round the edge, over the ends of the others
            fine.board('wood', R.choice(furnish.WOOD), (math.sin(a) * 1.10, -math.cos(a) * 1.10, .045), (.99, .12, .062), (0, 0, a), ax=0, n=6, j=.002, tint=.08)
    for k in range(n):
        x, y = at(k)
        far = y * math.cos(stage.PSI) - x * math.sin(stage.PSI) > 0
        if far == (part == 'back'):
            fine.board('wood', R.choice(furnish.WHITE), (x, y, .86), (.085, .085, 1.68), (0, 0, (k + .5) * tau / n), ax=2, n=8, j=.002, ch=.010, tint=.04)
            for z in (.12, 1.60):
                fine.board('wood', furnish.WHITE[0], (x, y, z), (.115, .115, .05), (0, 0, (k + .5) * tau / n), ax=0, n=2, ch=.008, tint=.03)
        (ax, ay), (bx, by) = at(k - 1), at(k)
        mx, my, turn = (ax + bx) / 2, (ay + by) / 2, math.atan2(by - ay, bx - ax)
        long = math.hypot(bx - ax, by - ay)
        far = my * math.cos(stage.PSI) - mx * math.sin(stage.PSI) > 0
        if far == (part == 'back'):
            with fine.at((mx, my, 0), (0, 0, turn)):
                fine.board('wood', furnish.WHITE[1], (0, 0, 1.63), (long, .05, .10), ax=0, n=5, tint=.03)
                for s in (-1, 1):  # a curved brace in each corner
                    fine.rod('wood', furnish.WHITE[2], [(s * (long / 2 - .04), 0, 1.34), (s * (long / 2 - .09), 0, 1.47), (s * (long / 2 - .22), 0, 1.58)], .018, 7)
                if k:  # no railing where you come in
                    for z in (.18, .60):
                        fine.board('wood', furnish.WHITE[0], (0, 0, z), (long - .08, .04, .045), ax=0, n=4, tint=.03)
                    for i in range(8):
                        fine.board('wood', R.choice(furnish.WHITE), ((i - 3.5) * long / 9, 0, .39), (.026, .020, .40), ax=2, n=3, tint=.04)
    if part == 'front':
        top, low, rows = 2.42, 1.66, 9
        for k in range(n):
            a = k * tau / n
            b, c = a - tau / 16, a + tau / 16
            fine.piece([(math.sin(b) * 1.34, -math.cos(b) * 1.34, low - .012), (math.sin(c) * 1.34, -math.cos(c) * 1.34, low - .012), (0, 0, top - .012)], [(0, 1, 2)], 'wood', '#4f6f74')
            with fine.at((0, 0, 0), (0, 0, a)):
                for j in range(rows):
                    t = (j + .5) / rows
                    d = 1.36 * math.cos(tau / 16) * (1 - t) + .03
                    half = d * math.tan(tau / 16)
                    many = max(1, round(half * 2 / .15))
                    for i in range(many):
                        fine.board('wood', R.choice(['#6b8f94', '#7a9da0', '#5f8489', '#86a8a9']), ((i + .5) / many * half * 2 - half, -d, low + t * (top - low) + .008 * (i % 2)),
                                   (half * 2 / many * .97, .19, .016), (math.atan2(top - low, 1.36), 0, R.uniform(-.02, .02)), ax=1, n=2, ch=.004, tint=.12)
        for k in range(n):
            a = (k + .5) * tau / n
            fine.rod('wood', '#587c81', [(math.sin(a) * 1.37, -math.cos(a) * 1.37, low + .015), (0, 0, top + .03)], .024, 7)
        fine.lathe('wood', furnish.WHITE[0], [(.10, 0), (.11, .03), (.05, .07), (.07, .12), (.045, .18), (.012, .27), (0, .28)], (0, 0, top), seg=20)


@built(1, 1, cell=(3.0, 3.6, 1.10))
def gazebo_back(look):
    summerhouse('back')


@built(1, 1, cell=(3.0, 3.6, 1.10))
def gazebo(look):
    summerhouse('front')


def footbridge(part):
    """A little arched bridge. Its railing on the far side goes with the boards, the near one is a picture of its own."""
    L, half = 1.5, .62
    rise = lambda x: .05 + .24 * math.cos(x / L * 1.45)
    R.seed(120)
    with fine.at((0, 0, 0), (0, 0, -math.pi / 6)):
        if part == 'back':
            for y in (-.46, .46):  # two bent beams carry it
                for k in range(10):
                    a, b = -1.36 + k * .272, -1.36 + (k + 1) * .272
                    za, zb = rise(a) - .075, rise(b) - .075
                    fine.board('wood', '#6f5039', ((a + b) / 2, y, (za + zb) / 2), (math.hypot(.272, zb - za) + .01, .09, .10), (0, -math.atan2(zb - za, .272), 0), ax=0, n=3, tint=.06)
            for k in range(23):
                x = -L + .065 + k * .1305
                slope = (rise(x + .05) - rise(x - .05)) / .1
                fine.board('wood', R.choice(furnish.WOOD), (x + R.uniform(-.003, .003), R.uniform(-.012, .012), rise(x)), (.121, 1.30, .035), (0, -math.atan(slope), R.uniform(-.012, .012)), ax=1, n=5, j=.003, tint=.12)
        y = half if part == 'back' else -half
        xs = (-1.38, -.69, 0, .69, 1.38)
        for x in xs:
            fine.board('wood', R.choice(furnish.WHITE), (x, y, rise(x) + .24), (.075, .075, .66), ax=2, n=5, j=.002, ch=.010, tint=.05)
            fine.board('wood', furnish.WHITE[0], (x, y, rise(x) + .585), (.105, .105, .035), ax=0, n=2, ch=.008, tint=.03)
        for up, r in ((.52, .030), (.28, .020)):
            fine.rod('wood', furnish.WHITE[1], [(x, y, rise(x) + up) for x in np.linspace(-1.38, 1.38, 15)], r, 10)


BRIDGE = (3.4, 3.5, 1.30)


@built(6, 1, math.pi, BRIDGE)
def bridge_back(look):
    footbridge('back')


@built(6, 1, math.pi, BRIDGE)
def bridge(look):
    footbridge('front')


def modeled(name, look):
    """Builds one look, and gives back what it is made of."""
    f = MAKE[name]['make']
    got = []
    fine.BUILD[name] = lambda: got.extend(f(look) or [])
    made = things.built(name) if name != 'rock' else f(look)
    return made


def main():
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else MAKE:
        d = MAKE[name]
        cam = stage.begin(int(os.environ.get('SAMPLES', 64)))
        rows = [lambda look=look: modeled(name, look) for look in range(d['looks'])]
        stage.around(cam, name, out, rows, d['ways'], d['cell'], turn=d['turn'], nights=d['lit'])


if __name__ == '__main__':
    main()
