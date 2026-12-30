// What is worked out from the finished picture, on strong graphics chips only: shade where things lie close together (ambient occlusion). Built on the composer of the pmndrs library "postprocessing".
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, Effect, EffectAttribute, BlendFunction, Pass } from '../vendor/post/post-c413876b.js';
import { fx } from './fx.js';

const DEPTH = /* glsl */ `float far(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }`;
// half the size: 14 looks round every point, from the depth of the picture
class Shade extends Pass {
  constructor(camera) {
    super('Shade'); this.needsDepthTexture = true; this.needsSwap = false; this.target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.eye = camera;
    this.fullscreenMaterial = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending, uniforms: { tDepth: { value: null }, uBack: { value: new THREE.Matrix4() }, uNear: { value: 1 }, uFar: { value: 2 }, uDot: { value: new THREE.Vector2() }, uPx: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: /* glsl */ `uniform highp sampler2D tDepth; uniform mat4 uBack; uniform float uNear, uFar, uPx; uniform vec2 uDot; varying vec2 vUv; ${DEPTH}
        vec3 at(vec2 u) { vec4 p = uBack * vec4(u * 2. - 1., texture2D(tDepth, u).r * 2. - 1., 1.); return p.xyz / p.w; }
        void main() { float d = texture2D(tDepth, vUv).r, z = far(d); if (d >= 1. || z > 14.) { gl_FragColor = vec4(1., 1., 0., 1.); return; } vec3 P = at(vUv), l = at(vUv - vec2(uDot.x, 0.)), r = at(vUv + vec2(uDot.x, 0.)), b = at(vUv - vec2(0., uDot.y)), t = at(vUv + vec2(0., uDot.y)); vec3 X = abs(l.z - P.z) < abs(r.z - P.z) ? P - l : r - P, Y = abs(b.z - P.z) < abs(t.z - P.z) ? P - b : t - P, N = normalize(cross(X, Y));
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2832, sum = 0., R = .085, px = R * uPx / z; for (int i = 0; i < 14; i++) { float k = (float(i) + .5) / 14., a = float(i) * 2.39996 + turn; vec3 v = at(vUv + vec2(cos(a), sin(a)) * px * k * uDot) - P; float q = dot(v, v); sum += max(dot(v, N) - .0035, 0.) / (q + .0004) * max(1. - q / (R * R), 0.) * R * 1.0; }
          gl_FragColor = vec4(clamp(1. - sum / 14. * 1.35, 0., 1.), fract(z), z / 16., 1.); }` });
  }
  setDepthTexture(t) { this.fullscreenMaterial.uniforms.tDepth.value = t; }
  setSize(w, h) { this.w = w >> 1; this.h = h >> 1; this.target.setSize(this.w, this.h); this.fullscreenMaterial.uniforms.uDot.value.set(1 / this.w, 1 / this.h); }
  render(r) { const u = this.fullscreenMaterial.uniforms, c = this.eye; u.uBack.value.copy(c.projectionMatrixInverse); u.uNear.value = 0.5; u.uFar.value = 120; u.uPx.value = c.projectionMatrix.elements[5] * this.h / 2; r.setRenderTarget(this.target); r.render(this.scene, this.camera); }
}
class Lay extends Effect {       // lays the shade over the picture, smoothed only along surfaces of the same depth
  constructor(shade, grain) { super('Lay', /* glsl */ `uniform sampler2D tShade; uniform float fxShade, fxGrain, uTime; void mainImage(const in vec4 c, const in vec2 uv, const in float depth, out vec4 o) { float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5; vec4 here = texture2D(tShade, uv); if (here.g < .001) { o = vec4(c.rgb + g * fxGrain * .012 * c.a, c.a); return; } vec2 e = texelSize * 2.; float z = here.b, sum = 0., n = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec4 s = textureLod(tShade, uv + vec2(float(x), float(y)) * e * 1.34, 0.); float w = max(1. - abs(s.b - z) * 160., .001); sum += s.r * w; n += w; }
      float a = mix(1., sum / n, fxShade); vec3 k = c.rgb * pow(vec3(a), vec3(.90, 1., 1.14)); o = vec4(k + g * fxGrain * .012 * c.a, c.a); }`, { blendFunction: BlendFunction.SRC, attributes: EffectAttribute.DEPTH, uniforms: new Map([['tShade', new THREE.Uniform(shade.target.texture)], ['fxShade', fx('shade', 'Ambient occlusion', 1)], ['fxGrain', fx('grain', 'Film grain', 0.5)], ['uTime', new THREE.Uniform(0)]]) }); }
  update(r, input, dt) { this.uniforms.get('uTime').value += 0.01; }
}
export class After {
  constructor(renderer, scene, camera) {
    this.r = renderer; const was = renderer.outputColorSpace; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; const c = this.composer = new EffectComposer(renderer, { multisampling: Math.min(4, renderer.capabilities.maxSamples), alpha: true, stencilBuffer: false }); c.autoRenderToScreen = false;
    for (const b of [c.inputBuffer, c.outputBuffer]) { b.isXRRenderTarget = true; b.texture.colorSpace = THREE.SRGBColorSpace; b.texture.internalFormat = 'RGBA8'; }       // the scene is drawn into it exactly as onto the page, tone mapping included, so that edges stay clean and nothing is mapped twice
    const draw = new RenderPass(scene, camera); draw.clearPass.overrideClearAlpha = 0; const shade = new Shade(camera), lay = this.lay = new EffectPass(camera, new Lay(shade)); lay.fullscreenMaterial.encodeOutput = false; lay.renderToScreen = true; for (const p of [draw, shade, lay]) c.addPass(p); renderer.outputColorSpace = was; renderer.autoClear = true;       // the library switches it off for good
  }
  warm() { const r = this.r, [, shade, lay] = this.composer.passes, was = r.outputColorSpace, was2 = r.getRenderTarget(); r.outputColorSpace = THREE.SRGBColorSpace; r.setRenderTarget(shade.target); const one = r.compileAsync(shade.scene, shade.camera); r.setRenderTarget(was2); const two = r.compileAsync(lay.scene, lay.camera); r.outputColorSpace = was; return Promise.all([one, two]); }       // prepared while the page loads
  size(w, h) { this.composer.setSize(w, h, false); }
  draw() { this.r.autoClear = false; this.composer.render(0.016); this.r.autoClear = true; }
}
