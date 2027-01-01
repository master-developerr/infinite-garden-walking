"""Builds the camel in Blender from the sculpted body (tools/camel3.py): grooming (hair particle systems by region), skin and fur materials, eyes,
a grey studio, and the review renders.  Run with the bpy wheel:  /tmp/bpyenv/bin/python tools/camel_blender.py build|render <views...>
Mesh space is x forward, y up, z right; Blender space is x forward, z up, right = -y."""
import bpy, bmesh, numpy as np, sys, os, json, math, time
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); CL = os.path.join(HERE, '_clay'); OUT = os.environ.get('OUT', '/home/user/work/shots/b/')
BLEND = os.path.join(CL, 'camel.blend')
F = np.float32
def st(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def lin(c): c = np.array(c, F)/255.; return np.where(c <= .04045, c/12.92, ((c+.055)/1.055)**2.4)

# ------------------------------------------------------------------ the regions, measured on the sculpt
HO = np.array([1.40, 1.99, 0], F); TH = math.radians(-12); HSX, HSY = .90, 1.12
def head_frame(P):
    c, s = math.cos(TH), math.sin(TH); d = P-HO; return np.stack([d[:, 0]*c+d[:, 1]*s, -d[:, 0]*s+d[:, 1]*c, d[:, 2]], 1)
def regions(V):
    x, y, z = V[:, 0], V[:, 1], np.abs(V[:, 2]); q = head_frame(V); qx, qy = q[:, 0], q[:, 1]; r = {}
    head = st(qx, -.09, -.02)*(1-st(np.linalg.norm(q, axis=1), .70, .85))*st(x, 1.25, 1.32)
    tail_all = st(-x, .97, 1.0)*(1-st(z, .06, .10))*st(y, .90, 1.0)*(1-st(y, 1.58, 1.62)); tail = tail_all*(1-st(y, 1.22, 1.34)); dock = tail_all*st(y, 1.22, 1.34)
    leg = (1-st(y, 1.00, 1.22))*(1-tail_all)*(1-head)
    hump = st(y, 1.56, 1.80)*st(x, -1.02, -.80)*(1-st(x, .30, .55))*(1-head)
    haunch = st(y, 1.24, 1.50)*st(-x, .45, .75)*(1-hump)*(1-tail_all)
    shoulder = st(y, 1.22, 1.48)*st(x, -.02, .18)*(1-st(x, .52, .72))*(1-hump)*(1-head)
    neck = st(x, .52, .78)*st(y, 1.28, 1.45)*(1-head)*(1-leg)
    face = head*(1-st(qx, .00, .08)*0)
    body = np.clip(1-hump-haunch-shoulder-neck-face-leg-tail_all, 0, 1)*(1-leg)+dock
    r.update(hump=hump, haunch=haunch*(1-leg), shoulder=shoulder, neck=neck*(1-shoulder), face=face, leg=leg, tail=tail, body=body)
    # skin features
    lx, ly, lz = qx/HSX, qy/HSY, np.abs(q[:, 2])/HSY; ym = -.086-.060*(lx-.50)**2*3.0
    r['lip'] = head*np.exp(-((ly-ym)/.016)**2)*st(lx, .14, .24)*(1-st(lx, .58, .64))
    r['nose'] = head*np.maximum(np.exp(-(((lx-.563)**2+(ly+.020)**2+(lz-.033)**2)/.034**2)), st(lx, .585, .62)*(1-st(ly, .0, .04))*st(ly, -.10, -.07))
    eye = np.exp(-(((lx-.158)**2+(ly-.052)**2+(lz-.088)**2)/.052**2)); r['face'] = r['face']*(1-np.clip(eye*1.6, 0, 1))
    r['pad'] = (1-st(y, .035, .075))                                                                                               # the soles, the nails
    r['call'] = np.maximum(np.maximum(np.exp(-(((x-.60)**2+(y-.56)**2+(z-.20)**2)/.045**2)), np.exp(-(((x+.70)**2+(y-1.10)**2+(z-.19)**2)/.060**2))), np.exp(-(((x-.46)**2+(y-1.00)**2+z**2)/.10**2)))
    return r

def build():
    t0 = time.time(); bpy.ops.wm.read_factory_settings(use_empty=True)
    hd = json.load(open(CL+'/camel3.json')); n, f = hd['n'], hd['f']; buf = open(CL+'/camel3.bin', 'rb').read()
    V = np.frombuffer(buf, F, n*3).reshape(n, 3); N = np.frombuffer(buf, F, n*3, n*12).reshape(n, 3); T = np.frombuffer(buf, np.uint32, f*3, n*24).reshape(f, 3)
    rg = regions(V); M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], F)
    me = bpy.data.meshes.new('camel'); me.from_pydata((V@M.T).tolist(), [], T.tolist()); me.update(); ob = bpy.data.objects.new('Camel', me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; me.shade_smooth()
    try: me.normals_split_custom_set_from_vertices((N@M.T).tolist())
    except Exception as e: print('custom normals failed', e)
    # vertex groups (the density of every hair system)
    def group(name, w):
        vg = ob.vertex_groups.new(name=name); q = np.clip(np.round(w*10).astype(int), 0, 10)
        for k in range(1, 11):
            idx = np.nonzero(q == k)[0]
            if len(idx): vg.add(idx.tolist(), k/10., 'REPLACE')
        return vg
    for k in ('hump', 'haunch', 'shoulder', 'neck', 'face', 'leg', 'tail', 'body'): group(k, rg[k])
    # the colour of the skin, and of the coat (one value per vertex)
    x, y, z = V[:, 0], V[:, 1], np.abs(V[:, 2]); rng = np.random.default_rng(3)
    def noise(f, s): d = rng.normal(size=(6, 3)); ph = rng.random(6)*6.28; return sum(np.sin(V@d[i]*f*(.7+.3*i)+ph[i]) for i in range(6))/4.5
    n1 = noise(2.2, 0); n2 = noise(9, 1)
    base = lin((160, 112, 66)); hump_c = lin((138, 76, 34)); belly_c = lin((150, 100, 56)); leg_c = lin((150, 102, 58)); face_c = lin((146, 100, 58)); dark = lin((52, 38, 30)); pad_c = lin((92, 70, 54))
    col = np.tile(base, (n, 1)).astype(F)
    def mix(c, w): return col*(1-w[:, None])+np.array(c, F)[None, :]*w[:, None]
    col = mix(belly_c, st(-y, -1.25, -1.05)*(1-rg['leg']))
    col = mix(hump_c, np.clip(rg['hump']*.9+rg['haunch']*.55+rg['shoulder']*.55, 0, 1)); col = mix(leg_c, rg['leg']*.9); col = mix(face_c, rg['face']*.85)
    col = col*(1+.07*n1[:, None]+.035*n2[:, None]); col = mix(pad_c, np.clip(rg['call']*.7+rg['pad']*.85, 0, 1)); col = mix(dark, np.clip(rg['nose']*.95+rg['lip']*.75, 0, 1)); col = mix(dark, rg['tail']*.9)
    rgba = np.concatenate([np.clip(col, 0, 1), np.ones((n, 1), F)], 1)
    ca = me.color_attributes.new('skin', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', rgba.ravel())
    ob['bounds'] = 'camel'
    bpy.ops.wm.save_as_mainfile(filepath=BLEND); print('mesh in', f'{time.time()-t0:.1f}s', flush=True)

# ------------------------------------------------------------------ hair
def hair_mat(name, c1, c2, rough=.32, tint=.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'
    try: h.model = 'CHIANG'
    except Exception: pass
    info = nt.nodes.new('ShaderNodeHairInfo'); ramp = nt.nodes.new('ShaderNodeMixRGB'); ramp.inputs[1].default_value = (*lin(c1), 1); ramp.inputs[2].default_value = (*lin(c2), 1)
    nt.links.new(info.outputs['Random'], ramp.inputs[0]); nt.links.new(ramp.outputs[0], h.inputs['Color'])
    # darker towards the root, lighter at the tips
    h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = .6; h.inputs['Coat'].default_value = 0.0
    for k, v in (('Random Color', .10), ('Random Roughness', .2)):
        try: h.inputs[k].default_value = v
        except Exception: pass
    nt.links.new(h.outputs[0], out.inputs['Surface']); return m
def add_hair(ob, name, group, count, length, mat, children=15, kink=None, amp=.01, freq=4., align=(-.9, 0, -.45), radius=.0007, rnd=.3, clump=.4, steps=3, normal=1.0, vg_len=None, ctype='INTERPOLATED', cr=None):
    mod = ob.modifiers.new(name, 'PARTICLE_SYSTEM'); ps = mod.particle_system; s = bpy.data.particles.new(name); ps.settings = s
    s.type = 'HAIR'; s.count = count; s.emit_from = 'FACE'; s.use_emit_random = True; s.use_even_distribution = False
    ps.vertex_group_density = group; s.hair_step = steps; s.render_step = steps; s.display_step = 2
    k = length/4.0/math.sqrt(normal**2+sum(a*a for a in align))*1.05; s.normal_factor = normal*k; s.object_align_factor = tuple(a*k for a in align); s.effector_weights.gravity = 0; s.use_advanced_hair = True
    s.child_type = ctype; s.child_percent = max(1, children//3); s.rendered_child_count = children; s.child_length = 1.0; s.child_length_threshold = 0
    s.child_radius = cr if cr else (.02 if length > .04 else .01); s.child_roundness = rnd; s.clump_factor = clump; s.child_parting_factor = 0; s.use_clump_noise = False
    s.root_radius = 1.0; s.tip_radius = .35; s.radius_scale = radius; s.shape = .1
    s.roughness_endpoint = min(.1*length/.04, .10); s.roughness_end_shape = 1.0; s.roughness_1 = .08; s.roughness_1_size = 1.0; s.roughness_2 = .06; s.roughness_2_size = 2.0
    if kink: s.kink = kink; s.kink_amplitude = amp; s.kink_frequency = freq; s.kink_shape = 0.0; s.kink_flat = 0.0; s.kink_extra_steps = 4
    ob.data.materials.append(mat); s.material = len(ob.data.materials)    # slot 1 is the skin
    s.display_color = 'MATERIAL'
    if vg_len: ps.vertex_group_length = vg_len
    return s

def grow():
    bpy.ops.wm.open_mainfile(filepath=BLEND); ob = bpy.data.objects['Camel']; me = ob.data
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    me.materials.clear()
    skin = bpy.data.materials.new('skin'); skin.use_nodes = True; nt = skin.node_tree; p = nt.nodes['Principled BSDF']; at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'skin'
    nt.links.new(at.outputs['Color'], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .8; p.inputs['Subsurface Weight'].default_value = 0.0
    me.materials.append(skin)
    H = hair_mat
    # the coat: dense curly reddish hump, wavy shoulders and haunches, short sandy body, combed neck, fine face, sparse legs, dark tail
    add_hair(ob, 'hump', 'hump', 3500, .055, H('fur_hump', (170, 92, 42), (136, 70, 30)), children=18, kink='CURL', amp=.010, freq=3., align=(-.30, 0, -.10), radius=.0013, rnd=1.0, clump=.6, steps=4, ctype='SIMPLE', cr=.012)
    add_hair(ob, 'haunch', 'haunch', 2600, .045, H('fur_haunch', (180, 106, 52), (148, 82, 38)), children=16, kink='CURL', amp=.008, freq=3., align=(-.45, 0, -.25), radius=.0012, rnd=1.0, clump=.5, steps=4, ctype='SIMPLE', cr=.010)
    add_hair(ob, 'shoulder', 'shoulder', 2000, .045, H('fur_shoulder', (182, 112, 56), (152, 86, 42)), children=16, kink='CURL', amp=.008, freq=3., align=(-.45, 0, -.30), radius=.0012, rnd=1.0, clump=.5, steps=4, ctype='SIMPLE', cr=.010)
    add_hair(ob, 'body', 'body', 22000, .022, H('fur_body', (180, 108, 50), (160, 92, 42)), children=16, align=(-.9, 0, -.45), radius=.0012, clump=.3)
    add_hair(ob, 'neck', 'neck', 26000, .032, H('fur_neck', (176, 104, 48), (150, 86, 38)), children=16, kink='WAVE', amp=.004, freq=3., align=(-.7, 0, -.9), radius=.0013, clump=.4)
    add_hair(ob, 'face', 'face', 24000, .009, H('fur_face', (184, 122, 66), (160, 104, 54)), children=14, align=(-.6, 0, -.3), radius=.0010, clump=.1)
    add_hair(ob, 'leg', 'leg', 30000, .014, H('fur_leg', (182, 116, 58), (158, 98, 46)), children=16, align=(0, 0, -1.0), radius=.0013, clump=.1)
    add_hair(ob, 'tail', 'tail', 220, .26, H('fur_tail', (66, 46, 32), (38, 26, 19), rough=.6), children=30, kink='WAVE', amp=.006, freq=3., align=(0, 0, -3.5), radius=.0014, rnd=.1, clump=.6, steps=4)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)

def pos(t, az, el, d):
    a, e = math.radians(az), math.radians(el); return Vector((t[0]+d*math.cos(e)*math.cos(a), t[1]+d*math.cos(e)*math.sin(a), t[2]+d*math.sin(e)))
def look(ob, frm, to):
    ob.location = frm; ob.rotation_euler = (Vector(to)-frm).to_track_quat('-Z', 'Y').to_euler()
def studio():
    sc = bpy.context.scene; w = bpy.data.worlds.new('studio'); sc.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputWorld'); bg = nt.nodes.new('ShaderNodeBackground'); bg2 = nt.nodes.new('ShaderNodeBackground'); mx = nt.nodes.new('ShaderNodeMixShader'); lp = nt.nodes.new('ShaderNodeLightPath')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); cr = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Window'], sp.inputs[0]); nt.links.new(sp.outputs['Y'], mr.inputs[0]); nt.links.new(mr.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], bg.inputs['Color'])
    cr.color_ramp.elements[0].position = 0; cr.color_ramp.elements[0].color = (*lin((74, 74, 76)), 1); cr.color_ramp.elements[1].position = 1; cr.color_ramp.elements[1].color = (*lin((150, 150, 152)), 1)
    bg2.inputs['Color'].default_value = (*lin((120, 120, 122)), 1); bg2.inputs['Strength'].default_value = .6
    nt.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); nt.links.new(bg2.outputs[0], mx.inputs[1]); nt.links.new(bg.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o.inputs['Surface'])
    fl = bpy.data.objects.new('floor', bpy.data.meshes.new('floor')); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=30); bm.to_mesh(fl.data); bm.free(); sc.collection.objects.link(fl); fl.is_shadow_catcher = True
    m = bpy.data.materials.new('floor'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*lin((120, 120, 122)), 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9; fl.data.materials.append(m)
    r = sc.render; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 3
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0.0
    try: sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02
    except Exception: pass
def eyes(ob):
    c, s = math.cos(TH), math.sin(TH); m = bpy.data.materials.new('eye'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (.006, .004, .003, 1); p.inputs['Roughness'].default_value = .04
    p.inputs['Coat Weight'].default_value = 1.0; p.inputs['Coat Roughness'].default_value = 0.0; p.inputs['IOR'].default_value = 1.38
    for sd in (1, -1):
        qx, qy, qz = .158*HSX, .052*HSY, .083*HSY*sd; dx, dy = qx*c-qy*s, qx*s+qy*c; P = HO+np.array([dx, dy, qz], F); bpy.ops.mesh.primitive_uv_sphere_add(radius=.0285, segments=48, ring_count=24, location=(P[0], -P[2], P[1]))
        e = bpy.context.object; e.name = 'eye'+('R' if sd > 0 else 'L'); e.scale = (.8, 1, .95); e.rotation_euler = (0, 0, math.radians(-12)); e.data.materials.append(m); bpy.ops.object.shade_smooth()
VIEWS = {'front': (0, 5, 10.5, (.35, 0, 1.05), 70), 'side': (90, 2, 10.5, (.35, 0, 1.05), 70), 'rear': (180, 5, 10.5, (.35, 0, 1.05), 70), 'front34': (55, 6, 10.0, (.35, 0, 1.05), 70),
         'rear34': (125, 8, 10.0, (.35, 0, 1.05), 70), 'face': (52, 3, 2.4, (1.62, 0, 1.93), 85), 'fur': (72, 10, 3.2, (-.30, 0, 1.85), 85), 'feet': (60, 6, 3.4, (.2, 0, .3), 85)}
def render(names, W=1600, H=900, samples=48):
    bpy.ops.wm.open_mainfile(filepath=BLEND); sc = bpy.context.scene; ob = bpy.data.objects['Camel']; studio(); eyes(ob)
    if os.environ.get('CLAY'):
        for m in ob.modifiers: m.show_render = False
        cm = bpy.data.materials.new('clay'); cm.use_nodes = True; cm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.42, .42, .42, 1); cm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .65
        ob.data.materials.clear(); ob.data.materials.append(cm)
        for o in bpy.data.objects:
            if o.name.startswith('eye'): o.data.materials.clear(); o.data.materials.append(cm)
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.resolution_percentage = 100; sc.cycles.samples = samples
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    lights = [bpy.data.objects.new(n, bpy.data.lights.new(n, 'AREA')) for n in ('key', 'fill', 'rim')]
    for l in lights: sc.collection.objects.link(l)
    os.makedirs(OUT, exist_ok=True)
    for nme in names:
        az, el, d, t, lens = VIEWS[nme]; t = Vector(t); cam.data.lens = lens; cam.data.sensor_width = 36; look(cam, pos(t, az, el, d), t)
        scale = min(1.0, d/7.5)
        scale = 1.0 if d > 5 else max(.4, d/5.)
        for l, (da, de, dd, E, sz) in zip(lights, ((-50, 42, 5.5, 760, 3.0), (60, 14, 6, 70, 5.0), (165, 40, 5.5, 420, 2.2))):
            l.location = pos(t, az+da, de, dd*(.55+.45*scale)); l.rotation_euler = (t-l.location).to_track_quat('-Z', 'Y').to_euler(); l.data.energy = E*(.25+.75*scale*scale); l.data.size = sz*(.5+.5*scale)
            l.data.color = (1, .95, .88) if l.name == 'key' else ((1, .97, .94) if l.name == 'fill' else (1, .96, .9))
        sc.render.filepath = os.path.join(OUT, nme+('-clay' if os.environ.get('CLAY') else '')+'.png'); t0 = time.time(); bpy.ops.render.render(write_still=True); print(nme, f'{time.time()-t0:.0f}s', flush=True)

if __name__ == '__main__':
    a = sys.argv[1] if len(sys.argv) > 1 else 'build'
    if a == 'build': build()
    elif a == 'grow': grow()
    elif a == 'render':
        W, H, S = int(os.environ.get('W', 1600)), int(os.environ.get('H', 900)), int(os.environ.get('S', 48)); render(sys.argv[2:], W, H, S)
