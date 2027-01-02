// "From idea to launch": a planet of sand, so large that only its back is seen. Six things stand on it, one for each step, and the astronaut walks from one to the next.
// The whole planet turns under the boots. It follows the scrollbar directly; the legs go as fast as it turns. All sizes in metres.
import * as THREE from 'three';
import { Prints, READ } from './prints.js';
import { Suit, two } from './suit.js';
import { ahead, bake, idle } from './bake.js';
import { Stride } from './stride.js';
import { Wind } from './wind.js';

const R = 48, K = R / 8, STEP = 0.465 / K, PHI = 65 * Math.PI / 180;       // STEP: the angle from one thing to the next; PHI: the astronaut walks to the right and a little towards us
const UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(-Math.cos(PHI), 0, Math.sin(PHI));       // turning about AXIS brings what lies ahead up to the boots
// the astronaut is the jointed body of the opening (js/suit.js), walked by js/stride.js
const INK = '#14213a', PAPER = '#ffffff', HUE = '#dc2f6c', STEEL = '#f5a3bf';
export const COLOURS = ['#dc2f6c', '#b8329b', '#8b3d9f', '#5b3bd0', '#1f38d3', '#2f7be6'], LIGHT = ['#f5a3bf', '#e6a0da', '#c9a0dc', '#aa9af0', '#8d9cf5', '#9fc8f7'];       // one hue for each step, from pink to blue: pink, magenta, violet, indigo, blue, sky. LIGHT: the same, paler
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// the path itself climbs and sinks: every step ends at another height (metres above the plain)
const NODES = [0, 0.62, -0.30, 0.84, 0.05, 1.02], hill = (u) => { const x = clamp(u, 0, 5), i = Math.min(4, Math.floor(x)), t = x - i, k = t * t * (3 - 2 * t); return NODES[i] + (NODES[i + 1] - NODES[i]) * k; }, SIDE = new THREE.Vector3().crossVectors(AXIS, UP), heightAt = (v) => hill(-Math.atan2(v.dot(SIDE), v.dot(UP)) / STEP);
// the lie of the land: flat where the astronaut walks, dunes to both sides
const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }, noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t; return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };
const land = (n) => {       // dunes: a flat way for the path, three long crests that climb behind it (each with a gentle face towards us and a steep far side), and only low swells in front, so that nothing hides him
  const side = n.dot(AXIS) * R, far = Math.max(0, -side), near = Math.max(0, side), mx = n.x * R, my = n.y * R, mz = n.z * R, along = mx * Math.sin(PHI) + mz * Math.cos(PHI);
  const crest = (c, H, w, bend, ph) => { const at = c + bend * Math.sin(along * 0.23 + ph) + 0.5 * bend * Math.sin(along * 0.61 + ph * 2.3), x = far - at, size = H * (0.62 + 0.38 * Math.sin(along * 0.17 + ph * 1.7)); return x < 0 ? size * soft(-w, 0, x) ** 1.35 : size * Math.exp(-(((x / (w * 0.30)) ** 2))); };
  const hump = soft(0.9, 3.0, far) * (crest(4.6, 1.55, 3.6, 0.9, 0.4) + crest(10.5, 3.1, 5.6, 1.6, 2.1) + crest(18, 4.8, 7.5, 2.4, 4.0)) * 0.78 + soft(0.9, 3.0, far) * noise(mx * 0.45, my * 0.45, mz * 0.45) * 0.16, low = soft(1.1, 5.5, near) * (0.22 + noise(mx * 0.2 + 4, my * 0.2, mz * 0.2) * 0.4), skin = noise(mx * 1.7, my * 1.7, mz * 1.7) * 0.05 * soft(0.5, 2, far + near);
  return hump + low + skin;
};

export async function planet(canvas, { calm = false, still = async () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); renderer.setClearColor(0xffffff, 0); renderer.toneMapping = THREE.NoToneMapping; renderer.debug.checkShaderErrors = /[?&]dev\b/.test(location.search); const prints = new Prints(renderer), small = /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader/i.test((() => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; })());       // small: a weak graphics chip
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), ball = new THREE.Group(), sun = new THREE.Vector3(0.80, 0.44, 0.58).normalize(); camera.matrixAutoUpdate = false; scene.add(ball); ball.position.y = -R;
  const lamp = new THREE.DirectionalLight(0xfff4e4, 2.6); lamp.position.copy(sun).multiplyScalar(10); scene.add(lamp, new THREE.HemisphereLight(0xffffff, 0xe2c7a2, 2.0));
  const grain = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); grain.needsUpdate = true; const suit = new Suit(grain, false), worn = suit.light; suit.stand(); scene.add(suit.group); worn.uSun.value.copy(sun); worn.uSunny.value.copy(sun); worn.uSky.value = 0.12; worn.tNear.value = new THREE.WebGLCubeRenderTarget(4).texture;       // the same body that opens the page: 41 bones, folds in the cloth, a mirror for a visor

  // ---------------------------------------------------------------- the sand: broad light from the land itself, ripples and grains worked out for every dot, and the prints of the boots behind
  const dice = (() => { const n = 256, a = new Uint8Array(n * n); let k = 7; for (let i = 0; i < a.length; i++) { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; a[i] = k >>> 24; } const t = new THREE.DataTexture(a, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
  const uniforms = { uLight: { value: sun.clone() }, uAxis: { value: AXIS }, uAngle: { value: 0 }, uTime: { value: 0 }, tShade: { value: null }, tDice: { value: dice }, uShade: { value: new THREE.Vector3(-1.4, -1.0, 6.4) }, uFade: { value: new THREE.Vector2(0, 1) }, tPrint: { value: prints.ok ? prints.texture : null }, uBoot: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, uPrints: { value: prints.ok ? 1 : 0 } }, ground = new THREE.BufferGeometry(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), bump = (v, to) => to.copy(v).multiplyScalar(R + land(v) + heightAt(v)), pause = () => new Promise((r) => setTimeout(r, 0));
  // only the belt that ever comes into view: ALONG x ACROSS points, from behind the first thing to beyond the last
  const ALONG = 520, ACROSS = 170, FROM = 1.65 / K, SPAN = FROM * 2 + STEP * 5, WIDE = 2.2 / K, at = new Float32Array((ALONG + 1) * (ACROSS + 1) * 3), nor = at.slice(), face = [], p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), e = 0.012 / K; let rested = performance.now();
  for (let i = 0, k = 0; i <= ALONG; i++) {
    const a = FROM - SPAN * i / ALONG, flat = UP.clone().applyAxisAngle(AXIS, a);
    for (let j = 0; j <= ACROSS; j++, k += 3) {
      const c = (j / ACROSS * 2 - 1) * WIDE; n.copy(flat).multiplyScalar(Math.cos(c)).addScaledVector(AXIS, Math.sin(c)); t.crossVectors(AXIS, flat); b.crossVectors(n, t); bump(n, p0); bump(t.multiplyScalar(e).add(n).normalize(), p1).sub(p0); bump(b.multiplyScalar(e).add(n).normalize(), p2).sub(p0); p1.cross(p2).normalize(); if (p1.dot(n) < 0) p1.negate();
      p0.toArray(at, k); p1.toArray(nor, k); if (i < ALONG && j < ACROSS) { const o = i * (ACROSS + 1) + j, q = o + ACROSS + 1; face.push(o, q, o + 1, o + 1, q, q + 1); }
    }
    if (performance.now() - rested > 7) { await pause(); rested = performance.now(); }
  }
  ground.setAttribute('position', new THREE.BufferAttribute(at, 3)); ground.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); ground.setIndex(face); const WHERE = 'invariant gl_Position; uniform vec3 uAxis; varying vec3 vG, vW, vA; varying vec3 vQ; void main() { vec3 east = normalize(cross(vec3(0., 1., 0.), uAxis)); vQ = vec3(atan(dot(position, east), position.y) * ' + R.toFixed(1) + ', dot(position, uAxis), length(position) - ' + R.toFixed(1) + '); vA = cross(uAxis, normalize(position)); vG = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const near_ = new THREE.Mesh(ground, new THREE.ShaderMaterial({ side: THREE.DoubleSide, colorWrite: false, uniforms: { uAxis: uniforms.uAxis }, vertexShader: WHERE, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }' })); near_.renderOrder = -2; near_.frustumCulled = false; ball.add(near_);       // the depth of the dunes first: then every dot of the screen is painted once only, by the dune in front
  const paint_ = new THREE.Mesh(ground, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: WHERE, fragmentShader: `precision highp float; varying vec3 vG, vW, vA, vQ; uniform vec3 uLight, uAxis; uniform float uAngle; uniform vec2 uFade; uniform float uTime; uniform sampler2D tShade, tDice; uniform vec3 uShade; uniform vec4 uBoot[2];
    float boots(vec2 xz) { float k = 0.; for (int i = 0; i < 2; i++) { vec4 b = uBoot[i]; float lift = smoothstep(.02, .30, b.z); vec2 d = xz - b.xy + vec2(.82, .57) * b.z * 1.3, f = vec2(-sin(b.w), -cos(b.w)); vec2 q = vec2(dot(d, f) - .01, dot(d, vec2(-f.y, f.x))) / vec2(.19, .085); float r = length(q), e = mix(.16, .95, lift); k += mix(.50, .12, lift) * (1. - smoothstep(1. - e, 1. + e, r)) + mix(.16, .02, lift) * exp(-r * r * .35) * (1. - lift) + .10 * (1. - lift) * exp(-r * r * .12); } return min(k, .72); }       // under each boot its own shadow, sharp and dark at the sand and softer and lighter as the boot rises, thrown away from the sun; and a little occlusion round a boot that stands
    float shade(vec2 xz) { vec2 q = (xz - uShade.xy) / uShade.z + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.; vec2 m = textureLod(tShade, q, 0.).rg; if (m.r + textureLod(tShade, q + vec2(.035, 0.), 0.).r + textureLod(tShade, q - vec2(.035, 0.), 0.).r + textureLod(tShade, q + vec2(0., .035), 0.).r + textureLod(tShade, q - vec2(0., .035), 0.).r < .001) return 0.; float r = mix(.006, .050, m.g), sum = 0.; for (int i = 0; i < ${small ? 7 : 12}; i++) { float a = float(i) * 2.39996, d = sqrt((float(i) + .5) / ${small ? 7 : 12}.); vec2 o = vec2(cos(a), sin(a)) * d * r; sum += textureLod(tShade, q + o, 0.).r; } return mix(m.r, sum / ${small ? 7 : 12}., smoothstep(.0, .3, m.g)); }
    float h2(vec2 p) { return textureLod(tDice, (floor(p) + .5) / 256., 0.).r; } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(tDice, (i + f + .5) / 256., 0.).r; }       /* chance from a small picture of 256 x 256 dice: one look instead of four sines */
    ${READ}
    void main() { float way = vQ.x, side = vQ.y;       // side, way: metres across the path and along it
      vec2 q = vec2(way, side); float bend = n2(q * .8) * 5. + n2(q * 2.3) * 1.3, d = length(vW - cameraPosition), px = max(fwidth(way), fwidth(side)), wave = q.x * 9. + q.y * 3.4 + bend * 2.6, saw = fract(wave / 6.2832), ridge = (saw < .72 ? saw / .72 : (1. - saw) / .28) - .5, wave2 = q.x * 41. + q.y * 12. + n2(q * 3.1) * 9., rip = (ridge * smoothstep(.40, .08, px) * (.35 + .65 * n2(q * .45 + 9.)) * .17 + sin(wave2) * smoothstep(.07, .012, px) * .10 * n2(q * 1.3 + 3.)), grain = (n2(q * 95.) - .5) * smoothstep(.02, .004, px), glint = step(.985, h2(floor(q * 260.))) * smoothstep(.012, .003, px) * (.6 + .4 * h2(floor(q * 260.) + 7.));
      vec3 along = normalize(vA), N = normalize(vG - along * rip + uAxis * rip * .35);
      float walked = way - uAngle * ${R.toFixed(1)}, hollow = 0.; vec3 pr = vec3(0.); if (abs(side) < .8 && walked > -4.7) { pr = prints(vec2(way, side), hollow) * smoothstep(-4.7, -3.7, walked); hollow *= smoothstep(-4.7, -3.7, walked); } float foot = hollow * .22; N = normalize(N + (along * pr.x + uAxis * -pr.y) * 3.2);       // the prints are a simulated height field (js/prints.js): the light sees its slopes, and the hollows are a little darker
      
      float lit = dot(N, uLight), l = smoothstep(-.10, .78, lit); vec3 c = mix(vec3(.700, .570, .450), vec3(.952, .858, .725), l); c *= 1. + grain * .12; c *= .86 + .14 * smoothstep(0., 2.6, vQ.z); c = mix(c, vec3(.78, .46, .30) * (.55 + .45 * l), .20 * (1. - l)); c += glint * .12 * l; c *= 1. - foot * .34; c = mix(c, c * vec3(.88, .84, .82), foot * .5);
      vec3 p = vW; float sh = shade(p.xz); c *= 1. - .40 * sh; if (abs(p.x) < 1.6 && abs(p.z) < 1.6) { c *= 1. - boots(p.xz); vec2 h = (p.xz - vec2(.02, -.01)) * vec2(3.6, 6.5); c *= 1. - .34 * exp(-dot(h, h)); }
      float rr = length(p.xz), far = smoothstep(3., 12., rr) * .62; c = mix(c, vec3(.985, .955, .905), far); gl_FragColor = vec4(c, smoothstep(uFade.x, uFade.y, gl_FragCoord.y) * (1. - smoothstep(10.5, 14.5, rr))); }` })); paint_.renderOrder = -1; paint_.frustumCulled = false; ball.add(paint_);

  // ---------------------------------------------------------------- the six things, each in the hue of its step, with ink and white
  const paint = (color, roughness = 0.5) => { const m = new THREE.MeshStandardMaterial({ color, roughness }); m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <project_vertex>', `#include <project_vertex>\nvDeep = length((modelMatrix * vec4(transformed, 1.)).xyz + vec3(0., ${R.toFixed(1)}, 0.));`); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDeep;').replace('#include <clipping_planes_fragment>', `if (vDeep < ${(R - 0.25).toFixed(2)}) discard;`); }; return m; },       // what has sunk into the sand must not shine through where the sand fades out at the foot
    ink = paint(INK), paper = paint(PAPER, 0.6), hue = paint(HUE), steel = paint(STEEL, 0.35);
  const box = (w, h, d, r = 0.05) => { const x = w / 2, y = h / 2, s = new THREE.Shape(); r = Math.min(r, x * 0.98, y * 0.98); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return solid(s, d); };
  const solid = (s, d) => { const b = Math.min(0.02, d * 0.3); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -d / 2 + b); };
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, round = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 48), facing = (o) => { o.rotation.x = Math.PI / 2; return o; };
  const MAKE = [
    (g, hue, steel) => { put(g, box(0.86, 1.12, 0.09, 0.07), paper, 0, 0.62); put(g, box(0.50, 0.13, 0.03, 0.05), hue, -0.09, 0.97, 0.05); for (let i = 0; i < 4; i++) put(g, box([0.64, 0.64, 0.64, 0.38][i], 0.055, 0.03, 0.027), ink, [0, 0, 0, -0.13][i], 0.74 - i * 0.14, 0.05); },       // the brief: a sheet
    (g, hue, steel) => { const s = new THREE.Shape(), w = 0.55, h = 0.36, r = 0.24; s.moveTo(-w + r, -h); s.lineTo(-0.24, -h); s.lineTo(-0.34, -h - 0.25); s.lineTo(0.02, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); put(g, solid(s, 0.2), hue, 0, 0.82); for (const x of [-0.24, 0, 0.24]) put(g, new THREE.SphereGeometry(0.066, 24, 16), paper, x, 0.82, 0.10); },       // the call: a speech bubble
    (g, hue, steel) => { [[0.56, hue], [0.41, paper], [0.27, hue], [0.12, paper]].forEach(([r, m], i) => facing(put(g, round(r, 0.12), m, 0, 0.68, i * 0.022))); for (const x of [-0.26, 0.26]) { const leg = put(g, round(0.03, 0.62), ink, x, 0.18, -0.12); leg.rotation.z = x * 0.7; } const a = put(g, round(0.022, 0.62), ink, 0.13, 0.80, 0.33); a.rotation.set(1.18, 0, -0.42); },       // the plan: a target, met
    (g, hue, steel) => { put(g, box(0.98, 0.62, 0.40, 0.10), paper, 0, 0.42); put(g, box(0.40, 0.18, 0.30, 0.06), ink, -0.10, 0.78); facing(put(g, round(0.25, 0.20), ink, 0.02, 0.42, 0.25)); facing(put(g, round(0.19, 0.10), steel, 0.02, 0.42, 0.33)); facing(put(g, round(0.145, 0.04), ink, 0.02, 0.42, 0.38)); put(g, new THREE.SphereGeometry(0.055, 24, 16), hue, 0.36, 0.60, 0.19); put(g, box(0.16, 0.08, 0.12, 0.03), hue, 0.32, 0.76); },       // the shoot: a camera
    (g, hue, steel) => { const p = [[0, 0.02], [0.17, 0.02], [0.23, 0.16], [0.27, 0.42], [0.25, 0.70], [0.17, 0.93]].map(([x, y]) => new THREE.Vector2(x, y)), nose = [[0.17, 0.93], [0.11, 1.05], [0.045, 1.14], [0, 1.17]].map(([x, y]) => new THREE.Vector2(x, y)); put(g, new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(30), 48), paper, 0, 0.14); put(g, new THREE.LatheGeometry(new THREE.SplineCurve(nose).getPoints(16), 48), hue, 0, 0.14); facing(put(g, round(0.115, 0.06), ink, 0, 0.74, 0.235)); facing(put(g, round(0.08, 0.05), steel, 0, 0.74, 0.255)); const f = new THREE.Shape(); f.moveTo(0, 0.42); f.quadraticCurveTo(0.26, 0.26, 0.27, -0.06); f.quadraticCurveTo(0.12, 0.05, 0, 0.05); for (let i = 0; i < 3; i++) { const a = -Math.PI / 6 + i * Math.PI * 2 / 3, o = new THREE.Group(); put(o, solid(f, 0.07), hue, 0.20, 0.16); o.rotation.y = a; g.add(o); } g.rotation.z = -0.1; },       // the launch: a rocket
    (g, hue, steel) => { [[0.34, steel], [0.62, ink], [1.02, hue]].forEach(([h, m], i) => put(g, box(0.27, h, 0.27, 0.05), m, -0.34 + i * 0.34, h / 2 + 0.02)); },       // the reading: three bars that climb
  ];
  // each stands beside the path, a little ahead of where the astronaut stops, turned to us and with its foot in the sand
  const things = MAKE.map((fill, k) => { const o = new THREE.Group(), g = new THREE.Group(), turned = new THREE.Quaternion().setFromAxisAngle(AXIS, -k * STEP - 0.165 / K), way = UP.clone().applyAxisAngle(AXIS, -k * STEP - 0.165 / K).multiplyScalar(Math.cos(0.055 / K)).addScaledVector(AXIS, -Math.sin(0.055 / K)); fill(g, paint(COLOURS[k]), paint(LIGHT[k], 0.35)); g.rotation.y = 0.12; o.quaternion.copy(turned); o.position.copy(way).multiplyScalar(R - 0.02 + hill(k)); o.add(g); ball.add(o); return o; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main() { float a = 1. - smoothstep(.1, 1., length(v)); gl_FragColor = vec4(.30, .20, .10, a * a * .42); }' })); things.forEach((o) => { const b = blob.clone(); b.position.set(-0.25, 0.035, -0.10); o.add(b); });

  // ---------------------------------------------------------------- the astronaut is placed in pose() below, foot by foot
  // ---------------------------------------------------------------- the astronaut is placed in pose() below, foot by foot
  // ---------------------------------------------------------------- one wind (js/wind.js) for all of it; x is metres along the path from where he stands, l metres across it (towards us), and the whole ground slides under him as he walks
  const EAST = new THREE.Vector3().crossVectors(UP, AXIS).normalize(), Y0 = Math.PI + PHI, stride = new Stride(), wind = new Wind();       // Y0: the way the body faces when it looks along the path (towards EAST)
  const SQ = STEP * R, gy = (x, l = 0) => hill((stride.s + x) / SQ) - x * x / (2 * R) + 0.30 * soft(1.1, 5.5, l), ground3 = (a, l, y = 0) => new THREE.Vector3(EAST.x * (a - stride.s) + AXIS.x * l, gy(a - stride.s, 0) + y, EAST.z * (a - stride.s) + AXIS.z * l);       // where a point of the path (a metres along it, l across it) lies in the scene
  const coarse = matchMedia('(pointer: coarse)').matches, Q = coarse ? 0.55 : 1;       // the phone gets about half the grains; the body is never reduced
  const sand = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 100 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute float age, size, tone, stretch, gain; uniform float uPx; varying float vA, vT, vS, vK, vG; void main() { vG = gain; vA = (1. - smoothstep(.1, 1.15, age)) * smoothstep(0., .06, age); vT = tone; vS = stretch; vK = smoothstep(.06, .30, size); vec4 v = modelViewMatrix * vec4(position, 1.); gl_PointSize = max(1.4, size * (1. + age * 1.6) * uPx * 34. / max(-v.z, 1.)); gl_Position = projectionMatrix * v; vec4 near_ = projectionMatrix * (v + vec4(0., 0., .22, 0.)); gl_Position.z = near_.z / near_.w * gl_Position.w; }',       // the depth of a grain is taken a hand's breadth nearer, so that the sand never swallows it, but what blows past behind him stays behind him; age: 0 to 1.15, fades in and out; stretch: a long thin grain lies along the wind
    fragmentShader: 'varying float vA, vT, vS, vK, vG; void main() { vec2 c = (gl_PointCoord - .5) * 2.; float d = length(vec2(c.x, c.y * vS)); float a = (1. - smoothstep(mix(.5, .0, vK), 1., d)) * vA * vG * .9; gl_FragColor = vec4(mix(vec3(.40, .27, .16), vec3(.99, .93, .80), vT) * a, a); }' });       // dusty brown to pale sand: never white, never black
  const sandFar = (() => { const m = sand.clone(); m.depthTest = true; m.uniforms = sand.uniforms; return m; })(), cloud = (n, mat = sand, order = 3) => { const g = new THREE.BufferGeometry(), o = { pos: new Float32Array(n * 3), age: new Float32Array(n).fill(9), size: new Float32Array(n).fill(0.01), tone: new Float32Array(n).fill(0.5), stretch: new Float32Array(n).fill(1), gain: new Float32Array(n).fill(0.6) }; g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3)); g.setAttribute('age', new THREE.BufferAttribute(o.age, 1)); g.setAttribute('size', new THREE.BufferAttribute(o.size, 1)); g.setAttribute('tone', new THREE.BufferAttribute(o.tone, 1)); g.setAttribute('stretch', new THREE.BufferAttribute(o.stretch, 1)); g.setAttribute('gain', new THREE.BufferAttribute(o.gain, 1)); const p = new THREE.Points(g, mat); p.frustumCulled = false; p.renderOrder = order; scene.add(p); o.g = g; o.points = p; return o; };
  const rnd = (a, b) => a + Math.random() * (b - a), pushed = (o) => { for (const k in o.g.attributes) o.g.attributes[k].needsUpdate = true; };

  // the dust a boot throws up: a few grains that lift, drift with the wind and settle, and now and then a soft wisp (grains live 0.2 to 0.8 s, wisps 0.5 to 1.3 s)
  const DUST = Math.round(140 * Q), D = cloud(DUST, sand, 4), dv = new Float32Array(DUST * 3), dl = new Float32Array(DUST).fill(1); let dn = 0;
  const puff = (e) => {       // a boot lands or pushes off: the print it leaves in the sand, and the grains it lifts (more for a hard step, few for the last soft one)
    const at_ = ground3(e.a, e.l, 0.012), push = e.kind === 'push', sp_ = clamp(e.speed), back = EAST.clone().multiplyScalar(-stride.dir), n_ = push ? 2 + Math.round(sp_ * 3 + Math.random()) : clamp(Math.round(3 + sp_ * 9 + Math.random() * 2), 3, 14), wisps = push ? 0 : (sp_ > 0.5 ? 1 + Math.floor(Math.random() * 3) : (sp_ > 0.2 ? 1 : 0));
    for (let i = 0; i < n_ + wisps; i++) {
      const k = dn++ % DUST, wisp = i >= n_, a = Math.random() * 6.283, sp = wisp ? 0.02 + Math.random() * 0.05 : 0.04 + Math.random() * 0.14 * (0.5 + sp_), kick = push ? (0.25 + sp_ * 0.5) * (0.5 + Math.random()) : 0.03;
      at_.toArray(D.pos, k * 3); D.pos[k * 3] += (Math.random() - 0.5) * 0.16; D.pos[k * 3 + 1] += Math.random() * 0.02; D.pos[k * 3 + 2] += (Math.random() - 0.5) * 0.1;
      dv[k * 3] = Math.cos(a) * sp + 0.05 + back.x * kick; dv[k * 3 + 1] = wisp ? 0.04 + Math.random() * 0.05 : (push ? 0.05 : 0.04) + Math.random() * (push ? 0.10 : 0.10) * (0.4 + sp_); dv[k * 3 + 2] = Math.sin(a) * sp * 0.6 + back.z * kick;
      D.age[k] = 0; dl[k] = (wisp ? rnd(0.5, 1.3) : rnd(0.2, 0.8)) / 1.2; D.size[k] = wisp ? rnd(0.14, 0.26) : 0.010 + Math.random() * 0.016; D.tone[k] = wisp ? rnd(0.6, 0.9) : (Math.random() < 0.5 ? rnd(0.05, 0.25) : rnd(0.8, 1)); D.stretch[k] = wisp ? 1 : rnd(1, 1.7); D.gain[k] = wisp ? 0.30 : 0.8;
    }
    if (!push) { prints.stamp(e.a, e.l, clamp(0.75 + e.speed * 0.5, 0.6, 1.3)); prints.wake(4); }
  };
  function sift(dt, ds) {
    const moved = Math.abs(ds) > 0.5;
    for (let k = 0; k < DUST; k++) {
      if (D.age[k] >= 9) continue; D.age[k] += dt / dl[k]; if (D.age[k] > 1.2 || moved) { D.age[k] = 9; continue; }
      const i = k * 3, x = D.pos[i] * EAST.x + D.pos[i + 2] * EAST.z, l = D.pos[i] * AXIS.x + D.pos[i + 2] * AXIS.z, air = wind.sample(x, l), drag = 1 - Math.exp(-dt * 1.8);       // grains ride the wind the more they are lifted; they lose their own speed to drag
      D.pos[i] += dv[i] * dt - EAST.x * ds; D.pos[i + 1] += dv[i + 1] * dt; D.pos[i + 2] += dv[i + 2] * dt - EAST.z * ds;
      dv[i] += (wind.vx * EAST.x + wind.vz * AXIS.x - dv[i]) * drag * 0.7; dv[i + 2] += (wind.vx * EAST.z + wind.vz * AXIS.z - dv[i + 2]) * drag * 0.7; dv[i + 1] -= dt * 0.40; if (dv[i + 1] < -0.10) dv[i + 1] = -0.10;
      const floor_ = gy(x, l) + 0.004; if (D.pos[i + 1] < floor_) { D.pos[i + 1] = floor_; dv[i + 1] = 0; dv[i] *= 0.6; dv[i + 2] *= 0.6; } void air;       // it settles back onto the sand
    }
    pushed(D);
  }

  // the loose sand of the desert, in four layers
  //  A  grains that creep and skip along the ground, following its contour; a grain moves only when the air is fast enough for its weight, so they go in clusters, and a gust sets them all going
  //  D  thin soft streaks that a gust lifts from the surface and carries across
  //  E  very faint, large, slow haze far behind the path, for depth
  //  F  a few streaks that cross close in front of the boots
  const NA = Math.round(64 * Q), ND = Math.round(24 * Q), NE = Math.round(22 * Q), NF = Math.max(4, Math.round(8 * Q)), N = NA + ND + NE + NF, oD = NA, oE = NA + ND, oF = NA + ND + NE, X0 = -7, X1 = 5.5, XW = X1 - X0;
  const air = cloud(N), hz = cloud(N, sandFar, 2), ax = new Float32Array(N), al = new Float32Array(N), ay = new Float32Array(N), avx = new Float32Array(N), avl = new Float32Array(N), avy = new Float32Array(N), thr = new Float32Array(N), ph = new Float32Array(N); let low = 0;
  const sow = (i, anywhere) => {
    ax[i] = anywhere ? rnd(X0, X1) : (i < oE ? X0 : 0) + rnd(0, 1.2); ph[i] = Math.random() * 6.28; avx[i] = avl[i] = avy[i] = 0; air.tone[i] = rnd(0.15, 0.95);
    if (i < oD) { al[i] = rnd(-2.2, 2.6); ay[i] = gy(ax[i], al[i]) + 0.003; air.size[i] = Math.random() < 0.2 ? rnd(0.034, 0.05) : rnd(0.02, 0.032); air.stretch[i] = rnd(2, 3.6); air.age[i] = rnd(0.35, 0.55); air.gain[i] = 1.0; air.tone[i] = Math.random() < 0.5 ? rnd(0.05, 0.25) : rnd(0.8, 1); thr[i] = rnd(0.42, 0.80); }
    else if (i < oE) { air.age[i] = 9; }       // wisps are made when a gust comes
    else if (i < oF) { ax[i] = anywhere ? rnd(X0 - 4, X1 + 3) : X0 - 4 + rnd(0, 1); al[i] = rnd(-9, -3.6); ay[i] = rnd(0.15, 0.7); hz.size[i] = rnd(0.22, 0.5); hz.stretch[i] = rnd(1.5, 2.4); hz.tone[i] = rnd(0.6, 0.9); hz.age[i] = rnd(0.80, 0.92); hz.gain[i] = 0.45; air.age[i] = 9; }
    else { al[i] = rnd(1.8, 3.0); ay[i] = gy(ax[i], al[i]) + rnd(0.01, 0.05); air.size[i] = rnd(0.08, 0.15); air.stretch[i] = rnd(4, 7); air.age[i] = rnd(0.40, 0.5); air.gain[i] = 0.5; air.tone[i] = rnd(0.7, 1); }
  };
  for (let i = 0; i < N; i++) sow(i, true);
  if (calm) { air.points.visible = false; hz.points.visible = false; D.points.visible = false; }       // with reduced motion nothing drifts
  function blow(dt, ds) {
    wind.update(dt); const t = wind.t;
    for (let i = 0; i < N; i++) {
      if (low && (i & 1)) { air.age[i] = 9; hz.age[i] = 9; continue; }       // a slow device drops every second grain
      if (i >= oD && i < oE) {       // D: a streak is born where a gust is strong, goes on with it and is gone when the gust has passed
        if (air.age[i] >= 9) { const x = rnd(X0, X1 - 1); if (wind.gust(x) > 0.25 && Math.random() < dt * 9) { ax[i] = x; al[i] = rnd(-2.0, 2.6); ay[i] = 0; air.size[i] = rnd(0.45, 0.9); air.stretch[i] = rnd(18, 34); air.tone[i] = rnd(0.7, 1); air.gain[i] = 0.45; ph[i] = Math.random() * 6.28; air.age[i] = 1.1; } if (air.age[i] >= 9) continue; }
        const g = wind.sample(ax[i], al[i]); ax[i] += wind.vx * 1.15 * dt - ds; al[i] += wind.vz * dt; if (g < 0.03 || ax[i] > X1 + 1 || ax[i] < X0 - 1) { air.age[i] = 9; continue; }
        air.age[i] = 1.15 - 0.55 * clamp(g * 1.8); ay[i] = gy(ax[i], al[i]) + 0.012 + 0.03 * g + 0.012 * Math.sin(t * 2 + ph[i]);
      } else if (i >= oE && i < oF) {       // E: the haze hardly moves
        wind.sample(ax[i], al[i]); ax[i] += wind.vx * 0.22 * dt - ds * 0.35; al[i] += wind.vz * 0.10 * dt; while (ax[i] > X1 + 3) ax[i] -= XW + 7; while (ax[i] < X0 - 4) ax[i] += XW + 7;
      } else {       // A and F
        const fore = i >= oF; wind.sample(ax[i], al[i]); const sp = Math.hypot(wind.vx, wind.vz), gate = fore ? 1 : soft(thr[i] - 0.09, thr[i] + 0.09, sp), k = fore ? 1.5 : 0.45 + 0.55 * thr[i];
        avx[i] += (wind.vx * gate * k - avx[i]) * Math.min(1, dt * 2.4); avl[i] += (wind.vz * gate * k - avl[i]) * Math.min(1, dt * 2.4); ax[i] += avx[i] * dt - ds; al[i] += avl[i] * dt;
        const g0 = gy(ax[i], al[i]) + (fore ? 0.02 : 0.003);
        if (!fore && ay[i] <= g0 + 0.002 && gate > 0.5 && Math.random() < dt * (1.2 + 3 * wind.g)) avy[i] = rnd(0.3, 0.85) * (1 + 0.6 * wind.g);       // it skips
        avy[i] -= dt * 5.5; ay[i] += avy[i] * dt; if (ay[i] < g0) { ay[i] = g0; avy[i] = avy[i] < -0.25 && Math.random() < 0.4 ? -avy[i] * 0.35 : 0; }
        while (ax[i] > X1) { ax[i] -= XW; al[i] = fore ? rnd(1.8, 3.0) : rnd(-2.2, 2.6); air.tone[i] = Math.random() < 0.5 ? rnd(0.05, 0.25) : rnd(0.8, 1); thr[i] = rnd(0.42, 0.80); } while (ax[i] < X0) { ax[i] += XW; al[i] = fore ? rnd(1.8, 3.0) : rnd(-2.2, 2.6); air.tone[i] = Math.random() < 0.5 ? rnd(0.05, 0.25) : rnd(0.8, 1); thr[i] = rnd(0.42, 0.80); }
        if (fore) air.age[i] = 0.45 - 0.08 * wind.g;
      }
      const Tp = i >= oE && i < oF ? hz : air; Tp.pos[i * 3] = EAST.x * ax[i] + AXIS.x * al[i]; Tp.pos[i * 3 + 1] = ay[i] + (Tp === hz ? 0.10 * Math.sin(t * 0.21 + ph[i]) : 0); Tp.pos[i * 3 + 2] = EAST.z * ax[i] + AXIS.z * al[i];
    }
    pushed(air); pushed(hz);
  }

  // ---------------------------------------------------------------- one step at a time
  let prevS = null, angle = 0, goal = 0, now = 0, last = 0, on = false, step = 0; const grown = things.map(() => 0), hipsAt = new THREE.Vector3();
  function place(B) {       // the body of js/stride.js, in the frame of the path, into the scene: every boot at the height of the ground under it
    const s = B.hips.a, dir = stride.dir, at = (a, l, y = 0) => new THREE.Vector3(EAST.x * (a - s) + AXIS.x * l, hill(a / SQ) - (a - s) ** 2 / (2 * R) + y, EAST.z * (a - s) + AXIS.z * l), slope = (a) => Math.atan((hill((a + 0.2) / SQ) - hill((a - 0.2) / SQ)) / 0.4) * dir;       // slope: + when the way climbs in front of him
    const feet = {}; let mean = 0; for (const S of 'RL') { const f = B.feet[S], k = S === 'R' ? 1 : -1, flat = 1 - soft(0.13, 0.19, f.h), sunk = 0.011 * flat * (1 - Math.min(1, Math.abs(f.pitch) * 2.5)), body = f.turned !== undefined ? Y0 - (stride.turn.from + f.turned) : Y0 - B.psi; feet[S] = { at: at(f.a, f.l, f.h - sunk), yaw: body - 0.10 * k, rise: Math.max(0, f.h - 0.125), pitch: f.pitch + slope(f.a) * (0.25 + 0.75 * flat), toe: f.toe }; mean += hill(f.a / SQ) / 2; }
    uniforms.uBoot.value.forEach((v, i) => { const F = feet['RL'[i]]; v.set(F.at.x, F.at.z, F.rise, F.yaw); });
    const hips = at(s, B.hips.l); hips.y = mean + B.hips.y; hipsAt.copy(hips); const lean = slope(s);       // on a climb he leans into it, going down a little back
    const hand = (S) => ({ free: B.free[S], hold: hips.clone(), along: UP, g: 0, wrist: B.wrist[S], ease: B.ease[S] });
    suit.pose({ yaw: Y0 - B.psi, hips, tilt: [B.tilt[0] - 0.45 * lean, B.tilt[1], B.tilt[2]], chest: [B.chest[0] - 0.30 * lean, B.chest[1], B.chest[2]], head: B.head, feet, hands: { R: hand('R'), L: hand('L') } });
  }
  function pose(dt, still) {
    if (!still) stride.update(dt, goal); const B = stride.body(still ? 0 : dt); angle = stride.s / R; for (const e of stride.events) if (!calm) puff(e);
    const ds = stride.s - (prevS ?? stride.s); prevS = stride.s; stride.gust = wind.g; if (!calm) { sift(dt, ds); blow(dt, Math.abs(ds) > 1 ? 0 : ds); } ball.quaternion.setFromAxisAngle(AXIS, angle); uniforms.uAngle.value = angle; uniforms.uLight.value.copy(sun).applyAxisAngle(AXIS, -angle); uniforms.uTime.value = now; const way = stride.s; if (Math.abs(way - (prints.last ?? way)) > 0.9) prints.clear(); prints.last = way; prints.update(dt, way); uniforms.tPrint.value = prints.texture;
    ground_.y = hill(stride.s / SQ); ground_.s = (hill((stride.s + 0.2) / SQ) - hill((stride.s - 0.2) / SQ)) / 0.4; place(B); if (!still) suit.flow(dt); worn.uSlide.value = stride.s * 0.16;
    things.forEach((o, k) => { const want = k === step ? 1 : 0; grown[k] += (want - grown[k]) * (calm ? 1 : 1 - Math.exp(-dt * 7)); const sunk = soft(0.78, 1.25, angle / STEP - k); o.visible = sunk < 1; o.scale.setScalar(0.72 + 0.38 * grown[k]); o.children[0].position.y = (calm ? 0 : grown[k] * (0.035 + 0.035 * Math.sin(now * 1.6))) - sunk * 1.7; });       // the thing of this step is a little larger and floats; one that lies far behind has sunk into the sand
  }
  // ---------------------------------------------------------------- his shadow: the body itself, flattened along the sun onto the ground and kept as a picture (red: there is shadow; green: how high the thing that casts it is, so that it blurs further from the boots)
  const SHADE = new THREE.Vector3(-1.4, -1.0, 6.4), shade = new THREE.WebGLRenderTarget(384, 384, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), seen = new THREE.Scene(), flatten = new THREE.Vector3(0, 0, 0), ground_ = { y: 0, s: 0 };
  const cast = new THREE.ShaderMaterial({ uniforms: { uQ: worn.uQ, uLag: worn.uLag, uL: { value: new THREE.Vector3(0.66, 0.60, 0.46).normalize() }, uG: { value: flatten }, uC: { value: SHADE } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: two(`#include <common>\nuniform vec3 uL, uG, uC; varying float vH; void main() {\n#include <skinbase_vertex>\n vec3 objectNormal = normal;\n#include <skinnormal_vertex>\n vec3 transformed = position;\n#include <skinning_vertex>\n float slope = uG.z; vec3 e = vec3(${EAST.x.toFixed(5)}, 0., ${EAST.z.toFixed(5)}); float floor_ = uG.y + slope * dot(transformed, e), t = (transformed.y - floor_) / (uL.y - slope * dot(uL, e)); vec3 g = transformed - uL * t; vH = clamp((transformed.y - floor_) / 2.3, 0., 1.); vec2 u = (g.xz - uC.xy) / uC.z; gl_Position = vec4(u.x * 2., u.y * 2., 0., 1.); }`),
    fragmentShader: 'varying float vH; void main() { gl_FragColor = vec4(1., vH, 0., 1.); }' });
  const caster = new THREE.Mesh(suit.body.geometry, cast); caster.frustumCulled = false; seen.add(caster); uniforms.tShade.value = shade.texture; uniforms.uShade.value = SHADE;
  const shadePass = () => { caster.geometry = suit.body.geometry; cast.uniforms.uG.value.set(0, ground_.y, ground_.s); const was = renderer.getRenderTarget(); renderer.setRenderTarget(shade); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(seen, camera); renderer.setRenderTarget(was); renderer.setClearColor(0xffffff, 0); };
  let odd = 0; const draw = () => { if (!small || ++odd & 1) shadePass(); renderer.render(scene, camera); };
  let slow = 0, cap = 2;       // a device that cannot keep up for three seconds gets half the grains and a lighter picture; the body is not simplified
  function frame(ms) { const raw = last ? (ms - last) / 1000 : 0, dt = Math.min(0.05, raw); last = ms; now += dt; slow = raw > 0.026 && raw < 0.25 ? slow + 1 : Math.max(0, slow - 1); if (slow > 150 && !low) { low = 1; cap = 1.25; wide0 = 0; resize(); } pose(dt); draw(); }
  const breath = () => idle(renderer, 40).then(still), touch = matchMedia('(pointer: coarse)').matches; let ready = false, wide0 = 0, tall0 = 0;
  // the boots stand on a fixed point of the screen; one metre is m pixels there
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (touch && w === wide0 && h <= tall0)) return; wide0 = w; tall0 = h; renderer.setPixelRatio(Math.min(devicePixelRatio, cap, small && !touch ? 1.5 : 2)); renderer.setSize(w, h, false);
    const up = w < h * 0.9 || w <= 700, m = up ? Math.min(h * 0.16, w * 0.29) : Math.min(h * 0.185, w * 0.108), fx = up ? w * 0.29 : w * 0.60, fy = up ? h * 0.72 : h * 0.76, D = 34, tilt = 0.27, near = 1, k = near / D / m; sand.uniforms.uPx.value = m * renderer.getPixelRatio(); camera.projectionMatrix.makePerspective(-fx * k, (w - fx) * k, fy * k, (fy - h) * k, near, 80); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.matrix.makeRotationX(-tilt).setPosition(0, Math.sin(tilt) * D, Math.cos(tilt) * D); camera.matrix.decompose(camera.position, camera.quaternion, camera.scale); camera.matrixWorld.copy(camera.matrix); camera.matrixWorldInverse.copy(camera.matrix).invert(); const r = renderer.getPixelRatio(); uniforms.uFade.value.set(0, h * r * 0.17); if (ready && !on) draw();
  }
  const maps = () => bake(renderer, true, true, sun, { sand: 512, weave: 1024, around: 1024, calmly: still }).then((m) => { worn.tWeave.value = m.weave; worn.tAround.value = m.around; worn.uWide.value = m.around.image.width; });
  const made = Promise.all([suit.load(null, true, (t) => still().then(() => renderer.initTexture(t))), maps()]); made.catch(() => {}); await still(); await prints.ready(); await ahead(renderer, seen, camera, true); new ResizeObserver(resize).observe(canvas); resize(); stride.snap(0); pose(0.016, true); await breath(); await made; pose(0.016, true); await breath(); await ahead(renderer, scene, camera); await breath(); draw(); ready = true;
  // graphics memory taken away and given back empty: the same as in js/main.js. The footprints are gone, he makes new ones
  let here = true; const loop = () => { last = 0; renderer.setAnimationLoop(on && here ? frame : null); };
  canvas.addEventListener('webglcontextlost', () => { here = false; loop(); canvas.style.visibility = 'hidden'; }); canvas.addEventListener('webglcontextrestored', async () => { try { await maps(); } catch { return; } prints.clear(); here = true; loop(); draw(); canvas.style.visibility = ''; });
  return {
    turn(u, now_ = calm) { goal = u * SQ; step = Math.round(u); if (now_) { stride.snap(goal); pose(0.016, true); draw(); } },       // u: 0 to 5, in steps
    run(v) { on = v && !calm; loop(); },
    advance(sec) { for (let t = 0; t < sec - 1e-6; t += 1 / 60) { now += 1 / 60; pose(1 / 60); } draw(); },       // for the tests: time passes at 60 frames a second
    redraw: () => draw(), puff, prints, renderer, suit, stride, wind, sand, sandFar, air, hz, D, scene, sands: () => { let low_ = 0, wisp = 0, dust = 0; for (let i = 0; i < oD; i++) { if (ay[i] - gy(ax[i], al[i]) < 0.036) low_++; } for (let i = oD; i < oE; i++) if (air.age[i] < 9) wisp++; for (let k = 0; k < DUST; k++) if (D.age[k] < 9) dust++; return { grains: oD, nearGround: low_ / oD, wisps: wisp, dust, total: N, gust: wind.g, t: wind.t, next: wind.next }; }, look: () => ({ angle, step, tris: renderer.info.render.triangles }),
  };
}
