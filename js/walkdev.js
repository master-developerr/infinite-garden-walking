// For the people who work on the walk, never for visitors: js/site.js loads this only on localhost and only with ?walk in the address. It draws the skeleton, the joints, heel and toe of both boots, the anchors in the sand, the slope under them and the weight over the picture, and writes speed, step, beat, slip and depth beside it.
import * as THREE from 'three';
import { HEIGHT } from './globe.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), SOLE = { heel: ['Foot', 0.110], toe: ['Toe', -0.160] };
export function watch(p, canvas) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), box = document.createElement('pre'), held = {}, steps = []; let worst = 0, deep = 0, last = null, slip = 0;
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5'; box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;margin:0;padding:10px 12px;font:12px/1.5 monospace;color:#14213a;background:#fffffff0;border:1px solid #ccd;border-radius:8px;pointer-events:none'; canvas.after(c); document.body.append(box);
  const dot = (v, colour, r = 4) => { const q = v.clone().applyMatrix4(p.camera.matrixWorldInverse).applyMatrix4(p.camera.projectionMatrix), X = (q.x + 1) / 2 * c.width, Y = (1 - q.y) / 2 * c.height; if (colour) { x.fillStyle = colour; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); } return [X, Y]; }, line = (pts, colour, w = 2) => { x.strokeStyle = colour; x.lineWidth = w; x.beginPath(); pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...dot(q))); x.stroke(); };
  (function draw() {
    requestAnimationFrame(draw); c.width = canvas.clientWidth; c.height = canvas.clientHeight; const st = p.stride, at = p.suit.at, text = [], J = (bone, a, b, d) => V(a, b, d).applyMatrix4(at[bone]), head = J('Head', 0, 1.75, 0), neck = J('Chest', 0, 1.6, 0), hips = J('Hips', 0, 1, -0.02); line([head, neck, hips], '#1f38d3');
    for (const [S, k] of [['R', 1], ['L', -1]]) {
      const f = st.foot[S], roll = f.on ? st.roll(f) : -1, leg = [J('Hips', 0.112 * k, 0.965, -0.02), J('Shin' + S, 0.167 * k, 0.525, -0.016), J('Foot' + S, 0.19 * k, 0.125, 0.045), J('Foot' + S, 0.196 * k, 0.03, -0.082), J('Toe' + S, 0.193 * k, 0, -0.16)], arm = [J('Chest', 0.222 * k, 1.5, 0), J('Fore' + S, 0.306 * k, 1.28, 0.004), J('Hand' + S, 0.357 * k, 1.022, -0.082)]; line(leg, f.on ? '#dc2f6c' : '#f5a3bf', f.on ? 4 : 2); line([neck, ...arm], '#2f7be6'); [...leg, ...arm].forEach((q) => dot(q, '#14213a', 2.5));
      for (const m in SOLE) { const q = J(SOLE[m][0] + S, 0.193 * k, 0, SOLE[m][1]), g = p.onPlanet(q), key = S + m, now = f.on && (m === 'heel' ? roll < 0.33 : roll > 0.07), away = g.up - HEIGHT(g.step); dot(q, now ? '#0a8a4a' : '#bbb', 5); if (now && st.mode !== 'idle') { const h = held[key] ??= { ...g, q: 0 }; slip = Math.hypot(g.a - h.a, g.l - h.l); worst = Math.max(worst, slip); deep = Math.max(deep, -away); const r = p.toScene(h.a, h.l, HEIGHT(h.a / p.stepLong)); line([r, r.clone().add(V(-(HEIGHT(h.a / p.stepLong + 0.02) - HEIGHT(h.a / p.stepLong - 0.02)) / (0.04 * p.stepLong) * 0.25, 0.25, 0))], '#0a8a4a', 1.5); } else delete held[key]; }
      text.push(`${S}  ${f.on ? (roll < 0.075 ? 'heel contact ' : roll < 0.12 ? 'loading      ' : roll < 0.33 ? 'flat         ' : roll < 0.50 ? 'heel rises   ' : 'toe support  ') : 'swing        '}`);
    }
    dot(hips.clone().setY(hips.y + 0.08), '#8b3d9f', 6); line([hips, V(hips.x, 0, hips.z)], '#8b3d9f', 1); for (const e of st.events) if (e.kind === 'plant') { const t = performance.now(); if (last) steps.push([Math.abs(e.a - last.a), 60000 / (t - last.t)]); last = { a: e.a, t }; if (steps.length > 1) steps.shift(); }
    box.textContent = `${st.mode}  beat ${st.w.toFixed(2)}  speed ${st.v.toFixed(2)} m/s\nstep ${(steps[0]?.[0] ?? 0).toFixed(2)} m  ${(steps[0]?.[1] ?? 0).toFixed(0)} a minute\n${text.join('\n')}\nslip now ${(slip * 100).toFixed(2)} cm, most ${(worst * 100).toFixed(2)} cm\ninto the sand ${(deep * 1000).toFixed(1)} mm`;
  })();
}
