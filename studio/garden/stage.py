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


def around(cam, name, out, rows, ways, cell, ppu=PPU, turn=2 * math.pi, floats=False, nights=False):
    """Something seen from `ways` sides, all in one picture: a row for each of `rows`, which make it, and a column for each side.
    With `floats`, what is under the water is not seen. With `nights`, every row is followed by the same by lamplight."""
    from PIL import Image
    w, h, foot = cell
    far = [max(w * 1.5, .8), max(h * 1.35, .8)]  # so far apart that none throws its shadow on another
    s = bpy.context.scene
    places = []
    for j, make in enumerate(rows):
        first = make()
        bpy.context.view_layer.update()
        for i in range(ways):
            # each is as far from the eye as the others
            to = Matrix.Translation(RIGHT * (i * far[0]) - UP * (j * far[1])) @ Matrix.Rotation(i / ways * turn, 4, 'Z')
            if floats:
                m = bpy.data.meshes.new('water')
                m.from_pydata([(-.34, -.34, 0), (.34, -.34, 0), (.34, .34, 0), (-.34, .34, 0)], [], [(0, 1, 2, 3)])
                water = bpy.data.objects.new('water', m)
                s.collection.objects.link(water)
                water.is_holdout, water.visible_shadow = True, False
                places.append((water, to))
            for o in first:
                c = o if i == ways - 1 else o.copy()
                if c is not o:
                    s.collection.objects.link(c)
                places.append((c, to @ o.matrix_world))
    for o, m in places:
        o.matrix_world = m
    cw, ch = round(w * ppu), round(h * ppu)
    times = ('day', 'night')[:1 + nights]
    sheet = Image.new('RGBA', (cw * ways, ch * len(rows) * len(times)))
    aim(cam, -far[0] / 2, -far[1] * (len(rows) - .5), far[0] * (ways - .5), far[1] / 2, ppu)
    for k, when in enumerate(times):
        light(when)
        path = f'{out}/{name}.all.png'
        paint.shoot(path)
        whole = Image.open(path).convert('RGBA')
        for j in range(len(rows)):
            for i in range(ways):
                x, y = (i * far[0] + far[0] / 2 - w / 2) * ppu, (far[1] / 2 + j * far[1] - (h - foot)) * ppu
                sheet.paste(whole.crop((round(x), round(y), round(x) + cw, round(y) + ch)), (i * cw, (j * len(times) + k) * ch))
        os.remove(path)
    sheet.save(f'{out}/{name}.png')
    json.dump(dict(w=cw, h=ch, x=cw / 2, y=round((h - foot) * ppu), ways=ways, rows=len(rows) * len(times), ppu=ppu), open(f'{out}/{name}.json', 'w'))
    print('DONE', name, sheet.size, flush=True)
