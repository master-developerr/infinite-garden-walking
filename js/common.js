// Light, sky, shadow and ground shared by every shader in the scene. Metres; he walks towards HEADING; the camera looks towards -z.
import * as THREE from 'three';

export const HEADING = 0.35;                                  // radians to the right of the view
export const hx = (s) => { const c = new THREE.Color('#' + s); return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`; };   // reference colours, sRGB hex -> linear GLSL
export const SUN = new THREE.Vector3(0.80, 0.56, -0.22).normalize();

export const shared = {
  uTime: { value: 0 }, uScroll: { value: new THREE.Vector2() }, uSun: { value: SUN }, uSunCol: { value: new THREE.Color(1.86, 1.74, 1.54) }, tNoise: { value: null }, tFlora: { value: null }, tLeaf: { value: null }, uLeaf: { value: new THREE.Matrix4() }, uLeafAt: { value: new THREE.Vector2() }, uEye: { value: new THREE.Vector3() }, uJit: { value: 0 }, uPool: { value: new THREE.Vector4(0, 0, 0.001, -9) },       // tLeaf = sun shadow of the flowers; uPool = x, z, radius, water level
  tShadow: { value: null }, uShadow: { value: new THREE.Matrix4() }, uShadowPx: { value: 1 / 2048 },
};

export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
uniform float uTime, uShadowPx, uJit; uniform vec2 uScroll, uLeafAt; uniform vec3 uSun, uSunCol, uEye; uniform vec4 uPool; uniform sampler2D tNoise, tShadow, tLeaf; uniform mat4 uShadow, uLeaf;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 safe(vec3 c) { float s = c.x + c.y + c.z; return s >= 0.0 && s < 1000.0 ? min(c, vec3(7.0)) : vec3(0.06, 0.05, 0.05); }
float sat(float x) { return clamp(x, 0.0, 1.0); }
vec3 tri(vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; return texture(tNoise, p.zy).xyz * w.x + texture(tNoise, p.xz).xyz * w.y + texture(tNoise, p.xy).xyz * w.z; }`;

// the ground under the meadow: rises to the right, falls away behind the crest, swells towards the camera, dips at the pool
export const GROUND = /* glsl */`
float poolR(vec2 p) { vec2 q = p - uPool.xy; float a = atan(q.y, q.x + 0.00001); return length(q) / uPool.z * (1.0 + 0.13 * sin(a * 2.0 + 1.0) + 0.07 * sin(a * 5.0)); }
float ground(vec2 p) { float s = p.x > 0.0 ? 1.7 * tanh(p.x * 0.10) : 1.1 * tanh(p.x * 0.105), d = max(0.0, -p.y - 1.0); s += 0.055 * d - 0.006 * d * d;
  float near = smoothstep(2.2, 5.0, p.y); s += near * mix(0.02, 0.20, smoothstep(-0.6, 0.9, p.x)); vec2 w = p + uScroll; float bump = (textureLod(tNoise, w * 0.031, 0.0).r - 0.5) * 0.34 + (textureLod(tNoise, w * 0.11, 0.0).g - 0.5) * 0.10; s += bump * smoothstep(0.5, 3.0, length(p));
  float r = poolR(p); if (r > 2.1) return s; s = mix(s, uPool.w + 0.02 + 0.04 * r, smoothstep(2.1, 1.05, r)); return s - 0.36 * smoothstep(1.14, 0.55, r); }
vec3 groundN(vec2 p) { float e = 0.12, h = ground(p); return normalize(vec3(h - ground(p + vec2(e, 0)), e, h - ground(p + vec2(0, e)))); }
// where things grow, fixed to the soil: x = pink heather, y = ochre heather, z = lushness
vec3 growth(vec2 w) { vec3 a = textureLod(tNoise, w * vec2(0.021, 0.043) + 0.13, 0.0).xyz, b = textureLod(tNoise, w * vec2(0.083, 0.13) + 0.41, 0.0).xyz; float p = a.x * 0.62 + b.y * 0.38, o = a.y * 0.6 + b.z * 0.4; float y = smoothstep(0.585, 0.66, o); return vec3(smoothstep(0.485, 0.625, p) * (1.0 - y), y, a.z * 0.5 + b.x * 0.5); }`;

// a white studio round the meadow: soft white from above and all sides, green thrown back from the grass
export const SKY = /* glsl */`
vec3 skySoft(vec3 d) { vec3 c = mix(vec3(0.74, 0.77, 0.82), vec3(0.98, 1.0, 1.04), sat(d.y * 1.2)); c = mix(c, vec3(0.16, 0.22, 0.10), smoothstep(0.02, -0.22, d.y)); float s = max(dot(d, uSun), 0.0); return c + uSunCol * 0.10 * s * s * s * s * s * s; }
// what the visor and polished parts mirror: the white room, darker towards the back so that round shapes read, and the flower field below
vec3 sky(vec3 d) { vec3 c = mix(vec3(0.42, 0.46, 0.52), vec3(1.05), smoothstep(-0.1, 0.75, d.y + 0.35 * d.x)); vec3 field = mix(vec3(0.10, 0.20, 0.05), vec3(0.72, 0.24, 0.16), smoothstep(0.52, 0.66, textureLod(tNoise, vec2(d.x, d.z) / max(0.08, -d.y) * 0.22 + uScroll * 0.05, 0.0).r)); return mix(c, field, smoothstep(0.02, -0.06, d.y)); }`;

export const LIGHT = /* glsl */`
// light thrown up by the pool: a moving net of bright lines
float caustic(vec2 p) { vec2 w = p * 0.55; float t = uTime * 0.05, a = textureLod(tNoise, w + vec2(t, t * 0.6), 1.0).r, b = textureLod(tNoise, w * 1.31 - vec2(t * 0.8, t) + 0.4, 1.0).g; return pow(1.0 - min(1.0, abs(a - b) * 5.5), 5.0); }
vec3 poolLight(vec3 P, vec3 N) { vec3 q = P - vec3(uPool.x, uPool.w, uPool.y); float d = length(q.xz) / uPool.z; if (d > 2.6) return vec3(0.0); float near = smoothstep(2.6, 0.8, d) * exp(-max(q.y, 0.0) * 1.2); return uSunCol * near * caustic(vec2(P.x + uScroll.x + P.z * 0.4, P.y * 0.9 + P.z + uScroll.y)) * 0.55 * sat(0.75 - N.y * 0.5); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
// sun shadow whose edge widens with distance from what casts it
// LIFT: how near a leaf may stand and still throw a shadow; TALL: height above which no flower reaches
#ifndef LIFT
#define LIFT 0.010
#endif
#ifndef TALL
#define TALL 9.0
#endif
#ifndef LEAF
#define LEAF 3
#endif
#ifndef SEEK
#define SEEK 6
#endif
// what the flowers throw on each other, on the grass and on him: soft at the rim like the sun's disc
float leafShadow(vec3 P, vec3 N) { vec2 d = uScroll - uLeafAt; vec4 q = uLeaf * vec4(P + vec3(d.x, 0.0, d.y) + uSun * LIFT + N * 0.004, 1.0); vec3 s = q.xyz * 0.5 + 0.5; float out_ = smoothstep(0.86, 0.99, max(abs(q.x), abs(q.y))); if (out_ >= 1.0) return 0.80; float turn = 6.2831853 * ign(gl_FragCoord.yx + 17.0 + uJit), lit = 0.0;
  for (int i = 0; i < LEAF; i++) { float r = sqrt((float(i) + 0.5) / float(LEAF)) * 0.0030, t = float(i) * 2.39996 + turn; lit += step(s.z, textureLod(tLeaf, s.xy + r * vec2(cos(t), sin(t) * 1.6), 0.0).r); } return mix(lit / float(LEAF), 0.80, out_); }
float himShadow(vec3 P, vec3 N, int n) { vec4 q = uShadow * vec4(P + N * 0.018, 1.0); vec3 s = q.xyz * 0.5 + 0.5; if (abs(q.x) > 0.98 || abs(q.y) > 0.98 || s.z > 1.0) return 1.0; float turn = 6.2831853 * ign(gl_FragCoord.xy + uJit), block = 0.0, cnt = 0.0; s.z -= 0.0009;
  for (int i = 0; i < SEEK; i++) { float r = sqrt((float(i) + 0.5) / float(SEEK)) * 0.016, t = float(i) * 2.39996 + turn, z = textureLod(tShadow, s.xy + r * vec2(cos(t), sin(t)), 0.0).r; if (z < s.z) { block += z; cnt += 1.0; } } if (cnt < 0.5) return 1.0;
  float w = clamp((s.z - block / cnt) * 0.055, 1.3 * uShadowPx, 0.016), lit = 0.0; for (int i = 0; i < n; i++) { float r = sqrt((float(i) + 0.5) / float(n)) * w, t = float(i) * 2.39996 + turn; lit += step(s.z, textureLod(tShadow, s.xy + r * vec2(cos(t), sin(t)), 0.0).r); } return lit / float(n); }
float shadow(vec3 P, vec3 N, int n) { float s = himShadow(P, N, n); if (P.y < TALL) s *= leafShadow(P, N); return s; }
vec3 ambient(vec3 n) { vec3 up = vec3(0.52, 0.55, 0.60), side = vec3(0.34, 0.36, 0.39), low = vec3(0.12, 0.16, 0.08); vec3 c = mix(side, up, sat(n.y)); c = mix(c, low, sat(-n.y * 1.1)); return c * (0.92 + 0.14 * n.x); }
// GGX sun + sky mirror + Fresnel rim. trans = light passing through thin or fuzzy matter
vec3 shade(vec3 alb, vec3 N, vec3 V, float rough, float metal, float ao, float sh, vec3 trans, float sheen) { float nl = dot(N, uSun), nv = max(dot(N, V), 0.04); vec3 H = normalize(uSun + V); float nh = max(dot(N, H), 0.0), vh = max(dot(V, H), 0.0), a = rough * rough, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * d * d), k = a * 0.5, l = max(nl, 0.0), G = 0.25 / ((l * (1.0 - k) + k) * (nv * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), alb, metal), F = F0 + (1.0 - F0) * pow(1.0 - vh, 5.0), diff = alb * (1.0 - metal); float fr = pow(1.0 - nv, 5.0); vec3 Fa = F0 + (max(vec3(1.0 - rough), F0) - F0) * fr; vec3 R = reflect(-V, N), env = mix(skySoft(R), ambient(R), rough * rough) * sat(ao * 1.25);
  vec3 c = uSunCol * sh * (diff * l * 0.86 + min(D * G, 5.0) * F * l * smoothstep(0.12, 0.55, ao)) + diff * ambient(N) * ao + env * Fa * mix(1.0, 0.55, rough);
  float back = max(-nl + 0.25, 0.0) * 0.8; c += uSunCol * trans * (back * mix(0.35, 1.0, sh) + 0.6 * pow(max(dot(-V, uSun), 0.0), 3.0)) * sat(ao * 1.2);
  float rim = pow(1.0 - nv, 3.2) * sat(dot(N, normalize(uSun + vec3(0.0, 0.25, 0.0))) * 0.8 + 0.35); c += (uSunCol * 0.34 * mix(0.25, 1.0, sh) + skySoft(R) * 0.16) * rim * sheen * ao; return c; }
// the same light for blades and petals on small graphics chips: no mirror lookups, one wide highlight
vec3 shadeLite(vec3 alb, vec3 N, vec3 V, float ao, float sh, vec3 trans, float sheen) { float nl = dot(N, uSun), nv = max(dot(N, V), 0.04), l = max(nl, 0.0), nh = max(dot(N, normalize(uSun + V)), 0.0), h2 = nh * nh, h8 = h2 * h2 * h2 * h2, f = 1.0 - nv, f2 = f * f; vec3 up = ambient(N), air = vec3(0.60, 0.64, 0.68);
  vec3 c = uSunCol * sh * l * (alb * 0.86 + 0.045 * h8) + alb * up * ao + air * (0.012 + 0.10 * f2 * f2) * ao; float b = max(dot(-V, uSun), 0.0); c += uSunCol * trans * (max(-nl + 0.25, 0.0) * 0.8 * mix(0.35, 1.0, sh) + 0.6 * b * b * b) * sat(ao * 1.2);
  c += (uSunCol * 0.34 * mix(0.25, 1.0, sh) + air * 0.16) * f2 * f * sat(nl * 0.8 + 0.42) * sheen * ao; return c; }
// petals and blades: a waxy skin over flesh that light passes through. trans = the colour that comes out on the far side
vec3 leafLit(vec3 alb, vec3 N, vec3 V, float rough, float ao, float sh, vec3 trans, float gloss, vec3 P) { float nl = dot(N, uSun), nv = max(abs(dot(N, V)), 0.05), l = max(nl, 0.0), wrap = sat((nl + 0.30) / 1.30); vec3 H = normalize(uSun + V); float nh = max(dot(N, H), 0.0), vh = max(dot(V, H), 0.0), a = rough * rough, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (3.14159 * d * d), f = 1.0 - nv, f2 = f * f, f5 = f2 * f2 * f;
  vec3 sun = uSunCol * sh, c = sun * alb * mix(l, wrap * wrap, 0.35) * 0.92; c += sun * trans * (sat(-nl + 0.12) * 0.95 + 0.55 * pow(sat(dot(-V, uSun)), 3.0) + 0.10);       // subsurface: glows when lit from behind
  c += alb * ambient(N) * mix(vec3(0.50, 0.58, 0.36) * ao, vec3(1.0), ao) * ao + trans * ambient(-N) * 0.30 * ao;       // shade inside the leaves is green, not grey
  c += sun * min(D * 0.25 / (l * nv + 0.12), 3.0) * (0.04 + 0.96 * pow(1.0 - vh, 5.0)) * l * gloss * smoothstep(0.1, 0.6, ao); c += vec3(0.80, 0.86, 0.94) * (0.035 + 0.55 * f5) * (1.0 - rough * 0.7) * sat(N.y * 0.5 + 0.6) * ao * gloss;
  c += uSunCol * f2 * f * sat(dot(N, uSun) + 0.45) * mix(0.3, 1.0, sh) * 0.16 * ao; return c + poolLight(P, N) * alb; }
vec3 bumpN(vec3 N, vec3 P, float h) { vec3 sx = dFdx(P), sy = dFdy(P), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * N - g + N * 1e-9); }`;

// the same light worked out at the corners of far-off plants instead of in every pixel: no screen derivatives there, and chance taken from the spot itself
export const CORNERS = LIGHT.replace(/vec3 bumpN\([\s\S]*$/, '').replaceAll('gl_FragCoord.xy + uJit', 'P.xz * 913.0').replaceAll('gl_FragCoord.yx + 17.0 + uJit', 'P.zx * 577.0');

export const canvasTex = (t, wrap = THREE.RepeatWrapping) => Object.assign(t, { wrapS: wrap, wrapT: wrap, colorSpace: THREE.NoColorSpace });

// Ground height, growth and wind on a grid that is fixed to the soil, not to the camera: a plant always reads the same spot, so
// nothing about it changes while he walks past. The grid wraps round like a tyre; new ground is laid where old ground falls behind.
export const FIELD = { x: -14.4, z: -18.8, w: 28.8, n: 256 };
Object.assign(shared, { tFieldA: { value: null }, tFieldB: { value: null }, tFieldS: { value: null }, uPixel: { value: 0.001 } });
const F1 = (v) => v.toFixed(4), WRAP = `fract((p + uScroll) / ${F1(FIELD.w)})`;
// A = height, growth. B = colour patches, the clearing in front of the pool, distance to the pool, light patches. sway = how far the plants lean (xy) and how fast they are moving (zw)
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
    this.ma = m('gl_FragColor = vec4(ground(p), growth(w));'); this.mb = m('gl_FragColor = vec4(textureLod(tNoise, w * 0.05, 3.5).g, min(min(poolR(p - vec2(0.18, 0.75)), poolR(p - vec2(0.34, 1.5)) + 0.05), poolR(p) + 0.1), min(poolR(p), 9.0), textureLod(tNoise, w * vec2(0.052, 0.074) + 0.31, 2.0).b * 0.7 + textureLod(tNoise, w * 0.17 + 0.6, 0.0).r * 0.3);');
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
  render(r) { const t = shared.uTime.value; if (this.t === null || Math.abs(t - this.t) > 1) this.settle(r); else if (t > this.t) this.blow(r, Math.min(t - this.t, 0.05)); this.t = t; this.pass(r, this.ma, this.a); const s = shared.uScroll.value; if (!this.laid || this.pool !== shared.uPool.value.id || this.laid.distanceToSquared(s) > 0.25) { this.laid = s.clone(); this.pool = shared.uPool.value.id; this.pass(r, this.mb, this.b); } }       // the patches never change where they lie: new ones only every half metre
}
