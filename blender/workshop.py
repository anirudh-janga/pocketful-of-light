"""What every script in this folder shares: solids made, joined and thinned in Blender, and written as plain numbers.
Blender's z is up and y goes back; the game's y is up and z comes forward. `write` turns one into the other, once."""
import json
import random

import bpy  # first: it brings the others
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

STEP = 1000  # a point is kept to a thousandth of a unit, 3 mm in the world


def empty():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def solid(name, mesh):
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    return thing


def hull(name, points):
    """The tightest skin round some points: flat faces that meet in edges, as a stone breaks."""
    made = bmesh.new()
    for point in points:
        made.verts.new(point)
    found = bmesh.ops.convex_hull(made, input=made.verts)
    loose = {v for v in found['geom_interior'] + found['geom_unused'] if isinstance(v, bmesh.types.BMVert)}
    bmesh.ops.delete(made, geom=list(loose), context='VERTS')
    mesh = bpy.data.meshes.new(name)
    made.to_mesh(mesh)
    made.free()
    return solid(name, mesh)


def pillows(name, blobs, fine):
    """Soft lumps that run into each other where they meet. Each blob: middle, radius, and how flat it is, 1 for round."""
    family = bpy.data.metaballs.new(name)
    family.resolution = fine
    family.threshold = 0.2
    for middle, radius, up, flat in blobs:
        lump = family.elements.new(type='ELLIPSOID')
        lump.co = middle
        lump.radius = radius * 1.6
        lump.size_x, lump.size_y, lump.size_z = 1, 1, flat
        lump.rotation = Vector((0, 0, 1)).rotation_difference(up)
    ball = solid(name, family)
    seen = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(ball.evaluated_get(seen))
    bpy.data.objects.remove(ball)
    return solid(name + ' skin', mesh)


def change(thing, kind, **settings):
    """One of Blender's modifiers, worked in for good."""
    step = thing.modifiers.new(kind, kind)
    for key, value in settings.items():
        setattr(step, key, value)
    seen = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(seen))
    thing.modifiers.clear()
    thing.data = mesh
    return thing


def thin(thing, triangles):
    """Fewer triangles, spent where the shape bends most."""
    change(thing, 'TRIANGULATE')
    now = len(thing.data.polygons)
    if now > triangles:
        change(thing, 'DECIMATE', ratio=triangles / now, use_collapse_triangulate=True)
    return thing


def copy(thing):
    return solid(thing.name + ' copy', thing.data.copy())


def tree(thing):
    made = bmesh.new()
    made.from_mesh(thing.data)
    found = BVHTree.FromBMesh(made)
    made.free()
    return found


def keep(thing, wanted):
    """Only the faces that `wanted` says yes to, by middle and normal."""
    made = bmesh.new()
    made.from_mesh(thing.data)
    gone = [f for f in made.faces if not wanted(f.calc_center_median(), f.normal)]
    bmesh.ops.delete(made, geom=gone, context='FACES')
    made.to_mesh(thing.data)
    made.free()
    return thing


def turned(v):
    return [v[0], v[2], -v[1]]


def part(thing, level, paint, root, smooth_as=None, spread=0.035):
    """The numbers of one solid. Its shading can be taken from a finer one, so few triangles still look round."""
    finer = tree(smooth_as) if smooth_as else None
    mesh = thing.data
    points, normals = [], []
    for corner in mesh.vertices:
        way = corner.normal
        if finer:
            way = Vector((0, 0, 0))
            for _, normal, _, away in finer.find_nearest_range(corner.co, spread):
                way += normal * (spread - away)
            way = way.normalized() if way.length > 0 else corner.normal
        points += [round(v * STEP) for v in turned(corner.co)]
        normals += [round(v * 100) for v in turned(way)]
    faces = [index for face in mesh.polygons for index in face.vertices]
    return {'level': level, 'paint': paint, 'root': [round(v * STEP) for v in turned(root)], 'points': points, 'normals': normals, 'faces': faces}


def write(path, script, variants):
    """One line for each part, so that a change can be read."""
    line = lambda value: json.dumps(value, separators=(',', ':'))
    looks = []
    for variant in variants:
        parts = ',\n'.join('  ' + line(p) for p in variant['parts'])
        looks.append('{"spots":' + line(variant['spots']) + ',\n "parts":[\n' + parts + ']}')
    with open(path, 'w', encoding='utf-8') as file:
        file.write('{"madeBy":"' + script + '","step":' + str(STEP) + ',"variants":[\n' + ',\n'.join(looks) + ']}\n')


def chance(seed):
    return random.Random(seed)
