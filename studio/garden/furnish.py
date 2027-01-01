"""What a garden is furnished with, made by hand of wood, iron, clay and stone: fences, a gate, benches, lamps, pots."""
import math
import numpy as np

import fine

R = fine.R
WOOD = ['#a9825c', '#b08a63', '#9d7650', '#a47c58', '#b89470']
WHITE = ['#efe6d2', '#e8dec8', '#f3ebd9', '#e4d8c0']
MAKE = {}


def furnishing(f):
    MAKE[f.__name__] = f
    return f


def paling(x, high, y=0.):
    """One pale of a fence, its top cut round, no two of the same height."""
    h, w = high * R.uniform(.965, 1.03), .078 * R.uniform(.94, 1.06)
    top = [(w / 2 * math.cos(a), h - w * .6 + w * .6 * math.sin(a)) for a in np.linspace(0, math.pi, 9)]
    lean = R.uniform(-.018, .018)
    fine.plate('wood', R.choice(WHITE), [(-w / 2, .035), (w / 2, .035), *top], .019, (x, y, 0), (0, lean, 0), ch=.004, ax=2, tint=.05)
    for z in (.17, high * .74):
        fine.blob('iron', '#6a6058', (x, y - .022, z), (.006, .004, .006), seg=6)


def rails(long, high):
    for z in (.17, high * .74):
        fine.board('wood', R.choice(WHITE), (long / 2, .020, z), (long, .030, .052), (0, R.uniform(-.004, .004), 0), ax=0, n=8, j=.003, tint=.05)


def post(x, y, high, thick=.10):
    fine.board('wood', R.choice(WHITE), (x, y, high / 2), (thick, thick, high), ax=2, n=6, j=.002, ch=.008, tint=.05)
    fine.board('wood', R.choice(WHITE), (x, y, high + .012), (thick * 1.35, thick * 1.35, .026), ax=0, n=2, ch=.008, tint=.05)
    fine.blob('wood', WHITE[0], (x, y, high + .060), (thick * .42,) * 3, seg=14)


def fence(turn):
    with fine.at((0, 0, 0), (0, 0, turn)):
        post(0, .03, .66)
        rails(2, .56)
        for i in range(15):
            paling(.118 + i * .126, .56)


@furnishing
def fence_x():
    fence(0)


@furnishing
def fence_y():
    fence(math.pi / 2)


@furnishing
def arch():
    """An arch of laths over the garden path, for roses to climb."""
    for y in (-.22, .22):
        pts = [(-.62, y, 0), (-.62, y, 1.05)] + [(-.62 * math.cos(a), y, 1.05 + .55 * math.sin(a)) for a in np.linspace(.15, math.pi - .15, 15)] + [(.62, y, 1.05), (.62, y, 0)]
        fine.rod('wood', WHITE[1], pts, .026, 8)
    for x in (-.62, .62):
        for z in np.linspace(.16, 1.05, 7):
            fine.board('wood', R.choice(WHITE), (x, 0, z), (.018, .50, .030), ax=1, n=3, tint=.05)
    for a in np.linspace(.2, math.pi - .2, 9):
        fine.board('wood', R.choice(WHITE), (-.62 * math.cos(a), 0, 1.05 + .57 * math.sin(a)), (.030, .54, .018), (0, a - math.pi / 2, 0), ax=1, n=3, tint=.05)
    spray = [(-.64, .2 * math.sin(i * 1.3), .02 + i * .075) for i in range(15)] + [(-.64 * math.cos(a), .2 * math.sin(a * 5), 1.07 + .6 * math.sin(a)) for a in np.linspace(.1, 2.2, 16)]
    fine.vine(spray, 260)
    for i in range(34):
        p = spray[R.randint(6, len(spray) - 1)]
        fine.flower_ball((p[0] + R.uniform(-.10, .10), p[1] + R.uniform(-.16, .12), p[2] + R.uniform(-.07, .09)), R.uniform(.026, .042), R.choice(['#f2a7b4', '#f7c6cc', '#ee8fa2', '#fbe3df']), 16)


@furnishing
def bench():
    fine.bench_(0, 0, 0, 1.15)


@furnishing
def lamp():
    """A lantern on a post beside the path."""
    fine.board('wood', '#6d4b33', (0, 0, .52), (.075, .075, 1.04), ax=2, n=7, j=.003, ch=.010)
    fine.board('wood', '#6d4b33', (0, -.10, 1.0), (.05, .30, .05), ax=1, n=3, ch=.006)
    fine.rod('wood', '#5f402b', [(0, -.02, .80), (0, -.12, .90), (0, -.19, .98)], .018, 7)
    fine.lantern((0, -.27, .86), 1.25, 9)
    for i in range(7):
        a = i * math.tau / 7
        fine.blob('stone', R.choice(['#a8a29a', '#8d8680', '#b8b0a4']), (math.cos(a) * .085, math.sin(a) * .085, .01), (.045, .038, .035), seg=10, rough=.07)


def pot(x, y, r, c='#b9603d'):
    fine.lathe('clay', c, [(r * .62, 0), (r * .66, .01), (r * .92, r * 1.45), (r * 1.06, r * 1.47), (r * 1.08, r * 1.78), (r * .98, r * 1.80), (r * .92, r * 1.55), (0, r * 1.52)], (x, y, 0), seg=28)
    fine.blob('bark', '#4a3222', (x, y, r * 1.52), (r * .88, r * .88, r * .12), seg=14, rough=.06)


@furnishing
def pots():
    """Three clay pots of geraniums that stand together."""
    for x, y, r, c, n in ((-.16, .05, .13, '#d93a48', 7), (.13, .10, .105, '#f0a0ae', 5), (.06, -.13, .085, '#f6e6e2', 4)):
        pot(x, y, r, R.choice(['#b9603d', '#a9553a', '#c46f4a']))
        for _ in range(3):
            fine.geranium((x + R.uniform(-.3, .3) * r, y + R.uniform(-.3, .3) * r, r * 1.58), n, c, .9)


@furnishing
def jetty():
    """A landing of planks that stands in the pond on four posts."""
    for x in (-.42, .42):
        for y in (-1.0, .0, .95):
            fine.rod('bark', '#7c6450', [(x, y, -.35), (x + R.uniform(-.01, .01), y, .30 if y < .5 else .12)], .048, 12)
        fine.board('wood', '#7d6248', (x, 0, .09), (.07, 2.1, .07), ax=1, n=6)
    for i in range(18):
        y = -1.06 + i * .125
        fine.board('wood', R.choice(WOOD), (R.uniform(-.015, .015), y, .145), (1.04 * R.uniform(.97, 1.03), .112, .032), (0, 0, R.uniform(-.012, .012)), ax=0, n=6, j=.003, ch=.008, tint=.13)


@furnishing
def hive():
    """A white wooden beehive on four legs."""
    for x in (-.15, .15):
        for y in (-.14, .14):
            fine.board('wood', '#8a6a4c', (x, y, .09), (.04, .04, .18), ax=2, n=2)
    for i, h in enumerate((.17, .15, .11)):
        z = .18 + sum((.17, .15, .11)[:i])
        for turn in range(4):
            with fine.at((0, 0, z + h / 2), (0, 0, turn * math.pi / 2)):
                fine.board('wood', R.choice(['#f0e6cf', '#cfe0e0', '#f3dfae']), (0, -.19, 0), (.41, .024, h - .006), ax=0, n=3, tint=.03)
    fine.board('wood', '#8f9a98', (0, 0, .635), (.47, .47, .03), ax=0, n=3, ch=.008)
    fine.board('wood', '#2a1d14', (0, -.204, .195), (.20, .006, .018), ax=0, n=2)
    fine.board('wood', '#c9a980', (0, -.24, .178), (.30, .10, .016), ax=0, n=3)


@furnishing
def well():
    """A round stone well with a shingled roof, a windlass and a bucket."""
    for row in range(5):
        for i in range(15):
            a = (i + row % 2 * .5) * math.tau / 15
            fine.blob('stone', R.choice(['#a8a29a', '#8d8680', '#b8b0a4', '#9c9288', '#b3a48f']), (math.cos(a) * .42, math.sin(a) * .42, .055 + row * .105),
                      (.072, .098 * R.uniform(.92, 1.08), .062), (0, 0, a), seg=14, rough=.03)
    fine.lathe('iron', '#22343c', [(0, .30), (.36, .30)], seg=24)
    for x in (-.44, .44):
        fine.board('wood', '#7a5136', (x, 0, .78), (.07, .08, 1.0), ax=2, n=5, ch=.01)
    fine.rod('wood', '#9a6e48', [(-.50, 0, .98), (.52, 0, .98)], .045, 14)
    for i in range(9):
        fine.lathe('end', '#cdb486', [(.046, -.011), (.058, 0), (.046, .011)], (-.11 + i * .024, 0, .98), (0, math.pi / 2, 0), 12)
    fine.rod('iron', '#3a3331', [(.52, 0, .98), (.58, 0, .98), (.58, -.14, .92), (.66, -.14, .92)], .012, 7)
    fine.rod('end', '#cdb486', [(0, -.05, .98), (0, -.055, .74)], .008, 6)
    fine.lathe('wood', '#8a5a38', [(.070, 0), (.092, .16), (.080, .16), (.062, .02), (0, .02)], (0, -.055, .55), seg=16)
    fine.rod('iron', '#3a3331', [(-.088, -.055, .70), (-.05, -.055, .76), (0, -.055, .78), (.05, -.055, .76), (.088, -.055, .70)], .006, 6)
    for side in (-1, 1):
        for row in range(5):
            for i in range(8):
                t = (row + .5) / 5
                fine.board('wood', R.choice(['#6b4338', '#7a4e40', '#5e3a31', '#84574a']), (-.53 + i * .152, side * (.50 - t * .46), 1.24 + t * .36 + .01 * (row % 2)),
                           (.145, .145, .016), (side * -.66, 0, R.uniform(-.02, .02)), ax=1, n=2, ch=.004)
    fine.board('wood', '#8a5433', (0, 0, 1.62), (1.26, .07, .05), ax=0, n=5)
