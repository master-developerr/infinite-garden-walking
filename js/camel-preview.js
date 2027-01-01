// Preview of the new anatomical camel (tools/camel_loft.py -> tools/camel_export.py -> models/camel-preview.*).
// One skinned mesh on 30 bones, sand-coloured skin, fur drawn as shells, and a pacing walk computed here from the bone list.
// Not part of the home page: open camel-preview.html. Query: ang (yaw deg), el (elevation deg), d (distance), tx/ty (target), t (time s), w/h (size),
//   fur=0 (skin only), clay=1 (grey clay), still=1 (no motion), wire=1.
import * as THREE from '../vendor/three/build/three.module.min.js';

const q = new URLSearchParams(location.search), num = (k, d) => (q.has(k) ? +q.get(k) : d);
const W = num('w', innerWidth), H = num('h', innerHeight), CLAY = q.has('clay'), FUR = num('fur', 1) !== 0, STILL = q.has('still');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(num('dpr', Math.min(devicePixelRatio, 2))); renderer.setSize(W, H);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const sky = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#9fb9cf'); gr.addColorStop(0.62, '#e9dcc7'); gr.addColorStop(1, '#eadcc3'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
scene.background = CLAY ? new THREE.Color(0x6b6b6b) : sky; scene.fog = CLAY ? null : new THREE.Fog(0xe6d8c0, 14, 46);
scene.add(new THREE.HemisphereLight(0xdfe9ff, 0xb59a74, CLAY ? 1.3 : 1.15));
const sun = new THREE.DirectionalLight(0xfff0d8, CLAY ? 2.6 : 3.1); sun.position.set(-3.5, 5.2, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
const rim = new THREE.DirectionalLight(0xffe2bd, 0.9); rim.position.set(4, 2.5, -4); scene.add(rim);

// ---- ground: sand that slides under the walking camel
const groundMat = new THREE.MeshStandardMaterial({ color: CLAY ? 0x777777 : 0xd9c29b, roughness: 1 });
const uOff = { value: 0 };
groundMat.onBeforeCompile = (s) => {
  s.uniforms.uOff = uOff;
  s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position,1.0)).xyz;');
  s.fragmentShader = 'varying vec3 vW; uniform float uOff;\nfloat h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }\nfloat n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }\n' +
    s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 p = vec2(vW.x - uOff, vW.z); float ripple = n2(p*vec2(9.0,2.2)) * 0.5 + n2(p*vec2(38.0,9.0)) * 0.3 + n2(p*160.0) * 0.2; diffuseColor.rgb *= 0.84 + 0.22 * ripple;');
};
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 96).rotateX(-Math.PI / 2), groundMat); ground.receiveShadow = true; scene.add(ground);

// ---- the camel
const meta = await (await fetch(new URL('../models/camel-preview.json', import.meta.url))).json();
const buf = await (await fetch(new URL('../models/camel-preview.bin', import.meta.url))).arrayBuffer();
const n = meta.n, f = meta.f; let o = 0;
const pos = new Float32Array(buf, o, n * 3); o += n * 12;
const nor = new Int8Array(buf, o, n * 4); o += n * 4;
const colr = new Uint8Array(buf, o, n * 4); o += n * 4;
const sIdx = new Uint8Array(buf, o, n * 4); o += n * 4;
const sWgt = new Uint8Array(buf, o, n * 4); o += n * 4;
const tri = new Uint32Array(buf, o, f * 3);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
{ const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[3 * i] = nor[4 * i] / 127; a[3 * i + 1] = nor[4 * i + 1] / 127; a[3 * i + 2] = nor[4 * i + 2] / 127; } geo.setAttribute('normal', new THREE.BufferAttribute(a, 3)); }
{ const a = new Float32Array(n * 4), lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  for (let i = 0; i < n; i++) { a[4 * i] = lin(colr[4 * i]); a[4 * i + 1] = lin(colr[4 * i + 1]); a[4 * i + 2] = lin(colr[4 * i + 2]); a[4 * i + 3] = colr[4 * i + 3] / 255; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 4)); }
geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(sIdx), 4));
geo.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(Array.from(sWgt, (v) => v / 255)), 4));
geo.setIndex(new THREE.BufferAttribute(tri, 1));
geo.computeBoundingSphere(); geo.boundingSphere.radius = 4;

const bones = meta.bones.map((b) => { const x = new THREE.Bone(); x.name = b.name; return x; });
const byName = Object.fromEntries(bones.map((b) => [b.name, b]));
meta.bones.forEach((b, i) => { const p = b.parent ? meta.bones.find((m) => m.name === b.parent) : null; bones[i].position.set(b.pos[0] - (p ? p.pos[0] : 0), b.pos[1] - (p ? p.pos[1] : 0), b.pos[2] - (p ? p.pos[2] : 0)); if (b.parent) byName[b.parent].add(bones[i]); });
const skeleton = new THREE.Skeleton(bones); // inverses from the rest pose, taken when first updated
const group = new THREE.Group(); group.add(byName.root); scene.add(group); group.updateMatrixWorld(true);
skeleton.calculateInverses();

const skinMat = new THREE.MeshStandardMaterial({ vertexColors: !CLAY, color: CLAY ? 0xc9c9c9 : 0xffffff, roughness: CLAY ? 0.62 : 0.93, metalness: 0, wireframe: q.has('wire') });
const body = new THREE.SkinnedMesh(geo, skinMat); body.frustumCulled = false; body.castShadow = true; body.receiveShadow = true; body.add(byName.root); body.bind(skeleton, new THREE.Matrix4());
scene.add(body);

// ---- fur: shells pushed out along the normal, cut by a 3D strand pattern
const SHELLS = num('shells', 14), FURLEN = num('len', 0.045);
if (FUR && !CLAY) {
  for (let s = 1; s <= SHELLS; s++) {
    const h = s / SHELLS, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uShell = { value: h }; sh.uniforms.uLen = { value: FURLEN };
      sh.vertexShader = 'uniform float uShell; uniform float uLen; varying vec3 vP; varying float vShell; varying float vFL;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vP = position; vShell = uShell; vFL = color.a * 2.0;\n transformed += objectNormal * uLen * vFL * uShell; transformed.y -= 0.35 * uLen * vFL * uShell * uShell;');
      sh.fragmentShader = 'varying vec3 vP; varying float vShell; varying float vFL;\nfloat hh(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
        sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vFL < 0.04) discard;\n vec3 g = vP * 420.0; float fw = length(fwidth(g)); float far = smoothstep(0.30, 0.85, fw); vec3 c = floor(g); vec3 fr = fract(g) - 0.5 - (vec3(hh(c + 3.0), hh(c + 5.0), hh(c + 9.0)) - 0.5) * 0.45; float r = hh(c); float len = 0.35 + 0.65 * r; float rad = 0.5 * (1.0 - vShell / len); float cut = (vShell > len || dot(fr, fr) > rad * rad * 0.9) ? 1.0 : 0.0; if (cut * (1.0 - far) > 0.5) discard; if (far > 0.5 && vShell > 0.35 + 0.5 * hh(c)) discard;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= mix(0.50, 1.08, vShell) * (0.88 + 0.24 * hh(c + 7.0));');
    };
    const sm = new THREE.SkinnedMesh(geo, m); sm.frustumCulled = false; sm.bind(skeleton, new THREE.Matrix4()); sm.receiveShadow = true; scene.add(sm);
  }
}

// ---- the walk: a pace (both legs of one side move together). Stance is a steady backward sweep so the feet do not slide; swing is a smooth lift and reach.
const T = 2.0, A = 0.34, D = 0.62, LEG = 1.3, SPEED = (2 * A * LEG) / (D * T);
const QZ = new THREE.Quaternion(), QX = new THREE.Quaternion(), ez = new THREE.Vector3(0, 0, 1), ex = new THREE.Vector3(1, 0, 0);
const rz = (b, a, roll = 0) => { QZ.setFromAxisAngle(ez, a); QX.setFromAxisAngle(ex, roll); byName[b].quaternion.copy(QZ).multiply(QX); };
const pos0 = byName.root.position.clone();
const rest = () => { for (const b of bones) b.quaternion.identity(); byName.root.position.copy(pos0); };
const smooth = (x) => x * x * (3 - 2 * x);
const cyc = (u) => { u -= Math.floor(u); return u < D ? { a: 1 - (2 * u) / D, lift: 0 } : { a: -1 + 2 * smooth((u - D) / (1 - D)), lift: Math.sin((Math.PI * (u - D)) / (1 - D)) }; };
function walk(t) {
  rest();
  const th0 = (2 * Math.PI * t) / T;
  for (const [s, ph] of [['L', 0], ['R', 0.5]]) {
    const f = cyc(t / T + ph), h = cyc(t / T + ph - 0.06);
    const fu = A * f.a, fl = -0.10 * f.lift, fk = -0.75 * f.lift, ff = -0.6 * (fu + fl + fk) + 0.2 * f.lift;
    rz('fu' + s, fu); rz('fl' + s, fl); rz('fk' + s, fk); rz('ff' + s, ff);
    const hu = 0.95 * A * h.a, hl = -0.35 * h.lift, hk = 0.85 * h.lift, hf = -0.6 * (hu + hl + hk) + 0.15 * h.lift;
    rz('hu' + s, hu); rz('hl' + s, hl); rz('hk' + s, hk); rz('hf' + s, hf);
  }
  const bob = 0.012 * Math.cos(2 * th0 + 0.4);
  byName.root.position.y = pos0.y + bob;
  rz('root', 0.012 * Math.sin(2 * th0), 0.035 * Math.sin(th0));
  rz('spine', -0.006 * Math.sin(2 * th0), -0.02 * Math.sin(th0));
  rz('chest', 0.01 * Math.sin(2 * th0 + 0.6), 0.02 * Math.sin(th0));
  rz('neck1', -0.05 * Math.sin(2 * th0 + 0.9) , 0); rz('neck2', 0.07 * Math.sin(2 * th0 + 1.4), 0); rz('neck3', 0.06 * Math.sin(2 * th0 + 1.9), 0);
  rz('head', 0.05 * Math.sin(2 * th0 + 2.4)); rz('jaw', 0.02 + 0.015 * Math.sin(th0 * 0.5));
  rz('tail1', 0.05 * Math.sin(th0 + 1.0), 0.20 * Math.sin(th0 * 0.5)); rz('tail2', 0.08 * Math.sin(th0 + 1.6), 0.14 * Math.sin(th0 * 0.5 - 0.6)); rz('tail3', 0.1 * Math.sin(th0 + 2.2), 0.14 * Math.sin(th0 * 0.5 - 1.2));
  rz('earL', 0.04 * Math.sin(th0 * 0.5)); rz('earR', 0.04 * Math.sin(th0 * 0.5 + 1));
}

// ---- camera: drag to orbit, wheel to zoom
const cam = new THREE.PerspectiveCamera(num('fov', 28), W / H, 0.1, 80);
let ang = num('ang', 32) * Math.PI / 180, el = num('el', 9) * Math.PI / 180, dist = num('d', 8.5); const tgt = new THREE.Vector3(num('tx', 0.3), num('ty', 1.05), num('tz', 0));
const place = () => { cam.position.set(tgt.x + dist * Math.cos(el) * Math.sin(ang), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(el) * Math.cos(ang)); cam.lookAt(tgt); };
let drag = null; const cv = renderer.domElement;
cv.addEventListener('pointerdown', (e) => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointerup', () => { drag = null; });
cv.addEventListener('pointermove', (e) => { if (!drag) return; ang -= (e.clientX - drag[0]) * 0.006; el = Math.max(-0.1, Math.min(1.3, el + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; });
cv.addEventListener('wheel', (e) => { dist = Math.max(1.5, Math.min(20, dist * (1 + Math.sign(e.deltaY) * 0.08))); e.preventDefault(); }, { passive: false });
addEventListener('resize', () => { if (q.has('w')) return; renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

const clock = new THREE.Clock(); let time = num('t', 0);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!STILL) { time += dt; if (!drag && !q.has('ang')) ang += dt * 0.08; }
  walk(time); uOff.value = -SPEED * time; place();
  renderer.render(scene, cam);
  if (!STILL) requestAnimationFrame(frame);
}
frame(); document.title = 'ready';
