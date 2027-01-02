import { Stride } from './js/stride.js';
const dt = 1 / 60, st = new Stride(); st.snap(0); let t = 0; const T = 120;
const log = { acts: [], shifts: [], breaths: [] }; let lastAct = null, lastLoadTo = st.loadTo, lastShift = 0, bt = st.br.t, prevIn = st.br.in;
const ser = { chest: [], headYaw: [], headPitch: [], R: [], L: [], wristR: [], wristL: [], hipsY: [], footA: [] };
for (let f = 0; f < T * 60; f++) {
  t += dt; st.update(dt, 0); const B = st.body(dt);
  if (st.act && st.act !== lastAct) { log.acts.push([+t.toFixed(1), st.act.kind, st.act.gesture ? 'gesture' : 'look']); } lastAct = st.act;
  if (st.loadTo !== lastLoadTo) { log.shifts.push(+(t - lastShift).toFixed(1)); lastShift = t; lastLoadTo = st.loadTo; }
  if (st.br.t < bt) log.breaths.push([+prevIn.toFixed(2), +st.br.out.toFixed(2)]); bt = st.br.t; prevIn = st.br.in;
  ser.chest.push(B.chest[0]); ser.headYaw.push(B.head[1]); ser.headPitch.push(B.head[0]); ser.R.push(B.free.R.slice()); ser.L.push(B.free.L.slice()); ser.wristR.push(B.wrist.R); ser.wristL.push(B.wrist.L); ser.hipsY.push(B.hips.y); ser.footA.push(st.planted(st.foot.R).a);
}
const rng = (a) => { let mn = 1e9, mx = -1e9; for (const v of a) { mn = Math.min(mn, v); mx = Math.max(mx, v); } return [+mn.toFixed(3), +mx.toFixed(3), +(mx - mn).toFixed(3)]; };
const deg = (r) => +(r * 57.3).toFixed(1);
console.log('gesture/look events in', T, 's:', log.acts.map((a) => a.join(' ')).join(' | '));
const gi = log.acts.filter((a) => a[2] === 'gesture').map((a) => a[0]), li = log.acts.filter((a) => a[2] === 'look').map((a) => a[0]); const gaps = (a) => a.slice(1).map((v, i) => +(v - a[i]).toFixed(1));
console.log('look gaps s:', gaps(li).join(','), ' gesture gaps s:', gaps(gi).join(','), ' stance shifts gaps s:', log.shifts.join(','));
console.log('breaths in/out s:', log.breaths.slice(0, 8).map((b) => b.join('/')).join('  '));
console.log('chest pitch range deg', rng(ser.chest).map(deg), ' head yaw deg', rng(ser.headYaw).map(deg), ' head pitch deg', rng(ser.headPitch).map(deg));
for (const S of ['R', 'L']) for (let k = 0; k < 3; k++) console.log('arm', S, ['swing', 'spread', 'bend'][k], 'range deg', rng(ser[S].map((p) => p[k])).map(deg));
console.log('wrist R/L range deg', rng(ser.wristR).map(deg), rng(ser.wristL).map(deg), ' hips y range mm', rng(ser.hipsY).map((v) => +(v * 1000).toFixed(1)), ' planted foot drift m', rng(ser.footA)[2]);
// correlation of the two arms' swing (1 = in step)
const a = ser.R.map((p) => p[0]), b = ser.L.map((p) => p[0]), ma = a.reduce((x, y) => x + y) / a.length, mb = b.reduce((x, y) => x + y) / b.length; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < a.length; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } console.log('left/right arm swing correlation', (sab / Math.sqrt(saa * sbb)).toFixed(2));
