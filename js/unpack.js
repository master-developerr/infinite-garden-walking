// Runs beside the page, not in it: turns the small file made by tools/pack15.py back into a full body.
function mesh(codes, verts, points) {       // triangles are walked neighbour to neighbour; each new point is guessed from the triangle it hangs on
  const index = new Uint32Array(codes.length * 3), P = new Int32Array(points * 3).fill(-1), A = new Uint32Array(index.length), B = new Uint32Array(index.length), O = new Uint32Array(index.length); let v = 0, high = 0, f = 0;
  const vert = (a, b, c) => { const k = verts[v++]; if (k) return high - k; P[high * 3] = a; P[high * 3 + 1] = b; P[high * 3 + 2] = c; return high++; };
  for (let t = 0; t < codes.length; t++) { let a, b, c; if (codes[t]) { const e = f - codes[t]; a = B[e]; b = A[e]; c = vert(a, b, O[e]); } else { a = vert(-1, -1, -1); b = vert(a, -1, -1); c = vert(b, -1, -1); }
    index[t * 3] = a; index[t * 3 + 1] = b; index[t * 3 + 2] = c; A[f] = a; B[f] = b; O[f++] = c; A[f] = b; B[f] = c; O[f++] = a; A[f] = c; B[f] = a; O[f++] = b; }
  return { index, P };
}
function restore(d, P, n) { for (let o = 0; o < d.length; o += n) for (let i = 0; i < n; i++) { const a = P[i * 3], b = P[i * 3 + 1], c = P[i * 3 + 2]; if (a >= 0) d[o + i] += d[o + a]; if (b >= 0) d[o + i] += d[o + b]; if (c >= 0) d[o + i] -= d[o + c]; } return d; }
const OTHER = [0, 1, 2, ...Array.from({ length: 13 }, (_, i) => i + 16), ...Array.from({ length: 13 }, (_, i) => i + 3), 33, 34, 35, 36, 29, 30, 31, 32, 39, 40, 37, 38];       // the bone on the other side
onmessage = async ({ data }) => {
  try {
    const b = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), at = 4 + new DataView(b.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(b.subarray(4, at)));
    const int = (k) => { const [o, n, w] = info.data[k], q = new Int32Array(n), p = at + o; for (let i = 0; i < n; i++) { let z = b[p + i]; if (w > 1) z |= b[p + n + i] << 8; if (w > 2) z |= b[p + 2 * n + i] << 16; q[i] = z & 1 ? -(z >>> 1) - 1 : z >>> 1; } return q; };
    const n = info.points, half = mesh(int('codes'), int('verts'), n), h = half.index, q = restore(int('pos'), half.P, n), t = restore(int('uv'), half.P, n), d = restore(int('nor'), half.P, n), k = int('skin'), pos = new Float32Array(n * 6), nor = new Int16Array(n * 8), uv = new Uint16Array(n * 4), bone = new Uint8Array(n * 8), share = new Uint8Array(n * 8), both = new Uint8Array(n);
    let a = 0, e = 0, m = 0, w = 0, s = 0, c3 = 0, w3 = 0;       // his right half is in the file; the left one is its mirror image
    for (let i = 0, j = n; i < n; i++, j++) {
      const x = q[i] * 6e-5, y = q[n + i] * 6e-5, z = q[2 * n + i] * 6e-5; pos[i * 3] = x; pos[j * 3] = -x; pos[i * 3 + 1] = pos[j * 3 + 1] = y; pos[i * 3 + 2] = pos[j * 3 + 2] = z;
      let u = d[i] / 127, v = d[n + i] / 127; const c = 1 - Math.abs(u) - Math.abs(v); if (c < 0) { const o = u; u = (1 - Math.abs(v)) * (o < 0 ? -1 : 1); v = (1 - Math.abs(o)) * (v < 0 ? -1 : 1); } const l = 32767 / Math.hypot(u, c, v); nor[i * 4] = u * l; nor[j * 4] = -u * l; nor[i * 4 + 1] = nor[j * 4 + 1] = c * l; nor[i * 4 + 2] = nor[j * 4 + 2] = v * l;
      uv[i * 2] = uv[j * 2] = t[i] * 8 - (t[i] > 8191); uv[i * 2 + 1] = uv[j * 2 + 1] = t[n + i] * 8 - (t[n + i] > 8191);
      a += k[i]; e += k[n + i]; m += k[2 * n + i]; w += k[3 * n + i]; s += k[4 * n + i]; c3 += k[5 * n + i]; w3 += k[6 * n + i]; both[i] = s; bone[i * 4 + 2] = c3; bone[j * 4 + 2] = OTHER[c3]; share[i * 4 + 2] = share[j * 4 + 2] = w3; bone[i * 4] = a; bone[i * 4 + 1] = e; bone[j * 4] = OTHER[a]; bone[j * 4 + 1] = OTHER[e]; bone[i * 4 + 3] = bone[j * 4 + 3] = m; share[i * 4] = share[j * 4] = 255 - w - w3; share[i * 4 + 1] = share[j * 4 + 1] = w;       // bone.w carries what it is made of; its share is 0; the third bone sits in z
    }
    const list = [[], []], put = (g, x, y, z) => list[g].push(x, y, z); for (let f = 0; f < h.length; f += 3) { const x = h[f], y = h[f + 1], z = h[f + 2], g = bone[x * 4 + 3] === 3 ? 1 : 0; put(g, x, y, z); if (both[x]) put(g, z + n, y + n, x + n); }
    const body = new Uint32Array(list[0]), glass = new Uint32Array(list[1]); postMessage({ pos, nor, uv, bone, share, body, glass }, [pos, nor, uv, bone, share, body, glass].map((v) => v.buffer));
  } catch (e) { postMessage({ error: String(e) }); }
};
