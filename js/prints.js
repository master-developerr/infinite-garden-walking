// Footprints in dry sand, simulated. The sand under the boots is a small height field, 5 mm to a cell, that lives on the graphics chip and is handed round as the ground is walked.
// A boot lands: it presses a hollow into the field (the heel deeper than the ball of the foot), the displaced sand piles up in a low rim, and a little is thrown back behind the toe.
// Then the sand does what dry sand does: wherever a wall is steeper than it can stand (about 33 degrees, the angle of repose) the top grains slide to the foot of it, a few grains at a time, over a few
// passes each frame. A print made with a sharp edge slumps into the soft, wide funnel that real prints in dry sand have; the wind then smooths it a little more.
// After: Sumner, O'Brien and Hodgins, "Animating sand, mud and snow" (1998), who stamp a boot into a height field and let the sand relax; and the angle of repose used for sand in real-time games
// (34 degrees at rest, 31 while it flows). Details of what a print in loose sand looks like (deepest at the heel, the walls falling inwards, a heap behind the toe) are from tracking and forensic footwear notes.
import * as THREE from 'three';
import { ahead } from './bake.js';

export const PRINT = { L: 6.4, W: 1.6, NX: 1280, NY: 320, LIFE: 16, WIND: 1.2 };       // LIFE: seconds in which drifting sand fills a hollow to 1/e of its depth (a print is plain to see for about 2.3 times that); WIND: how fast the wind rounds off edges       // metres along the walk (the field wraps round), metres across, cells
const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const COMMON = `uniform sampler2D tS; uniform vec2 uTexel; varying vec2 vUv; const float L = ${PRINT.L.toFixed(2)}, W = ${PRINT.W.toFixed(2)};
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }`;

export class Prints {
  constructor(renderer) {
    this.r = renderer; this.ok = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')); if (!this.ok) return;
    const make = () => { const t = new THREE.WebGLRenderTarget(PRINT.NX, PRINT.NY, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }); return t; };
    this.a = make(); this.b = make(); this.texel = new THREE.Vector2(1 / PRINT.NX, 1 / PRINT.NY); this.pending = []; this.way = 0; this.left = 0;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.Camera();
    const U = () => ({ tS: { value: null }, uTexel: { value: this.texel } }), mat = (frag, extra = {}) => new THREE.ShaderMaterial({ uniforms: { ...U(), ...extra }, vertexShader: VERT, fragmentShader: COMMON + frag, depthTest: false, depthWrite: false });
    // 1. a boot lands
    this.stampM = mat(`uniform vec3 uAt; uniform vec2 uJit;
      void main() { vec4 s = texture2D(tS, vUv); float dx = vUv.x * L - uAt.x; dx -= L * floor(dx / L + .5); vec2 f = vec2(dx, (vUv.y - .5) * W - uAt.y); float c = cos(uJit.x), n = sin(uJit.x); f = vec2(c * f.x - n * f.y, n * f.x + c * f.y);
        float fore = length((f - vec2(.07, 0.)) / vec2(.115, .083)), heel = length((f - vec2(-.115, 0.)) / vec2(.07, .063)), arch = length(vec2(max(abs(f.x + .02) - .05, 0.), f.y) / vec2(.03, .046));
        float rough = .8 + .4 * vnoise(f * 70.), dig = max(max(.042 * (1. - smoothstep(.55, 1., fore)), .062 * (1. - smoothstep(.55, 1., heel))), .014 * (1. - smoothstep(.6, 1., arch))) * uJit.y * rough, d = min(fore, min(heel, arch + .3));
        float rim = .020 * uJit.y * exp(-pow((d - 1.22) / .20, 2.)) * (.7 + .6 * vnoise(f * 38.)), kick = .014 * uJit.y * exp(-(pow((f.x + .33) / .13, 2.) + pow(f.y / .09, 2.))) * (.5 + vnoise(f * 120.));
        float h = min(s.r, -dig) + rim + kick, hit = max(s.g, step(.0005, dig)); gl_FragColor = vec4(h, hit, s.b, 1.); }`, { uAt: { value: new THREE.Vector3() }, uJit: { value: new THREE.Vector2() } });
    // 2. the sand slides: every cell gives the steepest of its neighbours' excess and takes what they give, so that no sand is lost
    this.slideM = mat(`uniform float uRepose, uAhead; uniform float uK;
      float give(float a, float b, float t) { return max(a - b - t, 0.) * uK; }
      void main() { vec4 s = texture2D(tS, vUv); float h = s.r, net = 0.;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; vec2 o = vec2(float(i), float(j)); float len = length(o), t = uRepose * len, w = 1. / len; vec2 q = vUv + o * uTexel; float hn = texture2D(tS, q).r; if (q.y < 0. || q.y > 1.) hn = h; net += (give(hn, h, t) - give(h, hn, t)) * w; }
        float x = vUv.x * L, back = x - uAhead; back -= L * floor(back / L); if (back < .14) { gl_FragColor = vec4(0.); return; }       // the strip that comes round to the front is smooth sand again
        gl_FragColor = vec4(h + net, s.g, s.b, 1.); }`, { uRepose: { value: Math.tan(33 * Math.PI / 180) * PRINT.L / PRINT.NX }, uAhead: { value: 0 }, uK: { value: 0.11 } });
    // 3. the wind: very slowly the edges of old prints are rounded off
    this.windM = mat(`uniform float uWind, uFill; void main() { vec4 s = texture2D(tS, vUv); float m = (texture2D(tS, vUv + vec2(uTexel.x, 0.)).r + texture2D(tS, vUv - vec2(uTexel.x, 0.)).r + texture2D(tS, vUv + vec2(0., uTexel.y)).r + texture2D(tS, vUv - vec2(0., uTexel.y)).r) * .25; gl_FragColor = vec4(mix(s.r, m, uWind) * (1. - uFill), s.g, s.b, 1.); }`, { uWind: { value: 0.01 }, uFill: { value: 0 } });
    this.clear(); this.fresh = true;
  }
  async ready() { if (!this.ok) return; for (const m of [this.stampM, this.slideM, this.windM]) { this.quad.material = m; await ahead(this.r, this.scene, this.cam, true); } }       // the three programs, prepared beside the page before the first step
  get texture() { return this.a.texture; }
  clear() { if (!this.ok) return; const r = this.r, was = r.getRenderTarget(), c = new THREE.Color(), a = r.getClearAlpha(); r.getClearColor(c); r.setClearColor(0x000000, 0); for (const t of [this.a, this.b]) { r.setRenderTarget(t); r.clear(); } r.setRenderTarget(was); r.setClearColor(c, a); }
  pass(m) { const r = this.r, was = r.getRenderTarget(); m.uniforms.tS.value = this.a.texture; this.quad.material = m; r.setRenderTarget(this.b); r.render(this.scene, this.cam); r.setRenderTarget(was); [this.a, this.b] = [this.b, this.a]; }
  // a boot lands at `way` metres along the walk, `side` metres across; the weight 1 is a walking step
  stamp(way, side, weight = 1) { if (this.ok) this.pending.push([way, side, weight]); }
  // way: where the astronaut stands along the walk; dt: seconds
  update(dt, way) {
    if (!this.ok) return; this.due = (this.due || 0) + dt; if (this.due < 1 / 62 && !this.pending.length) return; dt = Math.min(this.due, 0.05); this.due = 0; const was = this.r.autoClear;       // sixty times a second is enough, however fast the screen is: the sand then also slides equally fast everywhere
 this.r.autoClear = true; this.way = way; this.slideM.uniforms.uAhead.value = way + 1.4;
    for (const [w, s, k] of this.pending.splice(0)) { this.stampM.uniforms.uAt.value.set(w, s, 0); this.stampM.uniforms.uJit.value.set((Math.random() - 0.5) * 0.18, k * (0.85 + 0.3 * Math.random())); this.pass(this.stampM); }
    // the sand needs a few passes while it is fresh: many at first, one or two when all is quiet
    const n = this.left > 0 ? 4 : 2; this.left = Math.max(0, this.left - dt); for (let i = 0; i < n; i++) this.pass(this.slideM); this.windM.uniforms.uWind.value = Math.min(0.06, dt * PRINT.WIND); this.windM.uniforms.uFill.value = dt / PRINT.LIFE; this.pass(this.windM); this.r.autoClear = was;
  }
  wake(seconds = 3) { this.left = Math.max(this.left, seconds); }
}

// what the ground shader needs to read the field: sample at (way, side) metres and shade
export const READ = /* glsl */ `
  uniform sampler2D tPrint; uniform float uPrints;
  vec3 prints(vec2 q, out float hollow) { vec2 suv = vec2(q.x / ${PRINT.L.toFixed(2)}, q.y / ${PRINT.W.toFixed(2)} + .5); hollow = 0.; if (uPrints < .5 || suv.y < .01 || suv.y > .99) return vec3(0.); vec2 e = vec2(1. / ${PRINT.NX}., 1. / ${PRINT.NY}.);
    float c = textureLod(tPrint, suv, 0.).r, l = textureLod(tPrint, suv - vec2(e.x, 0.), 0.).r, r = textureLod(tPrint, suv + vec2(e.x, 0.), 0.).r, d = textureLod(tPrint, suv - vec2(0., e.y), 0.).r, u = textureLod(tPrint, suv + vec2(0., e.y), 0.).r, edge = smoothstep(0., .08, suv.y) * (1. - smoothstep(.92, 1., suv.y));
    hollow = clamp(-c * 11., 0., 1.) * edge; return vec3((r - l) / (2. * ${(PRINT.L / PRINT.NX).toFixed(5)}), (u - d) / (2. * ${(PRINT.W / PRINT.NY).toFixed(5)}), c) * edge; }`;
