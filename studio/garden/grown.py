"""More that can be set up: low edgings for beds and paths, climbers on a trellis, mushrooms and reeds. python grown.py OUT [names]"""
import math

import numpy as np

import stage  # noqa: F401  (finds the kit)
import fine
import furnish
from built import LONG, MAKE, R, built, main, same

MAKE.clear()  # only what is made here
EDGE = (.86, .62, .26)
TILT = math.pi / 2


# ---- edgings, no higher than a hand or two
@built(1, 3, cell=(.62, .58, .24))
def box_edge(look):
    R.seed(110 + look)
    fine.blob('leaf', '#35662a', (0, 0, .10), (.115, .115, .11), seg=16, rough=.05)
    n = 900
    for i in range(n):
        z, a = (i + .5) / n, i * 2.39996
        d = 1 if z < .55 else math.sqrt(max(0, 1 - ((z - .55) / .45) ** 2))
        k = .145 * d * R.uniform(.9, 1.06)
        fine.leaf((math.cos(a) * k, math.sin(a) * k, .02 + z * .21 + R.uniform(-.008, .010)), (TILT - R.uniform(.5, 1.2) * d, R.uniform(-.6, .6), a - TILT + R.uniform(-.8, .8)), R.uniform(.034, .050),
                  R.choice(['#62a040', '#72b046', '#549038', '#84bf52', '#4b8234', '#98cc60']), 'long')


@built(16, 3, math.pi, EDGE)
def stone_edge(look):
    R.seed(120 + look)
    x = -LONG / 2
    while x < LONG / 2 - .05:
        w = R.uniform(.09, .17)
        fine.blob('stone', R.choice(['#a8a29a', '#b8b0a4', '#9c9288', '#b3a48f', '#c0b6a4']), (x + w / 2, R.uniform(-.015, .015), .035), (w * .54, R.uniform(.055, .075), R.uniform(.055, .085)), (0, 0, R.uniform(-.3, .3)), seg=14, rough=.07)
        x += w * .96


@built(16, 2, math.pi, EDGE)
def brick_edge(look):
    """Bricks set on their corners, each leaning on the one before."""
    R.seed(130 + look)
    for i in range(8):
        x = -LONG / 2 + (i + .5) * LONG / 8
        fine.board('stone', R.choice(['#b5573c', '#a84c34', '#c06a48', '#9c4530', '#b86248']), (x, R.uniform(-.006, .006), .055), (.046, .105, .19), (R.uniform(-.04, .04), .62 + R.uniform(-.05, .05), R.uniform(-.04, .04)), ch=.008, n=3, j=.003, tint=.14)


@built(16, 2, math.pi, EDGE)
def willow_edge(look):
    """Rods woven in and out between stakes."""
    BARK = ['#8a6238', '#7a5430', '#9c7444', '#6b4a2c', '#a8824e']
    n, high = 5, 9
    for i in range(n):
        x = -LONG / 2 + i * LONG / (n - 1)
        same(9 if i in (0, n - 1) else 140 + look * 9 + i)
        fine.rod('bark', R.choice(BARK[:3]), [(x, 0, -.02), (x + R.uniform(-.004, .004), 0, .12), (x + R.uniform(-.006, .006), 0, .235 + R.uniform(-.01, .02))], [.0135, .012, .011], 9)
        fine.lathe('end', '#d9bd8a', [(.0105, 0), (.007, .003), (0, .004)], (x, 0, .24), seg=9)
    R.seed(150 + look)
    for k in range(high):
        pts = [(x, (.017 if k % 2 else -.017) * math.cos((x + LONG / 2) / LONG * (n - 1) * math.pi), .018 + k * .022 + R.uniform(-.002, .002)) for x in np.linspace(-LONG / 2 - .01, LONG / 2 + .01, 33)]
        fine.rod('bark', R.choice(BARK), pts, [R.uniform(.0095, .0118)] * len(pts), 7)


@built(16, 2, math.pi, EDGE)
def picket_edge(look):
    R.seed(160 + look)
    fine.board('wood', R.choice(furnish.WHITE), (0, .012, .10), (LONG, .014, .030), ax=0, n=4, j=.001, tint=.05)
    for i in range(8):
        x, h, w = -LONG / 2 + (i + .5) * LONG / 8, .22 * R.uniform(.95, 1.05), .046
        fine.plate('wood', R.choice(furnish.WHITE), [(-w / 2, .0), (w / 2, .0), (w / 2, h - .03), (0, h), (-w / 2, h - .03)], .013, (x, 0, 0), (0, R.uniform(-.03, .03), 0), ch=.003, ax=2, tint=.05)


# ---- climbers
W, H = .42, 1.18
GREEN = ['#4f8636', '#5d963a', '#6ea544', '#437a30', '#7cae4c']


def trellis(wood):
    """Laths crossed slantwise between two posts."""
    for x in (-W, W):
        fine.board('wood', wood, (x, 0, H / 2), (.045, .045, H), ax=2, n=6, j=.002, ch=.006, tint=.06)
        fine.blob('wood', wood, (x, 0, H + .02), (.030, .030, .030), seg=12)
    for z in (.10, H - .05):
        fine.board('wood', wood, (0, 0, z), (2 * W, .030, .036), ax=0, n=5, j=.002, tint=.06)
    for s in (-1, 1):
        for i in range(-3, 7):
            a, b = (-W, .10 + i * .17), (W, .10 + i * .17 + 2 * W * .9)
            t0, t1 = max(0, (.10 - a[1]) / (b[1] - a[1])), min(1, (H - .05 - a[1]) / (b[1] - a[1]))
            if t1 - t0 < .08:
                continue
            p, q = [(s * (a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t) for t in (t0, t1)]
            fine.board('wood', wood, ((p[0] + q[0]) / 2, s * .008, (p[1] + q[1]) / 2), (math.hypot(q[0] - p[0], q[1] - p[1]), .010, .020), (0, -math.atan2(q[1] - p[1], q[0] - p[0]), 0), ax=0, n=5, tint=.06)


def climb(seed, kind, leaves, greens, flowers, flower, thick=.016):
    """Stems that wind up the trellis, with leaves on both faces and `flower` put where it likes to hang."""
    R.seed(seed)
    stems = []
    for k in range(6):
        x = R.uniform(-.10, .10)
        drift = (k - 2.5) * .15
        P = [(x + drift * t + .07 * math.sin(t * 7 + k), .028 * math.sin(t * 11 + k * 2), -.02 + t * (H + R.uniform(-.06, .12))) for t in np.linspace(0, 1, 26)]
        fine.rod('bark', '#7a5a3c', P, list(np.linspace(thick, .004, len(P))), 7)
        stems.append(P)
        for s in (-1, 1):
            j = R.randrange(6, 20)
            Q = [(P[j][0] + s * t * R.uniform(.20, .30), P[j][1] + .01 * math.sin(t * 5), P[j][2] + t * .20 + .02 * math.sin(t * 6 + k)) for t in np.linspace(0, 1, 9)]
            Q = [(max(-W - .04, min(W + .04, x)), y, z) for x, y, z in Q]
            fine.rod('bark', '#7a5a3c', Q, list(np.linspace(.006, .0025, 9)), 5)
            stems.append(Q)
    for i in range(leaves):
        P = R.choice(stems)
        p = P[R.randrange(3 if len(P) > 10 else 0, len(P))]
        s = R.choice((-1, 1))
        fine.leaf((p[0] + R.uniform(-.07, .07), p[1] + s * R.uniform(.018, .062), p[2] + R.uniform(-.05, .05)), (-TILT - .2 + R.uniform(-.5, .4) if s < 0 else TILT + .2 + R.uniform(-.4, .5), R.uniform(-.5, .5), R.uniform(-.7, .7) + (0 if s < 0 else 0)),
                  R.uniform(.045, .085), R.choice(greens), kind)
    for i in range(flowers):
        P = R.choice(stems)
        p = P[R.randrange(5 if len(P) > 10 else 2, len(P))]
        s = -1 if i % 2 else 1
        flower((p[0] + R.uniform(-.05, .05), p[1] + s * R.uniform(.060, .085), p[2] + R.uniform(-.03, .04)), s)


def star(loc, rot, petals, size, color, stripe, middle, cup=.12):
    """A flat flower of broad pointed petals, each with a stripe down its middle."""
    with fine.at(loc, rot):
        k = R.uniform(0, 6)
        for i in range(petals):
            a = k + i * math.tau / petals
            V, C, n = [], [], 7
            for j in range(n):
                t = j / (n - 1)
                half = size * .30 * math.sin(min(1, t * .94 + .10) * math.pi) ** .8
                for w in (-1, -.3, .3, 1):
                    V.append((math.cos(a) * t * size - math.sin(a) * half * w, math.sin(a) * t * size + math.cos(a) * half * w, cup * size * t * t + abs(w) * .05 * size + .002 * (i % 2)))
                    C.append(fine.lin(stripe if abs(w) < .5 else color) * (.86 + .22 * t))
            F = [(j * 4 + w, j * 4 + w + 1, j * 4 + w + 5, j * 4 + w + 4) for j in range(n - 1) for w in range(3)]
            fine.piece(V, F, 'leaf', color, C=np.array(C), tint=.06, round_=True)
        for i in range(12):
            a = i * 2.4
            r = size * .11 * math.sqrt(i / 12)
            fine.rod('leaf', middle, [(0, 0, 0), (math.cos(a) * r, math.sin(a) * r, size * .22)], size * .016, 4)


def face(s):
    return (TILT + R.uniform(-.45, .15), 0, R.uniform(-.5, .5) + (0 if s < 0 else math.pi))


@built(8, 1, math.pi, (1.24, 1.66, .34))
def clematis(look):
    trellis('#8a6a4c')
    climb(201, 'long', 620, GREEN, 46, lambda p, s: star(p, face(s), 6, R.uniform(.060, .078), R.choice(['#6a3fc0', '#7a4fd0', '#5c36b0']), '#a04fc8', '#f4ecd0'))


@built(8, 1, math.pi, (1.24, 1.66, .34))
def honeysuckle(look):
    def horn(p, s):
        with fine.at(p, face(s)):
            for i in range(9):
                a = i * 2.39996
                o = np.array([math.cos(a), math.sin(a)])
                c = R.choice(['#f6c9a4', '#f2a0a0', '#fbe6b4', '#e97f8c'])
                fine.rod('leaf', c, [(0, 0, 0), (*(o * .018), .022), (*(o * .036), .036), (*(o * .050), .036)], [.0028, .0036, .0055, .0070], 7)
                for k in (-1, 0, 1):
                    e = o * .052 + np.array([-o[1], o[0]]) * k * .008
                    fine.rod('leaf', '#fff0cc', [(*e, .036), (*(e * 1.18), .030)], [.0042, .0016], 5)
    trellis('#7a5a40')
    climb(202, 'long', 680, ['#5d963a', '#6ea544', '#7cae4c', '#4f8636', '#86b85a'], 40, horn)


@built(8, 1, math.pi, (1.24, 1.66, .34))
def wisteria(look):
    def cluster(p, s):
        long = R.uniform(.16, .25)
        n = 54
        for i in range(n):
            t = (i + .5) / n
            a = i * 2.39996
            r = .036 * (1 - t) ** .6 + .004
            q = (p[0] + math.cos(a) * r, p[1] + math.sin(a) * r, p[2] - t * long)
            c = R.choice(['#a884d8', '#b99ae4', '#9470cc', '#d2c0f0']) if t < .75 else R.choice(['#7a58b8', '#8a68c6'])
            fine.leaf(q, (TILT * .9, 0, a - TILT), .026 * (1 - t * .55), c, 'petal')
            fine.leaf(q, (TILT * 1.5, 0, a - TILT), .020 * (1 - t * .55), '#efe6fa' if t < .6 else c, 'petal')
    trellis('#6d4f38')
    climb(203, 'long', 560, ['#7cae4c', '#8dbb58', '#6ea544', '#5d963a'], 32, cluster, .024)


@built(8, 1, math.pi, (1.24, 1.66, .34))
def ivy(look):
    trellis('#8a6a4c')
    climb(204, 'ivy', 1050, ['#3c6e2c', '#4a7f34', '#35622a', '#5a8c3c', '#6f9c4a', '#8aa858'], 0, None)


@built(8, 1, math.pi, (1.24, 1.66, .34))
def climbing_rose(look):
    def rose(p, s):
        with fine.at(p, face(s)):
            c = R.choice(['#f08ca4', '#f4a6b8', '#e8708e', '#f8c4cc'])
            size = R.uniform(.030, .042)
            for ring, n in ((1., 7), (.74, 6), (.5, 5), (.28, 4)):
                for i in range(n):
                    a = i * math.tau / n + ring * 5
                    lift = (1 - ring) * 1.15 + .25
                    fine.leaf((math.cos(a) * size * ring * .18, math.sin(a) * size * ring * .18, (1 - ring) * size * .25), (lift, 0, a - TILT), size * (ring * .75 + .32), fine.shade(c, .84 + ring * .22), 'petal')
    trellis('#f3eddd')
    climb(205, 'geranium', 640, GREEN, 62, rose)


# ---- small things
@built(1, 3, cell=(.56, .52, .20))
def mushrooms(look):
    """Fly agaric: a red cap with white warts, a ring, and a swollen foot."""
    R.seed(300 + look)
    for x, y, s in [[(0, 0, 1.), (.12, -.05, .62), (-.10, -.07, .45)], [(-.05, 0, .85), (.09, .03, .95)], [(0, 0, .7), (.10, -.06, .5), (-.11, .02, .6), (.02, -.13, .34)]][look]:
        with fine.at((x, y, 0), (R.uniform(-.08, .08), R.uniform(-.08, .08), 0), s):
            fine.lathe('end', '#f6efdf', [(.0, -.01), (.034, 0), (.036, .018), (.026, .040), (.020, .10), (.019, .155)], seg=20)
            fine.lathe('end', '#fbf6ea', [(.020, .118), (.046, .104), (.044, .110), (.020, .126)], seg=24, wob=.06)
            cap = [(.0, .222), (.040, .216), (.074, .198), (.096, .170), (.100, .152), (.092, .148), (.020, .156)]
            fine.lathe('cloth', R.choice(['#c40a00', '#b40800', '#cc1400']), cap, seg=36, wob=.015)
            for i in range(24):
                t, a = math.sqrt((i + .5) / 24), i * 2.39996
                r = .094 * t
                fine.blob('end', '#fbf4e2', (math.cos(a) * r, math.sin(a) * r, .223 - .062 * t ** 2.4), (.0085 * R.uniform(.6, 1.2), .0085 * R.uniform(.6, 1.2), .005), seg=7, rough=.15)


@built(1, 3, cell=(.66, .50, .22))
def clover(look):
    """White clover: three round leaflets, each with a pale mark, and balls of small flowers."""
    R.seed(340 + look)
    for i in range(95):
        a, r = i * 2.39996, .21 * math.sqrt((i + .5) / 95) * R.uniform(.9, 1.1)
        x, y, z = math.cos(a) * r, math.sin(a) * r, R.uniform(.030, .075) * (1.25 - r * 2)
        fine.rod('leaf', '#6ea544', [(x * .9, y * .9, 0), (x, y, z)], .0018, 4)
        turn, size, c = R.uniform(0, math.tau), R.uniform(.026, .036), R.choice(['#5d963a', '#4f8636', '#6ea544', '#58903a'])
        for k in range(3):
            b = turn + k * math.tau / 3
            o = (math.cos(b), math.sin(b))
            V, C = [(x, y, z)], [fine.lin(c) * .8]
            for ring in (.45, .62, 1.):
                for t in np.linspace(-1, 1, 7):
                    e, w = ring * size * (1 - .32 * t * t + .0), t * size * .46 * math.sqrt(ring)
                    V.append((x + o[0] * e - o[1] * w, y + o[1] * e + o[0] * w, z + .006 * ring - .004 * t * t + .003 * abs(t)))
                    C.append(fine.lin('#b9d690' if ring == .62 else c) * (.95 + .15 * ring))
            F = [(0, j, j + 1) for j in range(1, 7)] + [(1 + q * 7 + j, 1 + (q + 1) * 7 + j, 2 + (q + 1) * 7 + j, 2 + q * 7 + j) for q in range(2) for j in range(6)]
            fine.piece(V, F, 'leaf', c, C=np.array(C), tint=.06, round_=True)
    for i in range(9):
        a, r = i * 2.4 + look, .17 * math.sqrt((i + .5) / 9)
        q = np.array((math.cos(a) * r, math.sin(a) * r, R.uniform(.10, .15)))
        fine.rod('leaf', '#7aac4e', [(q[0] * .9, q[1] * .9, 0), tuple(q)], .0024, 5)
        for j in range(40):
            z = 1 - 1.7 * (j + .5) / 40
            t = j * 2.39996
            d = math.sqrt(max(0, 1 - z * z))
            fine.leaf((q[0] + math.cos(t) * d * .012, q[1] + math.sin(t) * d * .012, q[2] + z * .012), (math.asin(max(-1, min(1, z))), 0, t - TILT), .017, '#ffffff' if z > -.2 else '#f6dcd6', 'petal')


@built(1, 3, cell=(.80, 1.52, .26))
def reeds(look):
    """Reed mace: long blades, and brown heads on stiff stalks."""
    R.seed(320 + look)
    for i in range(38):
        a, r = R.uniform(0, math.tau), .15 * math.sqrt(R.random())
        x, y, high, lean = math.cos(a) * r, math.sin(a) * r, R.uniform(.55, 1.05), R.uniform(.02, .20)
        b = a + R.uniform(-.7, .7)
        P = np.array([(x + math.cos(b) * lean * t * t, y + math.sin(b) * lean * t * t, high * (t - .10 * lean * 4 * t ** 4)) for t in np.linspace(0, 1, 10)])
        side = np.array([-math.sin(b), math.cos(b), 0])
        half = .0115 * (1 - np.linspace(0, 1, 10) ** 3) + .0006
        V = np.concatenate([P - side * half[:, None], P, P + side * half[:, None]])
        V[10:20] -= np.array([math.cos(b), math.sin(b), 0]) * .003
        fine.piece(V, [(q * 10 + j, q * 10 + j + 1, (q + 1) * 10 + j + 1, (q + 1) * 10 + j) for q in range(2) for j in range(9)], 'leaf', R.choice(['#6f9a44', '#5d8a3a', '#86a850', '#7c9a3e', '#a8ab5a']), tint=.12, round_=True)
    for i in range(4 + look):
        a, r = i * 2.4 + look, .09 * math.sqrt((i + .5) / 6)
        x, y, high = math.cos(a) * r, math.sin(a) * r, R.uniform(.82, 1.12)
        tip = (x + math.cos(a) * .05, y + math.sin(a) * .05)
        at = lambda z: (x + (tip[0] - x) * (z / high) ** 2, y + (tip[1] - y) * (z / high) ** 2, z)
        fine.rod('leaf', '#8a9a4c', [at(z) for z in np.linspace(0, high, 9)], [.0065] * 7 + [.004, .002], 7)
        fine.rod('bark', R.choice(['#7a4426', '#6b3a20', '#8a5230']), [at(high - .24 + z) for z in (0, .012, .03, .10, .135, .150)], [.006, .017, .021, .021, .017, .005], 14)


if __name__ == '__main__':
    main()
