// How a person in a heavy suit walks, in numbers measured on this body: leg 0.849 m from hip to ankle (thigh 0.444, shin 0.405), sole 0.27 m, hips 0.97 m above the sand.
// The boot: the heel lands with the toes raised, the sole comes down, the heel peels off over the ball of the foot, and the tip of the toe leaves last. Whatever carries weight is a point of the sole that does not move; the ankle is worked out from it, never the other way round.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const line = (keys) => (x) => { let i = 0; while (i < keys.length - 2 && x > keys[i + 1][0]) i++; const [x0, y0] = keys[i], [x1, y1] = keys[i + 1], d = x1 - x0, t = clamp((x - x0) / d), slope = (k) => { const a = keys[Math.max(0, k - 1)], b = keys[Math.min(keys.length - 1, k + 1)], c = keys[k]; const l = k ? (c[1] - a[1]) / (c[0] - a[0]) : 0, r = k < keys.length - 1 ? (b[1] - c[1]) / (b[0] - c[0]) : 0; return l * r <= 0 ? 0 : 2 * l * r / (l + r); }, m0 = slope(i) * d, m1 = slope(i + 1) * d, u = t * t, w = u * t; return (2 * w - 3 * u + 1) * y0 + (w - 2 * u + t) * m0 + (3 * u - 2 * w) * y1 + (w - u) * m1; };       // a smooth line through points that never overshoots

// what to tune. CRUISE, FAST: metres a second on a short and on a long way; START, BRAKE: how hard he speeds up and slows down (m/s2); CADENCE: steps a second that are never passed (2.33: 140 a minute); BOTH: the share of a step in which both boots carry him; HALF: each boot stands this far from the line of the hips; REST: standing, the heels are this far behind the hips
export const WALK = { CRUISE: 1.42, FAST: 1.64, START: 1.9, BRAKE: 1.6, CADENCE: 2.33, BOTH: 0.22, HALF: 0.090, REST: 0.07, TURN: 0.31 };
export const OFF = (1 + WALK.BOTH) / 2;       // when the toe leaves the ground, as a share of two steps (61 %)
export const stepAt = line([[0, 0.40], [0.6, 0.48], [1.0, 0.58], [1.5, 0.71], [1.64, 0.74], [3, 0.74]]);       // the length of one step at this speed: 0.69 m at 123 a minute, never more than 0.74 m, three quarters of the height of his hips
export const ahead = (L, g = 0) => L * clamp(0.42 + 0.60 * g, 0.20, 0.64);       // how far before the hips the heel lands. g: how steep the way is: uphill he reaches further forward, downhill he sets his boots closer under him

// the boot seen from the ankle: [forward, up]. The toe bends by BEND at most, a heavy boot gives no more; after that it rolls on over its tip
const HEEL = [-0.065, -0.125], BALL = [0.127, -0.095], TIP = [0.205, -0.125], BEND = 0.42; export const SOLE = TIP[0] - HEEL[0];
const rot = ([f, h], a) => [f * Math.cos(a) - h * Math.sin(a), f * Math.sin(a) + h * Math.cos(a)];
export const pitch = line([[0, 0.30], [0.075, 0], [0.32, 0], [0.46, -0.24], [OFF, -0.80], [0.67, -0.86], [0.78, -0.40], [0.88, 0.04], [0.96, 0.27], [1, 0.30]]);       // of the foot, + the toes point up: 0 heel lands, OFF toe leaves, 1 heel lands again
export const knee = line([[0, 13], [0.085, 22], [0.28, 18], [0.46, 14], [OFF, 36]]);       // degrees the carrying knee is bent: it gives when the weight comes, straightens as the body passes over it, and bends again to push off
// on a climb the knee is well bent when the boot lands and lifts him through the whole stand; going down it gives way more and more until the other boot has found the ground
export const climb = (p, g) => knee(p) + (g > 0 ? 125 * g * (1 - soft(0.08, 0.40, p)) : -95 * g * soft(0.22, 0.47, p));
// a boot on the ground: where its ankle is, measured from the point under its heel. g: the slope of the sand under it
export function planted(a, g = 0) {
  let at; const toe = a < 0 ? BEND * (1 - Math.exp(a / BEND)) : 0; if (a >= 0) { const v = rot(HEEL, a); at = [-v[0], -v[1]]; } else { const b = rot([BALL[0] - TIP[0], BALL[1] - TIP[1]], a + toe), c = rot(BALL, a); at = [SOLE + b[0] - c[0], b[1] - c[1]]; }
  const [f, h] = rot(at, g); return { f, h, a: a + g, toe };
}
// how far a hip may be from an ankle when the knee is bent by so many degrees
const L1 = 0.4435, L2 = 0.4053; export const reach = (deg) => Math.sqrt(L1 * L1 + L2 * L2 + 2 * L1 * L2 * Math.cos(deg * Math.PI / 180));

// the upper body. w: steps walked (whole: a heel lands, even ones are the right one); m: how much he walks, 0 to 1; v: metres a second; push: how he speeds up (+) or slows down (-), m/s2
export function carry(w, m, v, push) {
  const tau = Math.PI * 2, c = w / 2, beat = Math.cos(tau * (c - 0.02)), late = Math.cos(tau * (c - 0.06)), over = Math.sin(tau * (c + 0.01)), twice = Math.cos(tau * (w - 0.10)), lean = 0.050 + 0.026 * v + 0.022 * push;       // beat: 1 when the right heel lands; late: the same a moment later, for shoulders and arms; over: 1 in the middle of the right leg's stand
  const arm = (k) => { const s = -late * k + 0.10 * Math.cos(tau * (c * 2 - 0.1)) * k, far = (k > 0 ? 0.235 : 0.215) * m; return { free: [far * s + 0.02, 0.19 + 0.02 * Math.abs(s) * m, 0.34 + 0.15 * Math.max(0, s) * m + (k > 0 ? 0.02 : 0)], wrist: 0.10 * Math.sin(tau * (c - 0.15)) * -k * m, ease: 1 + 0.08 * s * m }; };
  return { tilt: [-0.40 * lean, 0.078 * beat * m, 0.050 * over * m], chest: [-lean - 0.010 * twice * m, -0.072 * late * m, -0.020 * over * m], head: [-0.015 - 0.22 * lean + 0.006 * twice * m, -0.010 * beat * m, 0.006 * over * m], R: arm(1), L: arm(-1) };
}
