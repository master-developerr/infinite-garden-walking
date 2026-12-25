// Light, sky, shadow and ground shared by every shader in the scene. Metres; he walks towards HEADING; the camera looks towards -z.
import * as THREE from 'three';

export const HEADING = 0.35;                                  // radians to the right of the view
export const hx = (s) => { const c = new THREE.Color('#' + s); return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`; };   // reference colours, sRGB hex -> linear GLSL
export const SUN = new THREE.Vector3(0.82, 0.33, -0.50).normalize();

export const shared = {
  uTime: { value: 0 }, uScroll: { value: new THREE.Vector2() }, uSun: { value: SUN }, uSunCol: { value: new THREE.Color(3.1, 1.92, 1.20) }, tNoise: { value: null }, tRing: { value: null }, tFlora: { value: null },
  tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uShadowPx: { value: 1 / 2048 }, uPool: { value: new THREE.Vector4(0, 0, 0.001, -9) },   // x, z, radius, water level
  uPower: { value: 0 }, uGlint: { value: new THREE.Vector3(-0.03, 0.195, -1).normalize() }, uClip: { value: -99 }, uDrift: { value: 0 },
};

export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform float uTime, uShadowPx, uPower, uClip, uDrift; uniform vec2 uScroll; uniform vec3 uSun, uSunCol, uGlint; uniform vec4 uPool; uniform sampler2D tNoise, tRing, tShadow; uniform mat4 uShadow;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash1(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 safe(vec3 c) { float s = c.x + c.y + c.z; return s >= 0.0 && s < 1000.0 ? min(c, vec3(7.0)) : vec3(0.06, 0.05, 0.05); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; return texture(tNoise, p.zy).xyz * w.x + texture(tNoise, p.xz).xyz * w.y + texture(tNoise, p.xy).xyz * w.z; }`;

// the ground under the meadow: rises to the right, falls away behind the crest, swells towards the camera, dips at the pool
export const GROUND = /* glsl */`
float ground(vec2 p) { float s = p.x > 0.0 ? 1.7 * tanh(p.x * 0.10) : 1.1 * tanh(p.x * 0.105), d = max(0.0, -p.y - 1.0); s += 0.055 * d - 0.006 * d * d;
  float near = smoothstep(2.2, 5.0, p.y); s += near * mix(0.02, 0.20, smoothstep(-0.6, 0.9, p.x)); vec2 w = p + uScroll; float bump = (textureLod(tNoise, w * 0.031, 0.0).r - 0.5) * 0.34 + (textureLod(tNoise, w * 0.11, 0.0).g - 0.5) * 0.10; s += bump * smoothstep(0.5, 3.0, length(p));
  vec2 q = p - uPool.xy; float r = length(q) / uPool.z, a = atan(q.y, q.x); r *= 1.0 + 0.13 * sin(a * 2.0 + 1.0) + 0.07 * sin(a * 5.0); s = mix(s, uPool.w + 0.02 + 0.04 * r, smoothstep(2.1, 1.05, r)); return s - 0.36 * smoothstep(1.14, 0.55, r); }
vec3 groundN(vec2 p) { float e = 0.12, h = ground(p); return normalize(vec3(h - ground(p + vec2(e, 0)), e, h - ground(p + vec2(0, e)))); }
float poolR(vec2 p) { vec2 q = p - uPool.xy; float a = atan(q.y, q.x); return length(q) / uPool.z * (1.0 + 0.13 * sin(a * 2.0 + 1.0) + 0.07 * sin(a * 5.0)); }
// where things grow, fixed to the soil: x = pink heather, y = ochre heather, z = lushness
vec3 growth(vec2 w) { vec3 a = textureLod(tNoise, w * vec2(0.021, 0.043) + 0.13, 0.0).xyz, b = textureLod(tNoise, w * vec2(0.083, 0.13) + 0.41, 0.0).xyz; float p = a.x * 0.62 + b.y * 0.38, o = a.y * 0.6 + b.z * 0.4; float y = smoothstep(0.585, 0.66, o); return vec3(smoothstep(0.485, 0.625, p) * (1.0 - y), y, a.z * 0.5 + b.x * 0.5); }`;

export const SKY = /* glsl */`
const mat3 RING = mat3(16.83311, 6.2254, 5.33565, 13.23306, 22.39077, 6.67909, -1.59255, -3.47084, 1.0);
// the ring as a tilted disc: x = radius (1 inner edge, 1.5 outer), y = angle, z = 1 where the disc is in front of us
vec3 ringAt(vec3 d) { if (d.z > -0.05) return vec3(9.0, 0.0, 0.0); vec3 q = RING * vec3(d.xy / -d.z, 1.0); if (q.z < 0.02) return vec3(9.0, 0.0, 0.0); return vec3(length(q.xy) / q.z, atan(q.y, q.x), 1.0); }
vec3 ringLight(vec3 R, float px, out float cover) { float r = R.x, u = (r - 0.94) / 0.62; cover = 0.0; if (r < 0.9 || r > 1.6) return vec3(0.0);
  float a = R.y / 6.2831853; vec3 c = textureLod(tRing, vec2(u, 0.5), 0.0).rgb * 0.6; float soft = 1.0 / (1.0 + px * px * 90000.0);
  // hundreds of fine ringlets, and ice streaming round: inner lanes overtake outer ones
  #define LINE(k, row) (textureLod(tNoise, vec2(r * k, row), max(0.0, log2(px * k * 512.0))) - 0.5)
  float fine = LINE(2.3, 0.31).r * 0.9 + LINE(5.1, 0.77).g * 1.1 + LINE(11.0, 0.13).b * 1.2 + LINE(19.0, 0.52).r * 1.2;
  float t = uTime, lane = floor(r * 46.0), mixl = smoothstep(0.35, 0.65, fract(r * 46.0)); float sp0 = 0.0125 / pow(lane / 46.0, 1.5) * (0.8 + 0.4 * hash1(lane)), sp1 = 0.0125 / pow((lane + 1.0) / 46.0, 1.5) * (0.8 + 0.4 * hash1(lane + 1.0));
  float s0 = textureLod(tNoise, vec2((a - t * sp0) * 3.0 + hash1(lane), r * 9.0), 0.0).r, s1 = textureLod(tNoise, vec2((a - t * sp1) * 3.0 + hash1(lane + 1.0), r * 9.0), 0.0).r; float flow = mix(s0, s1, mixl) - 0.5;
  float swell = textureLod(tNoise, vec2((a - t * 0.0085) * 2.0, r * 0.7), 0.0).g - 0.5;
  c *= max(0.0, 1.0 + fine * 1.15 + flow * 0.75 + swell * 0.6); float ig = smoothstep(0.0, 0.62, fract(a * 6.0 - t * 0.16)); c *= 1.0 + 0.10 * ig * (1.0 - ig) * 4.0;
  // a breath of colour travelling along the bands
  float h = r * 9.0 - a * 7.0 + t * 0.22; c *= 1.0 + vec3(0.03, 0.07, 0.10) * cos(h + vec3(0.0, 2.1, 4.2));
  cover = smoothstep(0.985, 1.004, r) * smoothstep(1.512, 1.485, r); c *= mix(0.25, 1.0, cover); return c * (1.0 + uPower * 0.75); }
vec3 skyBase(vec3 d) { float e = d.y / max(0.05, length(d.xz)); vec3 R = ringAt(d); float inside = 1.0 - smoothstep(0.9, 1.5, R.x); vec3 c = mix(${hx('deaa9c')}, ${hx('cda59c')}, smoothstep(0.10, 0.34, e) ); c = mix(c, ${hx('deaa9c')}, inside * 0.9);
  c = mix(c, ${hx('f0b69e')}, smoothstep(0.23, 0.10, e)); c = mix(c, ${hx('c79a90')}, smoothstep(0.06, -0.05, e)); c = mix(c, ${hx('a8868c')} * 0.8, smoothstep(0.1, 0.9, d.z)); return c * mix(1.0, 0.86, smoothstep(0.3, 0.9, d.y)); }
vec3 glint(vec3 d) { float a = acos(clamp(dot(d, uGlint), -1.0, 1.0)); return vec3(1.0, 0.86, 0.74) * uPower * (0.0009 / (a * a + 0.00006 + 0.0012 * uPower) * 0.5 + 0.11 * exp(-a * 4.0) * uPower); }
vec3 sky(vec3 d, float px) { vec3 c = skyBase(d); float cv; vec3 R = ringAt(d); vec3 ring = ringLight(R, px, cv); float e = d.y / max(0.05, length(d.xz)); ring *= smoothstep(0.075, 0.25, e + 0.06 * (textureLod(tNoise, vec2(d.x * 1.4 + uTime * 0.0012, e * 3.0), 0.0).r - 0.5)); c += ring * vec3(0.98, 0.76, 0.90);
  // thin warm cloud low over the valley, two layers sliding at different speeds
  vec2 g = vec2(atan(d.x, -d.z), e); float w1 = textureLod(tNoise, g * vec2(1.1, 3.3) + vec2(uTime * 0.0016, 0.0), 0.0).g, w2 = textureLod(tNoise, g * vec2(2.6, 6.5) + vec2(uTime * 0.0031, 0.3), 0.0).r, w3 = textureLod(tNoise, g * vec2(7.0, 13.0) + vec2(uTime * 0.005, 0.1), 0.0).b; float cl = smoothstep(0.46, 0.80, w1 * 0.55 + w2 * 0.32 + w3 * 0.16) * smoothstep(0.30, 0.15, e) * smoothstep(0.02, 0.10, e);
  c = mix(c, ${hx('ffc9ae')} * 1.05, cl * 0.62); return c + glint(d); }
vec3 skySoft(vec3 d) { vec3 c = skyBase(d); vec3 R = ringAt(d); c += vec3(0.27, 0.19, 0.10) * smoothstep(0.85, 1.15, R.x) * smoothstep(1.65, 1.35, R.x); if (d.y < 0.0) c = mix(c, ${hx('6d5058')} * 0.55, smoothstep(0.0, -0.25, d.y)); float s = max(dot(d, uSun), 0.0); return c + uSunCol * (0.10 * pow(s, 6.0)) + glint(d) * 0.5; }`;

export const LIGHT = /* glsl */`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// sun shadow whose edge widens with distance from what casts it
#ifndef SEEK
#define SEEK 6
#endif
float shadow(vec3 P, vec3 N, int n) { vec4 q = uShadow * vec4(P + N * 0.018, 1.0); vec3 s = q.xyz * 0.5 + 0.5; if (abs(q.x) > 0.98 || abs(q.y) > 0.98 || s.z > 1.0) return 1.0; float turn = 6.2831853 * ign(gl_FragCoord.xy), block = 0.0, cnt = 0.0; s.z -= 0.0009;
  for (int i = 0; i < SEEK; i++) { float r = sqrt((float(i) + 0.5) / float(SEEK)) * 0.016, t = float(i) * 2.39996 + turn, z = textureLod(tShadow, s.xy + r * vec2(cos(t), sin(t)), 0.0).r; if (z < s.z) { block += z; cnt += 1.0; } } if (cnt < 0.5) return 1.0;
  float w = clamp((s.z - block / cnt) * 0.055, 1.3 * uShadowPx, 0.016), lit = 0.0; for (int i = 0; i < n; i++) { float r = sqrt((float(i) + 0.5) / float(n)) * w, t = float(i) * 2.39996 + turn; lit += step(s.z, textureLod(tShadow, s.xy + r * vec2(cos(t), sin(t)), 0.0).r); } return lit / float(n); }
vec3 ambient(vec3 n) { vec3 up = vec3(0.40, 0.385, 0.49), side = vec3(0.265, 0.25, 0.32), low = vec3(0.115, 0.082, 0.085); vec3 c = mix(side, up, sat(n.y)); c = mix(c, low, sat(-n.y * 1.1)); c *= 0.80 + 0.26 * n.x * 0.6 - 0.20 * n.z; return c * (1.0 + uPower * 0.8); }
vec3 glintLight(vec3 N, vec3 V, float wrap) { return vec3(1.0, 0.85, 0.72) * uPower * 1.6 * sat((dot(N, uGlint) + wrap) / (1.0 + wrap)); }
// GGX sun + sky mirror + Fresnel rim. trans = light passing through thin or fuzzy matter
vec3 shade(vec3 alb, vec3 N, vec3 V, float rough, float metal, float ao, float sh, vec3 trans, float sheen) { float nl = dot(N, uSun), nv = max(dot(N, V), 0.04); vec3 H = normalize(uSun + V); float nh = max(dot(N, H), 0.0), vh = max(dot(V, H), 0.0), a = rough * rough, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * d * d), k = a * 0.5, l = max(nl, 0.0), G = 0.25 / ((l * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), alb, metal), F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0), diff = alb * (1.0 - metal); float fr = pow(1.0 - nv, 5.0); vec3 Fa = F0 + (max(vec3(1.0 - rough), F0) - F0) * fr; vec3 R = reflect(-V, N), env = mix(skySoft(R), ambient(R), rough * rough) * sat(ao * 1.25);
  vec3 c = uSunCol * sh * (diff * l * 0.86 + min(D * G, 5.0) * F * l * smoothstep(0.12, 0.55, ao)) + diff * ambient(N) * ao + env * Fa * mix(1.0, 0.55, rough);
  float back = max(-nl + 0.25, 0.0) * 0.8; c += uSunCol * trans * (back * mix(0.35, 1.0, sh) + 0.6 * pow(max(dot(-V, uSun), 0.0), 3.0)) * sat(ao * 1.2);
  float rim = pow(1.0 - nv, 3.2) * sat(dot(N, normalize(uSun + vec3(0.0, 0.25, 0.0))) * 0.8 + 0.35); c += (uSunCol * 0.34 * mix(0.25, 1.0, sh) + skySoft(R) * 0.16) * rim * sheen * ao; return c + diff * glintLight(N, V, 0.3) * ao; }
// the same light for blades and petals on small graphics chips: no mirror lookups, one wide highlight
vec3 shadeLite(vec3 alb, vec3 N, vec3 V, float ao, float sh, vec3 trans, float sheen) { float nl = dot(N, uSun), nv = max(dot(N, V), 0.04), l = max(nl, 0.0), nh = max(dot(N, normalize(uSun + V)), 0.0), h2 = nh * nh, h8 = h2 * h2 * h2 * h2, f = 1.0 - nv, f2 = f * f; vec3 up = ambient(N), air = vec3(0.62, 0.42, 0.36);
  vec3 c = uSunCol * sh * l * (alb * 0.86 + 0.045 * h8) + alb * up * ao + air * (0.012 + 0.10 * f2 * f2) * ao; float b = max(dot(-V, uSun), 0.0); c += uSunCol * trans * (max(-nl + 0.25, 0.0) * 0.8 * mix(0.35, 1.0, sh) + 0.6 * b * b * b) * sat(ao * 1.2);
  c += (uSunCol * 0.34 * mix(0.25, 1.0, sh) + air * 0.16) * f2 * f * sat(nl * 0.8 + 0.42) * sheen * ao; return c + alb * glintLight(N, V, 0.3) * ao; }
vec3 bumpN(vec3 N, vec3 P, float h) { vec3 sx = dFdx(P), sy = dFdy(P), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - g + N * 1e-9); }
// light thrown up by the pool: moving net of bright lines
float caustic(vec2 p) { vec2 w = p * 0.55; float t = uTime * 0.05, a = textureLod(tNoise, w + vec2(t, t * 0.6), 1.0).r, b = textureLod(tNoise, w * 1.31 - vec2(t * 0.8, t) + 0.4, 1.0).g; return pow(1.0 - min(1.0, abs(a - b) * 5.5), 5.0); }
vec3 poolLight(vec3 P, vec3 N) { if (uPool.z < 0.01) return vec3(0.0); vec3 q = P - vec3(uPool.x, uPool.w, uPool.y); float d = length(q.xz) / uPool.z; if (d > 2.9) return vec3(0.0); float near = smoothstep(2.9, 0.7, d) * exp(-max(q.y, 0.0) * 0.9); return uSunCol * vec3(1.0, 0.95, 0.9) * near * caustic(vec2(P.x + P.z * 0.4, P.y * 0.9 + P.z)) * 0.20 * sat(0.55 - N.y * 0.5 + 0.2); }`;

export const FAR = 9000;
export const canvasTex = (t, wrap = THREE.RepeatWrapping) => Object.assign(t, { wrapS: wrap, wrapT: wrap, colorSpace: THREE.NoColorSpace });

// Ground height, growth and wind on a grid that is fixed to the soil, not to the camera: a plant always reads the same spot, so
// nothing about it changes while he walks past. The grid wraps round like a tyre; new ground is laid where old ground falls behind.
export const FIELD = { x: -14.4, z: -18.8, w: 28.8, n: 256 };
Object.assign(shared, { tFieldA: { value: null }, tFieldB: { value: null }, tFieldS: { value: null }, uPixel: { value: 0.001 } });
const F1 = (v) => v.toFixed(4), WRAP = `fract((p + uScroll) / ${F1(FIELD.w)})`;
// A = height, growth. B = wind speed (m/s), distance to the pool, colour patches, light patches. sway = how far the plants lean (xy) and how fast they are moving (zw)
export const FIELD_GLSL = `uniform sampler2D tFieldA, tFieldB, tFieldS; uniform float uPixel; vec4 fieldA(vec2 p) { return textureLod(tFieldA, ${WRAP}, 0.0); } vec4 fieldB(vec2 p) { return textureLod(tFieldB, ${WRAP}, 0.0); } vec4 sway(vec2 p) { return textureLod(tFieldS, ${WRAP}, 0.0); }`;
// A breeze of about 2 m/s from the left. Gusts are carried along by it, wider than they are deep, the big ones faster than the small: the waves you see crossing a field.
const WIND = `const vec2 DOWN = vec2(0.9487, 0.3162);
  vec3 breeze(vec2 w) { vec2 q = vec2(dot(w, DOWN), dot(w, vec2(-DOWN.y, DOWN.x))); float t = uTime;
    float big = (textureLod(tNoise, vec2(q.x - 2.7 * t, q.y * 0.42 + 0.10 * t) / 19.0, 2.0).r - 0.5) / 0.19, mid = (textureLod(tNoise, vec2(q.x - 2.0 * t, q.y * 0.55 - 0.16 * t) / 8.3 + 0.37, 2.0).r - 0.5) / 0.19, veer = (textureLod(tNoise, vec2(q.x - 1.5 * t, q.y + 0.2 * t) / 13.0 + 0.71, 2.0).r - 0.5) / 0.19;
    float speed = max(0.15, 2.0 + 0.95 * big + 0.50 * mid), a = 0.30 * veer; return vec3(mat2(cos(a), sin(a), -sin(a), cos(a)) * DOWN * speed, speed); }`;
export class Field {
  constructor() {
    const rt = () => new THREE.WebGLRenderTarget(FIELD.n, FIELD.n, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); this.a = rt(); this.b = rt(); this.now = rt(); this.old = rt(); this.t = null;
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const u = { ...shared, tOld: { value: null }, uDt: { value: 0 }, uLeg: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) } }; for (const k of ['tFieldA', 'tFieldB', 'tFieldS']) delete u[k]; this.u = u;
    const m = (f) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `${COMMON}${GROUND}${WIND} uniform sampler2D tOld; uniform float uDt; uniform vec4 uLeg[4]; void main() { vec2 base = uScroll + vec2(${F1(FIELD.x)}, ${F1(FIELD.z)}), p = vec2(${F1(FIELD.x)}, ${F1(FIELD.z)}) + mod(gl_FragCoord.xy * ${(FIELD.w / FIELD.n).toFixed(6)} - base, ${F1(FIELD.w)}), w = p + uScroll; ${f} }` });
    this.ma = m('gl_FragColor = vec4(ground(p), growth(w));'); this.mb = m('gl_FragColor = vec4(breeze(w).z, min(poolR(p), 9.0), textureLod(tNoise, w * 0.06, 0.0).g, smoothstep(0.36, 0.58, textureLod(tNoise, w * vec2(0.055, 0.11) + 0.7, 0.0).b));');
    // every spot is a springy stem with some damping: the air drags it over (force grows with the square of the speed it feels), it lags, overshoots and swings back
    this.ms = m(`vec4 s = texelFetch(tOld, ivec2(gl_FragCoord.xy), 0); vec3 air = breeze(w); float h = uDt * 0.5;
      // his boots and trouser legs shoulder the plants aside: uLeg = place, height of the sole, then speed over the ground; let go, the stems swing back and settle
      vec2 shove = vec2(0.0); for (int i = 0; i < 4; i += 2) { vec2 d = p - uLeg[i].xy; float l = length(d), near = smoothstep(0.62, 0.06, l), deep = clamp(1.0 - uLeg[i].z / 0.24, 0.0, 1.0); shove += d / max(l, 0.04) * near * (0.35 + 0.85 * deep) + uLeg[i + 1].xy * near * near * 0.16; }
      for (int i = 0; i < 2; i++) { vec2 feel = air.xy - s.zw * 0.25; vec2 pull = feel * length(feel) * 0.072 + shove - s.xy; s.zw += h * (34.0 * pull - 3.0 * s.zw); s.xy += h * s.zw; } gl_FragColor = clamp(s, -4.0, 4.0);`);
    shared.tFieldA.value = this.a.texture; shared.tFieldB.value = this.b.texture;
  }
  pass(r, m, t) { this.quad.material = m; r.setRenderTarget(t); r.render(this.scene, this.cam); }
  blow(r, dt) { [this.now, this.old] = [this.old, this.now]; this.u.tOld.value = this.old.texture; this.u.uDt.value = dt; this.pass(r, this.ms, this.now); shared.tFieldS.value = this.now.texture; }
  settle(r) { const t = shared.uTime, end = t.value; for (let i = 75; i >= 0; i--) { t.value = end - i / 30; this.blow(r, 1 / 30); } this.t = end; }       // three seconds of wind before the first look
  render(r) { const t = shared.uTime.value; if (this.t === null || Math.abs(t - this.t) > 1) this.settle(r); else if (t > this.t) this.blow(r, Math.min(t - this.t, 0.05)); this.t = t; this.pass(r, this.ma, this.a); this.pass(r, this.mb, this.b); }
}
