// The astronaut: one skin on 15 bones (sculpted by tools/emu.py), moved by where the hips, the feet and the hands should be. Metres; the skin was made facing -z, his right is +x.
import * as THREE from 'three';
import { CAUSTIC } from './light.js';

const FINE = 'astro-83f50e94.bin', LITE = 'lite-5d43f165.bin', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BONES = ['Hips', 'Chest', 'Head', 'UpperR', 'ForeR', 'HandR', 'UpperL', 'ForeL', 'HandL', 'ThighR', 'ShinR', 'FootR', 'ThighL', 'ShinL', 'FootL'];
const J = { Hips: V(0, 1.02, 0), Chest: V(0, 1.25, 0), Neck: V(0, 1.56, 0) }; for (const [S, k] of [['R', 1], ['L', -1]]) Object.assign(J, { ['Shoulder' + S]: V(0.225 * k, 1.455, 0.005), ['Elbow' + S]: V(0.410 * k, 1.235, -0.025), ['Wrist' + S]: V(0.533 * k, 1.040, -0.160), ['Hip' + S]: V(0.112 * k, 0.985, 0), ['Knee' + S]: V(0.148 * k, 0.545, -0.015), ['Ankle' + S]: V(0.165 * k, 0.125, 0.02) });
const UP = V(0, 1, 0), X = V(1, 0, 0), basis = (x, y, z) => new THREE.Matrix4().makeBasis(x, y, z), cross = (a, b) => V().crossVectors(a, b), away = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
const turn = (d, n) => { const y = d.clone().normalize(), x = away(n, y); return basis(x, y, cross(x, y)); };       // a frame that looks along d, with n across
const euler = (x, y, z, o = 'YXZ') => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, o));
// the hand in the skin: across the knuckles, along the hand, out of its back; the rope runs through at HOLD
const PALM = {}, HOLD = { y: 0.098, z: -0.026 }; for (const [S, k] of [['R', 1], ['L', -1]]) { const y = J['Wrist' + S].clone().sub(J['Elbow' + S]).normalize(), z = away(V(0.62 * k, 0.30, -0.30), y); PALM[S] = basis(cross(y, z), y, z).transpose(); }
const BENT = {}; for (const S of 'RL') { const a = J['Elbow' + S].clone().sub(J['Shoulder' + S]), b = J['Wrist' + S].clone().sub(J['Elbow' + S]), n = cross(a, b).normalize(); BENT[S] = [turn(a, n).transpose(), turn(b, n).transpose(), turn(J['Knee' + S].clone().sub(J['Hip' + S]), X).transpose(), turn(J['Ankle' + S].clone().sub(J['Knee' + S]), X).transpose()]; }

const NOISE = /* glsl */ `
  vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z; return texture2D(tGrain, p.yz).rgb * w.x + texture2D(tGrain, p.zx).rgb * w.y + texture2D(tGrain, p.xy).rgb * w.z; }
  vec3 bumped(vec3 N, vec3 P, float h) { vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * N - g); }`;

export class Suit {
  constructor(grain, low) { this.light = { tCloth: { value: null }, tWater: { value: null }, uSun: { value: V(0, 1, 0) }, uTime: { value: 0 }, uHue: { value: 0 } }; this.grain = grain; this.file = low ? LITE : FINE; this.bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }); this.at = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i].matrixWorld])); this.fore = { R: V(0.4, -0.7, -0.5).normalize(), L: V(-0.4, -0.7, -0.5).normalize() }; this.grip = { R: V(), L: V() }; }
  async load(progress) {
    const r = await fetch(new URL('../models/' + this.file, import.meta.url)); if (!r.ok) throw new Error('astronaut ' + r.status); const all = +r.headers.get('content-length') || (this.file === LITE ? 230e3 : 428e3), parts = [], from = r.body.getReader(); for (let n = 0, c; !(c = await from.read()).done;) { parts.push(c.value); n += c.value.length; progress?.(Math.min(1, n / all)); }
    const worker = new Worker(new URL('./unpack.js', import.meta.url)), buf = await new Blob(parts).arrayBuffer(), d = await new Promise((yes, no) => { worker.onmessage = ({ data }) => data.error ? no(new Error(data.error)) : yes(data); worker.onerror = no; worker.postMessage(buf, [buf]); }); worker.terminate(); this.build(d); return this;
  }
  build({ pos, nor, bone, share, look, index }) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(share, 4, true)); g.setAttribute('aLook', new THREE.BufferAttribute(look, 2));
    // the visor is a mirror of its own, so its triangles go to a second skin on the same points
    const body = [], glass = []; for (let i = 0; i < index.length; i += 3) (look[index[i] * 2] === 3 ? glass : body).push(index[i], index[i + 1], index[i + 2]); const g2 = g.clone(); g2.attributes = g.attributes; g.setIndex(new THREE.BufferAttribute(new Uint32Array(body), 1)); g2.setIndex(new THREE.BufferAttribute(new Uint32Array(glass), 1));
    const skeleton = this.skeleton = new THREE.Skeleton(this.bones, BONES.map(() => new THREE.Matrix4())), skin = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = 'detached'; s.bind(skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = true; return s; };
    this.body = skin(g, this.cloth()); this.body.receiveShadow = true; this.visor = skin(g2, this.gold()); this.group = new THREE.Group(); this.group.add(this.body, this.visor);
  }
  cloth() {
    const lite = this.file === LITE, m = lite ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 }); this.sign = { value: null };
    m.onBeforeCompile = (s) => {
      s.uniforms.tGrain = { value: this.grain }; s.uniforms.tSign = this.sign; Object.assign(s.uniforms, this.light);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLook; varying vec3 vBind, vFlat, vWorld; varying float vShade; flat varying float vKind;').replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = transformed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position; vFlat = normal; vShade = aLook.y / 240.; vKind = aLook.x;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tGrain, tSign, tCloth, tWater; uniform vec3 uSun; uniform float uTime, uHue; varying vec3 vBind, vFlat, vWorld; varying float vShade; flat varying float vKind;\n${NOISE} ${CAUSTIC}
        vec3 carved(vec3 N, vec3 P, vec2 dh) { vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); return normalize(abs(d) * N - sign(d) * (dh.x * r1 + dh.y * r2)); }`)
        .replace('#include <color_fragment>', `int kind = int(vKind + .5); vec3 F = normalize(vFlat), g0 = tri(vBind * 1.7, F), ${this.file === LITE ? 'g1, g2' : 'g1 = tri(vBind * 6.3 + .3, F), g2 = tri(vBind * 31. + .7, F)'}; vec3 W = pow(abs(F), vec3(4.)); W /= W.x + W.y + W.z; vec4 c1 = texture2D(tCloth, vBind.yz * 2.), c2 = texture2D(tCloth, vBind.zx * 2.), c3 = texture2D(tCloth, vBind.xy * 2.), weave = c1 * W.x + c2 * W.y + c3 * W.z; ${this.file === LITE ? 'g1 = vec3(weave.b, weave.r, 1. - weave.g); g2 = g1.zxy;' : ''} vec2 s1 = 1. - c1.rg * 2., s2 = 1. - c2.rg * 2., s3 = 1. - c3.rg * 2.; vec3 steep = W.x * vec3(0., s1) + W.y * vec3(s2.y, 0., s2.x) + W.z * vec3(s3, 0.); float cut = 0., rough = .82, metal = 0., relief = 0., fine = smoothstep(.006, .0015, length(fwidth(vBind)));
          vec3 tone = vec3(.875, .878, .875) * (.955 + .09 * g1.x);
          if (kind == 0) { cut = .34; relief = (g0.x - .5) * .0075; tone *= .90 + .10 * weave.a; tone *= 1. - .16 * smoothstep(.55, .78, g0.z) * g1.z; tone = mix(tone, vec3(.70, .60, .46), smoothstep(.55, .06, vBind.y) * (.22 + .35 * g1.y));
            // the sign on both upper arms: the three bars of the logo
            vec3 q = vec3(abs(vBind.x), vBind.yz), ax = normalize(vec3(.185, -.22, -.03)), c = vec3(.299, 1.367, -.007), o = normalize(vec3(.62, .52, -.60)); o = normalize(o - ax * dot(o, ax)); vec3 t = cross(ax, o); vec2 e = vec2(dot(q - c, t) * sign(vBind.x) , -dot(q - c, ax)) / vec2(.088, .088) + .5; if (dot(q - c, o) > .02 && min(e.x, e.y) > 0. && max(e.x, e.y) < 1.) { vec4 k = texture2D(tSign, e); tone = mix(tone, k.rgb, k.a); relief *= 1. - .6 * k.a; } }
          else if (kind == 1) { tone = vec3(.88, .88, .87) * (.97 + .06 * g0.y); rough = .34; relief = (g0.x - .5) * .0008; }
          else if (kind == 2) { tone = vec3(.030, .032, .036); rough = .42; }
          else if (kind == 4) { tone = vec3(.46, .47, .48) * (.90 + .20 * g1.x); rough = .72; cut = .16; if (vBind.y < .3) tone = mix(tone, vec3(.62, .55, .45), .25 + .4 * g0.y); }
          else if (kind == 5) { tone = vec3(.335, .022, .030) * (.88 + .24 * g1.x); rough = .55; }
          else if (kind == 6) { tone = vec3(.62, .63, .65); rough = .30; metal = .85; }
          else { tone = vec3(.70, .70, .69) * (.95 + .1 * g1.x); rough = .52; relief = (g1.y - .5) * .0009; }
          diffuseColor.rgb = tone * (.80 + .20 * vShade);`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, relief); if (cut > 0.) normal = carved(normal, -vViewPosition, vec2(dot(steep, dFdx(vBind)), dot(steep, dFdy(vBind))) * cut);')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${lite ? `// sky, sand and sun as the surroundings give them, in short form
          { vec3 V = normalize(vViewPosition), R = reflect(-V, normal), H = normalize(V + uSun); float side = mix(.60, .97, normal.x * .5 + .5); reflectedLight.indirectDiffuse += diffuseColor.rgb * (1. - metal) * .64 * side * mix(vec3(.75, .69, .61), vec3(.84, .90, 1.0), smoothstep(-.7, .7, normal.y)); float shine = 1. - rough; vec3 round_ = mix(vec3(.62, .52, .42), vec3(.80, .88, 1.), smoothstep(-.12, .18, R.y)) * side; reflectedLight.indirectDiffuse += round_ * mix(vec3(.04 + .5 * pow(1. - max(dot(normal, V), 0.), 5.)) * shine, diffuseColor.rgb * .75, metal); reflectedLight.directDiffuse *= 1. - metal * .8; reflectedLight.directDiffuse += pow(max(dot(normal, H), 0.), mix(6., 130., shine * shine)) * shine * mix(vec3(.5), diffuseColor.rgb * 2.4, metal) * step(0., dot(normal, uSun)); }` : ''}
float dim = vShade * (.35 + .65 * vShade); reflectedLight.indirectDiffuse *= dim; reflectedLight.indirectSpecular *= dim; reflectedLight.directDiffuse *= .55 + .45 * smoothstep(.0, .75, vShade);
          { vec3 V = normalize(vViewPosition); float nl = dot(normal, uSun), rim = pow(1. - clamp(dot(normal, V), 0., 1.), 3.), soft_ = metal > 0. || kind == 2 ? 0. : 1.; if (kind == 0) reflectedLight.indirectDiffuse *= .72 + .28 * weave.a;
          // cloth lets a little sun through: warm where the light runs out
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.30, .165, .085) * smoothstep(-.42, .05, nl) * (1. - smoothstep(.05, .55, nl)) * vShade * soft_;
          // rim light: cool from the sky on the shaded side, warm from the sun on the other, and the colour of the words once they shine
          reflectedLight.indirectDiffuse += rim * vShade * mix(vec3(.10, .17, .30), vec3(.26, .20, .12), smoothstep(-.2, .5, nl)) * .55; vec3 to = normalize(vec3(3.6, 2.3, .4) - vWorld); reflectedLight.indirectDiffuse += uHue * vShade * pow(max(dot(normal, to), 0.), 2.) * mix(vec3(.95, .24, .30), vec3(.42, .26, .90), smoothstep(.9, 1.9, vWorld.y)) * (.06 + .34 * rim);
          // the pool throws its net of light upwards
          if (vWorld.y < 1.15 && soft_ > 0.) { float low_ = (1. - smoothstep(.05, 1.15, vWorld.y)) * smoothstep(-.35, .55, normal.z * .7 - normal.y * .6 + .25); reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.95, .92, .80) * caustic(tWater, vec2(vWorld.x + vWorld.z * .4, vWorld.y * 1.15) * 1.5, uTime * 1.6, .5) * low_ * .78; } }`);
    }; return m;
  }
  gold() {       // mirrors the desert and the sky directly, sharper than a blurred surrounding could
    return this.mirror = new THREE.ShaderMaterial({ uniforms: { uSun: { value: V(0, 1, 0) }, uHue: { value: 0 } }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN, vP; void main() {\n#include <skinbase_vertex>\n vec3 objectNormal = normal;\n#include <skinnormal_vertex>\n vec3 transformed = position;\n#include <skinning_vertex>\n vN = objectNormal; vP = transformed; gl_Position = projectionMatrix * viewMatrix * vec4(transformed, 1.); }`,
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uHue; varying vec3 vN, vP;
        float hill(float a) { return .035 + .030 * sin(a * 2.3 + 1.) + .022 * sin(a * 5.1) + .010 * sin(a * 11.7 + 2.); }
        void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN), R = reflect(-V, N); float f = pow(1. - max(dot(N, V), 0.), 3.), a = atan(R.x, R.z), e = R.y;
          vec3 sky = mix(vec3(1., .93, .78), vec3(.62, .60, .60), smoothstep(.0, .95, e)), sand = mix(vec3(.56, .40, .24), vec3(.20, .13, .08), smoothstep(.0, -.85, e)); float far = hill(a), near = hill(a * 1.7 + 4.) - .13 + .05 * sin(a * 3.); sand *= .92 + .10 * sin(a * 3. + e * 5.);
          vec3 c = mix(sky, vec3(.74, .58, .40), smoothstep(.012, -.012, e - far)); c = mix(c, sand, smoothstep(.02, -.02, e - near)); float s = max(dot(R, uSun), 0.); c += vec3(1., .88, .62) * (smoothstep(.985, .998, s) * 3. + pow(s, 26.) * .55 + pow(s, 5.) * .12);
          float b = atan(R.y, R.x), band = smoothstep(.30, .42, b) * (1. - smoothstep(.62, .78, b)) * (1. - smoothstep(.25, .75, abs(R.z - .12))); vec3 word = mix(mix(vec3(1., .42, .25), vec3(.95, .2, .5), smoothstep(.35, .5, b)), vec3(.35, .35, 1.), smoothstep(.5, .7, b)); c = mix(c, word * 1.7, band * uHue * .8);
          vec3 tint = mix(vec3(.80, .47, .17), vec3(1., .86, .64), f); c = c * tint * (.62 + .5 * f) + vec3(.012, .007, .003); gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
  }
  put(name, R, pivot, to) { const m = this.at[name], q = pivot.clone().applyMatrix4(R); m.copy(R).setPosition(to.x - q.x, to.y - q.y, to.z - q.z); return m; }       // the bone turns by R, and its joint `pivot` lands on `to`
  limb(a, e, l1, l2, pole) {       // two bones from a towards e; the joint between them bends towards pole
    const d = V().subVectors(e, a); let n = d.length(); d.divideScalar(n || 1); n = Math.min(Math.max(n, Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.9985); const h = (l1 * l1 - l2 * l2 + n * n) / (2 * n), p = away(pole, d), mid = a.clone().addScaledVector(d, h).addScaledVector(p, Math.sqrt(Math.max(0, l1 * l1 - h * h))); return { mid, end: a.clone().addScaledVector(d, n), across: cross(p, d) };
  }
  /* p: { yaw, hips: V, tilt: [pitch, yaw, roll], chest: [pitch, yaw, roll], head: [pitch, yaw, roll], feet: { R, L }: { at: V, yaw, pitch }, hands: { R, L }: { free: [swing, spread, bend], hold: V, along: V, g } } */
  pose(p) {
    const Rh = euler(p.tilt[0], p.yaw + p.tilt[1], p.tilt[2]), Rc = euler(p.chest[0], p.yaw + p.chest[1], p.chest[2]), Rn = euler(p.head[0], p.yaw + p.head[1], p.head[2]); this.put('Hips', Rh, J.Hips, p.hips); const chest = J.Chest.clone().applyMatrix4(this.at.Hips); this.put('Chest', Rc, J.Chest, chest); this.put('Head', Rn, J.Neck, J.Neck.clone().applyMatrix4(this.at.Chest));
    for (const [S, k] of [['R', 1], ['L', -1]]) {
      const f = p.feet[S], Rf = euler(-f.pitch, f.yaw, 0), hip = J['Hip' + S].clone().applyMatrix4(this.at.Hips), knee = V(0.22 * k, 0, -1).applyMatrix4(euler(0, (f.yaw + p.yaw + p.tilt[1]) / 2, 0)), l = this.limb(hip, f.at, J['Hip' + S].distanceTo(J['Knee' + S]), J['Knee' + S].distanceTo(J['Ankle' + S]), knee), across = l.across.negate();
      this.put('Thigh' + S, turn(V().subVectors(l.mid, hip), across).multiply(BENT[S][2]), J['Hip' + S], hip); this.put('Shin' + S, turn(V().subVectors(l.end, l.mid), across).multiply(BENT[S][3]), J['Knee' + S], l.mid); this.put('Foot' + S, Rf, J['Ankle' + S], l.end);
      const h = p.hands[S], sh = J['Shoulder' + S].clone().applyMatrix4(this.at.Chest), l1 = J['Shoulder' + S].distanceTo(J['Elbow' + S]), l2 = J['Elbow' + S].distanceTo(J['Wrist' + S]), [swing, spread, bend] = h.free;
      const up = V(0, -1, 0).applyMatrix4(euler(swing, 0, spread * k, 'XYZ')), fo = V(0, -1, 0).applyMatrix4(euler(swing + bend, -0.35 * k * bend, spread * k * 0.45, 'XYZ')), loose = up.multiplyScalar(l1).add(fo.multiplyScalar(l2)).applyMatrix4(Rc).add(sh), g = h.g; let to = loose, Rp = null;
      if (g > 0.001) { const x = h.along.clone().multiplyScalar(-k); for (let i = 0; i < 4; i++) { const y = away(this.fore[S], x); Rp = basis(x, y, cross(x, y)); const w = h.hold.clone().sub(V(0, HOLD.y, HOLD.z).applyMatrix4(Rp)); to = loose.clone().lerp(w, g); const r = this.limb(sh, to, l1, l2, V(0.75 * k, -0.9, 0.35).applyMatrix4(Rc)); this.fore[S].lerp(V().subVectors(r.end, r.mid).normalize(), 0.7).normalize(); } }
      const r = this.limb(sh, to, l1, l2, V(0.75 * k, -0.9, 0.35 + 0.5 * (1 - g)).applyMatrix4(Rc)), dir = V().subVectors(r.end, r.mid); if (g <= 0.001) this.fore[S].copy(dir).normalize();
      this.put('Upper' + S, turn(V().subVectors(r.mid, sh), r.across).multiply(BENT[S][0]), J['Shoulder' + S], sh); const Rl = turn(dir, r.across).multiply(BENT[S][1]); this.put('Fore' + S, Rl, J['Elbow' + S], r.mid); let Rw = Rl;
      if (Rp) { const a = new THREE.Quaternion().setFromRotationMatrix(Rl), b = new THREE.Quaternion().setFromRotationMatrix(Rp.clone().multiply(PALM[S])); Rw = new THREE.Matrix4().makeRotationFromQuaternion(a.slerp(b, g)); } this.put('Hand' + S, Rw, J['Wrist' + S], r.end); const hand = this.at['Hand' + S], c = V(0, HOLD.y, HOLD.z).applyMatrix4(PALM[S].clone().transpose()).add(J['Wrist' + S]); this.grip[S].copy(c.applyMatrix4(hand));
    }
  }
}
export { NOISE };
