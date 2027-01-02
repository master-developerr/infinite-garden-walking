import { Stride } from './js/stride.js';
const dt = 1 / 60; let worst = 0, rows = [];
for (let trial = 0; trial < 12; trial++) {
  const st = new Stride(); st.snap(0); let goal = 0, prev = null, slide = 0, t = 0;
  const v = 0.6 + Math.random() * 3.2, walkFor = 0.5 + Math.random() * 2.6;       // scroll speed (m/s of path), how long the visitor scrolls
  let stopStart = null, stopAt = null, idleAt = null, maxStep = 0;
  for (let f = 0; f < 60 * 14; f++) {
    t += dt; if (t < walkFor) goal += v * dt; else if (stopAt === null) stopAt = t;
    st.update(dt, goal); const B = st.body(dt);
    if (st.mode === 'stop' && stopStart === null) stopStart = t; if (stopStart !== null && idleAt === null && st.mode === 'idle') idleAt = t;
    const cur = {}; for (const S of 'RL') { const F = B.feet[S]; cur[S] = { a: F.a, l: F.l, h: F.h }; }
    if (prev) for (const S of 'RL') { const planted = prev[S].h < 0.127 && cur[S].h < 0.127; if (planted) { const d = Math.hypot(cur[S].a - prev[S].a, cur[S].l - prev[S].l); if (d > 0.004 && st.mode !== 'turn') slide = Math.max(slide, d); } }
    prev = cur;
  }
  const B = st.body(0), F = B.feet;
  rows.push({ trial, v: v.toFixed(1), walk_s: walkFor.toFixed(1), stopAfter_s: stopAt.toFixed(1), stopPhase_s: idleAt ? (idleAt - stopStart).toFixed(2) : 'never', mode: st.mode, h: [F.R.h.toFixed(3), F.L.h.toFixed(3)].join('/'), gap_m: Math.abs(F.R.a - F.L.a).toFixed(2), slide_mm_per_frame: (slide * 1000).toFixed(1), end_s: st.s.toFixed(2), goal: goal.toFixed(2) });
}
console.table(rows);
