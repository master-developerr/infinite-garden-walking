// The headline: real text in the page's own typeface, under the canvas, so it is sharp at every size and zoom. Every letter hangs on its own spring and follows the planet; the canvas above draws rope and Earth.
import * as THREE from 'three';

const PX = 200, WEIGHT = 690, FONT = `${WEIGHT} ${PX}px "Red Hat Display"`, TEXT = 'Colouring your growth.';
const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// the colours of the headline from left (0) to right (1)
const HUES = [[[.965, .25, .50]], [[.93, .22, .58], .06, .20], [[.76, .25, .78], .22, .36], [[.50, .30, .93], .38, .47], [[.18, .50, .97], .50, .58], [[.28, .42, .97], .63, .71], [[.58, .30, .92], .72, .79], [[.86, .25, .68], .80, .87], [[.965, .25, .50], .88, .97]];
export const ramp = (t) => HUES.reduce((c, [hue, a, b]) => a === undefined ? hue : blend(c, hue, soft(a, b, t)), null), css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
export const RAMP = `vec3 ramp(float t) { vec3 c = vec3(${HUES[0][0].map((v) => v.toFixed(3))}); ${HUES.slice(1).map(([h, a, b]) => `c = mix(c, vec3(${h.map((v) => v.toFixed(3))}), smoothstep(${a.toFixed(2)}, ${b.toFixed(2)}, t));`).join(' ')} return c; }`;

export class Letters {
  async load() {
    await document.fonts.load(FONT, TEXT); const x = document.createElement('canvas').getContext('2d'); x.font = FONT; const span = (s) => x.measureText(s).width; this.rise = x.measureText('x').actualBoundingBoxAscent / PX; { const m = x.measureText('x'), a = m.fontBoundingBoxAscent / PX, d = m.fontBoundingBoxDescent / PX; this.foot = (1 - a - d) / 2 + a; }       // foot: from the top of a line to where the letters stand
    this.words = []; this.all = []; let i = 0;       // everything in em
    for (const word of TEXT.split(' ')) { const from = span(TEXT.slice(0, i)), W = { width: span(word) / PX, letters: [] }; [...word].forEach((ch, k) => { const wide = span(ch) / PX, l = { ch, x: (span(TEXT.slice(0, i + k + 1)) - span(ch) - from) / PX, wide, planet: false, bright: this.words.length > 0 }; if (word === 'growth.') l.x += k > 2 ? 0.075 : k === 2 ? 0.0375 : 0; W.letters.push(l); this.all.push(l); }); if (word === 'growth.') W.width += 0.075; this.words.push(W); i += word.length + 1; }
    this.list = this.all.filter((l) => !l.planet); this.state = this.list.map(() => ({ y: 0, v: 0, r: 0, w: 0 })); this.build(); return this;
  }
  build() {
    const scene = document.querySelector('#scene'), make = (into, name) => { const e = document.createElement('i'); if (name) e.className = name; into.append(e); return e; }, sheet = (id) => { const e = document.createElement('div'); e.id = id; e.className = 'says'; e.ariaHidden = 'true'; scene.prepend(e); return e; };
    this.box = sheet('says'); this.glow = sheet('shine'); const stops = Array.from({ length: 41 }, (_, i) => css(ramp(i / 40))).join(); for (const e of [this.box, this.glow]) e.style.setProperty('--hues', `linear-gradient(90deg, ${stops})`);
    for (const l of this.list) { l.node = make(this.box); l.ink = make(l.node, 'ink'); l.ink.textContent = l.ch; if (l.bright) { l.hue = make(l.node, 'hue'); l.halo = make(this.glow, 'hue'); l.hue.textContent = l.halo.textContent = l.ch; } }
  }
  // lines: words per line; em: size in metres; left, base: where each line begins. page: metres to pixels
  layout(lines, em, page) {
    this.em = em; this.page = page; let lo = 1e9, hi = -1e9, low = 1e9; this.planet = new THREE.Vector3(lines[0].left - 0.1 * em, lines[0].base + this.rise * em / 2, 0); this.size = 0; const { gx, gy, m } = page, size = em * m, pad = 0.2; for (const e of [this.box, this.glow]) e.style.fontSize = `${size}px`;
    for (const { words, left, base } of lines) { let x = left; low = Math.min(low, base); for (const n of words) { const W = this.words[n]; for (const l of W.letters) { const at = x + l.x * em; if (l.planet) { this.planet = new THREE.Vector3(at + l.wide * em / 2, base + this.rise * em / 2, 0); this.size = this.rise * em / 2; continue; } l.at = at; l.base = base; l.cx = at + l.wide * em / 2; l.cy = base + this.rise * em / 2; for (const t of [l.node, l.halo]) if (t) { t.style.left = `${gx + (at - pad * em) * m}px`; t.style.top = `${gy - base * m - (this.foot + pad) * size}px`; } if (l.bright) { lo = Math.min(lo, at - 0.03 * em); hi = Math.max(hi, at + l.wide * em + 0.01 * em); } } x += (W.width + 0.235) * em; } }
    this.low = low; for (const l of this.list) { l.was = l.lit = ''; l.away = Math.hypot(l.cx - this.planet.x, l.cy - this.planet.y); if (l.bright) for (const e of [l.hue, l.halo]) { e.style.setProperty('--at', `${(lo - l.at + pad * em) * m}px`); e.style.setProperty('--span', `${(hi - lo) * m}px`); } }
    this.reach = Math.max(...this.list.map((l) => l.away)) + em; this.glow.style.setProperty('--soft', `${(size * 0.17).toFixed(1)}px`); this.shown = {};
  }
  colour(t) { return css(ramp(t)); }
  reset(y) { for (const s of this.state) { s.y = y; s.v = s.r = s.w = 0; } }
  step(dt, y, vy) {       // the planet pulls the letters down with it; those further away follow a little later and swing
    this.state.forEach((s, i) => { const l = this.list[i], away = l.cx - this.planet.x, far = Math.abs(away) / (this.em * 5), f = 17 - 7 * Math.min(1, far), a = (y - s.y) * f * f - s.v * 2 * 0.42 * f; s.v += a * dt; s.y += s.v * dt; const lag = (y - s.y) * Math.sign(away) / this.em * 0.6; s.w += ((lag - s.r) * 180 - s.w * 9) * dt; s.r += s.w * dt; });
  }
  // lift: metres above their place; front: how far the colour has run from the planet (0 to 1); lens: the camera, once it moves; seen: false when they are out of the picture
  draw(lift, front, lens, seen, power) {
    const now = this.shown, { m } = this.page, put = (key, v, f) => { if (now[key] !== v) { now[key] = v; f(v); } }; put('seen', seen, (v) => { this.box.style.display = this.glow.style.display = v ? '' : 'none'; }); if (!seen) return; let busy = false;
    this.state.forEach((s, i) => {
      const l = this.list[i], up = -(s.y + lift) * m, r = -Math.max(-0.35, Math.min(0.35, s.r)) * 57.296, still = Math.abs(up) < 0.04 && Math.abs(r) < 0.012, t = still ? '' : `translate3d(0, ${up.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg)`; busy ||= !still; if (t !== l.was) { l.was = t; l.node.style.transform = t; }
      if (l.bright) { const lit = soft(0, 0.55, (front * (this.reach + 0.55) - l.away)).toFixed(3); if (lit !== l.lit) { l.lit = lit; l.hue.style.opacity = lit; l.ink.style.opacity = +lit >= 1 ? 0 : 1; } }
    });
    put('busy', busy || (front > 0 && front < 1), (v) => { this.box.classList.toggle('busy', v); });       // each letter is its own layer while it moves, and plain sharp text as soon as it rests
    put('glow', (soft(0.25, 1, front) * power).toFixed(3), (v) => { this.glow.style.opacity = v; this.glow.style.visibility = +v ? '' : 'hidden'; }); put('lens', lens, (v) => { this.box.style.transform = this.glow.style.transform = v; });
  }
}
