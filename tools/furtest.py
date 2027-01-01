import sys, os; sys.argv=['x']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import camel_blender as cb, bpy, math
V = [  # name, length, amp, freq, children, clump, radius, child_radius, parents
 ('d', .055, .010, 3.0, 18, .6, .0013, .012, 3500),
 ('e', .060, .014, 2.5, 14, .8, .0014, .018, 2500),
 ('f', .045, .008, 4.0, 22, .5, .0012, .010, 5000)]
def go(names):
    import numpy as np
    bpy.ops.wm.open_mainfile(filepath=cb.BLEND); sc = bpy.context.scene; ob = bpy.data.objects['Camel']
    cb.studio(); cb.eyes(ob); sc.render.resolution_x, sc.render.resolution_y = 900, 500; sc.cycles.samples = 16
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    lights = [bpy.data.objects.new(n, bpy.data.lights.new(n, 'AREA')) for n in ('key', 'fill', 'rim')]
    for l in lights: sc.collection.objects.link(l)
    t = cb.Vector((-.30, 0, 1.85)); cam.data.lens = 85; cb.look(cam, cb.pos(t, 72, 10, 2.2), t)
    for l, (da, de, dd, E, sz) in zip(lights, ((-48, 38, 3.5, 300, 2.5), (55, 16, 4, 70, 3), (170, 40, 3.5, 200, 2))):
        l.location = cb.pos(t, 72+da, de, dd); l.rotation_euler = (t-l.location).to_track_quat('-Z', 'Y').to_euler(); l.data.energy = E; l.data.size = sz
    for v in V:
        if v[0] not in names: continue
        for psn in ('hump',):
            s = ob.particle_systems[psn].settings; k = v[1]/4.0/math.sqrt(1+.1)*1.05; s.normal_factor = k; s.object_align_factor = (-.30*k, 0, -.10*k)
            s.kink = 'CURL'; s.kink_amplitude = v[2]; s.kink_frequency = v[3]; s.child_type = 'SIMPLE'; s.rendered_child_count = v[4]; s.child_percent = 8; s.clump_factor = v[5]; s.radius_scale = v[6]; s.child_radius = v[7]; s.child_size = 1.0; s.count = v[8]; s.child_roundness = 1.0
        sc.render.filepath = f'/home/user/work/shots/b/ft-{v[0]}.png'; bpy.ops.render.render(write_still=True); print('done', v[0], flush=True)
go(os.environ.get('V', 'def'))
