// How a person walks, worked out from the ground up: the heel lands with the toes raised, the foot rolls flat, the heel lifts over the ball of the foot, the leg swings through with a bent knee. A boot on the ground never slides.
// The hips rise over the standing leg, turn with the leg and sink a little on the free side; shoulders and arms go the other way. js/desert.js and js/globe.js both walk with it.
import * as THREE from 'three';

export const LONG = 0.62;       // metres for one step
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (keys) => (x) => { let i = 0; while (i < keys.length - 2 && x > keys[i + 1][0]) i++; const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], d = x1 - x0, t = Math.min(1, Math.max(0, (x - x0) / d)), slope = (k) => { const a = keys[Math.max(0, k - 1)], b = keys[Math.min(keys.length - 1, k + 1)], c = keys[k]; const l = k ? (c[1] - a[1]) / (c[0] - a[0]) : 0, r = k < keys.length - 1 ? (b[1] - c[1]) / (b[0] - c[0]) : 0; return l * r <= 0 ? 0 : 2 * l * r / (l + r); }, m0 = slope(i) * d, m1 = slope(i + 1) * d, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * y0 + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * y1 + (w - u) * m1; };       // a smooth line through points that never overshoots
const OFF = 0.61, HEEL = [-0.070, -0.125], BALL = [0.127, -0.125];       // OFF: when the toes leave the ground, as a share of two steps
const tilt = line([[0, 0.34], [0.075, 0], [0.34, 0], [0.47, -0.24], [OFF, -0.98], [0.66, -1.06], [0.76, -0.50], [0.86, 0.02], [0.95, 0.30], [1, 0.34]]);       // of the foot: + the toes point up
const about = ([f, h], a) => [-(f * Math.cos(a) - h * Math.sin(a)), -(f * Math.sin(a) + h * Math.cos(a))];       // from the point it rolls over to the ankle
const start = 0.265;       // how far ahead of the hips the heel lands
function leg(p, len = LONG * 2) {       // p: 0 to 1, from one landing of this foot to the next. at: metres ahead of where the heel landed, and height. len: how far the next heel lands ahead of this one (a whole stride, or a shorter one for the first and the last step)
  const a = tilt(p), rest = BALL[0] - HEEL[0]; if (p < OFF) { const heel = a > 0, [f, h] = about(heel ? HEEL : BALL, a); return { f: f + (heel ? 0 : rest), h, a, toe: soft(0.33, 0.42, p) * -Math.min(0, a) * 0.92 }; }
  const s = (p - OFF) / (1 - OFF), [f0, h0] = about(BALL, tilt(OFF)), [f1, h1] = about(HEEL, tilt(1)), x0 = f0 + rest, x1 = f1 + len, d = x1 - x0, u = s * s, w = u * s, f = (2 * w - 3 * u + 1) * x0 + (w - 2 * u + s) * d * 0.80 + (3 * u - 2 * w) * x1 + (w - u) * d * 0.20; return { f, h: mix(h0, h1, soft(0, 1, s)) + 0.052 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.68)), 1.3), a, toe: (1 - soft(0, 0.22, s)) * -tilt(OFF) * 0.92 };
}
export { leg, about, tilt, HEEL, BALL, OFF, start as LEAD };       // js/stride.js builds the first and the last step from the same curves
// w: steps walked (a whole number: a heel lands; even ones are the right one). yaw: 0 looks along -z. from: where the hips were at w = 0. calm: 0 stands, 1 walks
export function gait(w, yaw = 0, from = V(), { arms = 1, live = 0 } = {}) {
  const c = w / 2, tau = Math.PI * 2, feet = {}, turn = (v) => v.applyAxisAngle(UP, yaw), hipsF = w * LONG + 0.012 * Math.sin(tau * w);
  for (const [S, k, o] of [['R', 1, 0], ['L', -1, 0.5]]) { const q = c - o, n = Math.floor(q), p = q - n, g = leg(p), f = (n + o) * 2 * LONG + start + g.f; feet[S] = { at: turn(V(0.092 * k, g.h, -f)).add(from), yaw: yaw - 0.10 * k, pitch: g.a, toe: g.toe }; }
  const beat = Math.cos(tau * (c - 0.02)), late = Math.cos(tau * (c - 0.055)), over = Math.sin(tau * (c + 0.01));       // beat: 1 when the right heel lands. over: 1 in the middle of the right leg's stand
  const rise = -0.046 + 0.021 * -Math.cos(tau * (w - 0.10)), hips = turn(V(0.017 * over, 0, -hipsF)).add(from); hips.y = from.y + 1.0 + rise;
  const hand = (k) => { const s = -late * k, sway = 0.36 * s * arms + 0.03; return { free: [sway, 0.17 + 0.03 * Math.abs(s), 0.30 + 0.24 * Math.max(0, s) * arms + 0.05], hold: hips, along: UP, g: 0, wrist: 0.14 * Math.sin(tau * (c - 0.13)) * -k, ease: 1 + 0.10 * s }; };
  return { yaw, hips, tilt: [-0.045 + 0.012 * Math.cos(tau * w), 0.085 * beat, 0.042 * over], chest: [-0.075 - 0.014 * Math.cos(tau * (w - 0.1)), -0.085 * late, -0.018 * over], head: [-0.03 + 0.010 * Math.cos(tau * w) + live * 0.02, -0.012 * beat, 0], feet, hands: { R: hand(1), L: hand(-1) } };
}
