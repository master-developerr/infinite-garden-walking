// "Selected work": a row of cards with the chosen one large in the middle. Made from js/projects.js, so one more project there is one more card, with its number, its pop-up and (when there is a second kind of work) its filter chip.
// Click a side card, the arrows, the keys, or drag / swipe to move along. The middle card opens the project.
import { PROJECTS } from './projects.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const src = (f) => `src="./images/work/${f}" srcset="./images/work/${f.replace('.webp', '-m.webp')} 800w, ./images/work/${f} 1200w"`;       // every picture lies there twice: 1200 and 800 (-m) wide
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ARROW = '<svg viewBox="0 0 22 12" width="22" height="12" aria-hidden="true"><path d="M1 6h19M15.5 1.5 20 6l-4.5 4.5"/></svg>', pad = (n) => String(n).padStart(2, '0');

const root = $('#showcase'), deck = $('.deck', root), chips = $('.chips', root), dots = $('.pager', root), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let shown = PROJECTS.slice(), at = 0, cards = [];

// the pop-ups, one for each project
for (const p of PROJECTS) {
  const d = document.createElement('dialog'); d.className = 'sheet case'; d.id = `w-${p.id}`; d.setAttribute('aria-labelledby', `t-${p.id}`);
  d.innerHTML = `<form method="dialog"><button class="x" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg></button></form><h2 id="t-${p.id}">${esc(p.title)}</h2><div class="case-g">${p.images.map((i) => `<img ${src(i.src)} sizes="(max-width: 820px) 46vw, 340px" alt="${esc(i.alt)}" loading="lazy" decoding="async" width="1200" height="800">`).join('')}</div><dl><div><dt>The challenge</dt><dd>${esc(p.challenge)}</dd></div><div><dt>The approach</dt><dd>${esc(p.approach)}</dd></div><div><dt>What we learned</dt><dd>${esc(p.learned)}</dd></div></dl>`;
  d.addEventListener('click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
  document.body.append(d);
}

function build() {
  deck.innerHTML = ''; const total = shown.length;
  cards = shown.map((p, i) => {
    const el = document.createElement('article'); el.className = 'card'; el.setAttribute('aria-roledescription', 'slide'); el.setAttribute('aria-label', `${i + 1} of ${total}: ${p.title}`);
    el.innerHTML = `<img src="./images/work/${p.cover}" alt="" loading="lazy" decoding="async" draggable="false" width="640" height="800"><span class="no" aria-hidden="true">${pad(i + 1)}/${pad(total)}</span><span class="wash" aria-hidden="true"></span><div class="info"><h3>${esc(p.title)}</h3><p>${esc(p.kind)}</p><ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div><button class="see" type="button" tabindex="-1">See the project ${ARROW}</button>`;
    $('.see', el).addEventListener('click', (e) => { e.stopPropagation(); open(i); });
    el.addEventListener('click', () => { if (drag.moved) return; if (i === at) open(i); else go(i); });
    deck.append(el); return el;
  });
  dots.innerHTML = shown.map((p) => `<button type="button" aria-label="${esc(p.title)}"></button>`).join(''); $$('button', dots).forEach((b, i) => b.addEventListener('click', () => go(i)));
  at = clamp(at, 0, total - 1); seen = []; place(true);
}
function open(i) { const d = $(`#w-${shown[i].id}`); if (d) d.showModal(); }

// the row: the middle card full size, the others smaller, side by side, fading out towards the edges. It is a ring: after the last project comes the first again. Worked out in pixels, so it fits every width
const SCALE = [1, 0.66, 0.54, 0.46, 0.4], FADE = [1, 1, 0.55, 0.22, 0]; let seen = [], aimed = -1, moved = -1e9;
function place(now) {
  const W = deck.clientWidth, H = deck.clientHeight, narrow = innerWidth <= 820, n = cards.length; deck.classList.toggle('rail', narrow);
  if (narrow) { cards.forEach((c) => { for (const k of ['transform', 'opacity', 'width', 'height', 'zIndex', 'pointerEvents']) c.style[k] = ''; c.classList.remove('on'); c.removeAttribute('aria-hidden'); c.style.removeProperty('--wash'); }); mark(); return; }
  const cw = Math.min(H * 0.66, W * 0.3), gap = Math.max(10, W * 0.009), half = Math.floor(n / 2), off = (i) => ((i - at + n + half) % n) - half, x = new Map();       // off: how far from the middle one, to the left (-) or right (+)
  x.set(0, W / 2); let a = W / 2 + cw / 2 + gap, b = W / 2 - cw / 2 - gap;
  for (let k = 1; k <= half + 1; k++) { const s = SCALE[Math.min(k, 4)]; if (k <= n - 1 - half) { x.set(k, a + (cw * s) / 2); a += cw * s + gap; } if (-k >= -half) { x.set(-k, b - (cw * s) / 2); b -= cw * s + gap; } }
  cards.forEach((c, i) => {
    const d = off(i), k = Math.min(Math.abs(d), 4), s = SCALE[k], o = FADE[k], jump = seen[i] !== undefined && Math.abs(d - seen[i]) > 2; seen[i] = d; c.classList.toggle('on', d === 0); c.setAttribute('aria-hidden', Math.abs(d) > 2); c.tabIndex = -1;
    c.style.width = `${cw}px`; c.style.height = `${H * 0.9}px`; c.style.zIndex = 9 - k; c.style.opacity = o; c.style.setProperty('--wash', d === 0 ? 0 : Math.min(0.55, 0.16 + 0.17 * k).toFixed(2)); c.style.pointerEvents = o ? 'auto' : 'none';
    const still = now || jump; if (still) c.style.transition = 'none'; c.style.transform = `translate3d(${(x.get(d) - cw / 2).toFixed(1)}px, ${(H * 0.05).toFixed(1)}px, 0) scale(${s})`; if (still) { c.offsetWidth; c.style.transition = ''; }
  });
  mark();
}
function mark() { $$('button', dots).forEach((b, i) => b.setAttribute('aria-current', i === at)); $('.now', root).textContent = `${pad(at + 1)} / ${pad(shown.length)}`; }
const go = (i) => { const n = cards.length; if (!n) return; const now = performance.now(); deck.classList.toggle('quick', now - moved < 800); moved = now; at = (i % n + n) % n; place(); if (deck.classList.contains('rail')) { const c = cards[at]; aimed = at; deck.scrollTo({ left: c.offsetLeft - (deck.clientWidth - c.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' }); } };       // on a phone the row itself is moved

// filter chips: only when there is more than one kind of work
function chipsFor() {
  const kinds = [...new Set(PROJECTS.map((p) => p.cat))]; chips.hidden = kinds.length < 2; if (kinds.length < 2) return;
  chips.innerHTML = ['All', ...kinds].map((k, i) => `<li><button type="button" aria-pressed="${i === 0}">${esc(k)}</button></li>`).join('');
  $$('button', chips).forEach((b) => b.addEventListener('click', () => { $$('button', chips).forEach((o) => o.setAttribute('aria-pressed', o === b)); shown = b.textContent === 'All' ? PROJECTS.slice() : PROJECTS.filter((p) => p.cat === b.textContent); at = 0; build(); }));
}

// moving along: arrows, keys, drag and swipe
$('.prev', root).addEventListener('click', () => go(at - 1)); $('.next', root).addEventListener('click', () => go(at + 1));
root.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { go(at - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(at + 1); e.preventDefault(); } });
const drag = { on: false, x: 0, moved: false };
deck.addEventListener('pointerdown', (e) => { aimed = -1; if (e.pointerType === 'mouse' && e.button) return; drag.on = true; drag.x = e.clientX; drag.moved = false; });
addEventListener('pointermove', (e) => { if (!drag.on || deck.classList.contains('rail')) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 8) drag.moved = true; if (Math.abs(dx) > deck.clientWidth * 0.07) { go(at + (dx < 0 ? 1 : -1)); drag.x = e.clientX; } });
addEventListener('pointerup', () => { drag.on = false; setTimeout(() => { drag.moved = false; }, 0); }); addEventListener('pointercancel', () => { drag.on = false; });
// sideways wheel or trackpad swipe on the row
let wheeled = 0; deck.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || deck.classList.contains('rail')) return; e.preventDefault(); const now = performance.now(); if (now - wheeled < 420) return; wheeled = now; go(at + Math.sign(e.deltaX)); }, { passive: false });
// on a phone the cards are a row you swipe; the one in the middle counts
deck.addEventListener('scroll', () => { if (!deck.classList.contains('rail')) return; const r = deck.getBoundingClientRect(), mid = r.left + r.width / 2; let best = 0, far = 1e9; cards.forEach((c, i) => { const b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < far) { far = d; best = i; } }); if (aimed === best) aimed = -1; if (aimed < 0 && best !== at) { at = best; mark(); } }, { passive: true });

chipsFor(); build(); new ResizeObserver(() => place(true)).observe(deck);
// let the carousel come up when it is reached (the css does the moving, see .deck.in)
if (calm) deck.classList.add('in'); else new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); deck.classList.add('in'); }, { threshold: 0.2 }).observe(deck);

// for the page (js/site.js): on wide screens one scroll is one project. can: is there one in this direction? After the last one, and before the first, the page goes on. enter: whoever comes from above begins at the first project, whoever comes from below at the last (set while the row is out of sight)
export const work = { can: (dir) => !deck.classList.contains('rail') && !$('dialog[open]') && at + dir >= 0 && at + dir < cards.length, go: (dir) => go(at + dir), enter: (dir) => { const r = deck.getBoundingClientRect(); if (deck.classList.contains('rail') || (r.top < innerHeight && r.bottom > 0)) return; at = dir > 0 ? 0 : cards.length - 1; place(true); } };
