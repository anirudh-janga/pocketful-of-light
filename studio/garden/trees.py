"""Trees for the garden, from the kit that grew the village's oaks, birches and firs leaf by leaf."""
import numpy as np
import bpy
import flora
from mathutils import Matrix


def leaves(tint_of):
    m = bpy.data.materials.new('leaves')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    new, link = t.nodes.new, t.links.new
    uv, sheet, tone = new('ShaderNodeUVMap'), new('ShaderNodeTexImage'), new('ShaderNodeAttribute')
    sheet.image = bpy.data.images.load(flora.__file__.replace('flora.py', 'atlas.png'), check_existing=True)
    sheet.image.colorspace_settings.name = 'Non-Color'
    tone.attribute_name = 'tone'
    link(uv.outputs[0], sheet.inputs[0])
    part = new('ShaderNodeSeparateColor')
    link(sheet.outputs[0], part.inputs[0])
    times = new('ShaderNodeVectorMath')
    times.operation = 'SCALE'
    gain = new('ShaderNodeMath')
    gain.operation, gain.inputs[1].default_value = 'MULTIPLY', 1.45 * tint_of
    link(part.outputs[0], gain.inputs[0])
    link(tone.outputs['Color'], times.inputs[0])
    link(gain.outputs[0], times.inputs['Scale'])
    body, glow, mix, clear, cut, out = (new('ShaderNode' + n) for n in ('BsdfPrincipled', 'BsdfTranslucent', 'MixShader', 'BsdfTransparent', 'MixShader', 'OutputMaterial'))
    body.inputs['Roughness'].default_value = .6
    link(times.outputs[0], body.inputs['Base Color'])
    link(times.outputs[0], glow.inputs[0])
    mix.inputs[0].default_value = .4
    link(body.outputs[0], mix.inputs[1])
    link(glow.outputs[0], mix.inputs[2])
    solid = new('ShaderNodeMath')
    solid.operation, solid.inputs[1].default_value = 'GREATER_THAN', .45
    link(sheet.outputs[1], solid.inputs[0])
    link(solid.outputs[0], cut.inputs[0])
    link(clear.outputs[0], cut.inputs[1])
    link(mix.outputs[0], cut.inputs[2])
    link(cut.outputs[0], out.inputs[0])
    return m


def bark():
    m = bpy.data.materials.new('bark')
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes['Principled BSDF']
    tone, noise, bump, place = (t.nodes.new('ShaderNode' + n) for n in ('Attribute', 'TexNoise', 'Bump', 'Mapping'))
    at = t.nodes.new('ShaderNodeNewGeometry')
    tone.attribute_name = 'tone'
    place.inputs['Scale'].default_value = (34, 34, 5)
    bump.inputs['Strength'].default_value, bump.inputs['Distance'].default_value = .8, .02
    t.links.new(at.outputs['Position'], place.inputs[0])
    t.links.new(place.outputs[0], noise.inputs['Vector'])
    t.links.new(noise.outputs[0], bump.inputs['Height'])
    t.links.new(tone.outputs['Color'], b.inputs['Base Color'])
    t.links.new(bump.outputs[0], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = .85
    return m


def tree(kind, turn=0., size=1., light=1.):
    s, crowns, woods = flora.grow(kind)
    X, _, U, cell, F, tint = crowns[0]
    tv, _, _, tf, tr = woods[0][:5]
    made = []

    def put(v, f, c, m, uv=None):
        me = bpy.data.meshes.new(kind)
        me.from_pydata(np.asarray(v).tolist(), [], np.asarray(f).tolist())
        me.attributes.new('tone', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.c_[c, np.ones(len(c))].astype(np.float32).ravel())
        if uv is not None:
            layer = me.uv_layers.new(name='uv')
            layer.data.foreach_set('uv', uv[np.asarray(f).ravel()].astype(np.float32).ravel())
        me.materials.append(m)
        me.shade_smooth()
        o = bpy.data.objects.new(kind, me)
        o.matrix_world = Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(size, 4)
        bpy.context.scene.collection.objects.link(o)
        made.append(o)

    c = np.repeat(np.asarray(cell).reshape(-1, 6)[:, :1], 6, 1).ravel().astype(int)
    u = U.reshape(-1, 2).clip(.01, .99)
    uv = np.stack([(c % 4 + u[:, 0]) / 4, 1 - (c // 4 + 1 - u[:, 1]) / 3], 1)
    put(X.reshape(-1, 3), F, tint.reshape(-1, 3), leaves(light), uv)
    wood = np.tile(flora.hexl(s['bark']), (len(tv), 1))
    if kind == 'birch':
        thin = 1 - np.clip((tr - .012) / .012, 0, 1)
        wood = wood * (1 - thin)[:, None] + flora.hexl('#6d5040') * thin[:, None]
    put(tv, tf, wood, bark())
    return made
