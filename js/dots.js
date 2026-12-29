// The dot of the i, drawn many times: the numbers as real quantities, and the print screen behind the people. Both draw only while they are seen.
const { gsap } = window, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), HUES = ['#14213a', '#fbb97c', '#f36c4c'];

// ---------------------------------------------------------------- numbers: one dot for each year, brand and event, all of one size, so the fields can be compared at a glance
export function numbers(box, { calm }) {
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), holes = [...box.querySelectorAll('.dots')], says = [...box.querySelectorAll('dd')], state = { p: calm ? 1 : 0 }; let sets = [], P = 20, W = 0, H = 0, R = 1, seen = false, hand = null, last = '', shown = false;
  const cuts = (n) => Array.from({ length: n }, (_, i) => i + 1).filter((c) => n % c === 0);
  function lay() {
    const at = box.getBoundingClientRect(); W = at.width; H = at.height; R = Math.min(devicePixelRatio, 2); cv.width = Math.round(W * R); cv.height = Math.round(H * R);
    const B = holes.map((e) => { let x = 0, y = 0; for (let o = e; o && o !== box; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return { n: +e.dataset.n, x, y, w: e.offsetWidth, h: e.offsetHeight }; });
    P = Math.min(...B.map((b) => Math.max(...cuts(b.n).map((c) => Math.min(b.w / c, b.h / (b.n / c))))), 44);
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

// ---------------------------------------------------------------- people: a print screen. Coral dots on apricot, larger towards the foot. At p = 1 they have grown into one another and the ground is coral
export function print(cv) {
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) { cv.hidden = true; return { set: (p) => { cv.parentElement.style.backgroundColor = p > 0.5 ? HUES[2] : ''; } }; }
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, make(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'));
  gl.attachShader(pr, make(gl.FRAGMENT_SHADER, `precision highp float; uniform vec2 S; uniform float P, p;
    void main() {
      vec2 f = gl_FragCoord.xy, u = vec2(f.x + f.y, f.x - f.y) * .70711 / P, c = floor(u) + .5, m = vec2(c.x + c.y, c.x - c.y) * .70711 * P / S;      // m: the middle of this dot, 0 to 1 across the field
      float low = 1. - m.y, side = abs(m.x - .5) * 2., r = max(0., low - .34) * .66 + side * side * .10 - .02, wave = clamp(p * 2.1 - m.y * .95 - side * .12, 0., 1.);
      r = clamp(r, 0., .5) + wave * wave * (3. - 2. * wave) * .76; float d = length(u - c), e = .75 / P;
      float k = r < .03 ? 0. : 1. - smoothstep(r - e, r + e, d);
      vec3 paper = mix(vec3(.984, .725, .486), vec3(1., .905, .80), smoothstep(.62, .0, length((f / S - vec2(.5, .60)) * vec2(1., .9)))), hue = vec3(.953, .424, .298);
      gl_FragColor = vec4(mix(paper, hue, k), 1.);
    }`)); gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), uS = U('S'), uP = U('P'), up = U('p'); let p = 0, drawn = -1;
  const draw = () => { gl.uniform1f(up, p); gl.drawArrays(gl.TRIANGLES, 0, 3); drawn = p; };
  new ResizeObserver(() => { const R = Math.min(devicePixelRatio, 2), w = Math.round(cv.clientWidth * R), h = Math.round(cv.clientHeight * R); if (!w || !h) return; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uS, w, h); gl.uniform1f(uP, clamp(cv.clientWidth / 62, 11, 26) * R); draw(); }).observe(cv);
  return { set: (v) => { p = v; if (Math.abs(p - drawn) > 0.0005) draw(); } };
}
