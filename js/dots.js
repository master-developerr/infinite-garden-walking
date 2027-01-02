// The dot of the i, drawn many times: the numbers as real quantities. They draw only while they are seen.
const { gsap } = window, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), HUES = ['#14213a', '#7a4cf0', '#f0407f'];

// ---------------------------------------------------------------- numbers: one dot for each year, brand and event, all of one size, so the fields can be compared at a glance
export function numbers(box, { calm }) {
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), holes = [...box.querySelectorAll('.dots')], says = [...box.querySelectorAll('dd')], state = { p: calm ? 1 : 0 }; let sets = [], P = 20, W = 0, H = 0, R = 1, seen = false, hand = null, last = '', shown = false;
  const cuts = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((c) => n % c === 0);
  function lay() {
    const at = box.getBoundingClientRect(); W = at.width; H = at.height; R = Math.min(devicePixelRatio, 2); cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    const B = holes.map((e) => { let x = 0, y = 0; for (let o = e; o && o !== box; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return { n: +e.dataset.n, x, y, w: e.offsetWidth, h: e.offsetHeight }; });
    P = Math.min(...B.map((b) => Math.max(...cuts(b.n).map((c) => Math.min(b.w / c, b.h / (b.n / c))))), 30);
    sets = B.map((b) => { const c = cuts(b.n).filter((k) => k * P <= b.w + 0.5 && b.n / k * P <= b.h + 0.5).at(-1); return Array.from({ length: b.n }, (_, k) => ({ x: b.x + (k % c + 0.43) * P, y: b.y + (Math.floor(k / c) + 0.5) * P, at: k / b.n })); });
    draw(0);
  }
  function draw(t) {
    g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H); if (state.p <= 0) return;
    sets.forEach((set, s) => {
      const from = set[0]; g.fillStyle = HUES[s]; g.beginPath();
      for (const d of set) {
        const q = clamp((state.p * 1.55 - d.at) / 0.55); if (!q && d !== from) continue; const e = 1 - (1 - q) ** 3, x = from.x + (d.x - from.x) * e, y = from.y + (d.y - from.y) * e;
        let r = P * 0.36 * (0.35 + 0.65 * e); if (t) r *= 1 + 0.09 * Math.sin(t * 1.5 - (x + y) * 0.011); if (hand) r *= 1 + 0.32 * clamp(1 - Math.hypot(x - hand.x, y - hand.y) / 90);       // they breathe, and swell under the pointer
        g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.2832);
      }
      g.fill();
    });
    const now = says.map((e) => Math.max(1, Math.round(clamp(state.p * 1.12) * +e.dataset.n)) + '+').join(); if (now !== last) { last = now; now.split(',').forEach((v, i) => { says[i].textContent = v; }); }
  }
  new ResizeObserver(lay).observe(box); if (calm) return state;
  gsap.ticker.add((t) => { if (seen && (state.p > 0 || shown)) { draw(t); shown = state.p > 0; }; }); new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; }).observe(box);
  if (matchMedia('(pointer: fine)').matches) { box.addEventListener('pointermove', (e) => { const r = box.getBoundingClientRect(); hand = { x: e.clientX - r.left, y: e.clientY - r.top }; }, { passive: true }); box.addEventListener('pointerleave', () => { hand = null; }); }
  return state;
}
