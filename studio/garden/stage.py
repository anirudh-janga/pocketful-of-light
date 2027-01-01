"""What the garden's pictures are taken with: the same slanted view and the same sun as the village, by day and by lamplight."""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(HERE, '..', 'flowers'), os.environ.get('KIT', '/home/user/work/kit')]
import paint

PSI, PIT = paint.PSI, paint.PIT
SP, CP = math.sin(PIT), math.cos(PIT)
RIGHT = Vector((math.cos(PSI), math.sin(PSI), 0))
WAY = Vector((-math.sin(PSI) * CP, math.cos(PSI) * CP, -SP))
UP = RIGHT.cross(WAY)
PPU = 180
LAMPS = []


def begin(samples=48):
    LAMPS.clear()
    return paint.stage(8, 8, samples)


def light(when):
    """Morning sun, or the blue of night with the lamps lit."""
    s, sun = bpy.context.scene, bpy.data.objects['sun']
    sky = s.world.node_tree.nodes['Background']
    day = when == 'day'
    sun.data.energy, sun.data.color = (6.6, (1, .74, .46)) if day else (.8, (.50, .66, 1))
    sun.data.angle = .06 if day else .12
    sun.rotation_quaternion = Vector(paint.SUN if day else (-.3, .35, .8)).to_track_quat('Z', 'Y')
    sky.inputs[0].default_value = (.62, .68, .90, 1) if day else (.12, .20, .50, 1)
    sky.inputs[1].default_value = 1.1 if day else .72
    s.view_settings.exposure = -.42 if day else .9
    for l, energy in LAMPS:
        l.energy = 0 if day else energy
    art = sys.modules.get('art')
    for glow, by_day, by_night in art.EM if art else ():
        glow.default_value = by_day * .2 if day else by_night * .16


def lamp(place, energy, color=(1, .62, .28), size=.04):
    l = bpy.data.lights.new('lamp', 'POINT')
    l.color, l.shadow_soft_size = color, size
    o = bpy.data.objects.new('lamp', l)
    o.location = place
    bpy.context.scene.collection.objects.link(o)
    LAMPS.append((l, energy))


def aim(cam, x0, y0, x1, y1, ppu):
    """Looks at the part of the view from x0 to x1 and, upward, from y0 to y1."""
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = round((x1 - x0) * ppu), round((y1 - y0) * ppu)
    cam.data.type, cam.data.sensor_fit, cam.data.ortho_scale, cam.data.clip_end = 'ORTHO', 'HORIZONTAL', x1 - x0, 300
    m = Matrix((RIGHT, UP, -WAY)).transposed().to_4x4()
    m.translation = RIGHT * ((x0 + x1) / 2) + UP * ((y0 + y1) / 2) - WAY * 60
    cam.matrix_world = m


def extent(objects, pad=.04):
    low, high = np.array([9e9, 9e9]), np.array([-9e9, -9e9])
    bpy.context.view_layer.update()
    for o in objects:
        if o.type != 'MESH' or not len(o.data.vertices):
            continue
        p = np.empty(len(o.data.vertices) * 3, np.float32)
        o.data.vertices.foreach_get('co', p)
        m = np.array(o.matrix_world)
        uv = np.stack(paint.flat(p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]), 1)
        low, high = np.minimum(low, uv.min(0)), np.maximum(high, uv.max(0))
    return [float(v) for v in (*(low - pad), *(high + pad))]


def picture(cam, name, out, objects, night=True, ppu=PPU, shadow=True):
    """One thing by itself on nothing: by day, by lamplight, and the shadow it throws on the grass."""
    x0, y0, x1, y1 = extent(objects)
    aim(cam, x0, y0, x1, y1, ppu)
    s = bpy.context.scene
    for when in ('day', 'night')[:1 + night]:
        light(when)
        paint.shoot(f'{out}/{name}.{when}.png')
    said = dict(x=round(-x0 * ppu, 1), y=round(y1 * ppu, 1), ppu=ppu)
    if shadow:
        light('day')
        ground = bpy.data.meshes.new('ground')
        ground.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)])
        g = bpy.data.objects.new('ground', ground)
        s.collection.objects.link(g)
        g.is_shadow_catcher = True
        for o in objects:
            o.visible_camera = False
        # the evening sun throws it to the right, one and a half times as far as the thing is high
        high = max((o.matrix_world @ Vector(c)).z for o in objects if o.type == 'MESH' for c in o.bound_box)
        box = (x0 - .1, y0 - .2 - high * .34, x1 + high * 1.7, y1)
        aim(cam, *box, ppu / 3)
        keep = s.cycles.samples
        s.cycles.samples = 24
        paint.shoot(f'{out}/{name}.shadow.png')
        s.cycles.samples = keep
        said['shadow'] = dict(x=round(-box[0] * ppu / 3, 1), y=round(box[3] * ppu / 3, 1))
    json.dump(said, open(f'{out}/{name}.json', 'w'))
    print('DONE', name, flush=True)
