"""The true shadow of what the catalogue shows, to hold ours against. `check/shadows.cjs` hands over files with the corners,
the sun, the floor and the camera, and gets a picture beside each: light floor, dark shadow, and nothing where the thing is."""
import json
import math
import sys

import bpy  # first: it brings the others
from mathutils import Matrix, Vector

UP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # the game's y is up, Blender's z


def put(name, what):
    thing = bpy.data.objects.new(name, what)
    bpy.context.scene.collection.objects.link(thing)
    return thing


def surface(name, corners, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(corners, [], faces)
    return put(name, mesh)


def draw(file):
    with open(file) as f:
        told = json.load(f)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    flat = told['corners']
    corners = [(flat[k], -flat[k + 2], flat[k + 1]) for k in range(0, len(flat), 3)]
    if corners:
        thing = surface('thing', corners, [(k, k + 1, k + 2) for k in range(0, len(corners), 3)])
        thing.is_holdout = True  # it throws a shadow, and leaves a hole where it stands
    (x, z), wide, low = told['middle'], told['wide'], told['floor']
    sides = [(-wide, -wide), (wide, -wide), (wide, wide), (-wide, wide)]
    surface('floor', [(x + a, b - z, low) for a, b in sides], [(0, 1, 2, 3)])
    sun = bpy.data.lights.new('sun', 'SUN')
    sun.energy = 3
    sun.angle = 0
    lamp = put('sun', sun)
    lamp.rotation_mode = 'QUATERNION'
    lamp.rotation_quaternion = (UP.to_3x3() @ Vector(told['sun'])).to_track_quat('Z', 'Y')
    lens = bpy.data.cameras.new('camera')
    camera = put('camera', lens)
    seen = told['camera']
    camera.matrix_world = UP @ Matrix([[seen[row + 4 * column] for column in range(4)] for row in range(4)])
    lens.sensor_fit = 'VERTICAL'
    lens.angle_y = math.radians(told['field'])
    lens.clip_start = 0.001
    scene.camera = camera
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 4
    scene.cycles.max_bounces = 0
    scene.cycles.use_denoising = False
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = told['size']
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Raw'
    scene.render.filepath = file.replace('.json', '-blender.png')
    bpy.ops.render.render(write_still=True)


for name in sys.argv[1:]:
    draw(name)
