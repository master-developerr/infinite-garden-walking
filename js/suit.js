// The walker: simulated cloth played back from textures, sculpted gear on 15 bones.
import * as THREE from 'three';
import { COMMON, GROUND, HEADING, LIGHT, SKY, hx, shared } from './common.js';

// Seconds from one footfall to the next. The stride itself was made for STEP = 0.68 at half of earth's gravity (GRAVITY in tools/body.py).
const STEP = 4;
// White against white: his edges turn away into a cool grey instead of catching light, as in a studio with a soft lamp beside the camera and dark screens at the sides
const EDGE = `vec3 outline(vec3 c, vec3 alb, vec3 N, vec3 V, float ao) { float nv = max(dot(N, V), 0.0), f = 1.0 - nv; c += alb * vec3(0.47, 0.49, 0.52) * nv * nv * ao; return c * mix(vec3(1.0), vec3(0.40, 0.46, 0.55), f * f * sqrt(f) * 0.92); }`;
const CAST = 'void main() { gl_FragColor = vec4(1.0); }';

export class Suit {
  constructor() { this.group = new THREE.Group(); this.group.rotation.y = -HEADING; this.group.scale.setScalar(1.025); this.casters = new THREE.Group(); this.casters.rotation.y = -HEADING; this.casters.scale.setScalar(1.025); this.phase = 0.08; }
  build(data, low) {
    const { head } = data; this.head = head; this.frames = data.bones; this.pace = STEP * 2 / head.period; this.period = STEP * 2; this.stride = head.speed * this.group.scale.x; this.speed = this.stride / this.pace;       // stride: speed over the ground at the pace it was made for
    const [tw, thh] = head.texture, tex = (d, f, t, i) => Object.assign(new THREE.DataTexture(d, tw, thh, f, t), { internalFormat: i, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, unpackAlignment: 4, needsUpdate: true });
    const u = this.uniforms = { ...shared, tPos: { value: tex(data.pos, THREE.RGBAIntegerFormat, THREE.ShortType, 'RGBA16I') }, tNor: { value: tex(data.nor, THREE.RGBAFormat, THREE.UnsignedByteType, 'RGBA8') }, uFrame: { value: 0 }, uBones: { value: Array.from({ length: 45 }, () => new THREE.Vector4()) } };
    this.setCloth(data.bind, data.index, head, u, low); this.setGear(data.gear, u, low); this.update(0);
  }
  add(g, vs, fs, u, castFs = CAST, opt = {}, cast = g) { const mk = (f, o, g) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: vs, fragmentShader: f, ...o })); m.frustumCulled = false; return m; }; const m = mk(fs, opt, g); m.renderOrder = -this.group.children.length - 1; this.group.add(m);       // gear first: it hides much of the cloth
    this.casters.add(mk(castFs, {}, cast)); return m; }
  setCloth(bind, index, head, u, low) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(bind, 3)); g.setIndex(new THREE.BufferAttribute(index, 1));
    this.add(g, `${COMMON} uniform highp isampler2D tPos; uniform sampler2D tNor; uniform float uFrame; varying vec3 vB, vN, vP; varying float vAO;
      const int W = ${head.texture[0]}, NP = ${head.points}, FR = ${head.frames}; ivec2 at(int f) { int i = f * NP + gl_VertexID; return ivec2(i % W, i / W); }
      vec3 oct(vec2 e) { e = e * 2.0 - 1.0; vec3 v = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (v.z < 0.0) v.xy = (1.0 - abs(v.yx)) * vec2(v.x >= 0.0 ? 1.0 : -1.0, v.y >= 0.0 ? 1.0 : -1.0); return normalize(v); }
      void main() { int a = int(uFrame) % FR, b = (a + 1) % FR; float k = fract(uFrame), k2 = k * k, k3 = k2 * k; vec4 w4 = vec4(-0.5 * k + k2 - 0.5 * k3, 1.0 - 2.5 * k2 + 1.5 * k3, 0.5 * k + 2.0 * k2 - 1.5 * k3, 0.5 * k3 - 0.5 * k2); vec3 p = (vec3(texelFetch(tPos, at((a + FR - 1) % FR), 0).xyz) * w4.x + vec3(texelFetch(tPos, at(a), 0).xyz) * w4.y + vec3(texelFetch(tPos, at(b), 0).xyz) * w4.z + vec3(texelFetch(tPos, at((b + 1) % FR), 0).xyz) * w4.w) / 32767.0 * ${head.range.toFixed(3)} + vec3(${head.centre.map((v) => v.toFixed(4)).join(', ')}); vec4 na = texelFetch(tNor, at(a), 0), nb = texelFetch(tNor, at(b), 0);
        vB = position; vAO = mix(na.z, nb.z, k); vN = mat3(modelMatrix) * normalize(mix(oct(na.xy), oct(nb.xy), k)); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `${COMMON}${SKY}${low ? '\n#define TALL 0.8\n#define SEEK 3\n#define LEAF 2\n' : '\n#define TALL 0.8\n'}${LIGHT}${EDGE} varying vec3 vB, vN, vP; varying float vAO;
      float line(float d, float w) { return smoothstep(w, w * 0.25, abs(d)); }
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 b = vB; float ax = abs(b.x), s = sign(b.x), h = 0.0, dark = 0.0, soil = 0.0;
        // which part of the overall: along the sleeve, down the leg, or the trunk
        vec2 e = normalize(vec2(0.399, -0.352)); float along = dot(vec2(ax, b.y) - vec2(0.185, 1.435), e), across = dot(vec2(ax, b.y) - vec2(0.185, 1.435), vec2(e.y, -e.x)); bool arm = ax > 0.19 && b.y > 0.98 && along > 0.0, leg = b.y < 0.93; float px = length(fwidth(b));
        vec3 n0 = tri(b * 2.3, N), n1 = tri(b * 8.0 + 0.3, N), n2 = tri(b * 27.0 + 0.7, N); float weave = px < 0.004 ? tri(b * 95.0, N).x - 0.5 : 0.0; h += (n0.x - 0.5) * 0.0032 + (n1.x - 0.5) * 0.0013 + (n2.y - 0.5) * 0.0005 + weave * 0.00016 * smoothstep(0.004, 0.001, px);
        float seam = 0.0, zip = 0.0, panel = 0.0, mark = 0.0;
        if (arm) { float q = smoothstep(-0.015, 0.02, along) * smoothstep(0.245, 0.225, along); float rib = abs(sin(along * 3.14159 / 0.030)); h += q * 0.0052 * pow(rib, 0.45); dark += q * smoothstep(0.35, 0.0, rib) * 0.55; seam += line(along - 0.245, 0.0032) + line(along - 0.252, 0.0020) * 0.6 + line(along - 0.395, 0.003) + line(b.z - 0.02, 0.0028) * step(across, 0.0); mark = smoothstep(0.260, 0.262, along) * smoothstep(0.292, 0.290, along) * step(abs(across), 0.14); }
        else if (leg) { float cx = mix(0.15, 0.095, smoothstep(0.1, 0.95, b.y)); seam += line(b.z - 0.012, 0.0030) * step(cx, ax) + line(b.y - 0.63, 0.0030) + line(b.y - 0.385, 0.0030) + line(b.y - 0.135, 0.0026) + line(b.y - 0.145, 0.0016); float kn = smoothstep(0.385, 0.395, b.y) * smoothstep(0.63, 0.62, b.y); h += kn * 0.0022 * abs(sin(b.y * 3.14159 / 0.041)); panel = smoothstep(0.392, 0.396, b.y) * smoothstep(0.624, 0.620, b.y); mark = smoothstep(0.664, 0.666, b.y) * smoothstep(0.694, 0.692, b.y); vec2 z = vec2(ax - 0.105 - (b.y - 0.80) * 0.32, b.y - 0.80); if (b.z > 0.0) zip = line(z.x, 0.0048) * step(abs(z.y), 0.075); seam += line(max(abs(ax - 0.15) - 0.052, abs(b.y - 0.735) - 0.062), 0.0026) * step(0.0, -b.z + 0.03); soil = smoothstep(0.42, 0.08, b.y); }
        else { seam += line(b.x, 0.0030) * step(0.0, b.z) + line(b.y - 1.335, 0.0030) + line(ax - 0.128, 0.0026) * step(b.y, 1.335); vec2 z = vec2(ax - 0.10 + (b.y - 1.18) * 0.25, b.y - 1.18); if (b.z < 0.0) zip = line(z.x, 0.005) * step(abs(z.y), 0.09); }
        seam = min(seam, 1.0);
        N = bumpN(N, vP, h); float worn = smoothstep(0.50, 0.72, n1.z) * 0.5 + smoothstep(0.45, 0.8, n0.y) * 0.5; vec3 alb = mix(${hx('dfe4ea')}, ${hx('eef1f5')}, worn); alb *= 0.96 + 0.08 * n2.z; alb *= 1.0 - 0.30 * seam - 0.38 * dark; alb = mix(alb, ${hx('2b3038')}, zip * 0.8);
        // cool grey panels at knee and elbow, bright bands round arm and thigh
        alb = mix(alb, ${hx('98a3b0')} * (0.94 + 0.12 * n2.x), panel); alb = mix(alb, ${hx('ff5310')}, mark);
        alb = mix(alb, ${hx('b9c0b4')}, soil * 0.35 * n1.y); float ao = pow(vAO, 1.45) * 0.88; if (!gl_FrontFacing && b.y >= 0.32) ao = max(ao, 0.5); float under = smoothstep(0.55, 0.05, vP.y - 0.02); vec3 amb = mix(vec3(1.0), vec3(0.80, 0.80, 0.80), under);
        float sh = shadow(vP, N, SHN); vec3 c = outline(shade(alb, N, V, 0.62, 0.0, ao, sh, alb * 0.04, 0.0) * amb, alb, N, V, ao); if (!gl_FrontFacing && b.y < 0.32) c *= 0.30; gl_FragColor = vec4(safe(c), 1.0); }`.replaceAll('SHN', low ? '3' : '14'), u);
  }
  gearShape({ pos, nor, skin, shade, index }) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(skin, 4)); g.setAttribute('aA', new THREE.BufferAttribute(shade, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g; }
  refine(gear) { this.gear.geometry = this.gearShape(gear); } // full detail, swapped in while he walks; the shadow keeps the light shape
  setGear(gear, u, low) {
    const g = this.gearShape(gear);
    this.gear = this.add(g, `${COMMON} attribute vec4 aN, aS, aA; uniform vec4 uBones[45]; varying vec3 vB, vN, vP, vF; varying float vAO; flat varying float vM; mat4x3 bone(int i) { vec4 a = uBones[i * 3], b = uBones[i * 3 + 1], c = uBones[i * 3 + 2]; return mat4x3(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z, a.w, b.w, c.w); }
      void main() { mat4x3 m = bone(int(aS.x + 0.5)) * (1.0 - aS.w / 255.0) + bone(int(aS.y + 0.5)) * (aS.w / 255.0); vB = position; vF = normalize(aN.xyz); vN = mat3(modelMatrix) * (mat3(m) * vF); vAO = aA.x; vM = aS.z; vec4 w = modelMatrix * vec4(m * vec4(position, 1.0), 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `${COMMON}${SKY}${low ? '\n#define TALL 0.8\n#define SEEK 3\n#define LEAF 2\n' : '\n#define TALL 0.8\n'}${LIGHT}${EDGE} varying vec3 vB, vN, vP, vF; varying float vAO; flat varying float vM;
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN), F = normalize(vF); int m = int(vM + 0.5); vec3 n0 = tri(vB * 3.1, F), n1 = tri(vB * 11.0 + 0.2, F), n2 = tri(vB * 42.0 + 0.6, F); float px = length(fwidth(vB)), fine = smoothstep(0.004, 0.001, px); vec3 alb = vec3(0.5), add = vec3(0.0), trans = vec3(0.0); float ro = 0.6, me = 0.0, h = 0.0;
        if (m == 1) { alb = mix(${hx('e6eaef')}, ${hx('f2f5f8')}, n0.y); ro = 0.24 + 0.05 * n1.z; if (vB.z > 0.25) alb = mix(alb, ${hx('ff5310')}, smoothstep(1.186, 1.188, vB.y) * smoothstep(1.200, 1.198, vB.y)); }       // glossy white shell, one bright line across the pack
        else if (m == 2) { alb = ${hx('20252c')} * (0.92 + 0.16 * n1.x); ro = 0.42; }       // graphite
        else if (m == 3) { alb = mix(${hx('b9c1ca')}, ${hx('a3acb6')}, n1.x); ro = 0.26; me = 0.85; }       // brushed aluminium
        else if (m == 4) { float nv = max(dot(N, V), 0.0), fr = 0.07 + 0.93 * pow(1.0 - nv, 4.0); vec3 R = reflect(-V, N); vec3 c = mix(${hx('0b1220')}, ${hx('24405f')}, sat(0.5 + 0.5 * N.y)) + sky(R) * mix(vec3(0.95, 0.66, 0.30), vec3(0.42, 0.52, 0.66), fr) * (0.10 + 0.42 * fr); float sp = max(dot(R, uSun), 0.0); c += uSunCol * (pow(sp, 420.0) * 4.0 + pow(sp, 24.0) * 0.12); c *= mix(0.6, 1.0, vAO); gl_FragColor = vec4(safe(c), 1.0); return; }       // dark visor with a breath of gold
        else if (m == 5) { alb = ${hx('9fdcff')}; ro = 0.2; add = ${hx('7fd0ff')} * (1.05 + 0.18 * sin(uTime * 1.3)); }       // light strip and lamps
        else if (m == 6) { alb = mix(${hx('d3dae2')}, ${hx('dfe5eb')}, n0.y); ro = 0.40; }       // satin body of the pack
        else if (m == 7) { alb = ${hx('ff5310')} * (0.96 + 0.08 * n1.x); ro = 0.36; }       // signal orange
        else { alb = mix(${hx('8d98a5')}, ${hx('a3adb8')}, n1.x); ro = 0.66; h = (n2.x - 0.5) * 0.0004 * fine; }       // grey technical cloth: neck, belt, gloves, boots
        N = bumpN(N, vP, h); float ao = 0.84 * vAO * (0.5 + 0.5 * vAO), sh = shadow(vP, N, SHN); vec3 c = outline(shade(alb, N, V, ro, me, ao, sh, trans, 0.0), alb, N, V, ao) + add; c = safe(c); c *= min(1.0, 1.25 / max(max(c.r, c.g), max(c.b, 0.001))); gl_FragColor = vec4(c, 1.0); }`.replaceAll('SHN', low ? '3' : '14'), u);
  }
  // the four frames around a moment and their shares
  four(f, F) { const b = Math.floor(f) % F, k = f % 1, k2 = k * k, k3 = k2 * k; return [(b + F - 1) % F, b, (b + 1) % F, (b + 2) % F, [-0.5 * k + k2 - 0.5 * k3, 1 - 2.5 * k2 + 1.5 * k3, 0.5 * k + 2 * k2 - 1.5 * k3, 0.5 * k3 - 0.5 * k2]]; }
  // heel, toe and shin of both legs at any moment of the stride: what the grass feels
  limbs(phase, out) {
    const F = this.head.boneFrames, f = (phase % 1 + 1) % 1 * F, A = this.frames, [a, b, c, d, w] = this.four(f, F); [[11, 0.15, 0, 0.055], [11, 0.15, 0, -0.165], [10, 0.137, 0.25, 0], [14, -0.15, 0, 0.055], [14, -0.15, 0, -0.165], [13, -0.137, 0.25, 0]].forEach(([i, x, y, z], n) => { const v = [0, 1, 2].map((r) => { const q = i * 12 + r * 4, g = (e) => A[a * 180 + q + e] * w[0] + A[b * 180 + q + e] * w[1] + A[c * 180 + q + e] * w[2] + A[d * 180 + q + e] * w[3]; return g(0) * x + g(1) * y + g(2) * z + g(3); }); out[n].set(...v).applyMatrix4(this.group.matrixWorld); });
  }
  update(dt) {
    this.phase = (this.phase + dt / this.period) % 1; const F = this.head.boneFrames, f = this.phase * F, B = this.uniforms.uBones.value, n = B.length * 4, A = this.frames, [a, b, c, d, w] = this.four(f, F); for (let i = 0; i < 45; i++) { const q = [0, 1, 2, 3].map((e) => A[a * n + i * 4 + e] * w[0] + A[b * n + i * 4 + e] * w[1] + A[c * n + i * 4 + e] * w[2] + A[d * n + i * 4 + e] * w[3]); B[i].set(...q); } this.uniforms.uFrame.value = this.phase * this.head.frames;
    this.group.updateMatrixWorld(); this.casters.position.copy(this.group.position); this.casters.updateMatrixWorld();
  }
}
