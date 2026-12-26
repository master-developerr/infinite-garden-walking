// The walker: simulated cloth played back from textures, sculpted gear on 15 bones.
import * as THREE from 'three';
import { COMMON, GROUND, HEADING, LIGHT, SKY, hx, shared } from './common.js';

const CAST = 'void main() { gl_FragColor = vec4(1.0); }';

export class Suit {
  constructor() { this.group = new THREE.Group(); this.group.rotation.y = -HEADING; this.group.scale.setScalar(1.025); this.casters = new THREE.Group(); this.casters.rotation.y = -HEADING; this.casters.scale.setScalar(1.025); this.phase = 0.08; }
  build(data, low) {
    const { head } = data; this.head = head; this.frames = data.bones; this.speed = head.speed * this.group.scale.x; const [tw, thh] = head.texture, tex = (d, f, t, i) => Object.assign(new THREE.DataTexture(d, tw, thh, f, t), { internalFormat: i, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, unpackAlignment: 4, needsUpdate: true });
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
      void main() { int a = int(uFrame) % FR, b = (a + 1) % FR; float k = fract(uFrame); vec3 p = mix(vec3(texelFetch(tPos, at(a), 0).xyz), vec3(texelFetch(tPos, at(b), 0).xyz), k) / 32767.0 * ${head.range.toFixed(3)} + vec3(${head.centre.map((v) => v.toFixed(4)).join(', ')}); vec4 na = texelFetch(tNor, at(a), 0), nb = texelFetch(tNor, at(b), 0);
        vB = position; vAO = mix(na.z, nb.z, k); vN = mat3(modelMatrix) * normalize(mix(oct(na.xy), oct(nb.xy), k)); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `${COMMON}${SKY}${low ? '\n#define TALL 0.8\n#define SEEK 3\n#define LEAF 2\n' : '\n#define TALL 0.8\n'}${LIGHT} varying vec3 vB, vN, vP; varying float vAO;
      float line(float d, float w) { return smoothstep(w, w * 0.25, abs(d)); }
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 b = vB; float ax = abs(b.x), s = sign(b.x), h = 0.0, dark = 0.0, soil = 0.0;
        // which part of the overall: along the sleeve, down the leg, or the trunk
        vec2 e = normalize(vec2(0.399, -0.352)); float along = dot(vec2(ax, b.y) - vec2(0.185, 1.435), e), across = dot(vec2(ax, b.y) - vec2(0.185, 1.435), vec2(e.y, -e.x)); bool arm = ax > 0.19 && b.y > 0.98 && along > 0.0, leg = b.y < 0.93; float px = length(fwidth(b));
        vec3 n0 = tri(b * 2.3, N), n1 = tri(b * 8.0 + 0.3, N), n2 = tri(b * 27.0 + 0.7, N); float weave = px < 0.004 ? tri(b * 95.0, N).x - 0.5 : 0.0; h += (n0.x - 0.5) * 0.006 + (n1.x - 0.5) * 0.0026 + (n2.y - 0.5) * 0.0005 + weave * 0.00016 * smoothstep(0.004, 0.001, px);
        float seam = 0.0, zip = 0.0;
        if (arm) { float q = smoothstep(-0.015, 0.02, along) * smoothstep(0.245, 0.225, along); float rib = abs(sin(along * 3.14159 / 0.030)); h += q * 0.0052 * pow(rib, 0.45); dark += q * smoothstep(0.35, 0.0, rib) * 0.55; seam += line(along - 0.245, 0.0032) + line(along - 0.252, 0.0020) * 0.6 + line(along - 0.395, 0.003) + line(b.z - 0.02, 0.0028) * step(across, 0.0); }
        else if (leg) { float cx = mix(0.15, 0.095, smoothstep(0.1, 0.95, b.y)); seam += line(b.z - 0.012, 0.0030) * step(cx, ax) + line(b.y - 0.63, 0.0030) + line(b.y - 0.385, 0.0030) + line(b.y - 0.135, 0.0026) + line(b.y - 0.145, 0.0016); float kn = smoothstep(0.385, 0.395, b.y) * smoothstep(0.63, 0.62, b.y); h += kn * 0.0022 * abs(sin(b.y * 3.14159 / 0.041)); vec2 z = vec2(ax - 0.105 - (b.y - 0.80) * 0.32, b.y - 0.80); if (b.z > 0.0) zip = line(z.x, 0.0048) * step(abs(z.y), 0.075); seam += line(max(abs(ax - 0.15) - 0.052, abs(b.y - 0.735) - 0.062), 0.0026) * step(0.0, -b.z + 0.03); soil = smoothstep(0.42, 0.08, b.y); }
        else { seam += line(b.x, 0.0030) * step(0.0, b.z) + line(b.y - 1.335, 0.0030) + line(ax - 0.128, 0.0026) * step(b.y, 1.335); vec2 z = vec2(ax - 0.10 + (b.y - 1.18) * 0.25, b.y - 1.18); if (b.z < 0.0) zip = line(z.x, 0.005) * step(abs(z.y), 0.09); }
        seam = min(seam, 1.0);
        N = bumpN(N, vP, h); float worn = smoothstep(0.50, 0.72, n1.z) * 0.5 + smoothstep(0.45, 0.8, n0.y) * 0.5; vec3 alb = mix(${hx('cb966a')}, ${hx('ebbb8f')}, worn); alb = mix(alb, ${hx('9c7450')}, smoothstep(0.42, 0.18, n0.z + (n1.x - 0.5) * 0.5) * 0.20); alb *= 0.92 + 0.22 * n2.z; alb *= 1.0 - 0.50 * seam - 0.45 * dark;  alb = mix(alb, ${hx('2b2420')} * (0.8 + 0.6 * step(0.5, fract(b.y * 260.0))), zip * 0.9);
        alb = mix(alb, ${hx('8a6c4e')}, soil * (0.35 + 0.5 * n1.y)); float ao = pow(vAO, 1.7) * 0.86; ao *= 1.0 - 0.35 * smoothstep(0.55, 0.3, n1.x) * 0.5; float under = smoothstep(0.55, 0.05, vP.y - 0.02); vec3 amb = mix(vec3(1.0), vec3(0.80, 0.80, 0.80), under);
        float sh = shadow(vP, N, SHN); vec3 c = shade(alb, N, V, 0.80, 0.0, ao, sh, alb * 0.06, 0.9) * amb; if (!gl_FrontFacing) c *= 0.30; gl_FragColor = vec4(safe(c), 1.0); }`.replaceAll('SHN', low ? '3' : '14'), u);
  }
  gearShape({ pos, nor, skin, shade, index }) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aN', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aS', new THREE.BufferAttribute(skin, 4)); g.setAttribute('aA', new THREE.BufferAttribute(shade, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g; }
  refine(gear) { this.gear.geometry = this.gearShape(gear); } // full detail, swapped in while he walks; the shadow keeps the light shape
  setGear(gear, u, low) {
    const g = this.gearShape(gear);
    this.gear = this.add(g, `${COMMON} attribute vec4 aN, aS, aA; uniform vec4 uBones[45]; varying vec3 vB, vN, vP, vF; varying float vAO; flat varying float vM; mat4x3 bone(int i) { vec4 a = uBones[i * 3], b = uBones[i * 3 + 1], c = uBones[i * 3 + 2]; return mat4x3(a.x, b.x, c.x, a.y, b.y, c.y, a.z, b.z, c.z, a.w, b.w, c.w); }
      void main() { mat4x3 m = bone(int(aS.x + 0.5)) * (1.0 - aS.w / 255.0) + bone(int(aS.y + 0.5)) * (aS.w / 255.0); vB = position; vF = normalize(aN.xyz); vN = mat3(modelMatrix) * (mat3(m) * vF); vAO = aA.x; vM = aS.z; if (aS.x > 4.5 && aS.x < 5.5) vM = 7.0; vec4 w = modelMatrix * vec4(m * vec4(position, 1.0), 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `${COMMON}${SKY}${low ? '\n#define TALL 0.8\n#define SEEK 3\n#define LEAF 2\n' : '\n#define TALL 0.8\n'}${LIGHT} varying vec3 vB, vN, vP, vF; varying float vAO; flat varying float vM;
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN), F = normalize(vF); int m = int(vM + 0.5); vec3 n0 = tri(vB * 3.1, F), n1 = tri(vB * 11.0 + 0.2, F), n2 = tri(vB * 42.0 + 0.6, F); float px = length(fwidth(vB)), fine = smoothstep(0.004, 0.001, px); vec3 alb = vec3(0.5), add = vec3(0.0), trans = vec3(0.0); float ro = 0.6, me = 0.0, h = 0.0, sheen = 0.6;
        float scr = smoothstep(0.70, 0.76, n2.x * 0.55 + n1.y * 0.45) * 0.6, grime = smoothstep(0.62, 0.38, n0.x * 0.6 + n1.x * 0.4);
        if (m == 1) { alb = mix(${hx('f0c9a0')}, ${hx('deb084')}, n0.y); alb = mix(alb, ${hx('6b4a31')}, scr * 0.40); alb *= mix(0.62, 1.0, 1.0 - grime * 0.40); ro = 0.40 + 0.26 * n1.z + 0.2 * scr; h = (n0.x - 0.5) * 0.0010; }
        else if (m == 2) { alb = ${hx('2c2522')} * (0.75 + 0.6 * n1.x); ro = 0.55 + 0.25 * n1.y; h = (n2.x - 0.5) * 0.0003; }
        else if (m == 3) { alb = mix(${hx('a59d96')}, ${hx('857a72')}, n1.x); alb = mix(alb, ${hx('4c3a30')}, grime * 0.6); ro = 0.30 + 0.35 * n1.z; me = 0.6; h = 0.0; }
        else if (m == 4) { float nv = max(dot(N, V), 0.0), fr = 0.06 + 0.94 * pow(1.0 - nv, 4.0); vec3 R = reflect(-V, N), T = refract(-V, N, 0.92); vec3 inside = mix(${hx('3a4048')}, ${hx('9aa3ad')}, sat(0.45 + 0.5 * dot(N, normalize(vec3(uSun.x, 0.2, 0.1))))) ; vec3 c = inside * mix(0.75, 1.15, sat(T.y + 0.5)) + sky(R) * fr * 0.9; float sp = max(dot(R, uSun), 0.0); c += uSunCol * (pow(sp, 420.0) * 4.0 + pow(sp, 18.0) * 0.10); c += uSunCol * 0.10 * pow(1.0 - nv, 2.2) * sat(dot(N, uSun) + 0.5); c *= mix(0.6, 1.0, vAO); gl_FragColor = vec4(safe(c), 1.0); return; }
        else if (m == 5) { vec2 q = vB.xy - vec2(0.0, 1.368); float r = length(q) / 0.058, a = atan(q.y, q.x); vec3 iris = mix(${hx('16202c')}, ${hx('5f86a8')}, smoothstep(0.25, 0.5, r) * smoothstep(0.86, 0.62, r)); iris *= 0.75 + 0.5 * step(0.5, fract(a * 6.0)) * step(0.5, r); alb = iris; ro = 0.08; add = ${hx('b4d4ee')} * (smoothstep(0.22, 0.12, r) * 0.42 + smoothstep(0.05, 0.0, abs(r - 0.40)) * 0.45 + smoothstep(0.04, 0.0, abs(r - 0.74)) * 0.30) * (0.85 + 0.15 * sin(uTime * 1.9)); }
        else if (m == 6) { alb = mix(${hx('c58f62')}, ${hx('e4b184')}, n0.y); alb *= 0.80 + 0.35 * n1.z; ro = 0.82; h = (n1.x - 0.5) * 0.0024 + (n2.x - 0.5) * 0.0004; }
        else if (m == 7) { alb = mix(${hx('46301f')}, ${hx('6b4a35')}, n1.x); alb = mix(alb, ${hx('8f6c50')}, scr * 0.4); ro = 0.48 + 0.25 * n1.y; h = (n1.z - 0.5) * 0.0012 + (n2.x - 0.5) * 0.00025; trans = alb * 0.05; }
        else { alb = mix(${hx('9b8570')}, ${hx('7c6856')}, n1.x); ro = 0.8; h = (tri(vB * vec3(30.0, 110.0, 30.0), F).x - 0.5) * 0.0010 * fine + (n1.x - 0.5) * 0.002; }
        N = bumpN(N, vP, h); float ao = 0.84 * vAO * (0.5 + 0.5 * vAO), sh = shadow(vP, N, SHN); vec3 c = shade(alb, N, V, ro, me, ao, sh, trans, sheen) + add; c = safe(c); c *= min(1.0, 1.25 / max(max(c.r, c.g), max(c.b, 0.001))); gl_FragColor = vec4(c, 1.0); }`.replaceAll('SHN', low ? '3' : '14'), u);
  }
  // heel, toe and shin of both legs at any moment of the stride: what the grass feels
  limbs(phase, out) {
    const F = this.head.boneFrames, f = (phase % 1 + 1) % 1 * F, a = Math.floor(f) % F, b = (a + 1) % F, k = f % 1, A = this.frames; [[11, 0.15, 0, 0.055], [11, 0.15, 0, -0.165], [10, 0.137, 0.25, 0], [14, -0.15, 0, 0.055], [14, -0.15, 0, -0.165], [13, -0.137, 0.25, 0]].forEach(([i, x, y, z], n) => { const v = [0, 1, 2].map((r) => { const q = i * 12 + r * 4, g = (c) => A[a * 180 + q + c] * (1 - k) + A[b * 180 + q + c] * k; return g(0) * x + g(1) * y + g(2) * z + g(3); }); out[n].set(...v).applyMatrix4(this.group.matrixWorld); });
  }
  update(dt) {
    this.phase = (this.phase + dt / this.head.period) % 1; const F = this.head.boneFrames, f = this.phase * F, a = Math.floor(f) % F, b = (a + 1) % F, k = f % 1, B = this.uniforms.uBones.value, n = B.length * 4, A = this.frames; for (let i = 0; i < 45; i++) { const q = [0, 1, 2, 3].map((c) => A[a * n + i * 4 + c] * (1 - k) + A[b * n + i * 4 + c] * k); B[i].set(...q); } this.uniforms.uFrame.value = this.phase * this.head.frames;
    this.group.updateMatrixWorld(); this.casters.position.copy(this.group.position); this.casters.updateMatrixWorld();
  }
}
