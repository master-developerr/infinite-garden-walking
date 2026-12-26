// Footsteps in the grass. A map fixed to the soil remembers, for every spot along his path, how the plants are bent there:
// the sole folds them flat, the sides of the boot and the trouser leg shove their neighbours outward, and they rise again slowly once he has moved on.
import * as THREE from 'three';
import { HEADING, shared } from './common.js';

const AREA = { x: -5.6, z: -1.3, w: 7.2 }, F = (v) => v.toFixed(4), LO = `vec2(${F(AREA.x)}, ${F(AREA.z)})`, W = F(AREA.w), PAST = 9, WEIGHT = 0.5;     // metres; seconds of walking laid down before the first look; how hard he presses, 1 = on earth
Object.assign(shared, { tTread: { value: null } });
// xy = where the tip of a stem one metre long ends up, z = how far it is folded over (0 upright, 1 flat on the ground)
export const TREAD_GLSL = `uniform sampler2D tTread; vec3 tread(vec2 p) { vec2 e = min(p - ${LO}, ${LO} + ${W} - p); float k = smoothstep(0.0, 0.4, min(e.x, e.y)); if (k <= 0.0) return vec3(0.0); vec2 s = textureLod(tTread, fract((p + uScroll) / ${W}), 0.0).xy * k; float m = length(s), a = min(m, 1.0); return vec3(s * sin(1.5 * a) / max(m, 0.0001), a); }`;

export class Tread {
  constructor(low) {
    this.n = low ? 224 : 384; const rt = () => new THREE.WebGLRenderTarget(this.n, this.n, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); this.now = rt(); this.old = rt(); this.dist = null;
    const six = () => ({ value: Array.from({ length: 6 }, () => new THREE.Vector3()) }); this.u = { uScroll: { value: new THREE.Vector2() }, tOld: { value: null }, uDt: { value: 0 }, uLimb: six(), uFrom: six() }; this.held = Array.from({ length: 6 }, () => new THREE.Vector3());
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
      // xy = where the plants lean now, zw = the set they have taken: bruised stems spring back to it at once, and out of it only over many seconds
      fragmentShader: `precision highp float; uniform sampler2D tOld; uniform vec2 uScroll; uniform float uDt; uniform vec3 uLimb[6], uFrom[6];
        void push(inout vec4 s, vec2 dir, float mag, float set, float h) { s.xy += dir * max(mag - dot(s.xy, dir), 0.0) * smoothstep(0.0, 0.2, mag) * min(1.0, h * 75.0); s.xy /= max(1.0, length(s.xy)); s.zw += (s.xy - s.zw) * min(1.0, set * h); }
        void main() { vec2 p = ${LO} + mod(gl_FragCoord.xy * ${(AREA.w / this.n).toFixed(7)} - uScroll - ${LO}, ${W}); vec4 s = texelFetch(tOld, ivec2(gl_FragCoord.xy), 0); if (p.y < ${F(AREA.z + 0.2)} || p.x > ${F(AREA.x + AREA.w - 0.2)}) s = vec4(0.0);
          float h = uDt / ${low ? 2 : 3}.0; for (int k = 1; k <= ${low ? 2 : 3}; k++) { float f = float(k) / ${low ? 2 : 3}.0;
            for (int i = 0; i < 6; i += 3) { vec3 a = mix(uFrom[i], uLimb[i], f), b = mix(uFrom[i + 1], uLimb[i + 1], f), c = mix(uFrom[i + 2], uLimb[i + 2], f); vec2 ab = b.xz - a.xz, ahead = normalize(ab), go = (uLimb[i + 1].xz - uFrom[i + 1].xz) / max(uDt, 0.001);
              float t = clamp(dot(p - a.xz, ab) / dot(ab, ab), 0.0, 1.0); vec2 d = p - a.xz - ab * t; float l = length(d), y = max(mix(a.y, b.y, t), 0.0), deep = clamp(1.0 - y / 0.19, 0.0, 1.0), sole = smoothstep(0.135, 0.075, l), side = smoothstep(0.38, 0.08, l); vec2 away = d / max(l, 0.001);
              push(s, normalize(away * mix(1.0, 0.16, sole) + ahead * sole * 0.75 + go * 0.12 * side + 0.0001), deep * max(sole, side * ${F(0.62 * (0.4 + 0.6 * WEIGHT))}), deep * (sole * 12.0 + side * 4.0) * ${F(WEIGHT)}, h);
              d = p - c.xz; l = length(d); side = smoothstep(0.24, 0.07, l); push(s, normalize(d / max(l, 0.001) + go * 0.16 + 0.0001), 0.55 * side, 0.5 * side, h); }
            s.xy += (s.zw - s.xy) * (1.0 - exp(-5.0 * h)); s.zw *= exp(-h * (0.022 + 0.9 * max(length(s.zw) - 0.80, 0.0))); }
          gl_FragColor = clamp(s, -1.0, 1.0); }` })); quad.frustumCulled = false; this.scene.add(quad);
  }
  step(r, suit, dist, phase, dt, legs = null) {
    const { uScroll, uLimb, uFrom } = this.u, x = dist * Math.sin(HEADING), z = -dist * Math.cos(HEADING), mx = x - uScroll.value.x, mz = z - uScroll.value.y; uScroll.value.set(x, z); suit.limbs(phase, uLimb.value);
    uFrom.value.forEach((v, i) => { v.copy(dt === null ? uLimb.value[i] : this.held[i]); if (dt !== null) { v.x -= mx; v.z -= mz; } this.held[i].copy(uLimb.value[i]); });
    if (legs && dt) [0, 3].forEach((i, n) => { const a = uLimb.value[i], b = uLimb.value[i + 1], v = uFrom.value[i + 1]; legs[n * 2].set((a.x + b.x) / 2, (a.z + b.z) / 2, Math.max(0, Math.min(a.y, b.y)), 0); legs[n * 2 + 1].set((b.x - v.x) / dt / suit.pace, (b.z - v.z) / dt / suit.pace, 0, 0); });
    this.u.uDt.value = dt ?? 0; [this.now, this.old] = [this.old, this.now]; this.u.tOld.value = this.old.texture; r.setRenderTarget(this.now); r.render(this.scene, this.cam);
  }
  render(r, suit, dist, legs) {
    // the trail is worked out at the pace the stride was made for, however slowly he goes
    const dt = this.dist === null ? 9 : (dist - this.dist) / suit.stride; if (Math.abs(dt) > 0.5) { // begin with the trail he has already left
      for (const t of [this.now, this.old]) { r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); } r.setClearColor(0, 1); const n = PAST * 30; for (let i = n; i >= 0; i--) this.step(r, suit, dist - suit.stride * i / 30, suit.phase - i / 30 / suit.head.period, i === n ? null : 1 / 30);
    } else if (dt > 0) this.step(r, suit, dist, suit.phase, dt, legs); this.dist = dist; shared.tTread.value = this.now.texture;
  }
}
