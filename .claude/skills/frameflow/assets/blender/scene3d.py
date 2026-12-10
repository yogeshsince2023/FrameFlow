# Blender scene builder for frameflow. Run headless through scripts/blender.mjs:
#   blender -b -P scene3d.py -- --mode phone --image shot.png --out frames --frames 150 --fps 30 --res 1920x1080 --accent F6B817
# Modes: phone | laptop | grid (several screens, fly-through) | logo (rotating emblem)
# Output: <out>/f_0001.png ... with a transparent background (film_transparent). Eevee only; no add-ons needed.
# Written for Blender 4.x. Not required for the default pipeline: this is the optional "better graphics" layer.
import bpy, sys, math, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def opt(name, default=None, many=False):
    vals = []
    for i, a in enumerate(argv):
        if a == name:
            j = i + 1
            while j < len(argv) and not argv[j].startswith('--'):
                vals.append(argv[j]); j += 1
    return (vals if many else (vals[0] if vals else default))

mode = opt('--mode', 'phone')
images = opt('--image', [], many=True)
out = os.path.abspath(opt('--out', 'frames'))
N = int(opt('--frames', 150)); fps = int(opt('--fps', 30))
RW, RH = [int(x) for x in opt('--res', '1920x1080').split('x')]
accent = opt('--accent', 'F6B817')
def hexrgb(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4)) + (1,)
ACC = hexrgb(accent)
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.resolution_x, sc.render.resolution_y = RW, RH
sc.render.fps = fps; sc.frame_start, sc.frame_end = 1, N
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = os.path.join(out, 'f_')
sc.view_settings.view_transform = 'Standard'  # keeps UI colours true
for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
    try: sc.render.engine = eng; break
    except TypeError: pass
try: sc.eevee.taa_render_samples = 48
except Exception: pass

# ---------- helpers ----------
def mat_emit_image(path, strength=1.0, alpha=False):
    m = bpy.data.materials.new('screen'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = bpy.data.images.load(path); tex.extension = 'CLIP'
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Strength'].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tex.outputs['Color'], em.inputs['Color'])
    if alpha:
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mix = nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(tex.outputs['Alpha'], mix.inputs['Fac']); nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], o.inputs['Surface']); m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    else:
        nt.links.new(em.outputs[0], o.inputs['Surface'])
    return m, tex.image

def mat_body(color=(0.02, 0.025, 0.03, 1), metal=0.9, rough=0.25):
    m = bpy.data.materials.new('body'); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color; b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    return m

def slab(w, h, d, bevel=0.06, mat=None, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object; o.scale = (w, d, h)
    bpy.ops.object.transform_apply(scale=True)
    md = o.modifiers.new('bev', 'BEVEL'); md.width = bevel; md.segments = 8; md.limit_method = 'NONE'
    bpy.ops.object.shade_smooth()
    if mat: o.data.materials.append(mat)
    return o

def screen_plane(w, h, mat, loc):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object; o.scale = (w, h, 1); o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(mat); return o

def key(obj, frame, **kw):
    for k, v in kw.items():
        setattr(obj, k, v); obj.keyframe_insert(k, frame=frame)

def ease_all(obj):
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves:
            for kp in fc.keyframe_points: kp.interpolation = 'BEZIER'; kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'

def light(kind, energy, loc, rot=(0, 0, 0), color=(1, 1, 1), size=4):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = color[:3]
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; return o

def camera(loc, look=(0, 0, 0), lens=50):
    c = bpy.data.cameras.new('cam'); c.lens = lens
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); o.location = loc
    tr = o.constraints.new('TRACK_TO'); tr.target = target; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
    sc.camera = o; return o

target = bpy.data.objects.new('target', None); sc.collection.objects.link(target)

# ---------- scenes ----------
if not images and mode != 'logo':
    raise SystemExit('need --image <png>')
body = mat_body()
if mode in ('phone', 'laptop'):
    m, img = mat_emit_image(images[0])
    ar = img.size[0] / img.size[1]
    if mode == 'phone':
        h = 3.2; w = h * 0.49
        slab(w + 0.12, h + 0.12, 0.12, bevel=0.1, mat=body)
        screen_plane(w, h, m, (0, -0.065, 0))
    else:
        w = 4.0; h = w / 1.6
        slab(w + 0.14, h + 0.14, 0.08, bevel=0.05, mat=body, loc=(0, 0, h / 2 + 0.2))
        screen_plane(w, h, m, (0, -0.045, h / 2 + 0.2))
        slab(w + 0.5, 0.1, 2.4, bevel=0.04, mat=body, loc=(0, 1.2, 0.05))
        target.location = (0, 0, h / 2)
    root = bpy.data.objects.new('root', None); sc.collection.objects.link(root)
    for o in [x for x in sc.objects if x.type == 'MESH']: o.parent = root
    # slow orbit + float
    key(root, 1, rotation_euler=(0.05, 0, math.radians(-28)), location=(0, 0, -0.1))
    key(root, N, rotation_euler=(0.02, 0, math.radians(22)), location=(0, 0, 0.12))
    ease_all(root)
    cam = camera((0, -9, 1.2), lens=55)
    key(cam, 1, location=(0, -10.5, 1.4)); key(cam, N, location=(0, -8.2, 0.6)); ease_all(cam)
elif mode == 'grid':
    cols = 3; rows = max(1, math.ceil(len(images) / cols))
    for i, p in enumerate(images):
        m, img = mat_emit_image(p); ar = img.size[0] / img.size[1]
        w = 3.2; h = w / ar
        x = (i % cols - (cols - 1) / 2) * (w + 0.5); z = ((rows - 1) / 2 - i // cols) * (h + 0.5)
        o = screen_plane(w, h, m, (x, (i % 2) * 0.6, z)); o.rotation_euler = (math.pi / 2, 0, math.radians(-14 + (i % cols) * 14))
        key(o, 1, location=(x, (i % 2) * 0.6 - 1.2, z - 0.4)); key(o, N, location=(x, (i % 2) * 0.6 + 0.3, z + 0.2)); ease_all(o)
    cam = camera((0, -14, 1.0), lens=45)
    key(cam, 1, location=(0, -16, 1.5)); key(cam, N, location=(0, -10, 0.2)); ease_all(cam)
elif mode == 'logo':
    gold = mat_body(ACC, 1.0, 0.2)
    s = slab(2.6, 2.6, 0.5, bevel=0.35, mat=gold)
    if images:
        m, _ = mat_emit_image(images[0], alpha=True)
        screen_plane(2.1, 2.1, m, (0, -0.27, 0))
    key(s, 1, rotation_euler=(0.1, 0, math.radians(-90))); key(s, N, rotation_euler=(0.0, 0, math.radians(20))); ease_all(s)
    for o in [x for x in sc.objects if x.type == 'MESH' and x is not s]: o.parent = s
    cam = camera((0, -9, 0.5), lens=60)

light('AREA', 900, (-4, -6, 5), (math.radians(60), 0, math.radians(-30)), size=6)
light('AREA', 500, (5, -5, 2), (math.radians(80), 0, math.radians(40)), color=(ACC[0], ACC[1], ACC[2]), size=6)
light('AREA', 350, (0, 5, 4), (math.radians(-60), 0, 0), size=8)

bpy.ops.render.render(animation=True)
print('RENDERED', out)
