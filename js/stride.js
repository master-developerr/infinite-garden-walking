// How the astronaut gets from one place to the next, and what he does while he waits: a small state machine that turns "the visitor wants to be there" into a body with weight.
// idle -> ready (the weight goes over the back foot) -> start (the first step, from standing) -> walk (the cycle of js/gait.js) -> stop (the last step lands, the back foot is brought up beside it) -> idle (breathing, looking round, shifting his weight)
// and turn, when the visitor goes back the way he came. A boot on the ground stays exactly where it landed: the ground turns under him and the boots turn with it. Nothing here is drawn (see js/globe.js).
import * as THREE from 'three';
import { gait, LONG, leg, about, HEEL, LEAD } from './gait.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const HALF = 0.092, FLAT = -HEEL[0], END = 0.045;       // HALF: the boots stand this far from the line of the hips; FLAT: a flat boot has its ankle this far ahead of the heel; END: where the hips end up, ahead of the front heel, in units of FLAT
const CRUISE = 1.55, FAST = 2.5, ENDS = 0.95, SPEEDUP = 2.6, SLOWDOWN = 3.4;       // steps per second, and how quickly that changes
const READY = 0.42, ROLL = 0.17, SWING = 0.52, CLOSE = 0.86, HIPS = 0.74, TURN = 1.12;       // seconds
const side = (S) => (S === 'R' ? 1 : -1), other = (S) => (S === 'R' ? 'L' : 'R');
const hermite = (p0, p1, v0, v1, T, t) => { const s = clamp(t / T), u = s * s, w = u * s; return (2 * w - 3 * u + 1) * p0 + (w - 2 * u + s) * v0 * T + (3 * u - 2 * w) * p1 + (w - u) * v1 * T; };
// what to tune for the waiting body (seconds): BREATH in, out, pause; SHIFT between changes of stance; LOOK between glances of the helmet; GESTURE between small gestures
const BREATH = { IN: [1.6, 2.2], OUT: [2.1, 3.0], REST: 0.4 }, SHIFT = [5, 11], LOOK = [3.5, 11.5], GESTURE = [12, 30];
const TURNS = [[0.08, 0.40, Math.PI / 2], [0.27, 0.60, Math.PI / 2], [0.46, 0.78, Math.PI], [0.66, 0.98, Math.PI]];       // the four little steps of a turn on the spot: [from, to, angle]; the feet take them in turn

export class Stride {
  constructor() {
    this.dir = 1; this.psi = 0; this.s = 0; this.mode = 'idle'; this.t = 0; this.time = 0; this.events = []; this.lead = 'R'; this.wv = 0; this.w = 0; this.off = 0; this.vel = 0;
    this.foot = { R: { H: 0.03 - FLAT, l: HALF, roll: 0 }, L: { H: -0.03 - FLAT, l: -HALF, roll: 0 } };
    this.load = 0; this.loadTo = 0; this.nextShift = 5; this.act = null; this.nextLook = 5 + Math.random() * 4; this.nextGest = 14 + Math.random() * 8; this.lastAct = null; this.br = { t: 0, in: 1.9, out: 2.5, rest: 0.2, a: 1 }; this.brv = 0; this.brl = 0; this.gust = 0; this.gs = 0; this.gk = Math.random() < 0.5 ? -1 : 1; this.keep = null; this.seed = Math.random() * 40;
  }
  snap(goal) { this.s = goal; this.mode = 'idle'; this.t = 0; this.wv = 0; this.vel = 0; this.dir = 1; this.psi = 0; this.foot = { R: { H: goal + 0.03 - FLAT, l: HALF, roll: 0 }, L: { H: goal - 0.03 - FLAT, l: -HALF, roll: 0 } }; this.keep = null; this.events.length = 0; }
  planted(F) { const [f, h] = about(HEEL, F.roll); return { a: F.H + this.dir * f, l: F.l, h, pitch: F.roll, toe: 0, yaw: 0 }; }
  // ---------------------------------------------------------------- what he decides
  update(dt, goal) {
    this.time += dt; this.t += dt; this.events.length = 0; const before = this.s * this.dir, d = goal - this.s;
    switch (this.mode) {
      case 'idle': this.idle(dt); if (Math.abs(d) > 0.42 && this.time > 0.35) { if (d * this.dir < 0) this.around(); else { this.mode = 'ready'; this.t = 0; this.act = null; } } break;
      case 'ready': if (this.t >= READY) this.begin(goal); break;
      case 'start': this.first(goal); break;
      case 'walk': this.step(dt, goal); break;
      case 'stop': this.last(); break;
      case 'turn': this.pivot(); break;
    }
    this.vel += ((this.s * this.dir - before) / Math.max(dt, 1e-3) - this.vel) * (1 - Math.exp(-dt * 20));
  }
  idle(dt) {
    for (const S of 'RL') { const F = this.foot[S]; if (F.roll > 0.002) { F.roll *= Math.exp(-dt * 11); if (F.roll < 0.003) F.roll = 0; } }
    this.s = (this.planted(this.foot.R).a + this.planted(this.foot.L).a) / 2;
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
  // the first step: the front foot rolls over its toes, swings through and lands as the next foot of the walk; the hips are carried along
  begin(goal) {
    const lead = this.lead, rear = other(lead), L = this.foot[lead], B = this.foot[rear], dir = this.dir, j0 = lead === 'R' ? 0 : 1, Hr = dir * B.H;       // u = dir * a: in this frame he always walks towards growing u
    const off = Hr - (j0 - 1) * LONG - LEAD, Hold = dir * L.H, Hnew = off + j0 * LONG + LEAD, hips0 = this.s * dir, stopAt = this.whereStop(goal, j0, off);
    this.go = { lead, rear, j0, off, Hold, len: Hnew - Hold, hips0, Hr, hips1: off + j0 * LONG, vEnd: stopAt === j0 ? 0.42 : LONG * CRUISE * 1.07, T: ROLL + SWING, stopAt };
    this.off = off; this.mode = 'start'; this.t = 0; this.w = j0; this.wv = CRUISE;
  }
  whereStop(goal, from, off) { return Math.max(from, Math.round((goal * this.dir - off - LEAD - END) / LONG)); }
  first() {
    const g = this.go; if (this.t < g.T) { this.s = this.dir * hermite(g.hips0, g.hips1, 0, g.vEnd, g.T, this.t); return; }
    this.mode = 'walk'; this.t = 0; this.stopAt = g.stopAt; this.wv = g.stopAt === g.j0 ? 1.0 : CRUISE * 0.95; this.s = this.dir * (this.off + this.hipsF(this.w)); this.lastP = { R: this.pOf('R', this.w), L: this.pOf('L', this.w) };
    this.events.push(this.landing(g.lead, g.j0)); if (this.stopAt <= this.w) this.toStop(this.w);
  }
  hipsF(w) { return w * LONG + 0.012 * Math.sin(TAU * w); }
  pOf(S, w) { const c = w / 2 - (S === 'R' ? 0 : 0.5); return c - Math.floor(c); }
  landing(S, j) { return { kind: 'plant', foot: S, a: this.dir * (this.off + j * LONG + LEAD + FLAT + 0.09), l: this.dir * side(S) * HALF, speed: this.wv * LONG }; }
  // the walk: w counts the steps; the speed follows what is left of the way
  step(dt, goal) {
    const w0 = this.w, Gu = goal * this.dir;
    if (this.stopAt - w0 > 1.02) this.stopAt = Math.max(Math.floor(w0) + 1, this.whereStop(goal, Math.floor(w0) + 1, this.off));       // until the last swing has begun, the end may still move
    const left = this.stopAt - w0, far = Gu - this.off - this.hipsF(w0), want = mix(CRUISE, FAST, soft(5, 11, far)), cap = ENDS + Math.sqrt(2 * SLOWDOWN * Math.max(0, left)), to = Math.min(want, cap);
    this.wv += clamp(to - this.wv, -SLOWDOWN * dt, SPEEDUP * dt); this.w += this.wv * dt; this.s = this.dir * (this.off + this.hipsF(this.w));
    for (let j = Math.floor(w0) + 1; j <= Math.floor(this.w); j++) { this.events.push(this.landing(j % 2 === 0 ? 'R' : 'L', j)); if (j >= this.stopAt) { this.toStop(j); return; } }
    for (const S of 'RL') { const p = this.pOf(S, this.w), q = this.lastP[S]; if ((q < 0.61 && p >= 0.61) || (q > p && p >= 0.61)) { const n = Math.floor(this.w / 2 - (S === 'R' ? 0 : 0.5)), j = n * 2 + (S === 'R' ? 0 : 1); this.events.push({ kind: 'push', foot: S, a: this.dir * (this.off + j * LONG + LEAD + FLAT + 0.02), l: this.dir * side(S) * HALF, speed: this.wv * LONG }); } this.lastP[S] = p; }
  }
  // the last step has landed: the back foot is brought up beside the front one, the hips settle over both, the momentum dies down
  toStop(j) {
    const front = j % 2 === 0 ? 'R' : 'L', rear = other(front), Hf = this.off + j * LONG + LEAD, Hr = Hf - LONG, Hnew = Hf - 0.05;
    this.mode = 'stop'; this.t = 0; this.w = j; this.cl = { front, rear, j, Hf, Hr, Hnew, len: Hnew - Hr, hips0: this.off + this.hipsF(j), v0: Math.max(0.2, this.vel), hips1: Hf + FLAT - 0.025 }; this.lead = rear;       // the foot that comes up now is the one to start with next time
  }
  last() {
    const c = this.cl, dir = this.dir; this.s = dir * hermite(c.hips0, c.hips1, c.v0, 0, HIPS, this.t);
    if (this.t < CLOSE) return;
    const roll = 0.16 * Math.exp(-(CLOSE - ROLL * 0.8 - SWING) * 9); this.foot[c.front] = { H: dir * c.Hf, l: dir * side(c.front) * HALF, roll: 0 }; this.foot[c.rear] = { H: dir * c.Hnew, l: dir * side(c.rear) * HALF, roll };
    this.mode = 'idle'; this.t = 0; this.time = 0; this.nextLook = 3 + Math.random() * 3; this.nextGest = Math.max(this.nextGest, 6); this.nextShift = 3; this.load = 0; this.loadTo = 0.35 * side(c.rear); this.act = null;
  }
  // ---- turning back: he turns where he stands, in four little steps, and faces the way he came from
  around() { const o = {}; for (const S of 'RL') { const a = this.planted(this.foot[S]); o[S] = [a.a - this.s, a.l]; } this.mode = 'turn'; this.t = 0; this.turn = { o, from: this.dir > 0 ? 0 : Math.PI, order: [this.lead, other(this.lead), this.lead, other(this.lead)] }; this.act = null; }
  pivot() { if (this.t < TURN) return; const o = this.turn.o, k = Math.PI; this.dir = -this.dir; this.psi = this.dir > 0 ? 0 : Math.PI; for (const S of 'RL') { const [oa, ol] = o[S], a = this.s - oa, l = -ol; this.foot[S] = { H: a - this.dir * FLAT, l, roll: 0 }; } this.mode = 'idle'; this.t = 0; this.time = 0; this.nextAct = 2; }
  angleOf(S, t) {       // the heading of one foot during a turn: it takes its two steps at the times of TURNS
    let psi = 0, last = 0; const list = this.turn.order; for (let i = 0; i < 4; i++) { if (list[i] !== S) continue; const [t0, t1, to] = TURNS[i], u = clamp((t / TURN - t0) / (t1 - t0)); psi = mix(last, to, soft(0, 1, u)); last = to; if (u < 1) return { psi, air: Math.sin(Math.PI * u) ** 1.1 }; psi = to; } return { psi, air: 0 };
  }
  // ---------------------------------------------------------------- the whole body in the frame of the path: a along the path, l across it (to the right of a body that faces +a), y above the ground
  body(dt) {
    if (dt > 0) this.breathe(dt); const dir = this.dir, m = this.mode, time = this.time + this.seed, breath = this.brv, bl = this.brl, gs = this.gs, sway = 0.011 * Math.sin(time * 0.52) + 0.004 * Math.sin(time * 0.23 + 1), L = this.load, at = (u, x) => ({ a: dir * u, l: dir * x });
    const R0 = { hips: [0.028 * L, 0.990 + breath * 0.003], tilt: [0, sway * 1.2, sway * 1.9 + 0.045 * L + 0.012 * gs * this.gk], chest: [0.026 * breath + 0.028 * gs, -sway * 1.5, -sway * 1.4 - 0.02 * L], head: [0.03 + 0.015 * Math.sin(time * 0.6) - 0.006 * bl + 0.10 * gs, 0.05 * Math.sin(time * 0.43) + 0.03 * Math.sin(time * 0.19) + 0.09 * gs * this.gk, -0.02 * L], free: {}, wrist: {}, ease: { R: 1, L: 1 } };
    for (const S of 'RL') {       // each arm has its own clocks (slow, not multiples of each other), its own swell of amplitude, and follows the breath a moment after the chest
      const s = side(S), f = S === 'R' ? 0.4 : 2.3, swell = 0.75 + 0.25 * Math.sin(time * 0.09 + f), drift = (a, b, c) => swell * (0.6 * Math.sin(time * a + f) + 0.4 * Math.sin(time * b + 2.1 * f + c));
      R0.free[S] = [-0.03 + 0.012 * bl + sway * 1.6 * s + 0.030 * drift(0.41 * (1 + 0.11 * s), 0.173 * (1 - 0.07 * s), 0), 0.34 + 0.012 * bl + 0.03 * gs + 0.022 * drift(0.29 * (1 - 0.09 * s), 0.117, 1.3), 0.36 + 0.035 * drift(0.53, 0.217 * (1 + 0.1 * s), 2.4)]; R0.wrist[S] = 0.04 * drift(0.67 * (1 + 0.08 * s), 0.31, 0.7); }
    const feet = {}, taken = (g) => ({ hips: [g.hips.x, g.hips.y], tilt: g.tilt, chest: g.chest, head: g.head, free: { R: g.hands.R.free, L: g.hands.L.free }, wrist: { R: g.hands.R.wrist, L: g.hands.L.wrist }, ease: { R: g.hands.R.ease, L: g.hands.L.ease } });
    let P = R0, psi = this.psi, walking = 0;
    if (m === 'idle' || m === 'ready') for (const S of 'RL') feet[S] = this.planted(this.foot[S]);
    else if (m === 'start') { const o = this.go, t = this.t, p1 = t < ROLL ? mix(0.34, 0.61, soft(0, 1, t / ROLL)) : mix(0.61, 1, clamp((t - ROLL) / SWING)), a = leg(p1, o.len), b = leg(mix(0.30, 0.5, soft(0.3, 1, t / o.T))); feet[o.lead] = { ...at(o.Hold + a.f, side(o.lead) * HALF), h: a.h, pitch: a.a, toe: a.toe }; feet[o.rear] = { ...at(o.Hr + b.f, side(o.rear) * HALF), h: b.h, pitch: b.a, toe: b.toe }; }
    else if (m === 'walk') { const g = this.g = gait(this.w, 0, V(), { arms: clamp(0.55 * this.wv + 0.2, 0.7, 1.3) }); for (const S of 'RL') { const f = g.feet[S]; feet[S] = { ...at(this.off - f.at.z, f.at.x), h: f.at.y, pitch: f.pitch, toe: f.toe }; } }
    else if (m === 'stop') { const c = this.cl, t = this.t, roll0 = ROLL * 0.8, down = roll0 + SWING, a = leg(mix(0, 0.2, soft(0, 0.12, t)));
      feet[c.front] = { ...at(c.Hf + a.f, side(c.front) * HALF), h: a.h, pitch: a.a, toe: a.toe };
      if (t < down) { const p = t < roll0 ? mix(0.5, 0.61, soft(0, 1, t / roll0)) : mix(0.61, 1, (t - roll0) / SWING), b = leg(p, c.len); feet[c.rear] = { ...at(c.Hr + b.f, side(c.rear) * HALF), h: b.h, pitch: mix(b.a, 0.16, soft(0.55, 1, (t - roll0) / SWING)), toe: t < down - 0.05 ? b.toe : 0 }; }
      else { const r = 0.16 * Math.exp(-(t - down) * 9), [f, h] = about(HEEL, r); feet[c.rear] = { ...at(c.Hnew + f, side(c.rear) * HALF), h, pitch: r, toe: 0 }; } }
    else if (m === 'turn') { const t = this.t; let mean = 0; for (const S of 'RL') { const { psi: pf, air } = this.angleOf(S, t), [oa, ol] = this.turn.o[S], c = Math.cos(pf + this.turn.from), s2 = Math.sin(pf + this.turn.from), base = this.turn.from; void base; const ra = oa * Math.cos(pf) - ol * Math.sin(pf), rl = oa * Math.sin(pf) + ol * Math.cos(pf); void c; void s2; feet[S] = { a: this.s + ra, l: rl, h: 0.125 + 0.07 * air, pitch: 0.12 * air, toe: 0, turned: pf, air }; mean += pf / 2; } psi = this.turn.from + (mean + 0.10 * (Math.sin(TAU * t / TURN) * 0)) * 1; this.psiNow = psi; }
    // the upper body: the walk's own, the standing one, or a blend of the two
    if (m === 'walk') { P = taken(this.g); walking = 1; }
    else if (m === 'start' || m === 'stop') { const a = taken(gait(m === 'start' ? this.go.j0 : this.cl.j, 0, V(), { arms: 1.05 })), k = m === 'start' ? soft(0, 1, this.t / this.go.T) : 1 - soft(0, 0.85, this.t / CLOSE); walking = k; P = { hips: lerp(R0.hips, a.hips, k), tilt: lerp(R0.tilt, a.tilt, k), chest: lerp(R0.chest, a.chest, k), head: lerp(R0.head, a.head, k), free: { R: lerp(R0.free.R, a.free.R, k), L: lerp(R0.free.L, a.free.L, k) }, wrist: { R: mix(R0.wrist.R, a.wrist.R, k), L: mix(R0.wrist.L, a.wrist.L, k) }, ease: { R: mix(1, a.ease.R, k), L: mix(1, a.ease.L, k) } }; }
    else if (m === 'ready') { const k = soft(0, 1, this.t / READY), rear = other(this.lead), lead = this.lead; P = { ...R0, hips: [R0.hips[0] + 0.03 * side(rear) * k, R0.hips[1] - 0.008 * k], tilt: add(R0.tilt, [0.02 * k, 0, 0.05 * side(rear) * k]), chest: add(R0.chest, [0.05 * k, 0, -0.03 * side(rear) * k]), head: add(R0.head, [-0.04 * k, 0, 0]), free: { R: add(R0.free.R, lead === 'R' ? [0.05 * k, 0, 0] : [-0.08 * k, 0, 0]), L: add(R0.free.L, lead === 'L' ? [0.05 * k, 0, 0] : [-0.08 * k, 0, 0]) } }; }
    else if (m === 'turn') { const u = this.t / TURN, e = Math.sin(Math.PI * u) ** 2; P = { ...R0, head: add(R0.head, [0, 0, 0]), chest: add(R0.chest, [0, 0, 0.0]), free: { R: add(R0.free.R, [0, 0.10 * e, 0]), L: add(R0.free.L, [0, 0.10 * e, 0]) } }; }
    else if (m === 'idle' && this.act) {       // the small things he does while he waits, on top of the standing body
      const A = this.act, u = A.t / A.dur, env = soft(0, 0.3, u) * soft(1, 0.7, u); P = { ...R0, hips: R0.hips.slice(), head: R0.head.slice(), chest: R0.chest.slice(), free: { R: R0.free.R.slice(), L: R0.free.L.slice() } };
      if (A.kind === 'look') { P.head = add(P.head, [-0.02, 0.62 * A.k * env, 0.04 * A.k * env]); P.chest = add(P.chest, [0, 0.20 * A.k * env, 0]); }
      else if (A.kind === 'up') { P.head = add(P.head, [-0.42 * env, 0.10 * A.k * env, 0]); P.chest = add(P.chest, [-0.05 * env, 0, 0]); }
      else if (A.kind === 'down') { P.head = add(P.head, [0.34 * env, 0.20 * A.k * env, 0]); P.chest = add(P.chest, [0.03 * env, 0.06 * A.k * env, 0]); }       // a look at his own footprints
      else if (A.kind === 'shoulders') { const e2 = Math.sin(Math.PI * u) ** 2; P.chest = add(P.chest, [0, 0.07 * A.k * e2, 0.05 * A.k * e2]); P.free.R = add(P.free.R, [0.10 * e2, 0.06 * e2, 0]); P.free.L = add(P.free.L, [-0.08 * e2, 0.06 * e2, 0]); }
      else if (A.kind === 'wrist') { P.head = add(P.head, [0.30 * env, -0.22 * env, 0]); P.chest = add(P.chest, [0.05 * env, -0.10 * env, 0]); P.free.L = lerp(P.free.L, [0.62, 0.16, 1.70], env); P.free.R = add(P.free.R, [0.05 * env, 0, 0]); }
    }
    // arms, head and shoulders arrive a little after the hips do: momentum
    const K = this.keep ||= { tilt: P.tilt.slice(), chest: P.chest.slice(), head: P.head.slice(), free: { R: P.free.R.slice(), L: P.free.L.slice() }, hips: P.hips.slice() }, f = (r) => 1 - Math.exp(-dt * r), fast = m === 'walk' ? 16 : 7;
    K.tilt = lerp(K.tilt, P.tilt, f(fast + 4)); K.chest = lerp(K.chest, P.chest, f(fast + 2)); K.head = lerp(K.head, P.head, f(fast - 1)); K.hips = lerp(K.hips, P.hips, f(fast + 8)); for (const S of 'RL') K.free[S] = lerp(K.free[S], P.free[S], f(fast - 2));
    return { feet, hips: { a: this.s, l: dir * K.hips[0], y: K.hips[1] }, tilt: K.tilt, chest: K.chest, head: K.head, free: K.free, wrist: P.wrist, ease: P.ease, walking, mode: m, psi };
  }
}
