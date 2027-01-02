// How the astronaut follows the scrollbar, and what he does while he waits. The visitor's scroll says where he is: nothing here decides when to go or how fast.
// s, his place on the path, closes in on the place the page asks for within about a tenth of a second (GLIDE), and the legs are worked out from the metres he has really covered. So he strolls, strides or hurries exactly as the page is scrolled.
// A boot on the ground stays where it landed and lifts when the hips have gone past it; the other one swings to its next place by distance, not by time. Faster than about four steps a second the steps get longer instead of quicker.
// When the page rests, his place is fixed at once; a boot still in the air comes down beside the other (SETTLE), and he breathes, looks round, shifts his weight. Scrolled back, he turns round while he is already on his way (TURN). Nothing here is drawn (see js/globe.js).
import * as THREE from 'three';
import { gait, LONG, leg, HEEL, LEAD, OFF } from './gait.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const HALF = 0.092, FLAT = -HEEL[0], REST = 0.07;       // HALF: the boots stand this far from the line of the hips; FLAT: a flat boot has its ankle this far ahead of the heel; REST: the hips stand this far ahead of the heels
// what to tune for the walk. GLIDE: seconds in which two thirds of the way to the asked place are covered (0: rigid). CADENCE: steps per second that are never passed; SETTLE: seconds for a boot to come down when the page rests; TURN: seconds to turn round; BACK: metres he may be pushed back before he turns
export const WALK = { GLIDE: 0.042, CADENCE: 3.6, SETTLE: 0.20, TURN: 0.34, BACK: 0.10 };
const GONE = OFF * 2 * LONG - LEAD;       // the hips are this far past the heel when the toes leave the ground
const side = (S) => (S === 'R' ? 1 : -1), other = (S) => (S === 'R' ? 'L' : 'R');
// a swinging boot seen from the hips: p from OFF (toes leave) to 1 (heel lands)
const swing = (p) => { const g = leg(p); return { f: g.f - (p * 2 * LONG - LEAD), h: g.h, a: g.a, toe: g.toe }; };

// what to tune for the waiting body (seconds): BREATH in, out, pause; SHIFT between changes of stance; LOOK between glances of the helmet; GESTURE between small gestures
const BREATH = { IN: [1.6, 2.2], OUT: [2.1, 3.0], REST: 0.4 }, SHIFT = [5, 11], LOOK = [3.5, 11.5], GESTURE = [12, 30];

export class Stride {
  constructor() {
    this.dir = 1; this.psi = 0; this.s = 0; this.v = 0; this.time = 0; this.events = []; this.lead = 'R'; this.w = 0.5; this.walking = 0; this.quiet = 1; this.back = 0; this.count = 0; this.turn = null; this.trail = null;
    this.load = 0; this.loadTo = 0; this.nextShift = 5; this.act = null; this.nextLook = 5 + Math.random() * 4; this.nextGest = 14 + Math.random() * 8; this.lastAct = null; this.br = { t: 0, in: 1.9, out: 2.5, rest: 0.2, a: 1 }; this.brv = 0; this.brl = 0; this.gust = 0; this.gs = 0; this.gk = Math.random() < 0.5 ? -1 : 1; this.keep = null; this.seed = Math.random() * 40; this.stand(0);
  }
  stand(at) { this.foot = {}; for (const S of 'RL') this.foot[S] = { on: true, H: at - this.dir * (REST + 0.03 * side(S)), q: 0, n: 0, goal: 0, from: null, down: null }; }       // H: where the heel stands on the path
  snap(goal) { this.s = goal; this.v = 0; this.dir = 1; this.psi = 0; this.turn = null; this.back = 0; this.quiet = 1; this.walking = 0; this.stand(goal); this.keep = null; this.trail = null; this.events.length = 0; }
  get mode() { return this.turn ? 'turn' : this.quiet < 0.06 ? 'walk' : this.foot.R.on && this.foot.L.on ? 'idle' : 'stop'; }
  past(F) { return this.dir * (this.s - F.H); }       // how far the hips are ahead of a heel that stands
  // ---------------------------------------------------------------- one picture further
  update(dt, goal) {
    this.time += dt; this.events.length = 0; if (dt <= 0) return; const s0 = this.s, rest = goal - s0; this.s = Math.abs(rest) * Math.exp(-dt / Math.max(1e-4, WALK.GLIDE)) < 0.35 * dt ? goal : goal - Math.sign(rest) * (Math.abs(rest) * Math.exp(-dt / Math.max(1e-4, WALK.GLIDE)) - 0.35 * dt);
    const ds = this.s - s0, now = Math.abs(ds) / dt; this.v += (ds / dt - this.v) * (1 - Math.exp(-dt * 18)); this.quiet = now > 0.03 ? 0 : this.quiet + dt;
    this.back = ds * this.dir < 0 ? this.back - ds * this.dir : Math.max(0, this.back - Math.abs(ds) * 2); if (this.back > WALK.BACK) this.around();
    if (this.turn) this.pivot(dt); else if (this.quiet < 0.06) this.step(ds * this.dir, Math.max(Math.abs(this.v), now * 0.5)); else this.settle(dt);
    const to = this.quiet < 0.06 ? 1 : 0; this.walking += (to - this.walking) * (1 - Math.exp(-dt * (to ? 13 : 9))); this.idle(dt, !to && this.foot.R.on && this.foot.L.on && !this.turn);
  }
  // the legs, driven by the metres covered (du). long: the length of one step at this speed
  step(du, speed) {
    const u = this.dir * this.s, long = Math.max(LONG, (speed + 1.13) / WALK.CADENCE), F = this.foot; this.act = null;
    for (const S of 'RL') if (F[S].down) { const f = F[S], at = this.poseOf(S); f.down = null; f.on = false; f.q = 0.2; f.n = ++this.count; this.lift(f, at); }       // he was about to stand, and goes on
    for (const S of this.past(F.R) >= this.past(F.L) ? 'RL' : 'LR') {       // a boot lifts when the hips have gone past it, or, from standing, as soon as they move off
      const f = F[S], o = F[other(S)], d = this.past(f); if (!f.on || !(d > GONE || (o.on && d > 0.13 && this.past(o) > -0.06 && du > 0))) continue;
      const at = this.poseOf(S); if (d <= GONE) this.w = Math.floor(this.w / 2) * 2 + (S === 'R' ? 1.5 : 0.5); f.on = false; f.q = 0; f.n = ++this.count; this.lift(f, d < 0.7 ? at : null); this.trail ??= f.H + this.dir * (FLAT + 0.09); this.events.push({ kind: 'push', foot: S, a: f.H + this.dir * 0.09, l: this.dir * side(S) * HALF, speed: Math.min(speed, 2) });
    }
    const air = ['R', 'L'].filter((S) => !F[S].on).sort((a, b) => F[a].n - F[b].n), lead = air[0]; let share_ = 0;
    air.forEach((S, i) => { const f = F[S], o = F[other(S)], base = i ? F[air[0]].goal : this.dir * o.H; f.goal = base + long; const left = Math.max(f.goal - LEAD - (u - du), (1 - f.q) * Math.max(0.20, speed * 0.07), 1e-5), part = du / left; f.q = part >= 1 || f.q > 0.998 ? 1 : clamp(f.q + (1 - f.q) * part); if (!i) share_ = part; });
    { const S = lead ?? (this.past(F.R) > this.past(F.L) ? 'R' : 'L'), even = S === 'R' ? 0 : 1, n = Math.floor((this.w - even) / 2) * 2 + 2 + even, next = n - this.w > 1.999 ? n - 2 : n; if (!lead) share_ = du / Math.max(0.05, this.dir * F[other(S)].H + long - LEAD - (u - du)); this.w += (next - this.w) * clamp(share_, 0, 1); }       // the beat of the upper body: a whole number when a heel lands, even for the right one
    for (const S of air) { const f = F[S]; if (f.q < 1) continue; f.on = true; f.H = this.dir * (u + LEAD - clamp(u + LEAD - f.goal, 0, Math.max(0, du))); f.from = null; this.lead = other(S); this.landed(S, speed); }
  }
  lift(f, at) { const g = swing(mix(OFF, 1, f.q)); f.q0 = f.q; f.from = at ? { f: this.dir * (at.a - this.s) - g.f, h: at.h - g.h, a: at.pitch - g.a, toe: at.toe - g.toe } : null; }       // what differs between the boot as it is and the swing it goes into dies away on the way
  // a heel has come down: dust and a print. Hurrying, the steps are longer than the prints may lie apart: the ones in between are put in, never beyond him
  landed(S, speed) {
    const a = this.foot[S].H + this.dir * (FLAT + 0.09), l = this.dir * side(S) * HALF, gap = this.trail === null ? 0 : (a - this.trail) * this.dir, n = gap > 1.05 ? Math.round(gap / 0.72) : 1;
    for (let i = Math.max(1, n - 7); i < n; i++) this.events.push({ kind: 'trace', a: this.trail + this.dir * gap * i / n, l: (n - i) % 2 ? -l : l, speed: 0.5 }); this.trail = a; this.events.push({ kind: 'plant', foot: S, a, l, speed: Math.min(speed, 2) });
  }
  // the page rests: first the boot in the air comes down beside the other, then the one that was left behind is brought up. The hips no longer move along the path
  settle(dt) {
    const F = this.foot; let free = true;
    for (const S of ['R', 'L'].sort((a, b) => F[a].on - F[b].on)) {
      const f = F[S], to = REST + (S === this.lead ? 0.03 : -0.03); if (f.down) { f.down.t += dt / WALK.SETTLE; if (f.down.t >= 1) { f.on = true; f.H = this.s - this.dir * f.down.to; f.down = null; this.landed(S, 0.12); } else if (f.down.t < 0.45) free = false; continue; }
      if (!free || (f.on && Math.abs(this.past(f) - REST) < 0.085)) continue; const at = this.poseOf(S); f.down = { t: 0, to, f: this.dir * (at.a - this.s), h: at.h, a: at.pitch, toe: at.toe, arc: f.on ? 0.06 : 0.015 }; f.on = false; free = false;
    }
  }
  // scrolled back: he turns to the other side, one boot after the other, while he is already going there
  around() { this.back = 0; const held = {}; for (const S of 'RL') held[S] = this.poseOf(S); this.dir = -this.dir; const first = this.foot.R.on && !this.foot.L.on ? 'L' : !this.foot.R.on ? 'R' : this.lead; this.turn = { t: 0, from: this.psi, to: this.dir > 0 ? 0 : Math.PI, first, held, go: {} }; this.trail = null; this.act = null; for (const S of 'RL') { const f = this.foot[S]; f.down = f.from = null; f.on = true; f.H = this.s; } }
  pivot(dt) {
    const T = this.turn; T.t += dt / WALK.TURN * (1 + Math.min(2, Math.abs(this.v) / 3)); this.psi = mix(T.from, T.to, soft(0, 1, T.t));
    for (const S of 'RL') { const at = T.held[S], [a, b] = S === T.first ? [0, 0.56] : [0.42, 1]; if (!T.go[S] && (T.t >= a || Math.abs(at.a - this.s) > 0.5)) T.go[S] = { from: { ...at, a: clamp(at.a - this.s, -0.5, 0.5) }, a: Math.min(a, T.t), b }; }
    if (T.t < 1) return; for (const S of 'RL') { const f = this.foot[S]; f.on = true; f.H = this.s - this.dir * (S === T.first ? 0.10 : 0.02); } this.psi = T.to; this.turn = null; this.w = T.first === 'R' ? 0.5 : 1.5;
  }
  // where a boot is now: a along the path, l across it, h: the height of the ankle
  poseOf(S) {
    const f = this.foot[S], l = this.dir * side(S) * HALF, T = this.turn;
    if (T) { const g = T.go[S], h = T.held[S]; if (!g) return h; const k = soft(g.a, g.b, T.t), o = g.from, rel = FLAT - (S === T.first ? 0.10 : 0.02); return { a: this.s + mix(o.a, this.dir * rel, k), l: mix(o.l, l, k), h: mix(o.h, 0.125, k) + 0.05 * Math.sin(Math.PI * k), pitch: mix(o.pitch, 0, k), toe: mix(o.toe, 0, k), psi: mix(o.psi, T.to, k) }; }
    const psi = this.psi;
    if (f.down) { const d = f.down, k = soft(0, 1, d.t); return { a: this.s + this.dir * mix(d.f, FLAT - d.to, k), l, h: mix(d.h, 0.125, k) + d.arc * Math.sin(Math.PI * k), pitch: mix(d.a, 0, k), toe: mix(d.toe, 0, k), psi }; }
    if (f.on) { const g = leg(clamp((this.past(f) + LEAD) / (2 * LONG), 0, OFF - 1e-4)); return { a: f.H + this.dir * g.f, l, h: g.h, pitch: g.a, toe: g.toe, psi }; }
    const g = swing(mix(OFF, 1, f.q)), o = f.from, e = o ? 1 - soft(f.q0, Math.min(1, f.q0 + 0.6), f.q) : 0; return { a: this.s + this.dir * (g.f + (o ? o.f * e : 0)), l, h: Math.max(0.10, g.h + (o ? o.h * e : 0)), pitch: g.a + (o ? o.a * e : 0), toe: g.toe + (o ? o.toe * e : 0), psi };
  }
  idle(dt, free) {
    if (!free) { this.loadTo = 0; this.load *= Math.exp(-dt * 8); this.nextShift = Math.max(this.nextShift, 3); this.nextLook = Math.max(this.nextLook, 2.5); this.nextGest = Math.max(this.nextGest, 6); return; }
    this.nextShift -= dt; if (this.nextShift <= 0) { this.loadTo = (this.loadTo > 0 ? -1 : 1) * (0.45 + Math.random() * 0.55); this.nextShift = SHIFT[0] + Math.random() * (SHIFT[1] - SHIFT[0]); }       // a change of stance every 5 to 11 s, over about two seconds
    this.load += (this.loadTo - this.load) * (1 - Math.exp(-dt * 1.4));
    this.nextLook -= dt; this.nextGest -= dt;
    if (!this.act && (this.nextGest <= 0 || this.nextLook <= 0)) {       // the helmet looks about every 6 to 15 s; a small gesture comes every 12 to 30 s; never the same one twice running
      const gesture = this.nextGest <= 0, kinds = (gesture ? ['wrist', 'shoulders', 'down'] : ['look', 'up', 'look', 'down']).filter((k) => k !== this.lastAct), kind = kinds[Math.floor(Math.random() * kinds.length)];
      this.act = { kind, gesture, k: Math.random() < 0.5 ? -1 : 1, t: 0, dur: { look: 3.4, up: 3.0, down: 3.2, wrist: 3.4, shoulders: 2.2 }[kind] * (0.85 + Math.random() * 0.3) };
    }
    if (this.act && (this.act.t += dt) >= this.act.dur) { this.lastAct = this.act.kind; if (this.act.gesture) this.nextGest = GESTURE[0] + Math.random() * (GESTURE[1] - GESTURE[0]); else this.nextLook = LOOK[0] + Math.random() * (LOOK[1] - LOOK[0]); this.nextGest = Math.max(this.nextGest, 3); this.nextLook = Math.max(this.nextLook, 3); this.act = null; }
  }
  // breathing: in 1.6 to 2.2 s, out 2.1 to 3 s, a pause of up to 0.4 s; every breath a little different. brv: -1 (out) to 1 (in); brl: the same a moment later, for the arms and the hands
  breathe(dt) {
    const B = this.br; B.t += dt; const T = B.in + B.out + B.rest; if (B.t >= T) { B.t -= T; B.in = BREATH.IN[0] + Math.random() * (BREATH.IN[1] - BREATH.IN[0]); B.out = BREATH.OUT[0] + Math.random() * (BREATH.OUT[1] - BREATH.OUT[0]); B.rest = Math.random() * BREATH.REST; B.a = 0.85 + Math.random() * 0.30; }
    const v = B.t < B.in ? (1 - Math.cos(Math.PI * B.t / B.in)) / 2 : B.t < B.in + B.out ? (1 + Math.cos(Math.PI * (B.t - B.in) / B.out)) / 2 : 0;
    this.brv = (2 * v - 1) * B.a; this.brl += (this.brv - this.brl) * (1 - Math.exp(-dt * 3.2)); this.gs += (this.gust - this.gs) * (1 - Math.exp(-dt * 3));
  }
  // ---------------------------------------------------------------- the whole body in the frame of the path: a along the path, l across it (to the right of a body that faces +a), y above the ground
  body(dt) {
    if (dt > 0) this.breathe(dt); const m = this.mode, time = this.time + this.seed, breath = this.brv, bl = this.brl, gs = this.gs, sway = 0.011 * Math.sin(time * 0.52) + 0.004 * Math.sin(time * 0.23 + 1), L = this.load, k = this.walking, c = Math.cos(this.psi);
    const R0 = { hips: [0.028 * L, 0.990 + breath * 0.003], tilt: [0, sway * 1.2, sway * 1.9 + 0.045 * L + 0.012 * gs * this.gk], chest: [0.026 * breath + 0.028 * gs, -sway * 1.5, -sway * 1.4 - 0.02 * L], head: [0.03 + 0.015 * Math.sin(time * 0.6) - 0.006 * bl + 0.10 * gs, 0.05 * Math.sin(time * 0.43) + 0.03 * Math.sin(time * 0.19) + 0.09 * gs * this.gk, -0.02 * L], free: {}, wrist: {}, ease: { R: 1, L: 1 } };
    for (const S of 'RL') {       // each arm has its own clocks (slow, not multiples of each other), its own swell of amplitude, and follows the breath a moment after the chest
      const s = side(S), f = S === 'R' ? 0.4 : 2.3, swell = 0.75 + 0.25 * Math.sin(time * 0.09 + f), drift = (a, b, c) => swell * (0.6 * Math.sin(time * a + f) + 0.4 * Math.sin(time * b + 2.1 * f + c));
      R0.free[S] = [-0.03 + 0.012 * bl + sway * 1.6 * s + 0.030 * drift(0.41 * (1 + 0.11 * s), 0.173 * (1 - 0.07 * s), 0), 0.34 + 0.012 * bl + 0.03 * gs + 0.022 * drift(0.29 * (1 - 0.09 * s), 0.117, 1.3), 0.36 + 0.035 * drift(0.53, 0.217 * (1 + 0.1 * s), 2.4)]; R0.wrist[S] = 0.04 * drift(0.67 * (1 + 0.08 * s), 0.31, 0.7); }
    const feet = { R: this.poseOf('R'), L: this.poseOf('L') }, speed = Math.abs(this.v); let P = R0;
    // the upper body: the walk's own, the standing one, or a blend of the two; hurrying, he leans into it a little
    if (k > 0.01) {
      const g = gait(this.w, 0, V(), { arms: clamp(0.62 + 0.30 * speed, 0.62, 1.3) }), hurry = 0.09 * soft(1.2, 6, speed), W = { hips: [g.hips.x, g.hips.y], tilt: add(g.tilt, [-hurry * 0.5, 0, 0]), chest: add(g.chest, [-hurry, 0, 0]), head: add(g.head, [hurry, 0, 0]), free: { R: g.hands.R.free, L: g.hands.L.free }, wrist: { R: g.hands.R.wrist, L: g.hands.L.wrist }, ease: { R: g.hands.R.ease, L: g.hands.L.ease } };
      P = { hips: lerp(R0.hips, W.hips, k), tilt: lerp(R0.tilt, W.tilt, k), chest: lerp(R0.chest, W.chest, k), head: lerp(R0.head, W.head, k), free: { R: lerp(R0.free.R, W.free.R, k), L: lerp(R0.free.L, W.free.L, k) }, wrist: { R: mix(R0.wrist.R, W.wrist.R, k), L: mix(R0.wrist.L, W.wrist.L, k) }, ease: { R: mix(1, W.ease.R, k), L: mix(1, W.ease.L, k) } };
    }
    if (this.act && k < 0.05) {       // the small things he does while he waits, on top of the standing body
      const A = this.act, u = A.t / A.dur, env = soft(0, 0.3, u) * soft(1, 0.7, u); P = { ...R0, hips: R0.hips.slice(), head: R0.head.slice(), chest: R0.chest.slice(), free: { R: R0.free.R.slice(), L: R0.free.L.slice() } };
      if (A.kind === 'look') { P.head = add(P.head, [-0.02, 0.62 * A.k * env, 0.04 * A.k * env]); P.chest = add(P.chest, [0, 0.20 * A.k * env, 0]); }
      else if (A.kind === 'up') { P.head = add(P.head, [-0.42 * env, 0.10 * A.k * env, 0]); P.chest = add(P.chest, [-0.05 * env, 0, 0]); }
      else if (A.kind === 'down') { P.head = add(P.head, [0.34 * env, 0.20 * A.k * env, 0]); P.chest = add(P.chest, [0.03 * env, 0.06 * A.k * env, 0]); }       // a look at his own footprints
      else if (A.kind === 'shoulders') { const e2 = Math.sin(Math.PI * u) ** 2; P.chest = add(P.chest, [0, 0.07 * A.k * e2, 0.05 * A.k * e2]); P.free.R = add(P.free.R, [0.10 * e2, 0.06 * e2, 0]); P.free.L = add(P.free.L, [-0.08 * e2, 0.06 * e2, 0]); }
      else if (A.kind === 'wrist') { P.head = add(P.head, [0.30 * env, -0.22 * env, 0]); P.chest = add(P.chest, [0.05 * env, -0.10 * env, 0]); P.free.L = lerp(P.free.L, [0.62, 0.16, 1.70], env); P.free.R = add(P.free.R, [0.05 * env, 0, 0]); }
    }
    // arms, head and shoulders arrive a little after the hips do: momentum
    const K = this.keep ||= { tilt: P.tilt.slice(), chest: P.chest.slice(), head: P.head.slice(), free: { R: P.free.R.slice(), L: P.free.L.slice() }, hips: P.hips.slice() }, f = (r) => 1 - Math.exp(-dt * r), fast = 7 + 11 * k;
    K.tilt = lerp(K.tilt, P.tilt, f(fast + 4)); K.chest = lerp(K.chest, P.chest, f(fast + 2)); K.head = lerp(K.head, P.head, f(fast - 1)); K.hips = lerp(K.hips, P.hips, f(fast + 8)); for (const S of 'RL') K.free[S] = lerp(K.free[S], P.free[S], f(fast - 2));
    return { feet, hips: { a: this.s, l: c * K.hips[0], y: K.hips[1] }, tilt: K.tilt, chest: K.chest, head: K.head, free: K.free, wrist: P.wrist, ease: P.ease, walking: k, mode: m, psi: this.psi };
  }
}
