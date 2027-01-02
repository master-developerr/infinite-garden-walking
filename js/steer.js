// One scroll, one finished move. Two small tools for the sections that are steered by gestures (the walk, the selected work) and for the stops of the page: js/site.js uses both.
// Gesture tells a deliberate turn of the wheel or swipe on a trackpad from its echo. Glide carries the page from where it is to where it should be, and can be sent elsewhere on the way without losing its speed.

// START: pixels before a movement counts; QUIET: a pause this long ends a gesture (ms); ROLL: a mouse wheel that is rolled on and on counts again this often; HOLD: the same for fingers that keep pushing on a trackpad; AGAIN: a second swipe counts from this long after the first, even while the first one is still running out
export const GESTURE = { START: 22, QUIET: 150, ROLL: 300, HOLD: 640, AGAIN: 170 };
export class Gesture {
  constructor() { this.last = -1e9; this.at = -1e9; this.dir = 0; this.sum = 0; this.peak = 0; this.low = 0; this.was = 0; this.armed = true; }
  // d: pixels (+ down); notch: a wheel with clicks. Gives 1 or -1 when a new gesture is certain, otherwise 0
  feed(d, now, notch = false) {
    const a = Math.abs(d), dir = Math.sign(d); if (!dir) return 0; const quiet = now - this.last > GESTURE.QUIET; this.last = now;
    if (quiet || dir !== this.dir) { this.dir = dir; this.sum = this.peak = this.was = 0; this.armed = true; }
    this.sum += a; const before = this.was; this.was = a;
    if (this.armed) { this.peak = Math.max(this.peak, a); this.low = a; return this.sum >= GESTURE.START || notch ? this.fire(now, a) : 0; }
    const since = now - this.at; if (notch) return since >= GESTURE.ROLL ? this.fire(now, a) : 0;
    if (a >= this.peak && this.low > this.peak * 0.55) { this.peak = this.low = a; } else this.low = Math.min(this.low, a);       // still on its way up; after that the run-out only grows weaker
    const again = since > GESTURE.AGAIN && this.low < this.peak * 0.55 && before > this.low * 1.5 + 6 && a > this.low * 1.7 + 8, held = since > GESTURE.HOLD && a > 9 && a >= this.peak * 0.62;       // stronger than it was, twice in a row: fingers, not the run-out
    return again || held ? this.fire(now, a) : 0;
  }
  fire(now, a) { this.armed = false; this.at = now; this.peak = this.low = a; return this.dir; }
}
export const notched = (e) => e.deltaMode === 1 || (Math.abs(e.deltaY) >= 60 && Math.abs(e.wheelDeltaY ?? 1) % 120 === 0);

// an easing from two handles, as in css
export const bezier = (x1, y1, x2, y2) => { const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + 3 * b - 6 * a) * t * t + 3 * a * t; return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { const v = f(x1, x2, t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(y1, y2, t); }; };
// WALK: the page between two steps of the walk: sets off at once, a long even middle, comes to rest softly. FILM: gathers way, runs, and lands long and soft
export const EASE = { WALK: (t) => 0.55 * t * (1 - t) ** 2 + t * t * (3 - 2 * t), FILM: bezier(0.56, 0.08, 0.26, 1) };

const EVEN = (t) => t * t * (3 - 2 * t);
export class Glide {
  constructor(move) { this.move = move; this.on = false; this.y = 0; this.v = 0; this.goal = 0; }
  // from: where it is now; T: seconds. Already on the way, it keeps the speed it has and turns it into the new movement; T gets shorter where that speed would otherwise carry it past the goal
  to(goal, from, T, ease, done) { if (!this.on) { this.y = from; this.v = 0; } const far = goal - this.y, run = this.v * Math.sign(far); this.y0 = this.y; this.v0 = this.v; this.goal = goal; this.T = run > 0 ? Math.max(0.3, Math.min(T, 2.9 * Math.abs(far) / run)) : T; this.t = 0; this.ease = run ? EVEN : ease; this.done = done; this.on = true; }
  stop() { this.on = false; this.v = 0; }
  tick(dt) { if (!this.on) return; this.t += dt; const s = Math.min(1, this.t / this.T), y = s === 1 ? this.goal : this.y0 + (this.goal - this.y0) * this.ease(s) + this.v0 * this.T * s * (1 - s) ** 2; if (dt > 0) this.v = (y - this.y) / dt; this.y = y; this.move(y); if (s === 1) { this.on = false; this.v = 0; this.done?.(); } }
}
