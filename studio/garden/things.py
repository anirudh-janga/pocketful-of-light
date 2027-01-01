"""The things that stand in the traveler's garden. python things.py OUT [names]
Needs the village's model kit (fine.py, flora.py and its leaf atlas) in KIT."""
import math, os, sys
import bpy
from mathutils import Matrix, Vector

import stage
import nature
import trees

MAKE = {}


def thing(f):
    MAKE[f.__name__] = f
    return f


def built(name, loc=(0, 0, 0), turn=0., size=1.):
    """One of the village's finely built models, standing where the garden wants it."""
    import fine
    import furnish
    fine.BUILD.update(furnish.MAKE)
    had = set(bpy.data.objects)
    parts = fine.assemble(name, bpy.context.scene)
    m = Matrix.Translation(loc) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(size, 4)
    for p, e in fine.LIGHTS:
        stage.lamp(m @ Vector(p), e * 1.6)
    for p in parts:
        p.matrix_world = m
    return [o for o in bpy.data.objects if o not in had and o.type == 'MESH']


@thing
def home():
    return built('cottage', size=1.5)


@thing
def oak():
    return trees.tree('oak', 1., 1.15)


@thing
def birch():
    return trees.tree('birch', 2., 1.1)


@thing
def fir():
    return trees.tree('pA', .5, 1.)


@thing
def youngfir():
    return trees.tree('pB', .5, .9)


@thing
def appletree():
    return trees.tree('oak', 3.4, .62, 1.12)


MAKE.update(nature.MAKE)
for what in ('fence_x', 'fence_y', 'arch', 'bench', 'lamp', 'pots', 'jetty', 'hive', 'well'):
    MAKE[what] = lambda what=what: built(what)


if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    for name in sys.argv[2].split(',') if len(sys.argv) > 2 else MAKE:
        cam = stage.begin(int(os.environ.get('SAMPLES', 48)))
        stage.picture(cam, name, out, MAKE[name]())
