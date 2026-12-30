// Surfaces worked out by the graphics chip while the page loads: nothing to download, and sharp down to the grain.
// Every map tiles. Red and green: the slope of the surface (a normal map), blue: its height, alpha: how open it lies to the sky (ambient occlusion).
import * as THREE from 'three';

const TOOLS = /* glsl */ `precision highp float; varying vec2 vUv;
  vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float noise(vec2 u, float n) { vec2 p = u * n, i = floor(p), f = fract(p), w = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = hash2(mod(i, n)) * 2. - 1., b = hash2(mod(i + vec2(1., 0.), n)) * 2. - 1., c = hash2(mod(i + vec2(0., 1.), n)) * 2. - 1., d = hash2(mod(i + 1., n)) * 2. - 1.; return mix(mix(dot(a, f), dot(b, f - vec2(1., 0.)), w.x), mix(dot(c, f - vec2(0., 1.)), dot(d, f - 1.), w.x), w.y); }
  float ridge(vec2 u, float n) { return 1. - abs(noise(u, n)) * 2.; }
  const float TAU = 6.2831853;`;
// one tile is 4 m of sand: ripples blown by the wind, smaller ones across them, and grain
const SAND = /* glsl */ `float height(vec2 u) { vec2 w = vec2(noise(u, 5.), noise(u + .37, 5.)) * .10 + vec2(noise(u, 13.), noise(u + .71, 13.)) * .022; float a = sin(TAU * dot(u + w, vec2(3., 6.))) * .5 + .5, b = sin(TAU * dot(u + w * 1.4, vec2(11., 25.))) * .5 + .5; float patch_ = smoothstep(-.25, .35, noise(u + .2, 4.)); return pow(a, 1.7) * .34 + pow(b, 1.4) * .10 * patch_ + noise(u, 17.) * .13 + noise(u, 61.) * .035 + noise(u, 211.) * .016 + noise(u, 640.) * .009; }
  const float SLOPE = .020; const float CAVE = 26.;`;
// two steps, so that the slow part is worked out once per point: first the height, then slope and openness from its neighbours
const HEIGHT = (h) => `${TOOLS}${h} void main() { gl_FragColor = vec4(height(vUv), 0., 0., 1.); }`;
const MAP = (h) => `precision highp float; varying vec2 vUv; uniform sampler2D tHeight; uniform float uSize; ${h.slice(h.indexOf('const float SLOPE'))} void main() { float e = 1. / uSize, s = texture2D(tHeight, vUv).r; vec2 g = vec2(texture2D(tHeight, vUv + vec2(e, 0.)).r - s, texture2D(tHeight, vUv + vec2(0., e)).r - s) * uSize * SLOPE; float r = 1. / 96., around = (texture2D(tHeight, vUv + vec2(r, 0.)).r + texture2D(tHeight, vUv - vec2(r, 0.)).r + texture2D(tHeight, vUv + vec2(0., r)).r + texture2D(tHeight, vUv - vec2(0., r)).r) * .25; gl_FragColor = vec4(clamp(.5 - g * .5, 0., 1.), clamp(s * .8 + .1, 0., 1.), clamp(1. - (around - s) * CAVE * .35, 0., 1.)); }`;
const quad = new THREE.PlaneGeometry(2, 2), eye = new THREE.Camera();
export function print(renderer, target, material) { const was = renderer.getRenderTarget(), s = new THREE.Scene(), m = new THREE.Mesh(quad, material); m.frustumCulled = false; s.add(m); renderer.setRenderTarget(target); renderer.render(s, eye); renderer.setRenderTarget(was); }
export const flat = (fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
export async function bake(renderer, low, phone) {
  const most = renderer.capabilities.maxTextureSize, edge = { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter };
  const ready = async (m) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(quad, m)); await renderer.compileAsync(s, eye); };       // the driver prepares them all at once, beside the page
  const map = (n, code, aniso) => ({ size: Math.min(n, most), aniso, first: flat(HEIGHT(code)), last: flat(MAP(code), { uSize: { value: 0 }, tHeight: { value: null } }) }), all = { sand: map(phone ? 2048 : 4096, SAND, low ? 2 : 16) }, out = {};
  await Promise.all(Object.values(all).flatMap((m) => [m.first, m.last]).map(ready));
  for (const [name, m] of Object.entries(all)) {
    const t = new THREE.WebGLRenderTarget(m.size, m.size, { ...edge, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: m.aniso }); m.last.uniforms.uSize.value = m.size; const high = new THREE.WebGLRenderTarget(m.size, m.size, { ...edge, format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter }); print(renderer, high, m.first); m.last.uniforms.tHeight.value = high.texture; await new Promise((r) => setTimeout(r, 0));
    print(renderer, t, m.last); high.dispose(); m.first.dispose(); m.last.dispose(); out[name] = t.texture; await new Promise((r) => setTimeout(r, 0));
  } return out;
}
