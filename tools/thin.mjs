// The light set of gear (weaker graphics): the fine one with every point left out that its shape can spare.
// Points are only ever merged onto a neighbour, never moved, so shading, material and bones carry over untouched.
//   node thin.mjs [triangles]      after pack.py, before squeeze.py; replaces gearLight* in models/raw/suit.bin
import { readFileSync, writeFileSync } from 'node:fs';
const WANT = +(process.argv[2] ?? 66000), RAW = new URL('../models/raw/', import.meta.url), head = JSON.parse(readFileSync(new URL('suit.json', RAW))), blob = readFileSync(new URL('suit.bin', RAW));
const KIND = { float32: Float32Array, uint32: Uint32Array, uint8: Uint8Array, int8: Int8Array, int16: Int16Array };
const get = (k) => { const [t, at, n] = head.data[k], A = KIND[t]; return new A(blob.buffer.slice(blob.byteOffset + at, blob.byteOffset + at + n * A.BYTES_PER_ELEMENT)); };
const P = get('gearPos'), T = get('gearIndex'), N = get('gearNor'), S = get('gearSkin'), n = P.length / 3, m = T.length / 3;
const Q = new Float64Array(n * 10), of = Array.from({ length: n }, () => []), live = new Uint8Array(m).fill(1), gone = new Uint8Array(n), stamp = new Uint32Array(n);
const cross = (a, b, c) => { const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2], u = P[c * 3] - P[a * 3], v = P[c * 3 + 1] - P[a * 3 + 1], w = P[c * 3 + 2] - P[a * 3 + 2]; return [y * w - z * v, z * u - x * w, x * v - y * u]; };
for (let t = 0; t < m; t++) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; let [x, y, z] = cross(...v); const l = Math.hypot(x, y, z) || 1e-20; x /= l; y /= l; z /= l; const d = -(x * P[v[0] * 3] + y * P[v[0] * 3 + 1] + z * P[v[0] * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const a of v) { of[a].push(t); for (let i = 0; i < 10; i++) Q[a * 10 + i] += q[i] * l; } }
const cost = (a, b) => { // a goes onto b
  if (S[a * 4 + 2] !== S[b * 4 + 2]) return 1e9; const x = P[b * 3], y = P[b * 3 + 1], z = P[b * 3 + 2], q = (i) => Q[a * 10 + i] + Q[b * 10 + i], e = q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9);
  const l2 = (P[a * 3] - x) ** 2 + (P[a * 3 + 1] - y) ** 2 + (P[a * 3 + 2] - z) ** 2, turn = 1 - (N[a * 4] * N[b * 4] + N[a * 4 + 1] * N[b * 4 + 1] + N[a * 4 + 2] * N[b * 4 + 2]) / 16129; return Math.max(0, e) + l2 * l2 * (0.0004 + 0.02 * Math.max(0, turn)); };
// queue: cheapest merge first; entries of points that changed meanwhile are skipped
let K = new Float64Array(1 << 21), A = new Uint32Array(1 << 21), B = new Uint32Array(1 << 21), SA = new Uint32Array(1 << 21), len = 0;
const grow = () => { const g = (o) => { const c = new o.constructor(o.length * 2); c.set(o); return c; }; K = g(K); A = g(A); B = g(B); SA = g(SA); };
const swap = (i, j) => { for (const o of [K, A, B, SA]) { const t = o[i]; o[i] = o[j]; o[j] = t; } };
const push = (k, a, b, s) => { if (len === K.length) grow(); let i = len++; K[i] = k; A[i] = a; B[i] = b; SA[i] = s; while (i) { const p = (i - 1) >> 1; if (K[p] <= K[i]) break; swap(p, i); i = p; } };
const pop = () => { const r = [K[0], A[0], B[0], SA[0]]; len--; if (len) { K[0] = K[len]; A[0] = A[len]; B[0] = B[len]; SA[0] = SA[len]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= len) break; if (c + 1 < len && K[c + 1] < K[c]) c++; if (K[i] <= K[c]) break; swap(i, c); i = c; } } return r; };
const near = (a) => { const s = new Set(); for (const t of of[a]) for (let i = 0; i < 3; i++) if (T[t * 3 + i] !== a) s.add(T[t * 3 + i]); return s; };
const offer = (a) => { let best = 1e9, to = -1; for (const b of near(a)) { const c = cost(a, b); if (c < best) { best = c; to = b; } } if (to >= 0) push(best, a, to, stamp[a]); };
for (let a = 0; a < n; a++) offer(a);
const fits = (a, b) => { const na = near(a), nb = near(b); let both = 0; for (const x of na) if (nb.has(x)) both++; if (both !== 2) return false;
  for (const t of of[a]) { const v = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]]; if (v.includes(b)) continue; const o = cross(...v), w = cross(...v.map((x) => (x === a ? b : x))), lo = Math.hypot(...o), lw = Math.hypot(...w); if (lw < 1e-12 || o[0] * w[0] + o[1] * w[1] + o[2] * w[2] < 0.3 * lo * lw) return false; } return true; };
let left = m, last = 0;
while (left > WANT && len) { const [k, a, b, s] = pop(); if (gone[a] || s !== stamp[a]) continue; if (gone[b]) { stamp[a]++; offer(a); continue; }
  if (!fits(a, b)) { let best = 1e9, to = -1; for (const c of near(a)) { const e = cost(a, c); if (c !== b && e < best && fits(a, c)) { best = e; to = c; } } stamp[a]++; if (to >= 0) push(best * 1.0001 + 1e-18, a, to, stamp[a]); continue; }
  for (const t of of[a]) { if (!live[t]) continue; const i = [0, 1, 2]; if (i.some((j) => T[t * 3 + j] === b)) { live[t] = 0; left--; for (const j of i) { const v = T[t * 3 + j]; if (v !== a) of[v] = of[v].filter((x) => x !== t); } } else { for (const j of i) if (T[t * 3 + j] === a) T[t * 3 + j] = b; of[b].push(t); } }
  gone[a] = 1; for (let i = 0; i < 10; i++) Q[b * 10 + i] += Q[a * 10 + i]; last = k; stamp[b]++; offer(b); for (const c of near(b)) { stamp[c]++; offer(c); } }
const to = new Int32Array(n).fill(-1), keep = []; for (let a = 0; a < n; a++) if (!gone[a] && of[a].length) { to[a] = keep.length; keep.push(a); }
const I = []; for (let t = 0; t < m; t++) if (live[t]) I.push(to[T[t * 3]], to[T[t * 3 + 1]], to[T[t * 3 + 2]]);
const pick = (k, w) => { const o = get(k), r = new o.constructor(keep.length * w); keep.forEach((a, i) => { for (let c = 0; c < w; c++) r[i * w + c] = o[a * w + c]; }); return r; };
const fresh = { gearLightPos: pick('gearPos', 3), gearLightNor: pick('gearNor', 4), gearLightSkin: pick('gearSkin', 4), gearLightShade: pick('gearShade', 4), gearLightIndex: Uint32Array.from(I) }, parts = []; let at = 0;
for (const k of Object.keys(head.data)) { const a = fresh[k] ?? get(k), b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = -at & 3; if (pad) { parts.push(Buffer.alloc(pad)); at += pad; } head.data[k] = [head.data[k][0], at, a.length]; parts.push(b); at += b.length; }
writeFileSync(new URL('suit.bin', RAW), Buffer.concat(parts)); writeFileSync(new URL('suit.json', RAW), JSON.stringify(head)); console.log(keep.length, 'points', left, 'triangles of', m);
