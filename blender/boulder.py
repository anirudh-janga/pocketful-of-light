"""A boulder the ice left behind: broken along flat planes, its edges worn round, sunk in the turf, with cushions of moss
on top that have grown into one another. See https://en.wikipedia.org/wiki/Glacial_erratic"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workshop as w  # noqa: E402  first, because it brings Blender
from mathutils import Vector  # noqa: E402

UP = Vector((0, 0, 1))


def stone(name, d, middle, size, corners, worn, triangles):
    """Broken flat, then worn: its fine form, and the same with few triangles."""
    points = []
    for k in range(corners):
        height = 1 - 2 * (k + 0.5) / corners  # spread evenly over a ball, then shaken
        around = k * 2.39996 + d.uniform(-0.5, 0.5)
        wide = math.sqrt(1 - height * height)
        far = d.uniform(0.86, 1.1)
        points.append(Vector((math.cos(around) * wide * size[0], math.sin(around) * wide * size[1], height * size[2])) * far + middle)
    fine = w.hull(name, points)
    grain = min(size) / 14
    w.change(fine, 'REMESH', mode='VOXEL', voxel_size=grain)
    w.change(fine, 'SMOOTH', factor=0.5, iterations=worn)
    return fine, w.thin(w.copy(fine), triangles)


def boulder(seed):
    w.empty()
    d = w.chance(seed)
    size = (d.uniform(0.5, 0.56), d.uniform(0.4, 0.48), d.uniform(0.35, 0.4))
    fine, rock = stone('rock', d, Vector((0, 0, 0.13)), size, 17, 5, 128)
    skin = w.tree(rock)

    # moss keeps to the shady side of the top, in cushions
    shade = d.uniform(0, math.tau)
    middle = Vector((math.cos(shade), math.sin(shade), 0)) * 0.13
    blobs = []
    for _ in range(80):
        a, r = d.uniform(0, math.tau), math.sqrt(d.random()) * 0.33
        spot, normal, _, _ = skin.ray_cast(Vector((middle.x + math.cos(a) * r, middle.y + math.sin(a) * r, 2)), -UP)
        if spot is None or normal.z < 0.62 or len(blobs) == 12:
            continue
        if any((spot - other[0]).length < 0.1 for other in blobs):
            continue
        near = 1 - r / 0.42
        blobs.append((spot - normal * 0.004, d.uniform(0.1, 0.13) * (0.65 + 0.55 * near), normal, 0.42))
    cushion = w.pillows('moss', blobs, 0.016)
    # what is well inside the stone is never seen; the rest meets it in a soft line
    w.keep(cushion, lambda at, _n: (at - skin.find_nearest(at)[0]).dot(skin.find_nearest(at)[1]) > -0.022)
    plump = w.copy(cushion)
    w.thin(cushion, 210)
    pad = w.tree(cushion)
    heart = Vector((0, 0, 0.13))
    parts = [w.part(rock, 1, 'rock', heart, fine), w.part(cushion, 1, 'moss', heart, plump)]

    # what the frost has broken off lies at its foot
    turn = d.uniform(0, math.tau)
    for k in range(2):
        a = turn + k * d.uniform(0.5, 0.8)
        r = d.uniform(0.07, 0.11) * (1 - k * 0.3)
        foot, _, _, _ = skin.ray_cast(Vector((math.cos(a) * 2, math.sin(a) * 2, 0.04)), Vector((-math.cos(a), -math.sin(a), 0)))
        at = Vector((foot.x + math.cos(a) * r * 0.8, foot.y + math.sin(a) * r * 0.8, r * 0.3))
        chip, few = stone('chip', d, at, (r * 1.2, r, r * 0.75), 10, 4, 24)
        parts.append(w.part(few, 2, 'rock', at, chip))

    # where lichen can hold on: bare rock, open to the sky
    spots = []
    for _ in range(400):
        a, b = d.uniform(0, math.tau), d.uniform(0.15, 1.35)
        way = Vector((math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b)))
        spot, normal, _, _ = skin.ray_cast(heart + way * 2, -way)
        if spot is None or normal.z < 0.05 or pad.find_nearest(spot)[3] < 0.05 or len(spots) == 12 * 6:
            continue
        spots += [round(v * w.STEP) for v in w.turned(spot)] + [round(v * 100) for v in w.turned(normal)]
    return {'spots': spots, 'parts': parts}


w.write(sys.argv[-1], 'blender/boulder.py', [boulder(seed) for seed in (3, 11, 23, 42)])
