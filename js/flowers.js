// The flowers: low sprays of small blossoms, magenta, pink and coral, with gold between them. They grow in soft patches that follow the soil, grass
// showing in the gaps, and here and there a leafy twig. Pictures of the sprays: tools/flora.py
import * as THREE from 'three';
import { COMMON, CORNERS, FIELD_GLSL, LIGHT, SKY, hx } from './common.js';
import { TREAD_GLSL } from './tread.js';

export const SHOW = 2.3;       // how much further than the grass they stay at full number
const rnd = (() => { let s = 4211; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }; })();
let all = null;
export function flowers(count, share) { // share: how many of them
  all ??= Array.from({ length: count }, () => { const leafy = rnd() < 0.05 ? 1 : 0; return [rnd(), rnd(), rnd(0.65, 1.15), rnd(), leafy, leafy ? 2 : rnd() < 0.6 ? 1 : 0]; });
  const pos = [], b = [], uv = [], ix = []; all.slice(0, Math.ceil(count * share)).forEach(([x, z, s, sd, leafy, cell], i) => { const o = pos.length / 3; const [x0, x1, y0, y1] = leafy ? [0, 1, 0.15, 0.76] : [0.22, 0.84, 0, 0.85]; for (const [u, v] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { /* no empty margins: they cost as much as blossom */ pos.push(u - 0.5, v, i / count); b.push(x, z, s, sd + leafy * 2); uv.push((cell + 0.01 + u * 0.98) / 3, 0.01 + v * 0.98); } ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}

// lit: shade is worked out here, at the corners of a spray, for small graphics chips; the others do it for every pixel
const STILL = CORNERS.replaceAll('ign(P.xz * 913.0)', '0.3').replaceAll('ign(P.zx * 577.0)', '0.6');
export const FLOWER_VS = (dens, lit = false) => `${COMMON}${FIELD_GLSL}${dens}${TREAD_GLSL}${lit ? `${SKY}\n#define SEEK 3\n#define LEAF 4\n#define LIFT 0.07\n${STILL} varying float vShade;` : ''} attribute vec4 aT, aB; varying vec3 vP, vN, vC; varying vec2 vUv; varying vec4 vK;
  void main() { int r = int(aT.z * 4.0); vec2 q = aB.xy; q = r == 0 ? q : r == 1 ? vec2(1.0 - q.y, q.x) : r == 2 ? 1.0 - q : vec2(q.y, 1.0 - q.x); vec2 p = aT.xy + q, w = p + uScroll; float leafy = step(1.5, aB.w), sd = aB.w - leafy * 2.0, D = distance(uEye.xz, p), dn = min(1.0, dens(D) * ${SHOW.toFixed(1)}), keep = smoothstep(dn, dn * 0.85, position.z); if (dn > 0.99) keep = 1.0;
    // where they grow: thick in the heart of a patch, thinning out to its edge, a few strays between
    vec4 fa = fieldA(p), fb = fieldB(p); vec3 g = fa.yzw; float here = max(g.x, g.y), on = smoothstep(sd * 0.92, sd * 0.92 + 0.16, here); on = mix(max(on, step(0.93, fract(sd * 17.0)) * 0.75), max(on, step(0.55, fract(sd * 9.0)) * 0.8), leafy); on *= keep * smoothstep(1.10, 1.40, fb.z) * smoothstep(1.05, 1.5, fb.y); if (on < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float big = mix(1.0, 1.30, smoothstep(1.2, 4.2, p.y)), size = 0.165 * big * aB.z * (1.0 - 0.42 * leafy) * on * pow(1.0 / dn, 0.42), lift = mix(0.0, 0.13, fract(sd * 31.0)) * on + 0.02 * leafy; vec3 up = vec3(0.0, 1.0, 0.0), to = uEye - vec3(p.x, 0.15, p.y), side = normalize(vec3(to.z, 0.0, -to.x)); float roll = (fract(sd * 53.0) - 0.5) * 0.7; vec3 rise = normalize(vec3(-to.x, 0.0, -to.z)) * 0.25 + up * 0.97, s2 = side * cos(roll) + rise * sin(roll), r2 = rise * cos(roll) - side * sin(roll), o = s2 * position.x * size + r2 * (position.y - 0.04) * size + up * lift;
    ${lit ? 'vShade = shadow(vec3(p.x, fa.x, p.y) + o, vec3(0.0, 1.0, 0.0), 4);' : ''}
    // wind and footsteps
    vec3 tr = tread(p); vec4 s = sway(p); vec2 lean = (s.xy - s.zw * (0.05 + 0.11 * fract(sd * 13.0) + 0.04 * position.y)) * mix(0.085, 0.125, fract(sd * 41.0)), push = lean * (1.0 - tr.z) * (0.12 + position.y * (0.35 + 0.65 * position.y)) * on; o.xz += push + tr.xy * o.y; o.y -= dot(push, push) * 2.6; o.y = max(o.y, 0.0) * cos(1.42 * tr.z);
    vP = vec3(p.x, fa.x, p.y) + o; vN = normalize(up * 0.75 + normalize(vec3(to.x, 0.0, to.z)) * 0.55 + s2 * position.x * 1.1 + r2 * (position.y - 0.5) * 0.7); vUv = uv; vK = vec4(leafy, smoothstep(0.36, 0.58, textureLod(tNoise, w * vec2(0.055, 0.11) + 0.7, 0.0).b), position.y, fract(sd * 71.0));
    vec3 pink = mix(${hx('f00a92')}, ${hx('ff4aa8')}, vK.w); pink = mix(pink, ${hx('ff6a5a')}, smoothstep(0.6, 1.0, fract(sd * 23.0)) * 0.55); pink = mix(pink, ${hx('c212b8')}, smoothstep(0.55, 0.8, textureLod(tNoise, w * 0.06, 0.0).g)); vC = mix(pink, mix(${hx('ff9a10')}, ${hx('ffd030')}, vK.w), step(0.35, g.y)); vC = mix(vC, mix(${hx('3f8f2c')}, ${hx('86c244')}, vK.w), leafy); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`;

export const FLOWER_FS = (low) => `${COMMON}${SKY}\n#define LIFT 0.07\n${LIGHT} uniform sampler2D tFlora; ${low ? 'varying float vShade;' : ''} varying vec3 vP, vN, vC; varying vec2 vUv; varying vec4 vK;
  void main() { vec4 t = texture(tFlora, vUv, -0.9); float al = (t.a - 0.38) / max(fwidth(t.a), 0.0001) + 0.5; if (al < ${low ? '0.5' : '0.08'}) discard; vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float l = smoothstep(0.12, 0.92, t.r); vec3 alb = vC * (0.34 + 0.98 * l); float gold = smoothstep(0.3, 0.8, t.g), near = smoothstep(0.011, 0.003, fwidth(vUv.y)); alb = mix(alb, mix(${hx('4c8a2c')} * (0.4 + t.r), ${hx('ffd84a')}, gold), (1.0 - t.b) * mix(0.85, near * 0.9, gold) * (1.0 - vK.x));       // stems green; hearts gold where they can be made out
    float ao = mix(0.35, 1.0, smoothstep(0.05, 0.70, vK.z)), sh = ${low ? 'vShade' : 'shadow(vP, vec3(0.0, 1.0, 0.0), 4)'} * mix(0.80, 1.12, vK.y) * mix(0.6, 1.0, vK.z); vec3 thin = alb * mix(vec3(1.25, 0.85, 0.95), vec3(0.6, 0.7, 0.3), vK.x) * t.g * (0.25 + 1.6 * vK.z * vK.z) * 0.6;
    gl_FragColor = vec4(safe(shadeLite(alb, N, V, ao, sh, thin, 0.15)), clamp(al, 0.0, 1.0)); }`;
export const FLOWER_CAST = `precision highp float; uniform sampler2D tFlora; varying vec2 vUv; void main() { if (texture2D(tFlora, vUv).a < 0.40) discard; gl_FragColor = vec4(1.0); }`;
