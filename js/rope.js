// A rope of points that fall, swing and pull straight (verlet), drawn as a twisted tube.
import * as THREE from 'three';

export class Rope {
  constructor(material, nodes = 72, rings = 210, sides = 7, fine = false) {
    this.lay = fine ? 0.13 : 0;       // how deep the grooves between the strands are cut into the outline
    this.n = nodes; this.rings = rings; this.sides = sides; this.radius = 0.021; this.length = 5; this.pos = new Float32Array(nodes * 3); this.old = new Float32Array(nodes * 3); this.pins = [];
    const g = this.geometry = new THREE.BufferGeometry(), count = rings * (sides + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2).setUsage(THREE.DynamicDrawUsage));
    const index = []; for (let i = 0; i < rings - 1; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } g.setIndex(index); this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.receiveShadow = true;
    this.mesh.onBeforeShadow = () => { g.setDrawRange(Math.floor((this.unseen || 0) * (rings - 1)) * sides * 6, Infinity); }; this.mesh.onAfterShadow = () => g.setDrawRange(0, Infinity);       // the stretch up to the planet would only scratch a hairline into the sand
  }
  start(f) { for (let i = 0; i < this.n; i++) { const p = f(i / (this.n - 1)); this.pos.set([p.x, p.y, p.z], i * 3); } this.old.set(this.pos); }
  shift(y) { if (y) for (let i = 1; i < this.n * 3; i += 3) { this.pos[i] += y; this.old[i] += y; } }
  // pins: { at: metres from the top end, to: Vector3, g: 0..1 }. floor(x, z): height of the sand
  step(dt, pull, floor) {
    const { pos, old, n } = this, seg = this.length / (n - 1), keep = Math.pow(0.35, dt), slow = Math.pow(0.02, dt), free = this.apart && this.pins.length > 2 ? Math.ceil(this.pins[2].at / seg) * 3 : 1e9, top = this.pins[0].to;
    for (let i = 0; i < n * 3; i += 3) for (let c = 0; c < 3; c++) { const v = (pos[i + c] - old[i + c]) * (i > free ? slow : keep); old[i + c] = pos[i + c]; pos[i + c] += v - (c === 1 ? pull * dt * dt : c === 0 && i > free ? 1.5 * dt * dt : 0); }
    for (let k = 0; k < 46; k++) {
      pos[0] = top.x; pos[1] = top.y; pos[2] = top.z;
      const back = k & 1; for (let q = 0; q < n - 1; q++) { const i = (back ? n - 2 - q : q) * 3, j = i + 3, x = pos[j] - pos[i], y = pos[j + 1] - pos[i + 1], z = pos[j + 2] - pos[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, d = (l - seg) / l, a = i === 0 ? 0 : 0.5, b = 1 - a; pos[i] += x * d * a; pos[i + 1] += y * d * a; pos[i + 2] += z * d * a; pos[j] -= x * d * b; pos[j + 1] -= y * d * b; pos[j + 2] -= z * d * b; }
      for (let i = 0; i < (n - 2) * 3; i += 3) { const j = i + 6, x = pos[j] - pos[i], y = pos[j + 1] - pos[i + 1], z = pos[j + 2] - pos[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, d = (l - seg * 1.93) / l * 0.18; if (d < 0) { if (i) { pos[i] += x * d; pos[i + 1] += y * d; pos[i + 2] += z * d; } pos[j] -= x * d; pos[j + 1] -= y * d; pos[j + 2] -= z * d; } }       // it does not like to be bent
      for (let h = 1; h < this.pins.length; h++) { const p = this.pins[h]; if (p.g <= 0) continue; const s = Math.min(n - 1.001, Math.max(0, p.at / seg)), i = Math.floor(s) * 3, f = s - Math.floor(s), w = (1 - f) * (1 - f) + f * f, x = (p.to.x - pos[i] * (1 - f) - pos[i + 3] * f) * p.g / w, y = (p.to.y - pos[i + 1] * (1 - f) - pos[i + 4] * f) * p.g / w, z = (p.to.z - pos[i + 2] * (1 - f) - pos[i + 5] * f) * p.g / w; pos[i] += x * (1 - f); pos[i + 1] += y * (1 - f); pos[i + 2] += z * (1 - f); pos[i + 3] += x * f; pos[i + 4] += y * f; pos[i + 5] += z * f; }
    }
    // pulled tight between its end and the upper hand: only a breath of sag, and a tremble that dies away
    const u = this.pins[1]; if (this.tight > 0 && u) { const m = Math.min(n - 1, Math.floor(u.at / seg)); for (let q = 1; q <= m; q++) { const t = q * seg / u.at, i = q * 3, w = this.tight * (0.22 + 0.68 * (this.calm || 0)); if (t >= 1) break; pos[i] += (top.x + (u.to.x - top.x) * t - pos[i]) * w; pos[i + 1] += (top.y + (u.to.y - top.y) * t - 0.17 * t * (1 - t) - pos[i + 1]) * w; pos[i + 2] += (top.z + (u.to.z - top.z) * t - pos[i + 2]) * w; } }
    for (let i = 3; i < n * 3; i += 3) { if (this.apart && pos[i + 1] < 1.12 && Math.abs(pos[i]) < 0.75) { const z = 0.36 + 0.05 * Math.min(1, (1.12 - pos[i + 1]) * 1.6); if (pos[i + 2] < z) pos[i + 2] += (z - pos[i + 2]) * 0.5; } }
    for (let i = 3; i < n * 3; i += 3) { const y = floor(pos[i], pos[i + 2]) + this.radius; if (pos[i + 1] < y) { pos[i + 1] = y; old[i] += (pos[i] - old[i]) * 0.55; old[i + 2] += (pos[i + 2] - old[i + 2]) * 0.55; old[i + 1] = y; } }
  }
  draw() { tube(this.geometry, (t, out) => { const s = Math.min(this.n - 1.0001, t * (this.n - 1)), i = Math.floor(s), f = s - i, P = this.pos, a = Math.max(0, i - 1) * 3, b = i * 3, c = (i + 1) * 3, d = Math.min(this.n - 1, i + 2) * 3; for (let k = 0; k < 3; k++) { const p0 = P[a + k], p1 = P[b + k], p2 = P[c + k], p3 = P[d + k]; out[k] = p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); } }, this.rings, this.sides, this.radius, this.length, this.lay); }
}
// a tube along at(t), with a frame carried from ring to ring. uv.x: round the rope, uv.y: metres along it
const o = [0, 0, 0], q = [0, 0, 0], TWIST = 7.4;
export function tube(g, at, rings, sides, radius, length, lay = 0) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array; let nx = 0, ny = 0, nz = 1, v = 0;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1); at(t, o); at(Math.min(1, t + 0.002), q); let tx = q[0] - o[0], ty = q[1] - o[1], tz = q[2] - o[2]; if (i === rings - 1) { at(1 - 0.002, q); tx = o[0] - q[0]; ty = o[1] - q[1]; tz = o[2] - q[2]; } let l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    let d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; l = Math.hypot(nx, ny, nz); if (l < 1e-4) { nx = ty; ny = -tx; nz = 0; l = Math.hypot(nx, ny) || 1; } nx /= l; ny /= l; nz /= l; const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
    for (let j = 0; j <= sides; j++, v++) { const a = j / sides * 6.28318, c = Math.cos(a), s = Math.sin(a), x = nx * c + bx * s, y = ny * c + by * s, z = nz * c + bz * s; let r = radius; if (lay) { const f = ((j / sides + t * length * TWIST) * 3) % 1; r *= 1.07 - lay * (2 * f - 1) ** 4; } P[v * 3] = o[0] + x * r; P[v * 3 + 1] = o[1] + y * r; P[v * 3 + 2] = o[2] + z * r; N[v * 3] = x; N[v * 3 + 1] = y; N[v * 3 + 2] = z; U[v * 2] = j / sides; U[v * 2 + 1] = t * length; }
  }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = g.attributes.uv.needsUpdate = true;
}
export function still(material, points, radius, sides = 12, rings = 260) {       // a piece of rope that keeps its shape
  const curve = new THREE.CatmullRomCurve3(points), l = curve.getLength(), r = new Rope(material, 2, rings, sides), p = new THREE.Vector3(); tube(r.geometry, (t, out) => { curve.getPointAt(Math.min(1, t), p); out[0] = p.x; out[1] = p.y; out[2] = p.z; }, rings, sides, radius, l * 0.0158 / radius, 0.13);       // the strands keep their proportion on a thicker rope
  return r.mesh;
}
// three strands laid round each other, with fibres
export function hemp(grain) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); m.onBeforeCompile = (s) => {
    s.uniforms.tGrain = { value: grain }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGrain; varying vec2 vR;').replace('#include <color_fragment>', `float lay = fract(vR.x * 1. + vR.y * 7.4) * 3., strand = abs(fract(lay) - .5) * 2., wide = fwidth(vR.y) * 22.; float gap = mix(strand * strand, .33, smoothstep(.5, 1.4, wide)); float hair = texture2D(tGrain, vec2(vR.x * 2. + vR.y * 1.2, vR.y * 3.)).r; diffuseColor.rgb = mix(vec3(.50, .345, .195), vec3(.70, .535, .345), hair) * (1. - .74 * gap);`).replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse += vec3(.42, .31, .19) * pow(1. - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0., 1.), 2.5) * (.35 + .65 * hair);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (fract(lay) - .5) * .9 * (1. - smoothstep(.5, 1.4, wide)) * normalize(dFdx(vR.y) * vec3(1., 0., 0.) + dFdy(vR.y) * vec3(0., 1., 0.) + 1e-5));'); }; return m;
}
