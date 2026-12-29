// Runs beside the page, not in it: turns the small file made by tools/pack14.py back into a full body.
function mesh(codes, verts, points) {       // triangles are walked neighbour to neighbour; each new point is guessed from the triangle it hangs on
  const index = new Uint32Array(codes.length * 3), P = new Int32Array(points * 3).fill(-1), A = new Uint32Array(index.length), B = new Uint32Array(index.length), O = new Uint32Array(index.length); let v = 0, high = 0, f = 0;
  const vert = (a, b, c) => { const k = verts[v++]; if (k) return high - k; P[high * 3] = a; P[high * 3 + 1] = b; P[high * 3 + 2] = c; return high++; };
  for (let t = 0; t < codes.length; t++) { let a, b, c; if (codes[t]) { const e = f - codes[t]; a = B[e]; b = A[e]; c = vert(a, b, O[e]); } else { a = vert(-1, -1, -1); b = vert(a, -1, -1); c = vert(b, -1, -1); }
    index[t * 3] = a; index[t * 3 + 1] = b; index[t * 3 + 2] = c; A[f] = a; B[f] = b; O[f++] = c; A[f] = b; B[f] = c; O[f++] = a; A[f] = c; B[f] = a; O[f++] = b; }
  return { index, P };
}
function restore(d, P, n) { for (let o = 0; o < d.length; o += n) for (let i = 0; i < n; i++) { const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; if (a >= 0) d[o + i] += d[o + a]; if (b >= 0) d[o + i] += d[o + b]; if (c >= 0) d[o + i] -= d[o + c]; } return d; }
onmessage = async ({ data }) => {
  try {
    const b = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), at = 4 + new DataView(b.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(b.subarray(4, at)));
    const int = (k) => { const [o, n, w] = info.data[k], q = new Int32Array(n), p = at + o; for (let i = 0; i < n; i++) { let z = b[p + i]; if (w > 1) z |= b[p + n + i] << 8; if (w > 2) z |= b[p + 2 * n + i] << 16; q[i] = z & 1 ? -(z >>> 1) - 1 : z >>> 1; } return q; };
    const n = info.points, { index, P } = mesh(int('codes'), int('verts'), n), q = restore(int('pos'), P, n), s = restore(int('ao'), P, n), k = int('skin'), pos = new Float32Array(n * 3), bone = new Uint8Array(n * 4), share = new Uint8Array(n * 4), look = new Uint8Array(n * 2), N = new Float32Array(n * 3), nor = new Int16Array(n * 4);
    for (let c = 0; c < 3; c++) for (let i = 0; i < n; i++) pos[i * 3 + c] = q[c * n + i] * 6e-5; let a = 0, e = 0, m = 0, w = 0; for (let i = 0; i < n; i++) { a += k[i]; e += k[n + i]; m += k[2 * n + i]; w += k[3 * n + i]; bone[i * 4] = a; bone[i * 4 + 1] = e; share[i * 4] = 255 - w; share[i * 4 + 1] = w; look[i * 2] = m; look[i * 2 + 1] = s[i] * 4; }
    for (let t = 0; t < index.length; t += 3) { const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3, x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2], u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2], p = y * w - z * v, q = z * u - x * w, r = x * v - y * u; for (const i of [a, b, c]) { N[i] += p; N[i + 1] += q; N[i + 2] += r; } }
    for (let i = 0; i < n; i++) { const x = N[i * 3], y = N[i * 3 + 1], z = N[i * 3 + 2], l = 32767 / (Math.hypot(x, y, z) || 1); nor[i * 4] = x * l; nor[i * 4 + 1] = y * l; nor[i * 4 + 2] = z * l; }
    postMessage({ pos, nor, bone, share, look, index }, [pos, nor, bone, share, look, index].map((v) => v.buffer));
  } catch (e) { postMessage({ error: String(e) }); }
};
