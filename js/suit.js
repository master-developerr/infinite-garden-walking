// The astronaut: one skin on 21 bones (sculpted by tools/man.py after the side photograph, unfolded by tools/skin.py, painted by tools/paint.py), moved by where the hips, the feet and the hands should be. Metres; the skin was made facing -z, his right is +x.
import * as THREE from 'three';

const FILE = 'man-51ba36ae.bin', SHEETS = ['sheet-172225a4.webp', 'sheet-s-2fb1ed9b.webp'], V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BONES = ['Hips', 'Chest', 'Head', 'UpperR', 'ForeR', 'HandR', 'FingR', 'TipR', 'ThumbR', 'UpperL', 'ForeL', 'HandL', 'FingL', 'TipL', 'ThumbL', 'ThighR', 'ShinR', 'FootR', 'ThighL', 'ShinL', 'FootL'];
const J = { Hips: V(0, 1.00, 0), Chest: V(0, 1.20, -0.01), Neck: V(0, 1.58, -0.0571) }; for (const [S, k] of [['R', 1], ['L', -1]]) Object.assign(J, { ['Shoulder' + S]: V(0.248 * k, 1.48, 0.0357), ['Elbow' + S]: V(0.338 * k, 1.1729, 0.0586), ['Wrist' + S]: V(0.378 * k, 0.90, -0.0679), ['Hip' + S]: V(0.118 * k, 0.985, 0), ['Knee' + S]: V(0.150 * k, 0.535, -0.005), ['Ankle' + S]: V(0.165 * k, 0.125, 0.02) });
const UP = V(0, 1, 0), X = V(1, 0, 0), basis = (x, y, z) => new THREE.Matrix4().makeBasis(x, y, z), cross = (a, b) => V().crossVectors(a, b), away = (v, d) => v.clone().addScaledVector(d, -v.dot(d)).normalize();
const turn = (d, n) => { const y = d.clone().normalize(), x = away(n, y); return basis(x, y, cross(x, y)); };       // a frame that looks along d, with n across
const euler = (x, y, z, o = 'YXZ') => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, o));
export const frame = (y, z) => { y = y.clone().normalize(); z = away(z, y); return basis(cross(y, z), y, z); };       // a hand: y along it, z out of its back
// the hand in the skin: across the knuckles, along the hand, out of its back; what it holds lies at HOLD. The joints of the fingers turn about AXIS
const PALM = {}, AXIS = {}, KNUCKLE = {}, MIDDLE = {}, ROOT = {}, HOLD = { y: 0.084, z: -0.044 }; for (const [S, k] of [['R', 1], ['L', -1]]) { const y = V(0.05823 * k, -0.97749, -0.20278), z = V(0.99534 * k, 0.04122, 0.08716), f = frame(y, z), w = J['Wrist' + S], thumb = cross(y, z).multiplyScalar(-k); PALM[S] = f.clone().transpose(); AXIS[S] = cross(y, z).negate().normalize(); KNUCKLE[S] = w.clone().addScaledVector(y, 0.098).addScaledVector(z, 0.004); MIDDLE[S] = KNUCKLE[S].clone().addScaledVector(y, 0.0434).addScaledVector(z, -0.0153); ROOT[S] = w.clone().addScaledVector(thumb, 0.040).addScaledVector(y, 0.028).addScaledVector(z, -0.012); }
const BENT = {}; for (const S of 'RL') { const a = J['Elbow' + S].clone().sub(J['Shoulder' + S]), b = J['Wrist' + S].clone().sub(J['Elbow' + S]), n = cross(a, b).normalize(); BENT[S] = [turn(a, n).transpose(), turn(b, n).transpose(), turn(J['Knee' + S].clone().sub(J['Hip' + S]), X).transpose(), turn(J['Ankle' + S].clone().sub(J['Knee' + S]), X).transpose()]; }

// the sign on both upper arms, drawn from the page's own logo: three bars and the name on dark cloth
async function badge() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 392; x.fillStyle = '#0f1830'; x.beginPath(); x.roundRect(4, 4, 632, 384, 14); x.fill(); x.strokeStyle = 'rgba(190, 200, 225, .30)'; x.lineWidth = 3; x.setLineDash([9, 6]); x.beginPath(); x.roundRect(18, 18, 604, 356, 8); x.stroke(); x.setLineDash([]);
  for (const [h, y, w] of [['#ef7350', 78, 214], ['#b05cc4', 128, 200], ['#5468f0', 178, 214]]) { x.fillStyle = h; x.fillRect(213, y, w, 31); }
  const name = document.querySelector('.wm path'), d = name?.getAttribute('d'); if (d) { x.save(); x.translate(98, 268); x.scale(1.065, 1.065); x.fillStyle = '#f3f5fa'; x.fill(new Path2D(d), 'evenodd'); for (const [y, w] of [[0, 23.8], [12.1, 22.2], [24.2, 23.8]]) x.fillRect(347, y, w, 5.8); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Suit {
  constructor(grain, low) { this.light = { uSun: { value: V(0, 1, 0) }, uSky: { value: 1 }, uHue: { value: 0 }, tSheet: { value: null }, tSign: { value: null } }; this.grain = grain; this.low = low; this.bones = BONES.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }); this.at = Object.fromEntries(BONES.map((n, i) => [n, this.bones[i].matrixWorld])); this.fore = { R: V(0.4, -0.7, -0.5).normalize(), L: V(-0.4, -0.7, -0.5).normalize() }; this.grip = { R: V(), L: V() }; }
  async load(progress, small) {
    const sheet = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).loadAsync(new URL('../textures/' + SHEETS[small ? 1 : 0], import.meta.url).href), sign = badge();
    const r = await fetch(new URL('../models/' + FILE, import.meta.url)); if (!r.ok) throw new Error('astronaut ' + r.status); const all = +r.headers.get('content-length') || 218e3, parts = [], from = r.body.getReader(); for (let n = 0, c; !(c = await from.read()).done;) { parts.push(c.value); n += c.value.length; progress?.(Math.min(1, n / all)); }
    const worker = new Worker(new URL('./unpack.js', import.meta.url)), buf = await new Blob(parts).arrayBuffer(), d = await new Promise((yes, no) => { worker.onmessage = ({ data }) => data.error ? no(new Error(data.error)) : yes(data); worker.onerror = no; worker.postMessage(buf, [buf]); }); worker.terminate(); this.build(d);
    const t = new THREE.Texture(await sheet); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 4 : 8; t.needsUpdate = true; this.light.tSheet.value = t; this.light.tSign.value = await sign; return this;
  }
  build({ pos, nor, uv, bone, share, body, glass }) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(share, 4, true));
    const g2 = g.clone(); g2.attributes = g.attributes; g.setIndex(new THREE.BufferAttribute(body, 1)); g2.setIndex(new THREE.BufferAttribute(glass, 1));       // the visor is a mirror of its own, a second skin on the same points
    const skeleton = this.skeleton = new THREE.Skeleton(this.bones, BONES.map(() => new THREE.Matrix4())), skin = (g, m) => { const s = new THREE.SkinnedMesh(g, m); s.bindMode = 'detached'; s.bind(skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = true; return s; };
    this.body = skin(g, this.cloth()); this.body.receiveShadow = true; this.visor = skin(g2, this.gold()); this.group = new THREE.Group(); this.group.add(this.body, this.visor);
  }
  cloth() {       // the sheet carries colour, folds, seams and the shade in the folds; here come sun, sky and sand
    const lite = this.low, m = lite ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.light);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSheet; varying vec3 vBind; flat varying float vKind;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSheet = uv; vBind = position; vKind = skinIndex.w;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tSheet, tSign; uniform vec3 uSun; uniform float uSky, uHue; varying vec2 vSheet; varying vec3 vBind; flat varying float vKind;
        vec3 bumped(vec3 N, vec3 P, float h) { vec3 a = dFdx(P), b = dFdy(P), r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(d) * N - g); }`)
        .replace('#include <color_fragment>', `int kind = int(vKind + .5); vec4 sheet = texture2D(tSheet, vSheet); vec3 tone = sheet.rgb; float lum = dot(tone, vec3(.3, .59, .11)), rough = .86, metal = 0.;
          if (kind == 0) { vec2 e = vec2((.1143 - vBind.z) / .1500, (1.5179 - vBind.y) / .0920); if (vBind.x < 0.) e.x = 1. - e.x; if (abs(vBind.x) > .22 && min(e.x, e.y) > 0. && max(e.x, e.y) < 1.) { vec4 k = texture2D(tSign, vec2(e.x, 1. - e.y)); tone = mix(tone, k.rgb * (.72 + .45 * lum), k.a); } }
          else if (kind == 1 || kind == 7) rough = .42; else if (kind == 2) rough = .5; else if (kind == 5) rough = .45; else if (kind == 6) { rough = .34; metal = .7; }
          diffuseColor.rgb = tone * 1.18;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${lite ? '' : 'if (kind == 0) normal = bumped(normal, -vViewPosition, lum * .0042);'} vec3 wN = inverseTransformDirection(normal, viewMatrix), wV = inverseTransformDirection(normalize(vViewPosition), viewMatrix);`)
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${lite ? `{ vec3 R = reflect(-wV, wN), H = normalize(wV + uSun); reflectedLight.indirectDiffuse += diffuseColor.rgb * (1. - metal) * .58; float shine = 1. - rough; vec3 round_ = mix(vec3(.62, .55, .48), vec3(.80, .88, 1.), smoothstep(-.12, .18, R.y)); reflectedLight.indirectDiffuse += round_ * mix(vec3(.04 + .4 * pow(1. - max(dot(wN, wV), 0.), 5.)) * shine, diffuseColor.rgb * .75, metal); reflectedLight.directDiffuse *= 1. - metal * .8; reflectedLight.directDiffuse += pow(max(dot(wN, H), 0.), mix(6., 130., shine * shine)) * shine * mix(vec3(.4), diffuseColor.rgb * 2.4, metal) * step(0., dot(wN, uSun)); }` : ''}
          { float nl = dot(wN, uSun), rim = pow(1. - clamp(dot(wN, wV), 0., 1.), 3.), soft_ = metal > 0. || kind == 2 ? 0. : 1.; vec3 round_ = mix(mix(vec3(1.04, .92, .78), vec3(1.), uSky), mix(vec3(.88, .94, 1.06), vec3(.97, .985, 1.03), uSky), wN.y * .5 + .5) * (.86 + .14 * wN.y); reflectedLight.indirectDiffuse *= round_;
          reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.22, .12, .06) * smoothstep(-.42, .05, nl) * (1. - smoothstep(.05, .55, nl)) * soft_;       // cloth lets a little sun through: warm where the light runs out
          reflectedLight.indirectDiffuse += rim * lum * mix(vec3(.12, .16, .24), vec3(.22, .19, .14), smoothstep(-.2, .5, nl)) * .5;
          vec3 to = normalize(vec3(3.6, 2.3, .4) - vBind); reflectedLight.indirectDiffuse += uHue * lum * pow(max(dot(wN, to), 0.), 2.) * mix(vec3(.95, .24, .30), vec3(.42, .26, .90), smoothstep(.9, 1.9, vBind.y)) * (.05 + .30 * rim); }`);
    }; return m;
  }
  gold() {       // a mirror: sky with clouds, dunes and the sun, seen through a thin layer of gold
    return this.mirror = new THREE.ShaderMaterial({ uniforms: { uSun: this.light.uSun, uHue: this.light.uHue, uGold: { value: 0.75 }, tGrain: { value: this.grain } }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN, vP; void main() {\n#include <skinbase_vertex>\n vec3 objectNormal = normal;\n#include <skinnormal_vertex>\n vec3 transformed = position;\n#include <skinning_vertex>\n vN = objectNormal; vP = transformed; gl_Position = projectionMatrix * viewMatrix * vec4(transformed, 1.); }`,
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uHue, uGold; uniform sampler2D tGrain; varying vec3 vN, vP;
        float hill(float a) { return .035 + .030 * sin(a * 2.3 + 1.) + .022 * sin(a * 5.1) + .010 * sin(a * 11.7 + 2.); }
        void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN), R = reflect(-V, N); float f = pow(1. - max(dot(N, V), 0.), 3.), a = atan(R.x, R.z), e = R.y;
          vec3 sky = mix(vec3(.80, .88, .94), vec3(.16, .36, .66), smoothstep(.0, .62, e)); sky = mix(sky, vec3(.045, .11, .26), smoothstep(.55, 1., e));
          vec2 q = R.xz / (max(e, 0.) + .32) * .115 + .37; float puff = texture2D(tGrain, q).r * .62 + texture2D(tGrain, q * 3.1 + .2).g * .27 + texture2D(tGrain, q * 8.3).b * .11, cloud = smoothstep(.56, .70, puff) * smoothstep(.02, .16, e); sky = mix(sky, mix(vec3(.70, .75, .82), vec3(1.05, 1.03, 1.), smoothstep(.58, .78, puff)), cloud * .92);
          vec3 sand = mix(vec3(.60, .44, .28), vec3(.10, .07, .045), smoothstep(.0, -.80, e)); float far = hill(a), near = hill(a * 1.7 + 4.) - .13 + .05 * sin(a * 3.); sand *= .80 + .40 * texture2D(tGrain, vec2(a * .9, e * 2.4)).r;
          vec3 c = mix(sky, vec3(.66, .52, .37), smoothstep(.012, -.012, e - far)); c = mix(c, sand, smoothstep(.02, -.02, e - near)); float s = max(dot(R, uSun), 0.); c += vec3(1., .92, .74) * (smoothstep(.988, .998, s) * 4. + pow(s, 40.) * .7 + pow(s, 6.) * .10);
          float b = atan(R.y, R.x), band = smoothstep(.30, .42, b) * (1. - smoothstep(.62, .78, b)) * (1. - smoothstep(.25, .75, abs(R.z - .12))); vec3 word = mix(mix(vec3(1., .42, .25), vec3(.95, .2, .5), smoothstep(.35, .5, b)), vec3(.35, .35, 1.), smoothstep(.5, .7, b)); c = mix(c, word * 1.5, band * uHue * .7);
          float l = dot(c, vec3(.35, .5, .15)); vec3 warm = mix(vec3(.13, .055, .012), vec3(1.10, .68, .25), smoothstep(.0, .95, l)) * (.30 + .95 * l), glass = c * .62; c = mix(glass, warm, uGold); c = mix(c, vec3(.80, .86, .93) * mix(1., .9, uGold), f * .55);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
  }
  put(name, R, pivot, to) { const m = this.at[name], q = pivot.clone().applyMatrix4(R); m.copy(R).setPosition(to.x - q.x, to.y - q.y, to.z - q.z); return m; }       // the bone turns by R, and its joint `pivot` lands on `to`
  limb(a, e, l1, l2, pole) {       // two bones from a towards e; the joint between them bends towards pole
    const d = V().subVectors(e, a); let n = d.length(); d.divideScalar(n || 1); n = Math.min(Math.max(n, Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.9985); const h = (l1 * l1 - l2 * l2 + n * n) / (2 * n), p = away(pole, d), mid = a.clone().addScaledVector(d, h).addScaledVector(p, Math.sqrt(Math.max(0, l1 * l1 - h * h))); return { mid, end: a.clone().addScaledVector(d, n), across: cross(p, d) };
  }
  /* p: { yaw, hips: V, tilt: [pitch, yaw, roll], chest: [pitch, yaw, roll], head: [pitch, yaw, roll], feet: { R, L }: { at: V, yaw, pitch }, hands: { R, L }: { free: [swing, spread, bend], hold: V, along: V, palm: a frame() instead of along, g: how much it holds, curl: [knuckles, middle joints, thumb] } } */
  pose(p) {
    const Rh = euler(p.tilt[0], p.yaw + p.tilt[1], p.tilt[2]), Rc = euler(p.chest[0], p.yaw + p.chest[1], p.chest[2]), Rn = euler(p.head[0], p.yaw + p.head[1], p.head[2]); this.put('Hips', Rh, J.Hips, p.hips); const chest = J.Chest.clone().applyMatrix4(this.at.Hips); this.put('Chest', Rc, J.Chest, chest); this.put('Head', Rn, J.Neck, J.Neck.clone().applyMatrix4(this.at.Chest));
    for (const [S, k] of [['R', 1], ['L', -1]]) {
      const f = p.feet[S], Rf = euler(-f.pitch, f.yaw, 0), hip = J['Hip' + S].clone().applyMatrix4(this.at.Hips), knee = V(0.22 * k, 0, -1).applyMatrix4(euler(0, (f.yaw + p.yaw + p.tilt[1]) / 2, 0)), l = this.limb(hip, f.at, J['Hip' + S].distanceTo(J['Knee' + S]), J['Knee' + S].distanceTo(J['Ankle' + S]), knee), across = l.across.negate();
      this.put('Thigh' + S, turn(V().subVectors(l.mid, hip), across).multiply(BENT[S][2]), J['Hip' + S], hip); this.put('Shin' + S, turn(V().subVectors(l.end, l.mid), across).multiply(BENT[S][3]), J['Knee' + S], l.mid); this.put('Foot' + S, Rf, J['Ankle' + S], l.end);
      const h = p.hands[S], sh = J['Shoulder' + S].clone().applyMatrix4(this.at.Chest), l1 = J['Shoulder' + S].distanceTo(J['Elbow' + S]), l2 = J['Elbow' + S].distanceTo(J['Wrist' + S]), [swing, spread, bend] = h.free;
      const up = V(0, -1, 0).applyMatrix4(euler(swing, 0, spread * k, 'XYZ')), fo = V(0, -1, 0).applyMatrix4(euler(swing + bend, -0.35 * k * bend, spread * k * 0.45, 'XYZ')), loose = up.multiplyScalar(l1).add(fo.multiplyScalar(l2)).applyMatrix4(Rc).add(sh), g = h.g; let to = loose, Rp = null;
      if (g > 0.001) { const x = h.along?.clone().multiplyScalar(-k); for (let i = 0; i < 4; i++) { if (h.palm) Rp = h.palm; else { const y = away(this.fore[S], x); Rp = basis(x, y, cross(x, y)); } const w = h.hold.clone().sub(V(0, HOLD.y, HOLD.z).applyMatrix4(Rp)); to = loose.clone().lerp(w, g); const r = this.limb(sh, to, l1, l2, V(0.75 * k, -0.9, 0.35).applyMatrix4(Rc)); this.fore[S].lerp(V().subVectors(r.end, r.mid).normalize(), 0.7).normalize(); } }
      const r = this.limb(sh, to, l1, l2, V(0.75 * k, -0.9, 0.35 + 0.5 * (1 - g)).applyMatrix4(Rc)), dir = V().subVectors(r.end, r.mid); if (g <= 0.001) this.fore[S].copy(dir).normalize();
      this.put('Upper' + S, turn(V().subVectors(r.mid, sh), r.across).multiply(BENT[S][0]), J['Shoulder' + S], sh); const Rl = turn(dir, r.across).multiply(BENT[S][1]); this.put('Fore' + S, Rl, J['Elbow' + S], r.mid); let Rw = Rl;
      if (Rp) { const a = new THREE.Quaternion().setFromRotationMatrix(Rl), b = new THREE.Quaternion().setFromRotationMatrix(Rp.clone().multiply(PALM[S])); Rw = new THREE.Matrix4().makeRotationFromQuaternion(a.slerp(b, g)); } this.put('Hand' + S, Rw, J['Wrist' + S], r.end); const hand = this.at['Hand' + S], c = V(0, HOLD.y, HOLD.z).applyMatrix4(PALM[S].clone().transpose()).add(J['Wrist' + S]); this.grip[S].copy(c.applyMatrix4(hand));
      const [b1, b2, b3] = h.curl || [0.86, 0.95, 0.45], fold = (name, on, pivot, by) => this.at[name].copy(on).multiply(new THREE.Matrix4().makeTranslation(pivot)).multiply(new THREE.Matrix4().makeRotationAxis(AXIS[S], by)).multiply(new THREE.Matrix4().makeTranslation(pivot.clone().negate())); fold('Fing' + S, hand, KNUCKLE[S], b1 * g); fold('Tip' + S, this.at['Fing' + S], MIDDLE[S], b2 * g); fold('Thumb' + S, hand, ROOT[S], b3 * g);
    }
  }
}
