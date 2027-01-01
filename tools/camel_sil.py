"""Render orthographic silhouettes (white on black) of the camel .blend for measurement.
usage: python camel_sil.py <blend> <outdir>   (views: side, front, rear, top)"""
import bpy, sys, math, os
from mathutils import Vector
blend, outdir = sys.argv[-2], sys.argv[-1]
os.makedirs(outdir, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'FLAT'
sc.display.shading.color_type = 'SINGLE'
sc.display.shading.single_color = (1, 1, 1)
sc.display.render_aa = 'OFF'
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'BW'
if sc.world is None:
    sc.world = bpy.data.worlds.new("w")
sc.world.use_nodes = False
sc.world.color = (0, 0, 0)
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'):
        bpy.data.objects.remove(o)
# Blender is Z-up; model (x fwd, y up, z across) -> (x, -z, y)
PX = 500  # px per metre
views = {
    # name: (camera location, rotation euler deg, ortho scale m, centre, res)
    'side':  ((0.47, -10, 1.2), (90, 0, 0), 0, (1600, 1250)),
    'top':   ((0.47, 0, 10), (0, 0, 0), 0, (1600, 1100)),
}
# front view: camera on +x looking -x
views['front'] = ((10, 0, 1.2), (90, 0, 90), 0, (800, 1250))
views['rear'] = ((-10, 0, 1.2), (90, 0, -90), 0, (800, 1250))
for name, (loc, rot, scale, res) in views.items():
    cam = bpy.data.cameras.new(name)
    cam.type = 'ORTHO'
    cam.ortho_scale = max(scale, res[0] / res[1] * 0 + scale)
    cam.clip_end = 100
    co = bpy.data.objects.new(name, cam)
    sc.collection.objects.link(co)
    co.location = Vector(loc)
    co.rotation_euler = tuple(math.radians(a) for a in rot)
    sc.camera = co
    sc.render.resolution_x, sc.render.resolution_y = res
    # ortho_scale applies to the larger dimension
    cam.ortho_scale = max(res) / PX
    sc.render.filepath = os.path.join(outdir, f"sil_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("wrote", sc.render.filepath, "px/m", max(res) / cam.ortho_scale)

# shaded grey clay, orthographic side view (for the landmark comparison sheet)
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'
sc.display.shading.studio_light = 'Default' if False else sc.display.shading.studio_light
sc.display.shading.color_type = 'SINGLE'
sc.display.shading.single_color = (0.62, 0.60, 0.57)
sc.display.render_aa = '8'
sc.render.image_settings.color_mode = 'RGB'
sc.world.color = (0.93, 0.93, 0.93)
cam = bpy.data.cameras.new('clay'); cam.type = 'ORTHO'; cam.ortho_scale = 1600 / PX; cam.clip_end = 100
co = bpy.data.objects.new('clay', cam); sc.collection.objects.link(co)
co.location = Vector((0.47, -10, 1.2)); co.rotation_euler = (math.radians(90), 0, 0)
sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = 1600, 1250
sc.render.filepath = os.path.join(outdir, "clay_side.png")
bpy.ops.render.render(write_still=True)
