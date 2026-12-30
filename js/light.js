// What light does between things: mist that has depth, and the glow of the coloured words.
import * as THREE from 'three';
import { print, flat } from './bake.js';

export const PAPER = '.992, .992, .990';
// mist lying between the dunes: followed step by step along the line of sight, thinner with height, brighter where less mist stands between it and the sun
export const MIST = (steps) => /* glsl */ `
  float mist(sampler2D map, vec3 q, float t) { return max(dot(texture2DLodEXT(map, q.xz * vec2(.062, .11) + vec2(-t * .008, t * .0012), 0.).rg, vec2(.62, .38)) - .40 - q.y * .42, 0.) * smoothstep(-.6, -3.6, q.z); }
  vec4 fog(sampler2D map, vec3 from, vec3 to, float t) { vec3 d = to - from; float a = clamp((from.z + .6) / max(-d.z, .001), 0., 1.), len = min(length(d) * (1. - a), 26.), sum = 0.; if (to.z > -.7) return vec4(0.); for (int i = 0; i < ${steps}; i++) { float k = (float(i) + .5) / float(${steps}); vec3 q = from + d * (a + (1. - a) * k); float m = mist(map, q, t); sum += m; } float thick = 1. - exp(-sum / float(${steps}) * len * .62); float lit = 1. - clamp(mist(map, from + d * (a + (1. - a) * .55) + vec3(.9, .10, .9), t) * 3.2, 0., 1.); return vec4(mix(vec3(.868, .884, .915), vec3(.994, .985, .968), lit), thick); }`.replace(/smoothstep\(-\.6, -3\.6, q\.z\)/, '(1. - smoothstep(-3.6, -.6, q.z))').replace(/texture2DLodEXT/g, 'textureLod');

// ------------------------------------------------------------------ the glow. On a white page light cannot be added, so the colour of the words spreads as a tint: drawn small, blurred twice, laid behind them
export class Glow {
  constructor(letters) {
    this.letters = letters; const make = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }); this.a = make(); this.b = make(); this.c = make(); this.eye = new THREE.OrthographicCamera(); this.scene = new THREE.Scene(); this.box = new THREE.Vector4(0, 0, 1, 1); this.count = 0;
    this.blur = flat('uniform sampler2D tMap; uniform vec2 uStep; varying vec2 vUv; void main() { vec4 c = texture2D(tMap, vUv) * .1964; for (int i = 1; i < 5; i++) { float o = float(i) * 1.5, w = i == 1 ? .1745 : i == 2 ? .1223 : i == 3 ? .0676 : .0374; c += (texture2D(tMap, vUv + uStep * o) + texture2D(tMap, vUv - uStep * o)) * w; } gl_FragColor = c; }', { tMap: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tNear, tFar; uniform float uPower; varying vec2 vUv; void main() { vec2 e = smoothstep(0., .10, vUv) * (1. - smoothstep(.90, 1., vUv)); gl_FragColor = (texture2D(tNear, vUv) * .20 + texture2D(tFar, vUv) * .50) * uPower * e.x * e.y; }', uniforms: { tNear: { value: this.a.texture }, tFar: { value: this.c.texture }, uPower: { value: 0 } }, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false })); this.mesh.renderOrder = -1; this.mesh.frustumCulled = false;
  }
  layout() {
    const L = this.letters, p = L.place, em = L.em; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; L.list.forEach((l, i) => { if (!l.bright) return; const x = p.getX(i), y = p.getY(i), w = p.getZ(i) / 2, h = p.getW(i) / 2; x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - h); y1 = Math.max(y1, y + h); }); x0 -= em * 0.75; x1 += em * 0.75; y0 -= em * 0.7; y1 += em * 0.7; const w = x1 - x0, h = y1 - y0, W = 320, H = Math.max(24, Math.round(W * h / w)); this.box.set((x0 + x1) / 2, (y0 + y1) / 2, w, h); this.a.setSize(W, H); this.b.setSize(W, H); this.c.setSize(W >> 1, H >> 1); this.mesh.scale.set(w, h, 1); const e = this.eye; e.left = -w / 2; e.right = w / 2; e.top = h / 2; e.bottom = -h / 2; e.near = 0; e.far = 4; e.updateProjectionMatrix(); this.count = 0;
  }
  draw(r, y, on, still) {       // while the words move or change colour every frame, afterwards now and then
    const m = this.mesh; m.visible = on > 0; m.material.uniforms.uPower.value = on; if (!on || (still && this.count++ % 30)) return; m.position.set(this.box.x, this.box.y + y, -0.03); this.eye.position.set(this.box.x, this.box.y + y, 2); const u = this.letters.mesh.material.uniforms, b = this.blur.uniforms, home = this.letters.mesh.parent, was = r.getClearColor(new THREE.Color()).clone(), clear = r.getClearAlpha(); u.uGlow.value = 1; this.scene.add(this.letters.mesh); r.setClearColor(0x000000, 0); r.setRenderTarget(this.a); r.clear(); r.render(this.scene, this.eye); r.setClearColor(was, clear); u.uGlow.value = 0; home.add(this.letters.mesh);
    const go = (from, to, x, z) => { b.tMap.value = from.texture; b.uStep.value.set(x / from.width, z / from.height); print(r, to, this.blur); }; go(this.a, this.b, 1.2, 0); go(this.b, this.a, 0, 1.2); go(this.a, this.b, 3.0, 0); go(this.b, this.c, 0, 3.0); r.setRenderTarget(null);
  }
}
