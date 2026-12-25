// Runs beside the page, not in it: turns the small files made by tools/squeeze.py back into full arrays.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
async function open(buf) {
  const b = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), at = 4 + new DataView(b.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(b.subarray(4, at)));
  const int = (k) => { const [o, n, w] = info.data[k], q = new Int32Array(n), p = at + o; for (let i = 0; i < n; i++) { let z = b[p + i]; if (w > 1) z |= b[p + n + i] << 8; if (w > 2) z |= b[p + 2 * n + i] << 16; q[i] = z & 1 ? -(z >>> 1) - 1 : z >>> 1; } return q; };
  return { info, int, float: (k) => { const [o, n] = info.data[k]; return new Float32Array(b.slice(at + o, at + o + n).buffer); } };
}
// triangles are walked neighbour to neighbour; each new point is guessed from the triangle it hangs on
function mesh(codes, verts, points) {
  const index = new Uint32Array(codes.length * 3), P = new Int32Array(points * 3).fill(-1), A = new Uint32Array(index.length), B = new Uint32Array(index.length), O = new Uint32Array(index.length); let v = 0, high = 0, f = 0;
  const vert = (a, b, c) => { const k = verts[v++]; if (k) return high - k; P[high * 3] = a; P[high * 3 + 1] = b; P[high * 3 + 2] = c; return high++; };
  for (let t = 0; t < codes.length; t++) { let a, b, c; if (codes[t]) { const e = f - codes[t]; a = B[e]; b = A[e]; c = vert(a, b, O[e]); } else { a = vert(-1, -1, -1); b = vert(a, -1, -1); c = vert(b, -1, -1); }
    index[t * 3] = a; index[t * 3 + 1] = b; index[t * 3 + 2] = c; A[f] = a; B[f] = b; O[f++] = c; A[f] = b; B[f] = c; O[f++] = a; A[f] = c; B[f] = a; O[f++] = b; }
  return { index, P };
}
function restore(d, P, n) { for (let o = 0; o < d.length; o += n) for (let i = 0; i < n; i++) { const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; if (a >= 0) d[o + i] += d[o + a]; if (b >= 0) d[o + i] += d[o + b]; if (c >= 0) d[o + i] -= d[o + c]; } return d; }
function normals(V, index, n) {
  const N = new Float32Array(n * 3); for (let t = 0; t < index.length; t += 3) { const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3, x = V[b] - V[a], y = V[b + 1] - V[a + 1], z = V[b + 2] - V[a + 2], u = V[c] - V[a], v = V[c + 1] - V[a + 1], w = V[c + 2] - V[a + 2], p = y * w - z * v, q = z * u - x * w, r = x * v - y * u; N[a] += p; N[a + 1] += q; N[a + 2] += r; N[b] += p; N[b + 1] += q; N[b + 2] += r; N[c] += p; N[c + 1] += q; N[c + 2] += r; }
  for (let i = 0; i < N.length; i += 3) { const l = Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N;
}
function gear(f) {
  const n = f.info.gearPoints, { index, P } = mesh(f.int('gearCodes'), f.int('gearVerts'), n), q = restore(f.int('gearPos'), P, n), s = restore(f.int('gearShade'), P, n), k = f.int('gearSkin'), pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), skin = new Uint8Array(n * 4), shade = new Uint8Array(n * 4);
  for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) pos[i * 3 + c] = q[c * n + i] * 3e-5; for (let c = 0; c < 4; c++) for (let i = 0, v = 0; i < n; i++) { v += k[c * n + i]; skin[i * 4 + c] = v; shade[i * 4 + c] = s[i]; }
  const N = normals(pos, index, n); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) nor[i * 4 + c] = Math.round(N[i * 3 + c] * 127); return { pos, nor, skin, shade, index };
}
// a walk = a mean pose + a weighted sum of a few movements, point by point
function play(q, basis, mean, step, n, dims, modes, write) {
  const W = new Float64Array(modes + 4), at = new Int32Array(modes + 4), row = new Float64Array(dims), B = new Float32Array(basis.length); for (let d = 0; d < dims; d++) for (let m = 0; m < modes; m++) B[m * dims + d] = basis[d * modes + m] * step;
  for (let i = 0; i < n; i++) { row.set(mean); let k = 0; for (let m = 0; m < modes; m++) { const w = q[m * n + i]; if (w) { W[k] = w; at[k++] = m * dims; } } while (k & 3) { W[k] = 0; at[k++] = 0; }
    for (let j = 0; j < k; j += 4) { const a = W[j], b = W[j + 1], c = W[j + 2], e = W[j + 3], oa = at[j], ob = at[j + 1], oc = at[j + 2], oe = at[j + 3]; for (let d = 0; d < dims; d++) row[d] += a * B[oa + d] + b * B[ob + d] + c * B[oc + d] + e * B[oe + d]; } write(i, row); }
}
function walker(f) {
  const h = f.info, n = h.points, FR = h.frames, [tw, th] = h.texture, { index, P } = mesh(f.int('codes'), f.int('verts'), n), V = Array.from({ length: FR }, () => new Float32Array(n * 3)), pos = new Int16Array(tw * th * 4), nor = new Uint8Array(tw * th * 4), k = 32767 / h.range;
  play(restore(f.int('coef'), P, n), f.float('basis'), f.float('mean'), h.step, n, FR * 3, h.modes, (i, r) => { for (let t = 0; t < FR; t++) for (let c = 0; c < 3; c++) { const v = r[t * 3 + c]; V[t][i * 3 + c] = v; pos[(t * n + i) * 4 + c] = Math.round(v * k); } });
  play(restore(f.int('shade'), P, n), f.float('shadeBasis'), f.float('shadeMean'), h.shadeStep, n, FR, h.shadeModes, (i, r) => { for (let t = 0; t < FR; t++) nor[(t * n + i) * 4 + 2] = clamp(Math.round(r[t]), 0, 255); });
  for (let t = 0; t < FR; t++) { const N = normals(V[t], index, n); for (let i = 0, o = t * n * 4; i < n; i++, o += 4) { let x = N[i * 3], y = N[i * 3 + 1]; const z = N[i * 3 + 2], l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= l; y /= l; if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; } nor[o] = Math.round((x * 0.5 + 0.5) * 255); nor[o + 1] = Math.round((y * 0.5 + 0.5) * 255); } }
  const q = restore(f.int('bind'), P, n), bind = new Float32Array(n * 3); for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) bind[i * 3 + c] = q[c * n + i] * 1e-4; const { data, ...head } = h; return { head, pos, nor, bind, index, bones: f.float('bones'), gear: gear(f) };
}
const F32 = new Float32Array(1), U32 = new Uint32Array(F32.buffer), half = (v) => { F32[0] = v; const b = U32[0], e = (b >>> 23 & 255) - 112, s = b >>> 16 & 0x8000; return e <= 0 ? s : s | (e << 10) + ((b >>> 12 & 0x7ff) + 1 >> 1); };
function land(f) {
  const NX = 1280, NZ = 1024, CELL = 7, H = f.int('height'), L = f.int('lit'), O = f.int('open'), K = f.info.shadeStep, S = f.info.step, height = new Uint16Array(NX * NZ), out = new Uint8Array(NX * NZ * 4);
  for (const A of [H, O]) for (let j = 0, o = 0; j < NZ; j++) for (let i = 0; i < NX; i++, o++) A[o] += (i ? A[o - 1] : 0) + (j ? A[o - NX] : 0) - (i && j ? A[o - NX - 1] : 0);
  for (let j = 0, o = 0; j < NZ; j++) for (let i = 0; i < NX; i++, o++) { if (i) L[o] += L[o - 1]; height[o] = half(H[o] * S); const gx = (H[i < NX - 1 ? o + 1 : o] - H[i ? o - 1 : o]) * S / (2 * CELL), gz = (H[j < NZ - 1 ? o + NX : o] - H[j ? o - NX : o]) * S / (2 * CELL), l = Math.sqrt(1 + gx * gx + gz * gz); out[o * 4] = (-gx / l * 0.5 + 0.5) * 255; out[o * 4 + 1] = (gz / l * 0.5 + 0.5) * 255; out[o * 4 + 2] = clamp(L[o] * K, 0, 255); out[o * 4 + 3] = clamp(O[o] * K, 0, 255); }
  return { height, light: out };
}
const buffers = (o) => Object.values(o).flatMap((v) => ArrayBuffer.isView(v) ? [v.buffer] : v && v.pos ? buffers(v) : []);
onmessage = async ({ data: { id, kind, buf } }) => { try { const f = await open(buf), out = { walker, gear, land }[kind](f); postMessage({ id, out }, [...new Set(buffers(out))]); } catch (e) { postMessage({ id, error: String(e) }); } };
