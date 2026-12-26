// Tulips, modelled: six cupped petals in two whorls, stamens, a round stem and folded leaves. Every plant of a tile is its own shape.
// Built once when the page opens; the shader only bends, scales and lights them.
import * as THREE from 'three';
import { COMMON, CORNERS, FIELD_GLSL, LIGHT, SKY, hx } from './common.js';
import { TREAD_GLSL } from './tread.js';

const { sin, cos, PI, pow, abs, min, max, exp, hypot, floor } = Math, mix = (a, b, t) => a + (b - a) * t, sat = (t) => min(1, max(0, t)), smooth = (a, b, t) => { t = sat((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const maker = (seed) => (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
const PART = { stem: 0, leaf: 1, outer: 2, inner: 3, heart: 4 };

// one petal as a surface: u across (-1..1), v from the base to the tip
function petal(f, k) {
  const { R, H, open, turn, inner, wob } = f, x = sat((k.v - 0.5) / 0.5), v = k.v, u = k.u;
  let r = R * (0.15 + 0.85 * pow(sin(min(v / 0.52, 1) * PI / 2), 0.85)); r *= 1 - mix(0.52, -0.42, open) * pow(x, 1.7); if (!inner) r *= 1.07;
  const wide = R * 1.12 * (v < 0.5 ? mix(0.40, 1, smooth(0, 0.5, v)) : max(0.035, pow(1 - pow(x, 2.3), 0.72))), a = u * min(1.2, wide / max(r, R * 0.42));
  r *= 1 + (inner ? -0.09 : 0.02 + 0.07 * open) * u * u * smooth(0.1, 0.6, v); r -= R * 0.075 * exp(-u * u * 22) * sin(PI * v); r += R * 0.05 * sin(u * 4.6 + wob * 9 + v * 3.5) * v * v;
  const y = H * (pow(v, 1.22) - 0.05 * u * u * v - 0.16 * open * pow(x, 2)) + R * 0.03 * sin(u * 6 + wob * 20) * v * v; return [r * cos(turn + a), y, r * sin(turn + a)];
}
// a leaf: clasps the stem, folded along its middle, arching out
function leaf(f, k) {
  const { L, W, arch, turn, twist } = f, { u, v } = k, w = W * pow(sin(PI * pow(mix(0.07, 0.995, v), 0.72)), 0.85), c = cos(turn), s = sin(turn), out = 0.004 + L * arch * pow(v, 1.9) + w * 0.62 * abs(u) ** 1.5 * (1 - 0.55 * v), t = twist * v * v, across = u * w;
  return [c * out - s * across * cos(t), L * (v - 0.55 * arch * pow(v, 2.4)) + across * sin(t) + 0.0016 * sin(v * 17 + turn * 5) * u * v, s * out + c * across * cos(t)];
}

class Mesh {
  constructor() { this.p = []; this.n = []; this.r = []; this.k = []; this.i = []; }
  vert(pos, nor, u, root, k) { this.p.push(...pos); const l = hypot(...nor) || 1; this.n.push(...nor.map((v) => Math.round(v / l * 127)), Math.round(u * 127)); this.r.push(...root); this.k.push(...k.map((v) => Math.round(sat(v) * 255))); return this.p.length / 3 - 1; }
  sheet(fn, f, nu, nv, lift, root, part, Hs, ao, face) { // any surface as a grid, its normals taken from the shape itself
    const at = (u, v) => fn(f, { u, v }), base = this.p.length / 3, e = 0.012;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = nu ? i / nu * 2 - 1 : 0, v = pow(j / nv, 0.92), v0 = min(v, 0.97), a = at(u - e, v0), b = at(u + e, v0), c = at(u, max(v0 - e, 0)), d = at(u, v0 + e), x = b.map((q, n) => q - a[n]), y = d.map((q, n) => q - c[n]); let N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; const P = at(u, v); if (N[0] * face(P)[0] + N[1] * face(P)[1] + N[2] * face(P)[2] < 0) N = N.map((q) => -q); this.vert([P[0], P[1] + lift, P[2]], N, u, root, [part / 4, v, ao(u, v), Hs / 0.6]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; this.i.push(a, b, c, b, d, c); }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Int8Array(this.n), 4, true)); g.setAttribute('aR', new THREE.Float32BufferAttribute(this.r, 4)); g.setAttribute('aK', new THREE.BufferAttribute(new Uint8Array(this.k), 4, true)); g.setIndex(this.i); return g; }
}

export function tulips(count, detail, share = 1) { // detail: petal across, along, leaf across, along, leaves, stem; then petals and sides of the stem, if fewer
  const m = new Mesh(), all = maker(4711);
  for (let i = 0; i < count; i++) {
    const seed = floor(all(1, 2e9)), rnd = maker(seed), root = [(floor(i * 0.754877 * 1e4) % 1e4 / 1e4 + rnd(-0.06, 0.06) + 1) % 1, (floor(i * 0.569840 * 1e4) % 1e4 / 1e4 + rnd(-0.06, 0.06) + 1) % 1, i / count, rnd()]; if (i >= count * share) break;
    const whorls = detail[6] ?? 6, Hs = rnd(0.30, 0.455), R = rnd(0.0265, 0.0335), H = R * rnd(2.25, 2.7), open = pow(rnd(), 1.5) * 0.95, turn = rnd(0, 6.283), [pu, pv, lu, lv, ls, sv] = detail;
    // stem
    { const b = m.p.length / 3, n = detail[7] ?? 3; for (let j = 0; j <= sv; j++) for (let s = 0; s < n; s++) { const a = s / n * 2 * PI + turn, v = j / sv, r = mix(0.0046, 0.0036, v) * (1 + 0.35 * smooth(0.93, 1, v)); m.vert([cos(a) * r, Hs * v, sin(a) * r], [cos(a), 0, sin(a)], 0, root, [PART.stem / 4, v, mix(0.12, 1, smooth(0.1, 0.85, v)), Hs / 0.6]); } for (let j = 0; j < sv; j++) for (let s = 0; s < n; s++) { const p = b + j * n + s, q = b + j * n + (s + 1) % n; m.i.push(p, p + n, q, q, p + n, q + n); } }
    for (let l = 0; l < ls; l++) { const f = { L: rnd(0.19, 0.33), W: rnd(0.015, 0.024), arch: rnd(0.18, 0.62), turn: turn + l * 2.3 + rnd(-0.4, 0.4), twist: rnd(-0.7, 0.7) }; m.sheet(leaf, f, lu, lv, 0, root, PART.leaf, Hs, (u, v) => mix(0.10, 1, smooth(0.05, 0.8, v)) * (1 - 0.25 * exp(-u * u * 14)), (P) => [-cos(f.turn), 0.35, -sin(f.turn)]); }
    for (let p = 0; p < whorls; p++) { const inner = p > 2, f = { R: R * (inner ? 0.95 : 1), H: H * rnd(0.94, 1.05) * (inner ? 1.02 : 1), open: sat(open + rnd(-0.12, 0.12)), turn: turn + p * 2.0944 + (inner ? 1.0472 : 0), inner, wob: rnd() }; m.sheet(petal, f, pu, pv, Hs - 0.001, root, inner ? PART.inner : PART.outer, Hs, (u, v) => inner ? mix(0.38, 1, smooth(0.15, 0.8, v)) : mix(0.62, 1, smooth(0, 0.35, v)), (P) => [P[0], -0.012, P[2]]); }
    if (pu > 2 && open > 0.25) { const b0 = (x0, z0, y0, y1, w, a, tone) => { const c = cos(a) * w, s = sin(a) * w, n = [-sin(a), 0.2, cos(a)], b = m.p.length / 3; for (const [q, y] of [[-1, y0], [1, y0], [-1, y1], [1, y1]]) m.vert([x0 + c * q, Hs + y, z0 + s * q], n, tone, root, [PART.heart / 4, (y - y0) / (y1 - y0), 0.7, Hs / 0.6]); m.i.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }; b0(0, 0, 0.004, H * 0.42, R * 0.13, turn, -1); b0(0, 0, 0.004, H * 0.42, R * 0.13, turn + PI / 2, -1); for (let s = 0; s < 6; s++) { const a = turn + s * PI / 3 + 0.4; b0(cos(a) * R * 0.32, sin(a) * R * 0.32, H * 0.16, H * 0.47, R * 0.06, a + 0.6, 1); } }
  }
  return m.geometry();
}

export const SHOW = 1.8;       // tulips thin out later than grass does
const BODY = (low, far) => `vec3 petals() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN), alb, trans; bool in_ = dot(N, V) < 0.0; if (in_) N = -N; float u = vU, v = vK.y, unused = 0.0; vec3 across = ${far ? 'vec3(0.0)' : 'normalize((dFdx(vP) * dFdy(vK.y) - dFdy(vP) * dFdx(vK.y)) * sign(dFdx(vU) * dFdy(vK.y) - dFdy(vU) * dFdx(vK.y)) + 1e-9)'}; float a = abs(u), ao = vK.z, rough, fine = ${far ? '0.0' : 'smoothstep(0.0040, 0.0008, length(fwidth(vP)))'}, gloss = 1.0; int part = int(vK.x + 0.5);
    if (part == 2 || part == 3) { // petal: veins run from base to tip, thin at the rim, waxy yellow or white foot
      vec3 s1 = texture(tNoise, vec2(u * 0.42 + vSeed * 7.0, v * 0.05 + vSeed * 3.0)).xyz, s2 = texture(tNoise, vec2(u * 1.7 + vSeed * 5.0, v * 0.10 + vSeed)).xyz; float vein = s1.x * 0.55 + s2.y * 0.45, slope = texture(tNoise, vec2(u * 1.7 + 0.03 + vSeed * 5.0, v * 0.10 + vSeed)).y - s2.y, mid = exp(-u * u * 9.0);
      alb = mix(vBody, vEdge, smoothstep(0.48, 1.0, ${far ? '0.62 *' : ''} max(a * a, v * v * 0.9) + (s2.x - 0.5) * 0.42)); alb = mix(alb, vBody * vBody * 1.15, mid * (1.0 - v) * 0.45); alb = mix(alb, vBase, smoothstep(0.30, 0.02, v + (s2.y - 0.5) * 0.16)); alb *= 0.80 + 0.42 * vein;
      across *= -slope * 0.85 * fine; rough = 0.34 + 0.34 * s2.z; if (in_) { ao = mix(0.20, 1.0, smoothstep(0.1, 0.95, v)); alb *= 0.92; } trans = pow(alb, vec3(1.25)) * mix(0.75, 0.42, mid * (1.0 - v)) * (0.8 + 0.4 * vein); }
    else if (part == 1) { float rib = sin(u * 34.0) * 0.5 + 0.5, n = texture(tNoise, vec2(u * 0.3 + vSeed * 9.0, v * 0.5)).x; alb = mix(${hx('436b45')}, ${hx('7c9f74')}, n * 0.75 + 0.2 * vSeed); alb *= 0.88 + 0.16 * rib * fine; alb = mix(alb, ${hx('a9bf86')}, exp(-u * u * 260.0) * 0.5); alb = mix(alb, ${hx('b9a05e')}, smoothstep(0.93, 1.0, v) * step(0.55, vSeed)); across *= cos(u * 34.0) * 0.16 * fine; rough = 0.40 + 0.25 * n; trans = alb * vec3(1.05, 1.15, 0.45) * 0.55; }
    else if (part == 0) { alb = mix(${hx('5c8242')}, ${hx('93b06a')}, v); rough = 0.5; trans = alb * 0.18; across *= 0.0; }
    else { alb = u > 0.0 ? ${hx('2a1826')} : ${hx('c9cf7a')}; rough = 0.7; trans = alb * 0.2; across *= 0.0; }
    N = normalize(N + across); ao *= mix(0.35, 1.0, smoothstep(0.05, 0.75, vK.w)); float sh = shadow(vP, N, ${low ? 2 : 6}); return safe(leafLit(alb, N, V, rough, ao, sh, trans, gloss, vP)); }`;

const NAMES = 'vec3 vP, vN, vBody, vEdge, vBase; NEXT vec4 vK; NEXT float vU, vSeed;';
// far: lit here, at the corners
export const TULIP_VS = (cast, far) => `${COMMON}${FIELD_GLSL}DENSITY ${TREAD_GLSL} attribute vec4 aT, aN, aR, aK; ${cast ? '' : far ? `${SKY}\n#define SEEK 2\n#define LEAF 2\n#define LIFT 0.07\n${CORNERS} varying vec3 vCol; ${NAMES.replaceAll('NEXT', '')} ${BODY(true, true)}` : 'varying ' + NAMES.replaceAll('NEXT', 'varying')}
  void main() { int r = int(aT.z * 4.0); mat2 turn = r == 0 ? mat2(1, 0, 0, 1) : r == 1 ? mat2(0, 1, -1, 0) : r == 2 ? mat2(-1, 0, 0, -1) : mat2(0, -1, 1, 0); vec2 p = aT.xy + turn * (aR.xy - 0.5) + 0.5; float seed = fract(aR.w + aT.w), h1 = fract(seed * 17.0), h2 = fract(seed * 53.0), h3 = fract(seed * 131.0), D = distance(uEye.xz, p), dn = min(1.0, dens(D) * ${SHOW.toFixed(1)}), keep = dn > 0.99 ? 1.0 : smoothstep(dn, dn * 0.86, aR.z);
    vec4 fa = fieldA(p), fb = fieldB(p); vec3 g = fa.yzw; float rich = mix(0.16, 1.02, smoothstep(0.30, 0.62, fb.w)) * smoothstep(1.22, 1.42, fb.z) * smoothstep(1.05, 1.5, fb.y), on = smoothstep(h1 * 0.94 + 0.01, h1 * 0.94 + 0.10, rich) * keep; if (on < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float S = on * mix(0.84, 1.14, h2) * pow(1.0 / dn, 0.22), Hs = aK.w * 0.6 * S; vec3 q = position * S, n = aN.xyz; q.xz = turn * q.xz; n.xz = turn * n.xz; float y = min(q.y, Hs), t = y / Hs;
    // wind and boots: the stem bends as a curve, leaves and flower ride on it
    vec4 sw = sway(p); vec3 tr = tread(p); float up = cos(1.42 * tr.z); vec2 lean = ((sw.xy - sw.zw * (0.05 + 0.09 * h3)) * mix(0.17, 0.25, h1) + (vec2(h2, h3) - 0.5) * 0.36) * (1.0 - tr.z); float l2 = min(dot(lean, lean), 1.0);
    vec3 C = vec3(lean.x * t * y + tr.x * y, y * (1.0 - 0.45 * l2 * t) * up, lean.y * t * y + tr.y * y), T = normalize(vec3(2.0 * lean.x * t + tr.x, up + 0.02, 2.0 * lean.y * t + tr.y)), X = normalize(vec3(T.y, -T.x, 0.0)), Z = cross(X, T); vec3 o = C + X * q.x + Z * q.z + T * (q.y - y); o.y = max(o.y, 0.006); vec3 P = vec3(p.x, fa.x, p.y) + o;
    ${cast ? '' : `vP = P; vN = X * n.x + T * n.y + Z * n.z; vK = vec4(aK.x * 4.0, aK.yz, o.y / 0.42); vU = aN.w; vSeed = seed;
    // one variety to a drift, a stranger here and there
    float kind = clamp(fract(fb.x * 3.1 + 0.13) + (h3 - 0.5) * 0.12 + step(0.93, h2) * (h1 - 0.5), 0.0, 0.999) * 6.0, tone = fract(seed * 211.0);
    if (kind < 1.0) { vBody = mix(${hx('e8743a')}, ${hx('f0924c')}, tone); vEdge = ${hx('fbc27a')}; vBase = ${hx('f3cf5a')}; }
    else if (kind < 2.0) { vBody = mix(${hx('c81f1c')}, ${hx('dd3a24')}, tone); vEdge = ${hx('ee6a42')}; vBase = ${hx('e9b43a')}; }
    else if (kind < 3.0) { vBody = mix(${hx('de5c86')}, ${hx('ea86a6')}, tone); vEdge = ${hx('f8c6d2')}; vBase = ${hx('f6ecd6')}; }
    else if (kind < 4.0) { vBody = mix(${hx('e6d3b0')}, ${hx('eddfc6')}, tone); vEdge = ${hx('f6ecd9')}; vBase = ${hx('dfe0a0')}; }
    else if (kind < 5.0) { vBody = mix(${hx('f3b51e')}, ${hx('f8cb45')}, tone); vEdge = ${hx('fde08a')}; vBase = ${hx('e8a51c')}; }
    else { vBody = mix(${hx('6d1f49')}, ${hx('8a2f62')}, tone); vEdge = ${hx('b55a8c')}; vBase = ${hx('d9c0a8')}; } ${far ? 'vCol = petals();' : ''}`}
    gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0); }`;

export const TULIP_FS = (low, far) => far ? 'precision mediump float; varying vec3 vCol; void main() { gl_FragColor = vec4(vCol, 1.0); }' : `${COMMON}${SKY}${low ? '\n#define SEEK 2\n#define LEAF 2\n' : ''}\n#define LIFT 0.07\n${LIGHT} varying ${NAMES.replaceAll('NEXT', 'varying')} ${BODY(low, false)} void main() { gl_FragColor = vec4(petals(), 1.0); }`;
