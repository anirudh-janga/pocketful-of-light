"""Paints the flowers that export.ts drew. Blender's own renderer lights them with the village's sun.
python paint.py portraits|sprites PLANTS OUT [ids] : a picture of each for the flower book, or the small pictures the garden is made of."""
import json, math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = ['plain', 'petal', 'broad', 'strap', 'stem', 'grain']
PSI, PIT = math.radians(30), math.radians(40)
SUN = (-.70, -.28, .50)
# a flower stands a little taller than life, so that it is seen beside the traveler
SCALE = 1.3


def linear(c):
    v = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


sheet = Image.open(f'{HERE}/draw/petals.webp').convert('RGB').filter(ImageFilter.GaussianBlur(2.2))
SHEET = (np.asarray(sheet, np.float32) / 255) ** 2.2


def load(path):
    raw = open(path, 'rb').read()
    n, m, wide = np.frombuffer(raw, np.uint32, 3)
    pos = np.frombuffer(raw, np.float32, n * 3, 12).reshape(-1, 3)
    info = np.frombuffer(raw, np.float32, n * wide, 12 + n * 12).reshape(-1, wide)
    tris = np.frombuffer(raw, np.uint32, m, 12 + n * 12 + n * wide * 4).reshape(-1, 3)
    return np.stack([pos[:, 0], -pos[:, 2], pos[:, 1]], 1), info, tris


def tones(info, color):
    """The color of every corner, for a flower of one color, or of two written 'base|edge'."""
    base, _, edge = color.partition('|')
    a, b = linear(base), linear(edge or base)
    own, tint, shade, out = info[:, 0:3], info[:, 3:4].copy(), info[:, 4:5], info[:, 5:6]
    light = np.ones_like(shade)
    marks = own.copy()
    photo = info[:, 9] >= 0
    if photo.any():
        h, w = SHEET.shape[0], SHEET.shape[1] // 2
        x, y = (info[photo, 9] * w).clip(0, w - 1).astype(int), (info[photo, 10] * h).clip(0, h - 1).astype(int)
        seen, mark = SHEET[y, x], SHEET[y, x + w].mean(1, keepdims=True)
        mark = np.clip((mark - .15) / .5, 0, 1)
        grey = seen.mean(1, keepdims=True)
        petal = info[photo, 18:19]
        light[photo] = np.where(petal > 0, np.clip((grey / .55) ** .35, .75, 1.12), 1)
        marks[photo] = np.where(petal > 0, seen * 1.15, seen * 1.2)
        tint[photo] = tint[photo] * (1 - mark)
    # the recipes darken what lies deep; here the light does most of that by itself
    c = (marks * (1 - tint) + (a * (1 - out) + b * out) * tint) * np.clip(shade, .2, 1.3) ** .55 * light
    grey = c @ np.array([[.3], [.59], [.11]])
    return np.clip((grey + (c - grey) * 1.06) * 1.05, 0, .97)


def material(kind):
    name = 'flower-' + kind
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()

    def node(what, **inputs):
        n = t.nodes.new('ShaderNode' + what)
        for k, v in inputs.items():
            slot = n.inputs[int(k[1:])] if k[0] == '_' and k[1:].isdigit() else n.inputs[k]
            if isinstance(v, bpy.types.NodeSocket):
                t.links.new(v, slot)
            else:
                slot.default_value = v
        return n

    def math_(op, a, b=0., c=0.):
        n = node('Math', _0=a, _1=b, _2=c)
        n.operation = op
        return n.outputs[0]

    def read(name):
        n = node('Attribute')
        n.attribute_name = name
        return n

    color = read('tone').outputs['Color']
    spot = node('SeparateXYZ', _0=read('spot').outputs['Vector'])
    along, across, piece = spot.outputs
    wide = math_('ABSOLUTE', across)

    def noise(x, y, scale, detail=2.):
        at = node('CombineXYZ', _0=x, _1=y, _2=math_('MULTIPLY', piece, 7.31))
        return node('TexNoise', Vector=at.outputs[0], Scale=scale, Detail=detail).outputs[0]

    def line(x, thick):
        return math_('SUBTRACT', 1., math_('SMOOTH_MIN', math_('DIVIDE', x, thick), 1., .3))

    place = node('NewGeometry').outputs['Position']
    dabs = node('TexNoise', Vector=place, Scale=26., Detail=1.).outputs[0]
    relief, light, pale = None, math_('MULTIPLY_ADD', dabs, .34, .83), 0.
    if kind == 'petal':
        # streaks that run from the base to the rim and spread as the petal does
        streak = noise(math_('MULTIPLY', across, 9.), math_('MULTIPLY', along, .9), 1.)
        fine = noise(math_('MULTIPLY', across, 26.), math_('MULTIPLY', along, 1.2), 1.)
        relief = math_('ADD', streak, math_('MULTIPLY', fine, .5))
        light = math_('MULTIPLY', light, math_('MULTIPLY_ADD', relief, .36, .74))
    elif kind in ('broad', 'plain'):
        side = math_('FRACT', math_('SUBTRACT', math_('MULTIPLY', along, 7.), math_('MULTIPLY', wide, 1.6)))
        vein = math_('MULTIPLY', line(math_('ABSOLUTE', math_('SUBTRACT', side, .5)), .1), .5)
        rib = line(wide, .07)
        pale = math_('MAXIMUM', vein, rib) if kind == 'broad' else 0.
        relief = math_('SUBTRACT', noise(math_('MULTIPLY', across, 5.), math_('MULTIPLY', along, 8.), 1.), pale)
        light = math_('MULTIPLY', light, math_('MULTIPLY_ADD', noise(across, along, 3.), .3, .85))
    elif kind in ('strap', 'stem'):
        lines = noise(math_('MULTIPLY', across, 11.), math_('MULTIPLY', along, .7), 1.)
        relief = lines
        light = math_('MULTIPLY', light, math_('MULTIPLY_ADD', lines, .5, .76))
        pale = math_('MULTIPLY', line(wide, .09), .5) if kind == 'strap' else 0.
    # light turns a color warmer and its shade cooler, as a painter would mix it
    hue = node('HueSaturation', Hue=math_('MULTIPLY_ADD', dabs, .05, .475), Saturation=1.06, Value=light, Fac=1., Color=color)
    tone = hue.outputs[0]
    if pale != 0.:
        mix = node('MixRGB', Fac=math_('MULTIPLY', pale, .42), Color1=tone, Color2=(.55, .68, .30, 1))
        tone = mix.outputs[0]
    bump = {}
    if relief is not None:
        bump['Normal'] = node('Bump', Strength=.35, Distance=.0016, Height=relief).outputs[0]
    body = node('BsdfPrincipled', **{'Base Color': tone, 'Roughness': .62, 'Specular IOR Level': .28, **bump})
    out = body.outputs[0]
    thin = {'petal': .42, 'broad': .3, 'strap': .3, 'plain': .2}.get(kind, 0)
    if thin:
        glow = node('BsdfTranslucent', Color=tone, **bump)
        out = node('MixShader', _0=thin, _1=out, _2=glow.outputs[0]).outputs[0]
    t.links.new(out, node('OutputMaterial').inputs[0])
    return m


def shut(pos, info, how):
    """The same plant with its petals still folded, `how` far (1: a bud). Each petal turns about the place it grows from."""
    flip = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
    petal = info[:, 18] > 0
    hinge, axis, angle = flip(info[:, 11:14]), flip(info[:, 14:17]), -info[:, 17:18] * how
    v = pos - hinge
    turned = v * np.cos(angle) + np.cross(axis, v) * np.sin(angle) + axis * (axis * v).sum(1, keepdims=True) * (1 - np.cos(angle))
    return np.where(petal[:, None], hinge + turned * (1 - .42 * how), pos)


def plant(path, color, name='plant', bud=0.):
    pos, info, tris = load(path)
    if bud:
        pos = shut(pos, info, bud)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(pos))
    me.vertices.foreach_set('co', (pos * SCALE).astype(np.float32).ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set('vertex_index', tris.astype(np.int32).ravel())
    me.polygons.add(len(tris))
    me.polygons.foreach_set('loop_start', np.arange(0, tris.size, 3, dtype=np.int32))
    me.polygons.foreach_set('material_index', info[tris[:, 0], 8].astype(np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(tris), bool))
    a = me.attributes.new('tone', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[tones(info, color), np.ones(len(pos))].astype(np.float32).ravel())
    b = me.attributes.new('spot', 'FLOAT_VECTOR', 'POINT')
    b.data.foreach_set('vector', np.c_[info[:, 6], info[:, 7], info[:, 19] % 97].astype(np.float32).ravel())
    for k in KINDS:
        me.materials.append(material(k))
    me.update()
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def stage(w, h, samples):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.engine, r.resolution_x, r.resolution_y, r.film_transparent = 'CYCLES', w, h, True
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    c.samples, c.use_denoising, c.max_bounces, c.transparent_max_bounces = samples, True, 5, 8
    c.use_adaptive_sampling, c.adaptive_threshold, c.filter_width = True, .03, 1.1
    # this toning keeps a yellow yellow where the sun is on it
    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = 'Khronos PBR Neutral', 'None', -.42
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    s.collection.objects.link(sun)
    sun.data.energy, sun.data.color, sun.data.angle = 6.6, (1, .74, .46), .06
    sun.rotation_mode, sun.rotation_quaternion = 'QUATERNION', Vector(SUN).to_track_quat('Z', 'Y')
    s.world = s.world or bpy.data.worlds.new('w')
    s.world.use_nodes = True
    sky = s.world.node_tree.nodes['Background']
    sky.inputs[0].default_value, sky.inputs[1].default_value = (.62, .68, .90, 1), 1.1
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    s.collection.objects.link(cam)
    s.camera = cam
    return cam


def look(cam, at, yaw, pitch, far):
    way = Vector((-math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), -math.sin(pitch)))
    cam.matrix_world = Matrix.Translation(Vector(at) - way * far) @ way.to_track_quat('-Z', 'Y').to_matrix().to_4x4()


def shoot(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def portrait(plants, out, sp, w=600, h=800, samples=48):
    cam = stage(w, h, samples)
    o = plant(f'{plants}/{sp["id"]}-0.plant', sp['colors'][0])
    o.rotation_euler[2] = .25
    p = np.array([v.co for v in o.data.vertices])
    low, high = np.percentile(p[:, 2], .1), np.percentile(p[:, 2], 99.9)
    wide = np.percentile(np.hypot(p[:, 0], p[:, 1]), 99) * 2
    # tall plants are seen by their upper part: it is the flower one chooses
    tall = min(high - low, max(wide * 1.45, (high - low) * .62))
    cam.data.lens, cam.data.sensor_fit, cam.data.sensor_height = 70, 'VERTICAL', 24
    need = max(tall, wide * .92 * h / w) * 1.12
    look(cam, (0, 0, high - tall / 2), .0, math.radians(20), need / 2 / math.atan(12 / 70) * 1.0)
    shoot(f'{out}/{sp["id"]}.png')


def flat(pos):
    """Where a place is seen in the picture from above: to the right, and up."""
    u = pos[:, 0] * math.cos(PSI) + pos[:, 1] * math.sin(PSI)
    away = -pos[:, 0] * math.sin(PSI) + pos[:, 1] * math.cos(PSI)
    return u, away * math.sin(PIT) + pos[:, 2] * math.cos(PIT)


def small(plants, out, sp, ppu=220, samples=40, variants=2):
    """All of a flower's looks in one picture, as the garden sees them: a row for each color, its plants in bloom and in bud."""
    cam = stage(8, 8, samples)
    made = []
    for c, color in enumerate(sp['colors'][:5]):
        for v in range(variants):
            for bud in (0., .92):
                o = plant(f'{plants}/{sp["id"]}-{v}.plant', color, bud=bud)
                o.rotation_euler[2] = PSI + (.2, -.5, .9)[v]
                made.append((c, v * 2 + (bud > 0), o))
    bpy.context.view_layer.update()
    seen = []
    for _, _, o in made:
        p = np.empty(len(o.data.vertices) * 3, np.float32)
        o.data.vertices.foreach_get('co', p)
        seen.append(flat(p.reshape(-1, 3) @ np.array(o.matrix_world.to_3x3()).T))
    x0, x1 = min(u.min() for u, _ in seen), max(u.max() for u, _ in seen)
    y0, y1 = min(v.min() for _, v in seen), max(v.max() for _, v in seen)
    pad = 3
    w, h = (math.ceil((b - a) * ppu) + pad * 2 for a, b in ((x0, x1), (y0, y1)))
    cols, rows = variants * 2, min(5, len(sp['colors']))
    r = Vector((math.cos(PSI), math.sin(PSI), 0))
    way = Vector((-math.sin(PSI) * math.cos(PIT), math.cos(PSI) * math.cos(PIT), -math.sin(PIT)))
    up = r.cross(way)
    for n, (row, col, o) in enumerate(made):
        # each stands far behind the last, so that none throws its shadow on another
        o.location = r * (col * w / ppu) - up * (row * h / ppu) + way * (n * 9.)
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w * cols, h * rows
    cam.data.type, cam.data.sensor_fit, cam.data.ortho_scale, cam.data.clip_end = 'ORTHO', 'HORIZONTAL', w * cols / ppu, 600
    left, top = x0 - pad / ppu, y1 + pad / ppu
    m = Matrix((r, up, -way)).transposed().to_4x4()
    m.translation = r * (left + w * cols / ppu / 2) + up * (top - h * rows / ppu / 2) - way * 40
    cam.matrix_world = m
    shoot(f'{out}/{sp["id"]}.png')
    return dict(w=w, h=h, x=round(float(-left * ppu), 1), y=round(float(top * ppu), 1), colors=rows, looks=variants)


if __name__ == '__main__':
    what, plants, out = sys.argv[1:4]
    species = {s['id']: s for s in json.load(open(f'{plants}/species.json'))}
    ids = sys.argv[4].split(',') if len(sys.argv) > 4 and sys.argv[4] != 'all' else list(species)
    os.makedirs(out, exist_ok=True)
    for i in ids:
        # what is already there is kept, so that a long run can be taken up again
        if os.path.exists(f'{out}/{i}.png') or not os.path.exists(f'{plants}/{i}-0.plant'):
            continue
        if what == 'portraits':
            portrait(plants, out, species[i], *(map(int, sys.argv[5].split(',')) if len(sys.argv) > 5 else ()))
        else:
            json.dump(small(plants, out, species[i]), open(f'{out}/{i}.json', 'w'))
        print('DONE', i, flush=True)
