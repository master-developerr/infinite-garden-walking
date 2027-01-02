// The astronaut's walk. The page only names the place he should go to; how he gets there is his own affair: he shifts his weight, sets off, takes steps a body of his size can take, slows down in time, and ends with both boots side by side.
// Hips first: they gather speed and brake within what legs can give (js/gait.js). The next footfall is planned ahead of them and the steps are counted by the way the hips have gone, so legs and ground can never disagree. A boot that carries him is an anchor in the sand: the point under its heel, and nothing moves it until its toe has left.
// A new place on the way only changes the plan: beat, speed and the boot on the ground stay what they are. Scrolled back, he brakes, turns round in three steps on the spot and walks the other way. Nothing here is drawn (see js/globe.js).
import * as THREE from 'three';
import { WALK, OFF, SOLE, stepAt, ahead, pitch, climb, planted, reach, carry } from './gait.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), side = (S) => (S === 'R' ? 1 : -1), other = (S) => (S === 'R' ? 'L' : 'R');
const OUT = 0.10, HIP = { out: 0.112, down: 0.035 }, FAR = 4.6, TICK = 1 / 120;       // OUT: the toes point this much outwards; HIP: where the hip joints lie in the pelvis; FAR: metres from which a way counts as long; TICK: the walk is worked out in steps of this many seconds, however slow the screen is

const short = (steep) => 1 - 0.60 * steep;       // on a slope, up or down, the steps get shorter

// what to tune for the waiting body (seconds): BREATH in, out, pause; SHIFT between changes of stance; LOOK between glances of the helmet; GESTURE between small gestures
const BREATH = { IN: [1.6, 2.2], OUT: [2.1, 3.0], REST: 0.4 }, SHIFT = [5, 11], LOOK = [3.5, 11.5], GESTURE = [12, 30];

export class Stride {
  // height: how high the sand lies at a metres along the path
  constructor(height = () => 0) {
    this.height = height; this.dir = 1; this.psi = 0; this.s = 0; this.v = 0; this.acc = 0; this.time = 0; this.events = []; this.w = 0.5; this.walking = 0; this.mode = 'idle'; this.top = WALK.CRUISE; this.stop = null; this.spin = null; this.bear = 0; this.bv = 0; this.lead = 'R';
    this.load = 0; this.loadTo = 0; this.nextShift = 5; this.act = null; this.nextLook = 5 + Math.random() * 4; this.nextGest = 14 + Math.random() * 8; this.lastAct = null; this.br = { t: 0, in: 1.9, out: 2.5, rest: 0.2, a: 1 }; this.brv = 0; this.brl = 0; this.gust = 0; this.gs = 0; this.gk = Math.random() < 0.5 ? -1 : 1; this.keep = null; this.seed = Math.random() * 40; this.stand(0);
  }
  // both boots side by side under him. H: the point under the heel, along the path and across it; psi: where the boot points; w0, p0: the beat and the place in the roll of the sole from which it is counted on
  stand(at) { this.foot = {}; for (const S of 'RL') this.foot[S] = { on: true, H: this.place_(at, this.psi, S, side(S) * 0.025), psi: this.psi + OUT * side(S), w0: this.w, p0: 0.10 }; }
  place_(at, psi, S, more = 0) { const c = Math.cos(psi), n = Math.sin(psi), f = -WALK.REST + more, r = side(S) * WALK.HALF; return [at + c * f - n * r, n * f + c * r]; }
  snap(goal) { this.s = goal; this.v = this.acc = 0; this.dir = 1; this.psi = 0; this.spin = this.stop = null; this.walking = 0; this.mode = 'idle'; this.bear = this.bv = 0; this.act = null; this.stand(goal); this.keep = null; this.hy = undefined; this.events.length = 0; }
  // the same man, the same step, on another stretch of the path (js/globe.js, where a very long way is cut short)
  shift(by) { const up = this.height(this.s + by) - this.height(this.s); if (this.hy !== undefined) this.hy += up; this.s += by; if (this.stop !== null) this.stop += by; if (this.prev !== undefined) this.prev += this.dir * by; for (const S of 'RL') { const f = this.foot[S]; f.H[0] += by; if (f.from) { f.from.a += by; const g = this.height(f.from.a); f.from.y += g - f.from.g; f.from.g = g; } if (f.tu !== undefined) f.tu += this.dir * by; if (f.to) f.to.H[0] += by; } }
  // ---------------------------------------------------------------- one picture further: in even small steps, so that no footfall is ever skipped
  update(dt, goal) { this.events.length = 0; if (dt <= 0) return; this.time += dt; for (let n = Math.ceil(dt / TICK - 1e-6), i = 0; i < n; i++) this.tick(dt / n, goal); const m = this.mode === 'idle' ? 0 : 1; this.walking += (m - this.walking) * (1 - Math.exp(-dt * (m ? 7 : 5))); this.idle(dt, this.mode === 'idle' && !this.spin); }
  tick(dt, goal) {
    const want = goal - this.s, wrong = want * this.dir < -0.15;
    if (this.mode !== 'turn') {       // the wrong way round: first to a stand, as soon as two steps allow
      if (wrong && this.stop === null) this.stop = this.s + this.dir * (this.mode === 'idle' ? 0 : this.v * this.v / (2 * WALK.BRAKE) + 0.16); else if (!wrong && this.stop !== null) this.stop = null;
      if (wrong && this.mode === 'idle' && this.v < 0.06) this.around();
    }
    const aim = this.stop ?? goal, steep = Math.abs(this.slope()), D = this.mode === 'turn' ? 0 : this.dir * (aim - this.s), k = 4, a = WALK.BRAKE, pace = (D > FAR ? WALK.FAST : WALK.CRUISE) * (1 - 0.38 * steep); this.top += (Math.min(pace, 0.93 * WALK.CADENCE * stepAt(pace) * short(steep)) - this.top) * (1 - Math.exp(-dt * (this.top > pace ? 6 : 3)));       // never faster than his legs can step on this slope: hips that outrun the legs would drag a boot behind them
    let legs = 9; if (this.mode === 'walk') { const f = this.foot[this.free], left = (1 - this.w + this.n - 1) / WALK.CADENCE; if (f.tu !== undefined && !f.last && left > 0.06) legs = Math.max(0.25, (f.tu - 0.75 * ahead(Math.max(0.3, f.tu - this.prev), this.slope()) - this.dir * this.s) / left); }       // the speed at which the boot in the air still lands before him
    const vt = D > 0 ? Math.min(this.top, legs, a / k * (Math.sqrt(1 + 2 * k * k * D / a) - 1)) : 0, ask = clamp((vt - this.v) * 7, -2.6, WALK.START); this.acc += (ask - this.acc) * (1 - Math.exp(-dt * 15)); this.v = Math.max(0, this.v + this.acc * dt);
    let du = 0; if (D > 0) { du = Math.min(D, this.v * dt * (1 + 0.05 * this.walking * Math.cos(Math.PI * 2 * (this.w - 0.08)))); if (D - du < 0.0015 && this.v < 0.03) { du = D; this.v = 0; } } else { this.v = 0; this.acc = Math.min(0, this.acc); } this.s += this.dir * du;
    if (this.spin) { const P = this.spin; P.t += dt; this.psi = mix(P.from, P.to, soft(0, 1, P.t / P.T)); if (P.t >= P.T) { this.psi = P.to; this.spin = null; } }
    if (this.mode === 'turn') this.round(dt); else { if (this.mode === 'idle' && this.dir * aim - WALK.REST - Math.max(this.heel('R'), this.heel('L')) > 0.15) this.begin(); if (this.mode === 'walk') this.step(dt, du, aim); }
    // the weight: it goes to the boot that stands before the other one leaves the ground, and the hips follow it softly
    const to = this.mode === 'idle' ? this.load * 0.9 : this.foot[other(this.free)].on ? side(other(this.free)) : 0; this.bv += ((to - this.bear) * 130 - this.bv * 19) * dt; this.bear += this.bv * dt;
  }
  slope() { const a = this.s + this.dir * 0.15; return (this.height(a + 0.25) - this.height(a - 0.25)) / 0.5 * this.dir; }       // of the way before him, + uphill
  heel(S) { return this.dir * this.foot[S].H[0]; }
  // he sets off: the boot further back goes first. free: the boot whose turn it is; n: the beat on which it lands; prev: where the last heel landed, counted in the direction he walks
  begin(S = this.heel('R') < this.heel('L') ? 'R' : 'L') { const o = other(S); let n = Math.floor(this.w) + 1; if ((n % 2 === 0) !== (S === 'R')) n++; this.mode = 'walk'; this.act = null; this.free = S; this.n = n; this.w = n - 1; this.prev = this.heel(o); Object.assign(this.foot[S], { w0: this.w, p0: 0.34, tu: undefined, last: false }); Object.assign(this.foot[o], { w0: this.w, p0: 0.10 }); }
  // where the next heel should land: a step that suits the speed; near the end the rest of the way is shared out among the last steps, each a little shorter; the very last one closes up beside the other boot
  plan(aim) {
    const rest = this.dir * aim - WALK.REST - this.prev, L = stepAt(this.v + 0.25 * soft(0.9, 0.2, this.v)) * (1 + 0.018 * Math.sin(this.n * 2.4)) * short(Math.abs(this.slope())); if (rest < 0.13) return { u: this.prev + clamp(rest, -0.1, 0.1) - 0.045, last: true };
    const left = (1 - clamp(this.w - this.n + 1)) / WALK.CADENCE, late = Math.min(this.dir * this.s + this.v * left + 0.85 * ahead(L, this.slope()) - this.prev, Math.min(0.76, L * 1.3));       // where the boot has to go if he is late
    for (const share of [[1], [1, 0.84], [1, 0.92, 0.78], [1, 0.97, 0.90, 0.76]]) { const x = rest / share.reduce((p, q) => p + q, 0); if (x <= Math.min(L * 1.12 + 0.03, 0.76)) return { u: this.prev + Math.max(x, Math.min(late, rest)), last: false }; } return { u: this.prev + Math.max(L, late), last: false };
  }
  step(dt, du, aim) {
    const S = this.free, f = this.foot[S]; let part = this.w - (this.n - 1);
    if (f.tu === undefined || part < 0.74) { const p = this.plan(aim); f.last = p.last; f.tu = f.tu === undefined ? p.u : f.tu + (p.u - f.tu) * (1 - Math.exp(-dt * 13)); }
    const u = this.dir * this.s, left = f.tu - (f.last ? -WALK.REST : ahead(Math.max(0.3, f.tu - this.prev), this.slope())) - (u - du); part += clamp(du * (1 - part) / Math.max(left, 1e-4), (f.last || this.v < 0.8 ? 1.55 : 1.1) * dt, WALK.CADENCE * dt); this.w = this.n - 1 + Math.min(part, 1);
    if (f.on && part >= WALK.BOTH) this.lift(S, 'walk'); if (part < 1) return;
    f.on = true; f.H = [this.dir * f.tu, this.dir * side(S) * WALK.HALF]; f.psi = this.psiTo() + OUT * side(S); f.w0 = this.w; f.p0 = f.last ? 0.10 : 0; f.from = null; this.land(S, this.v); this.prev = f.tu; this.lead = S;
    if (f.last) { f.tu = undefined; this.mode = 'idle'; return; } this.free = other(S); this.n++; const g = this.foot[this.free]; g.tu = undefined; g.last = false;
  }
  psiTo() { return this.dir > 0 ? 0 : Math.PI; }
  lift(S, kind) { const f = this.foot[S], p = this.poseOf(S); f.on = false; f.kind = kind; f.from = { ...p, g: this.height(p.a) }; if (kind === 'walk') this.events.push({ kind: 'push', foot: S, a: f.H[0] + Math.cos(f.psi) * SOLE * 0.85, l: f.H[1] + Math.sin(f.psi) * SOLE * 0.85, speed: Math.min(1, this.v / 1.6) }); }
  land(S, v) { const f = this.foot[S], c = Math.cos(f.psi), n = Math.sin(f.psi); this.events.push({ kind: 'plant', foot: S, a: f.H[0] + c * SOLE / 2, l: f.H[1] + n * SOLE / 2, speed: clamp(v / 1.6) }); }
  // scrolled back: three steps on the spot, the first with the boot on the side he turns to. He turns past us, so that his face is seen
  around() { const I = this.dir > 0 ? 'R' : 'L', O = other(I), from = this.psiTo(), way = this.dir > 0 ? 1 : -1, P = Math.PI; this.mode = 'turn'; this.stop = null; this.v = this.acc = 0; this.act = null; this.spin = { t: 0, T: WALK.TURN * 3.5, from, to: from + way * P }; this.turns = { t: 0, i: 0, all: [[I, from + way * P * 0.44], [O, from + way * P * 0.70], [I, from + way * P]] }; this.free = I; this.dir = -this.dir; }
  round(dt) {
    const T = this.turns, [S, psi] = T.all[T.i], f = this.foot[S]; this.free = S; T.t += dt; const q = T.t / WALK.TURN;
    if (f.on && q >= 0.24) { f.to = { H: this.place_(this.s, psi, S), psi: psi + OUT * side(S) }; this.lift(S, 'turn'); } f.q = clamp((q - 0.24) / 0.76); if (q < 1) return;
    f.on = true; f.H = f.to.H; f.psi = f.to.psi; f.p0 = 0.10; f.w0 = this.w; f.from = f.to = null; this.land(S, 0.3); T.t = 0; if (++T.i < 3) return;
    this.mode = 'idle'; this.turns = null; this.begin(other(S)); this.prev = this.heel(S);
  }
  // ---------------------------------------------------------------- where a boot is now: a along the path, l across it, y: the height of the ankle (the same height as the sand is measured in), pitch: toes up
  rise(a, psi) { const c = Math.cos(psi); return Math.atan((this.height(a + SOLE * c) - this.height(a)) / SOLE); }
  onSand(H, psi, a) { const p = planted(a, this.rise(H[0], psi)); return { a: H[0] + Math.cos(psi) * p.f, l: H[1] + Math.sin(psi) * p.f, y: this.height(H[0]) + p.h, pitch: p.a, toe: p.toe, psi }; }
  // how far the sole has rolled: 0 the heel touches, OFF the toe leaves. Beside a boot that closes up for the stand it stays flat
  roll(F) { const d = (this.w - F.w0) / 2, last = this.mode !== 'walk' || (this.foot[this.free].last && F !== this.foot[this.free]); return Math.min(last ? 0.31 : OFF, F.p0 > 0.3 ? F.p0 + d : Math.max(F.p0, d)); }
  poseOf(S) {
    const f = this.foot[S]; if (f.on) return this.onSand(f.H, f.psi, pitch(this.roll(f)));
    const o = f.from, walk = f.kind === 'walk', q = walk ? clamp((this.w - this.n + 1 - WALK.BOTH) / (1 - WALK.BOTH)) : f.q, H = walk ? [this.dir * f.tu, this.dir * side(S) * WALK.HALF] : f.to.H, psi = walk ? this.psiTo() + OUT * side(S) : f.to.psi, flat = !walk || f.last, to = this.onSand(H, psi, flat ? 0 : pitch(1)), e = soft(0, 1, q);
    const i = 1 - q, go = flat ? e : (q * q * (3 - 2 * q)) + q * i * i * 0.75 - q * q * i * 0.10, a = mix(o.a, to.a, go), roll = flat ? 0 : (pitch(mix(OFF, 1, q)) - pitch(OFF) * (1 - soft(0, 0.55, q)) - pitch(1) * soft(0.45, 1, q)) * clamp(-o.pitch / 0.8, 0.2, 1), high = (walk ? (f.last ? 0.045 : 0.058) : 0.050) * Math.sin(Math.PI * Math.pow(q, walk && !f.last ? 0.72 : 0.9)) ** 1.3;       // a heavy boot: lifted no more than it needs, a little more behind than in front
    return { a, l: mix(o.l, to.l, e), y: this.height(a) + mix(o.y - o.g, to.y - this.height(to.a), e) + high, pitch: o.pitch * (1 - soft(0, 0.55, q)) + to.pitch * soft(0.45, 1, q) + roll, toe: o.toe * (1 - soft(0, 0.30, q)), psi: mix(o.psi, psi, e) };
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
  // ---------------------------------------------------------------- the whole body in the frame of the path: a along the path, l across it (to the right of a body that faces +a), y in the measure of the sand
  body(dt) {
    if (dt > 0) this.breathe(dt); const time = this.time + this.seed, breath = this.brv, bl = this.brl, gs = this.gs, sway = 0.011 * Math.sin(time * 0.52) + 0.004 * Math.sin(time * 0.23 + 1), L = this.load, k = this.walking;
    const R0 = { tilt: [0, sway * 1.2, sway * 1.9 + 0.045 * L + 0.012 * gs * this.gk], chest: [0.026 * breath + 0.028 * gs, -sway * 1.5, -sway * 1.4 - 0.02 * L], head: [0.03 + 0.015 * Math.sin(time * 0.6) - 0.006 * bl + 0.10 * gs, 0.05 * Math.sin(time * 0.43) + 0.03 * Math.sin(time * 0.19) + 0.09 * gs * this.gk, -0.02 * L], free: {}, wrist: {}, ease: { R: 1, L: 1 } };
    for (const S of 'RL') {       // each arm has its own clocks (slow, not multiples of each other), its own swell of amplitude, and follows the breath a moment after the chest
      const s = side(S), f = S === 'R' ? 0.4 : 2.3, swell = 0.75 + 0.25 * Math.sin(time * 0.09 + f), drift = (a, b, c) => swell * (0.6 * Math.sin(time * a + f) + 0.4 * Math.sin(time * b + 2.1 * f + c));
      R0.free[S] = [-0.03 + 0.012 * bl + sway * 1.6 * s + 0.030 * drift(0.41 * (1 + 0.11 * s), 0.173 * (1 - 0.07 * s), 0), 0.34 + 0.012 * bl + 0.03 * gs + 0.022 * drift(0.29 * (1 - 0.09 * s), 0.117, 1.3), 0.36 + 0.035 * drift(0.53, 0.217 * (1 + 0.1 * s), 2.4)]; R0.wrist[S] = 0.04 * drift(0.67 * (1 + 0.08 * s), 0.31, 0.7); }
    let P = R0;
    if (k > 0.005) {       // arms and shoulders swing as far as he is fast; the lean follows how hard he sets off or brakes
      const g = carry(this.w, soft(0, 1.25, this.v), this.v, this.acc * soft(0, 0.5, this.v)), T = this.spin ? Math.sin(Math.PI * clamp(this.spin.t / this.spin.T)) * (this.spin.to > this.spin.from ? -1 : 1) : 0;       // T: turning round, the helmet goes first, then the shoulders, then the hips
      P = { tilt: lerp(R0.tilt, g.tilt, k), chest: add(lerp(R0.chest, g.chest, k), [0, 0.14 * T, 0]), head: add(lerp(R0.head, g.head, k), [0, 0.36 * T, 0]), free: { R: lerp(R0.free.R, g.R.free, k), L: lerp(R0.free.L, g.L.free, k) }, wrist: { R: mix(R0.wrist.R, g.R.wrist, k), L: mix(R0.wrist.L, g.L.wrist, k) }, ease: { R: mix(1, g.R.ease, k), L: mix(1, g.L.ease, k) } };
    }
    if (this.act && k < 0.05) {       // the small things he does while he waits, on top of the standing body
      const A = this.act, u = A.t / A.dur, env = soft(0, 0.3, u) * soft(1, 0.7, u); P = { ...R0, head: R0.head.slice(), chest: R0.chest.slice(), free: { R: R0.free.R.slice(), L: R0.free.L.slice() } };
      if (A.kind === 'look') { P.head = add(P.head, [-0.02, 0.62 * A.k * env, 0.04 * A.k * env]); P.chest = add(P.chest, [0, 0.20 * A.k * env, 0]); }
      else if (A.kind === 'up') { P.head = add(P.head, [-0.42 * env, 0.10 * A.k * env, 0]); P.chest = add(P.chest, [-0.05 * env, 0, 0]); }
      else if (A.kind === 'down') { P.head = add(P.head, [0.34 * env, 0.20 * A.k * env, 0]); P.chest = add(P.chest, [0.03 * env, 0.06 * A.k * env, 0]); }       // a look at his own footprints
      else if (A.kind === 'shoulders') { const e2 = Math.sin(Math.PI * u) ** 2; P.chest = add(P.chest, [0, 0.07 * A.k * e2, 0.05 * A.k * e2]); P.free.R = add(P.free.R, [0.10 * e2, 0.06 * e2, 0]); P.free.L = add(P.free.L, [-0.08 * e2, 0.06 * e2, 0]); }
      else if (A.kind === 'wrist') { P.head = add(P.head, [0.30 * env, -0.22 * env, 0]); P.chest = add(P.chest, [0.05 * env, -0.10 * env, 0]); P.free.L = lerp(P.free.L, [0.62, 0.16, 1.70], env); P.free.R = add(P.free.R, [0.05 * env, 0, 0]); }
    }
    // the shoulders, the head and the arms arrive a little after the hips do: they have weight of their own
    const K = this.keep ||= { tilt: P.tilt.slice(), chest: P.chest.slice(), head: P.head.slice(), free: { R: P.free.R.slice(), L: P.free.L.slice() } }, f = (r) => 1 - Math.exp(-dt * r), fast = 7 + 9 * k;
    K.tilt = lerp(K.tilt, P.tilt, f(fast + 6)); K.chest = lerp(K.chest, P.chest, f(fast + 2)); K.head = lerp(K.head, P.head, f(fast - 2)); for (const S of 'RL') K.free[S] = lerp(K.free[S], P.free[S], f(fast - 1));
    const feet = { R: this.poseOf('R'), L: this.poseOf('L') }, c = Math.cos(this.psi), n = Math.sin(this.psi), over = 0.021 * this.bear, hips = { a: this.s - n * over, l: c * over, y: 0 }; hips.y = this.hang(feet, hips, K.tilt, breath, k, dt);
    return { feet, hips, tilt: K.tilt, chest: K.chest, head: K.head, free: K.free, wrist: P.wrist, ease: P.ease, walking: k, mode: this.mode, psi: this.psi };
  }
  // how much of him each boot carries, together 1
  weights() { const S = this.free; let w = 0.5; if (this.mode === 'walk') { const t = soft(0, WALK.BOTH, this.w - this.n + 1); w = this.foot[S].on ? (1 - t) * (this.foot[S].p0 > 0.3 ? 0.5 : 1) : 0; } else if (this.mode === 'turn') w = this.foot[S].on ? 0.5 * (1 - soft(0, 0.24, this.turns.t / WALK.TURN)) : 0; return this.mode === 'idle' ? { R: 0.5, L: 0.5 } : { [S]: w, [other(S)]: 1 - w }; }
  // how high the hips are carried: as high as the legs that stand on the ground hold them, each bent at the knee as far as a carrying knee is at this moment of the step. So he sinks a little when a boot takes his weight and rises as he passes over it, and the legs never have to stretch
  hang(feet, hips, tilt, breath, k, dt) {
    const turned = this.psi - tilt[1], c = Math.cos(turned), n = Math.sin(turned), W = this.weights(), part = this.mode === 'walk' ? this.w - this.n + 1 : 1, held = {}, g = this.slope(); let most = 9, hard = 9;
    for (const S of 'RL') {
      const f = feet[S], F = this.foot[S], d2 = (f.a - hips.a + n * side(S) * HIP.out) ** 2 + (f.l - hips.l - c * side(S) * HIP.out) ** 2, up = (r) => f.y + Math.sqrt(Math.max(0.04, r * r - d2)) + HIP.down;
      held[S] = F.on ? up(reach(this.mode === 'walk' ? climb(this.roll(F), g * soft(0.10, 0.90, this.v)) : 17)) : 0; const free = F.on ? 0 : F.kind === 'walk' ? 0.16 * (1 - soft(0.45, 1, (part - WALK.BOTH) / (1 - WALK.BOTH))) : 0.10; most = Math.min(most, up(0.8425) + free); hard = Math.min(hard, up(0.8455) + free);
    }
    let y0 = held.R * W.R + held.L * W.L + breath * 0.003 * (1 - k); if (this.mode === 'walk' && this.foot[this.free].on && this.foot[this.free].p0 === 0) y0 = mix(Math.min(held.R, held.L, y0), y0, soft(0, WALK.BOTH, part)); if (this.mode === 'walk' && !this.foot[this.free].on) { const f = this.foot[this.free], lead = ahead(Math.max(0.3, f.tu - this.prev), g), down = this.height(this.dir * f.tu) + 0.143 + Math.sqrt(0.838 ** 2 - Math.max(0, lead) ** 2) + HIP.down; y0 = mix(y0, Math.min(y0, down), soft(0.22, 0.86, part)); }       // he lets himself down towards the next footfall in good time
    const T = 0.006, y = Math.min(y0, most) - T * Math.log(1 + Math.exp(-Math.abs(y0 - most) / T)); if (this.hy === undefined || dt <= 0 || Math.abs(y - this.hy) > 0.35) { this.hy = y; this.hv = 0; }
    for (let n = Math.ceil(dt / TICK - 1e-6), i = 0, h = dt / n; i < n; i++) { this.hv += ((y - this.hy) * 560 - this.hv * 44) * h; this.hy += this.hv * h; }       // his weight follows softly: it has no corners
    if (this.hy > hard) { this.hv = Math.min(this.hv, 0); this.hy = hard; } return this.hy;
  }
}
