// The camel: one skin on 31 bones (sculpted, hung with a saddle blanket, seat and halter by tools/camel.py after the dromedary), walked by a small rig that follows what is known of how a camel moves.
// A dromedary walks in a lateral sequence (left hind, left fore, right hind, right fore, a quarter of a stride apart), its feet on the ground for about two thirds of the stride, and rolls a little from side to side
// as the weight goes from one pair of legs to the other; neck and head nod once to each stride, the tail swings the other way. The legs here are four bones each, placed from where the foot must be
// (inverse kinematics on the upper two bones, the cannon bone bent by hand), so that a foot on the ground does not slide. Metres; x forward, y up, z to its right.
import * as THREE from 'three';

const FILE = 'camel-7ca4fb71.bin.gz', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2, deg = Math.PI / 180;
export const KIND = { FUR: 0, BLANKET: 1, SEAT: 2, STRAP: 3, HALTER: 4, PAD: 5, EYE: 6, MOUTH: 7, TUFT: 8, MANE: 9, NOSE: 10 };

// the stride: seconds for one; the part of it a foot stays down; how far a foot travels backwards while it is down; the order of the feet
const STRIDE = 1.75, DOWN = 0.66, TRAVEL = 1.28, ORDER = { HindL: 0, ForeL: 0.22, HindR: 0.50, ForeR: 0.72 };
const GAIT = { Hind: { lift: 0.115, flex: 38 * deg, peak: 0.36, reach: 0.10 }, Fore: { lift: 0.135, flex: 58 * deg, peak: 0.42, reach: 0.12 } };
export const SPEED = TRAVEL / (DOWN * STRIDE);       // metres the ground runs by under it each second

const hermite = (u, a, b, ta, tb) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * ta + (-2 * u3 + 3 * u2) * b + (u3 - u2) * tb; };

export class Camel {
  constructor() { this.group = new THREE.Group(); this.phase = 0; this.time = 0; this.speed = 1; this.walking = 1; this.rest = {}; this.bone = {}; this.dir = {}; this.leg = {}; this.mark = {}; this.foot = { HindL: { down: true }, HindR: { down: true }, ForeL: { down: true }, ForeR: { down: true } }; this.onStep = null; this.fresh = {}; this.seed = Math.random() * 100; }
  async load(base = './') {
    const r = await fetch(new URL('../models/' + FILE, import.meta.url)); if (!r.ok) throw new Error('camel ' + r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); this.build(buf); return this;
  }
  build(buf) {
    const dv = new DataView(buf), hl = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))), n = head.count; let at = 4 + hl;
    const take = (T, k) => { const a = new T(buf.slice(at, at + k * T.BYTES_PER_ELEMENT)); at += k * T.BYTES_PER_ELEMENT; return a; }, q16 = take(Uint16Array, n * 3), n8 = take(Int8Array, n * 4), rgbk = take(Uint8Array, n * 4), sk = take(Uint8Array, n * 4), sw = take(Uint8Array, n * 4), idx = head.index === 2 ? take(Uint16Array, head.faces * 3) : take(Uint32Array, head.faces * 3);
    const [lo, hi] = head.box, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n), skin = new Uint16Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = lo[k] + q16[i * 3 + k] / 65535 * (hi[k] - lo[k]); nor[i * 3 + k] = n8[i * 4 + k] / 127; col[i * 3 + k] = (rgbk[i * 4 + k] / 255) ** 2.2; } kind[i] = rgbk[i * 4 + 3]; for (let k = 0; k < 4; k++) skin[i * 4 + k] = sk[i * 4 + k]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('kind', new THREE.BufferAttribute(kind, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(skin, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    // the bones
    const bones = head.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; this.bone[b.name] = o; this.rest[b.name] = { head: V(...b.head), tail: V(...b.tail), parent: b.parent }; this.dir[b.name] = V(...b.tail).sub(V(...b.head)).normalize(); this.rest[b.name].len = V(...b.tail).distanceTo(V(...b.head)); return o; });
    head.bones.forEach((b, i) => { if (b.parent) { this.bone[b.parent].add(bones[i]); bones[i].position.copy(this.rest[b.name].head).sub(this.rest[b.parent].head); } else bones[i].position.copy(this.rest[b.name].head); });
    const skel = new THREE.Skeleton(bones), mesh = this.mesh = new THREE.SkinnedMesh(g, this.skin()); mesh.add(this.bone.Pelvis); this.group.add(mesh); this.group.updateMatrixWorld(true); mesh.bind(skel); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true;
    for (const side of 'LR') for (const part of ['Hind', 'Fore']) {
      const names = part === 'Hind' ? ['Femur', 'Tibia', 'Meta', 'Phal'] : ['Humerus', 'Radius', 'Carpus', 'PhalF'], b = names.map((x) => this.rest[x + side]), L = [b[0].len, b[1].len, b[2].len, b[3].len], z = b[0].head.z;
      const rest = b[3].head.clone(), ang = (v) => Math.atan2(v.x, -v.y); this.leg[part + side] = { names: names.map((x) => x + side), part, side, L, z, restFoot: rest, cannon: ang(b[3].head.clone().sub(b[2].head)), pad: ang(b[3].tail.clone().sub(b[3].head)), pole: part === 'Hind' ? 1 : -1, phase: ORDER[part + side] };
    }
    this.mark.seat = this.attach('Chest', V(0.40, 2.00, 0)); const ringAt = V(1.68, 2.34, 0.097 * 1.2).add(V(0.30 * 1.2 * Math.cos(-30 * deg) + 0.115 * 1.2 * Math.sin(-30 * deg), 0.30 * 1.2 * Math.sin(-30 * deg) - 0.115 * 1.2 * Math.cos(-30 * deg), 0)); this.mark.ringR = this.attach('Head', ringAt); this.mark.ringL = this.attach('Head', ringAt.clone().multiply(V(1, 1, -1)));
    this.update(0); return this;
  }
  attach(bone, world) { const o = new THREE.Object3D(); o.position.copy(world).sub(this.rest[bone].head); this.bone[bone].add(o); return o; }
  // the pelt: warm colour from the points, a fine grain of hair in the light, the woven blanket, glossy eyes
  skin() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
    this.paper = { value: 0 }; m.onBeforeCompile = (s) => {
      s.uniforms.uPaper = this.paper;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind; varying float vKind; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind; vRest = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying float vKind; varying vec3 vRest; uniform float uPaper;
        float h31(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
        float hair(vec3 p) { float fw = length(fwidth(p)); return vn(p * 38. + 7.) * .6 * (1. - smoothstep(.003, .008, fw)) + vn(p * 95. + 3.) * .4 * (1. - smoothstep(.001, .003, fw)); }
        vec3 weave(vec3 p, out float rough) {       // the saddle blanket: red wool with bands and diamonds
          float s = abs(p.z) * 1.15 + (1.95 - p.y) * .8, u = p.x * 1.0; vec2 g = vec2(u * 5.2, s * 6.4); vec2 c = fract(g) - .5; float dia = abs(c.x) + abs(c.y), band = floor(s * 6.4), cell = floor(g.x);
          vec3 red = vec3(.48, .055, .06), dark = vec3(.12, .06, .10), cream = vec3(.86, .74, .56), rust = vec3(.70, .22, .10); vec3 col = red;
          col = mix(col, dark, smoothstep(.34, .30, dia) * step(.5, fract(band * .5 + .25)));
          col = mix(col, cream, smoothstep(.17, .13, dia) * step(.5, fract(band * .5 + .25)));
          col = mix(col, rust, smoothstep(.06, .03, abs(dia - .42)) * .8);
          float edge = smoothstep(1.30, 1.22, p.y + .045 * sin(p.x * 21. + abs(p.z) * 3.)); col = mix(col, dark, edge * .7);
          float fine = length(fwidth(g)) * 60.; float thread = 1. - .08 * (1. - smoothstep(.6, 1.6, fine)) * (.5 + .5 * sin(g.x * 90.) * sin(g.y * 90.)); rough = .96; return col * thread; }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        float rough = 1.; vec3 cloth = vec3(0.); int kind = int(vKind + .5);
        float hr = vn(vRest * 7.) * .6 + vn(vRest * 23.) * .4; if (kind == 0 || kind == 9 || kind == 5) { diffuseColor.rgb *= .95 + .10 * hr; }
        if (kind == 1) { float r; cloth = weave(vRest, r); diffuseColor.rgb = pow(cloth, vec3(2.2)); }`)
        .replace('#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.992, .992, .990), uPaper);\n#include <dithering_fragment>')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (kind == 6) roughnessFactor = .12; else if (kind == 4 || kind == 2 || kind == 3) roughnessFactor = .55; else if (kind == 1) roughnessFactor = .97;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float fw2 = length(fwidth(vRest)); float hh = kind == 1 ? vn(vRest * 90.) * .6 * (1. - smoothstep(.0025, .006, fw2)) : hair(vRest), k = (kind == 1 ? .25 : kind == 6 ? .0 : kind == 4 || kind == 2 || kind == 3 ? .08 : .30); vec2 d = vec2(dFdx(hh), dFdy(hh)) * k; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), r1 = cross(q1, normal), r2 = cross(normal, q0); float det = dot(q0, r1); normal = normalize(abs(det) * normal - sign(det) * (d.x * r1 + d.y * r2) * 1.4); }`);
    };
    return m;
  }
  // ---- the walk. dt seconds; the camel stays where it is, the ground runs by under it
  update(dt) {
    const run = this.walking; this.time += dt; this.phase = (this.phase + dt / STRIDE * run * this.speed) % 1; const p = this.phase, b = this.bone, t = this.time, s = this.seed;
    // the weight goes from one side to the other once to each stride, and up and down twice
    const roll = 0.030 * Math.sin(TAU * (p - 0.06)) * run, bob = 0.016 * Math.cos(TAU * 2 * (p - 0.02)) * run, pitch = 0.012 * Math.sin(TAU * 2 * (p + 0.2)) * run, heave = 0.04 * Math.sin(TAU * (p + 0.1)) * run;
    b.Pelvis.position.copy(this.rest.Pelvis.head).add(V(0, bob, 0.012 * Math.sin(TAU * (p - 0.06)) * run)); b.Pelvis.quaternion.copy(E(0.045 * Math.sin(TAU * (p + 0.1)) * run, 0, pitch)).multiply(E(0, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), roll));
    b.Spine.quaternion.copy(E(-0.05 * Math.sin(TAU * (p + 0.1)) * run, 0, 0.012 * Math.sin(TAU * (2 * p + 0.5)) * run)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -roll * 0.7));
    b.Chest.quaternion.copy(E(-0.035 * Math.sin(TAU * (p + 0.1)) * run, 0, -0.010 * Math.sin(TAU * (2 * p + 0.5)) * run)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -roll * 0.5)); b.Chest.scale.set(1, 1 + 0.004 * Math.sin(t * 1.5), 1 + 0.004 * Math.sin(t * 1.5));
    b.Hump.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.05 * Math.sin(TAU * (p - 0.05)) * run)).multiply(E(0, 0, -0.03 * Math.sin(TAU * (2 * p + 0.35)) * run)); b.Hump.scale.set(1, 1 + 0.01 * Math.sin(TAU * (2 * p + 0.3)) * run, 1);
    // neck and head: one nod to each stride, a slow swing to the side, and now and then a turn of the head
    const nod = Math.sin(TAU * (p + 0.30)), swing = Math.sin(TAU * (p - 0.20)), look = 0.05 * Math.sin(t * 0.31 + s) + 0.035 * Math.sin(t * 0.77 + s * 2);
    [['Neck1', 0.34, 0.2], ['Neck2', 0.30, 0.45], ['Neck3', 0.22, 0.7], ['Neck4', 0.18, 0.9], ['Head', 0.34, 1]].forEach(([n, a, w], i) => { b[n].quaternion.copy(E(0.05 * swing * run + look * w * 0.7, 0, 0.060 * nod * a * (run ? 1 : 0.2) * 1.8 + 0.006 * Math.sin(t * 0.9 + i))).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -roll * 0.4)); });
    b.Jaw.quaternion.copy(E(0, 0, -0.07 - 0.07 * Math.sin(t * 6.4 + 0.5 * Math.sin(t * 0.6)) * (0.5 + 0.5 * Math.sin(t * 0.37 + s)) - 0.03 * Math.max(0, Math.sin(t * 0.21 + s * 3) - 0.7)));
    for (const [n, k] of [['EarR', 1], ['EarL', -1]]) { const flick = Math.max(0, Math.sin(t * (0.5 + 0.13 * k) + s * k * 2) - 0.86) * 7; b[n].quaternion.copy(E(0.10 * k * Math.sin(t * 0.9 + k), 0, 0.2 * Math.sin(t * 1.3 + k * 2) + flick * 0.5)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), flick * 0.4 * k)); }
    // the tail swings against the stride
    b.Tail1.quaternion.copy(E(0.16 * Math.sin(TAU * (p + 0.4)) * run + 0.10 * Math.sin(t * 0.7 + s), 0.05 * Math.sin(t * 1.3), 0.06 * Math.sin(TAU * 2 * p) * run)); b.Tail2.quaternion.copy(E(0.22 * Math.sin(TAU * (p + 0.30) - 0.8) * run + 0.08 * Math.sin(t * 0.8 + s + 1), 0, 0.05 * Math.sin(TAU * 2 * p - 0.5) * run)); b.Tail3.quaternion.copy(E(0.26 * Math.sin(TAU * (p + 0.2) - 1.6) * run + 0.10 * Math.sin(t * 0.9 + s + 2), 0, 0.05 * Math.sin(TAU * 2 * p - 1.2) * run));
    this.group.updateMatrixWorld(true);
    for (const k of Object.keys(this.leg)) this.step(this.leg[k], k, p, run);
    this.group.updateMatrixWorld(true);
  }
  aim(name, to) { const o = this.bone[name]; o.parent.updateWorldMatrix(true, false); const pq = o.parent.getWorldQuaternion(Q()), q = Q().setFromUnitVectors(this.dir[name], to.clone().normalize()); const gq = this.group.getWorldQuaternion(Q()); o.quaternion.copy(pq.invert().multiply(gq.multiply(q))); o.updateMatrixWorld(true); }
  step(leg, key, p, run) {
    const { part, L, side, z } = leg, G = GAIT[part], ph = ((p - leg.phase) % 1 + 1) % 1, base = leg.restFoot;
    let dx, lift = 0, flex = 0, pad = leg.pad, down = ph < DOWN; const u = down ? 0 : (ph - DOWN) / (1 - DOWN);
    if (run === 0) { dx = 0; } else if (down) { const f = ph / DOWN; dx = TRAVEL / 2 - TRAVEL * f; } else { dx = hermite(u, -TRAVEL / 2, TRAVEL / 2 + G.reach, -TRAVEL * (1 - DOWN) / DOWN, -TRAVEL * (1 - DOWN) / DOWN * 0.3); }
    if (!down) { const s = Math.sin(Math.PI * u); lift = G.lift * Math.pow(s, 1.25); flex = G.flex * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.5 + (0.5 - G.peak))), 1.4); pad = mix(leg.pad, -0.25, Math.pow(s, 0.8)) + 0.15 * soft(0.8, 1, u); }
    else { flex = -0.16 * (1 - ph / DOWN) * 0 + 0; }
    const f = this.foot[key]; if (down !== f.down) { f.down = down; if (down && this.onStep && run) this.fresh[key] = true; }
    const alpha = leg.cannon + (down ? 0.17 * (1 - 2 * ph / DOWN) : 0) - flex + (down ? 0 : 0.14 * soft(0.75, 1, u)), pole = V(leg.pole, 0, 0);
    // hip or shoulder in the world of the camel; the foot where it has to be; the joint above the cannon bone from there
    const hip = this.bone[leg.names[0]].getWorldPosition(V()); this.group.worldToLocal(hip);
    const F = V(base.x + dx, base.y + lift, z), C = V(F.x - Math.sin(alpha) * L[2], F.y + Math.cos(alpha) * L[2], z), d = V().subVectors(C, hip), dist = clamp(d.length(), Math.abs(L[0] - L[1]) + 0.02, L[0] + L[1] - 0.01); d.setLength(dist);
    const target = hip.clone().add(d), dir = d.clone().normalize(), a = (dist * dist + L[0] * L[0] - L[1] * L[1]) / (2 * dist), h = Math.sqrt(Math.max(0, L[0] * L[0] - a * a)), perp = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(), mid = hip.clone().addScaledVector(dir, a).addScaledVector(perp, h);
    const toWorld = (v) => v.clone(); this.aim(leg.names[0], toWorld(mid).sub(hip)); this.aim(leg.names[1], toWorld(target).sub(mid));
    const hock = target, can = V(Math.sin(alpha), -Math.cos(alpha), 0), Fp = hock.clone().addScaledVector(can, L[2]); this.aim(leg.names[2], can); this.aim(leg.names[3], V(Math.sin(pad), -Math.cos(pad), 0));
    leg.foot = Fp;
  }
  // a point on the camel, in the world of the page
  at(name, local, out = V()) { return this.mark[name].getWorldPosition(out); }
}
