// Everything on the page but the opening scene (js/main.js): loading, the name that becomes the header, bands of hue, scroll stories, planet, pop-ups. Motion runs on GSAP.
import { walk } from './walk.js';
import { numbers } from './dots.js';
const { gsap, ScrollTrigger, SplitText } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.defaults({ ease: 'power3.out', duration: 1 });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement, bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), process = $('#process');

// ---------------------------------------------------------------- loading: the three bars of the E fill up while the desert is prepared. Then the name glides into the header and the astronaut sets off
const LANDED = 4.93, scene = import('./main.js').then(() => true, (e) => { console.info('No scene here:', e.message); return false; }), still = () => { const n = $('#scene noscript'); if (n) n.outerHTML = n.textContent; };       // a finished picture stands in where the scene cannot
let begun = false, seated = false;
if (root.classList.contains('loading')) open(); else { $('#mark').remove(); $('#wait').remove(); walk.skip = walk.go = begun = seated = true; scene.then((ok) => ok || still()); }
async function open() {
  const bars = $$('#mark .bar'); let p = 0, full; const filled = new Promise((r) => { full = r; });
  const tick = (_, ms) => { p += (walk.loaded - p) * (1 - Math.exp(-ms / 170)); if (p > 0.992) p = 1; bars.forEach((b, i) => { b.style.transform = `scaleX(${clamp(p * 3 - i).toFixed(3)})`; }); if (p === 1) full(); }; gsap.ticker.add(tick);
  const ok = await Promise.race([scene, new Promise((r) => setTimeout(r, 9000))]); if (!ok) still(); walk.loaded = 1; await filled; gsap.ticker.remove(tick);       // a very slow line: the page opens after 9 seconds with the still picture
  root.classList.replace('loading', 'glide'); history.scrollRestoration = 'auto'; cool(); measure(); read(); ScrollTrigger.refresh(); $('#wait').remove(); begun = walk.go = true; if (!ok) { seated = true; scene.then((late) => { if (late) walk.skip = true; }); }
}
const share = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };       // 0 when a pinned section arrives, 1 when it lets go
// the name shrinks straight up into a small glass pill, and the pill opens into the header

// ---------------------------------------------------------------- scrolling: one reading of the page for each picture drawn
const STEPS = $$('.steps li'), bars = $$('.bars i'); const dim = $$('.window'); let step = -1, turn = 0, asked = false, planet = null;
const mark = $('#mark'), logo = $('.logo .wm'), dock = {};
function measure() { const l = logo.getBoundingClientRect(), b = bar.getBoundingClientRect(), home = logo.parentElement; bar.style.setProperty('--shift', `${bar.offsetWidth / 2 - home.offsetLeft - l.width / 2}px`); if (!mark?.isConnected) return; mark.style.setProperty('--s', (l.width / mark.offsetWidth).toFixed(5)); mark.style.setProperty('--x', `${b.left + b.width / 2 - l.width / 2 - mark.offsetLeft}px`); mark.style.setProperty('--y', `${parseFloat(getComputedStyle(bar).top) + l.top - b.top - mark.offsetTop}px`); }
// every arrival on the page is told by the scrollbar. A story starts when its section comes in, plays on by itself at an easy pace, runs faster the faster the page is scrolled,
// and is never behind: by the time its section has reached the reading height it is finished, whatever the speed. Nobody scrolls past something that is still on its way
const stories = new Map(); const TRIP = 3.7, trip = { long: 1 }; let flight = null, flown = 0, drift = 0, pace = 0, spot = scrollY, way = 0, said = 0, foot = Infinity; ScrollTrigger.addEventListener('refresh', () => { trip.long = Math.max(1, $('#home').offsetHeight - $('#hero').offsetHeight); foot = ScrollTrigger.maxScroll(window); });       // foot: as far as the page scrolls
function tell(key, make, { trigger = key, from = 98, to = 66 } = {}) {
  if (stories.get(key) === null) return; stories.get(key)?.at.kill(); const tl = make(gsap.timeline({ paused: true })); stories.set(key, { tl, p: 0, at: ScrollTrigger.create({ trigger, start: `top ${from}%`, end: `top ${to}%` }) });       // null: told already
}
gsap.ticker.add((_, ms) => {
  const y = scrollY, s = Math.min(ms, 60) / 1000; if (calm) return; const v = Math.abs(y - spot) / innerHeight / Math.max(ms / 1000, 0.008); pace += (v - pace) * (1 - Math.exp(-s / (v > pace ? 0.07 : 0.25))); spot = y; const rate = 1 + Math.min(pace, 8) * 0.8;       // pace: screens a second
  if (begun && way < 1) tale.progress(way = seated ? 1 : Math.min(1, way + s * rate / tale.duration()));
  walk.rate = rate + (y > innerHeight * 0.1 ? 1.5 : 0) + (y > innerHeight * 0.4 ? 4 : 0); if (begun && said < 1 && (seated || walk.time > LANDED)) say.progress(said = seated ? 1 : Math.min(1, said + s * walk.rate / say.duration()));       // whoever scrolls on sees the rope being pulled faster
  if (flight) { const to = clamp(y / trip.long) * TRIP, was = flown, k = 11, far = flown - to, push = (drift + k * far) * s, fade = Math.exp(-k * s); flown = to + (far + push) * fade; drift = (drift - k * push) * fade; if (Math.abs(to - flown) < 0.0006 && Math.abs(drift) < 0.002) { flown = to; drift = 0; } if (flown !== was) flight.time(flown); }       // the camera hangs on the scrollbar, on a soft spring: it sets off gently and comes to rest gently, whatever the wheel does
  const sun = Math.round(-70 + 62 * Math.sin(y / innerHeight * 1.3)); if (sun !== dock.sun) { dock.sun = sun; rim.style.setProperty('--sun', `${sun}deg`); }       // the light on the glass wanders with the page
  for (const [key, o] of stories) { if (!o || y < o.at.start) continue; o.p = Math.max(o.p + s * rate / o.tl.duration(), (y - o.at.start) / Math.max(1, Math.min(o.at.end, foot) - o.at.start)); o.tl.progress(Math.min(1, o.p)); if (o.p >= 1) { o.at.kill(); stories.set(key, null); } }
});
// the first three screens are three stops: desert, numbers, services. One scroll (a turn of the wheel, a swipe, a key) goes to the next stop, and the camera makes the whole way by itself. After the services the page scrolls as usual
const stops = () => { const top = $('#home').offsetTop; return [0, top + $('#numbers-at').offsetTop, top + $('#services-at').offsetTop]; }, hop = { on: false, y: 0, end: 0, tween: null }; let wheeled = 0, force = 0, peak = 0, touch = null, settling = 0;
function go(to) {       // to: 0, 1 or 2
  const y = stops()[to]; hop.tween?.kill(); hop.on = true; hop.y = scrollY; clearTimeout(settling); const far = Math.abs(y - hop.y) / innerHeight;
  hop.tween = gsap.to(hop, { y, duration: clamp(far * 1.05, 0.5, 1.95), ease: (t) => t * 0.6 + (0.5 - Math.cos(Math.PI * t) / 2) * 0.4, onUpdate() { scrollTo({ top: hop.y, behavior: 'instant' }); }, onComplete() { hop.on = false; hop.end = performance.now(); } });
}
// which stop lies next in this direction; null: the page scrolls by itself
function next(dir) { const s = stops(), y = scrollY, near = 4; if (dir > 0) { const i = s.findIndex((v) => v > y + near); return i < 0 ? null : i; } if (y > s[2] + near) return null; for (let i = 2; i >= 0; i--) if (s[i] < y - near) return i; return null; }
const busy = () => calm || !begun || root.classList.contains('loading') || !!$('dialog[open]') || nav.classList.contains('open');
if (!calm) {
  const wheel = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return; const now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(e.deltaY), quiet = now - wheeled > 140, other = quiet || dir !== Math.sign(force), fading = !other && d < peak * 0.6, fresh = other || (now - hop.end > 80 && d > Math.abs(force) * 1.35 + 6) || (now - hop.end > 750 && !fading); peak = other ? d : Math.max(peak, d); wheeled = now; force = dir * d;       // a trackpad goes on for a while after the fingers have left it: the rest of one swipe is not a second one
    if ($('dialog[open]')) return; if (root.classList.contains('loading') || (!begun && scrollY < innerHeight)) { e.preventDefault(); return; }
    const to = next(dir); if (hop.on) { e.preventDefault(); return; } if (to === null) { const s = stops(); if (dir < 0 && scrollY > s[2] && scrollY - d < s[2]) { e.preventDefault(); go(2); } else if (!fresh && (fading || now - hop.end < 750)) e.preventDefault(); return; }
    e.preventDefault(); if (fresh) go(to);
  };
  addEventListener('touchstart', (e) => { touch = e.touches.length === 1 && !busy() && scrollY <= stops()[2] + 4 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, way: 0 } : null; }, { passive: true });
  const swipe = (e) => {
    if (!touch || e.touches.length > 1) return; const dy = touch.y - e.touches[0].clientY, dx = touch.x - e.touches[0].clientX; if (!touch.way) { if (Math.abs(dx) > Math.abs(dy) + 4) { touch = null; return; } if (!dy) return; touch.way = Math.sign(dy); touch.to = hop.on ? -1 : next(touch.way); if (touch.to === null) { touch = null; return; } }
    if (e.cancelable) e.preventDefault(); if (touch.to >= 0 && Math.abs(dy) > 18) { go(touch.to); touch.to = -1; }
  };
  new IntersectionObserver((all) => { for (const [n, f] of [['wheel', wheel], ['touchmove', swipe]]) all.at(-1).isIntersecting ? addEventListener(n, f, { passive: false }) : removeEventListener(n, f); }, { rootMargin: '15% 0px' }).observe($('#home'));       // further down the page nobody listens in, so it scrolls as lightly as before
  addEventListener('touchend', () => { touch = null; }, { passive: true }); addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || busy() || e.target.closest?.('input, textarea, select, [contenteditable]')) return; const on = e.target.closest?.('button, a, summary'), dir = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : e.key === ' ' && !on ? (e.shiftKey ? -1 : 1) : 0; if (!dir) return;
    const to = next(dir); if (hop.on) e.preventDefault(); else if (to !== null) { e.preventDefault(); if (!e.repeat) go(to); }
  });
  // whoever drags the bar, or comes up from below with a swing, is taken to the nearest stop once the page has come to rest
  const settle = () => { clearTimeout(settling); if (hop.on) return; settling = setTimeout(() => { if (touch || hop.on) return; if (busy()) return; const s = stops(), y = scrollY; if (y >= s[2] - 4) return; const i = s.reduce((a, v, k) => (Math.abs(v - y) < Math.abs(s[a] - y) ? k : a), 0); if (Math.abs(s[i] - y) > 4) go(i); }, 220); };
  addEventListener('scroll', settle, { passive: true }); addEventListener('resize', settle);
}
// the opening: the name glides into the glass and the glass opens. When the line has been pulled down, the words and buttons around it follow
dock.k = 0; const rim = $('.rim') || bar;
function dress() { const docked = dock.k > 0.995, on = dock.k > 0.5; if (dock.on !== docked) { dock.on = docked; bar.classList.toggle('docked', docked); if (docked) { mark?.remove(); root.classList.remove('glide'); } } if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; } }
const tale = calm ? null : gsap.timeline({ paused: true, onUpdate() { mark?.style.setProperty('--k', dock.k.toFixed(4)); dress(); } })
  .to(dock, { k: 1, duration: 0.9, ease: 'power3.inOut' }, 0.05).fromTo(bar, { '--glass': 0 }, { '--glass': 1, duration: 0.3, ease: 'none' }, 0.72)
  .fromTo(bar, { '--open': 0 }, { '--open': 1, duration: 0.8, ease: 'power3.inOut' }, 0.92).fromTo('#nav a', { opacity: 0, x: (i) => (1.5 - i) * 22 }, { opacity: 1, x: 0, duration: 0.36, stagger: { each: 0.04, from: 'center' } }, 1.34).fromTo('#bar .pill, .burger', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.4);
const say = calm ? null : gsap.timeline({ paused: true }).fromTo('#say .lead > *', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09 }, 0.1).fromTo('#say .tie path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, 0.35).fromTo('#say .made', { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.6 }, 0.7).fromTo('#edge .from, #say .down, #edge .spot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, stagger: 0.08 }, 0.8);
if (calm) { dock.k = 1; dress(); }
function read() {
  asked = false;
  bar.classList.toggle('dark', dim.some((d) => { const r = d.getBoundingClientRect(); return r.top <= 24 && r.bottom > 42; })); if (calm) return;
  // the planet hangs on the scrollbar: it rests around the middle of each step and turns by a sixth in between
  const u = clamp(share(process) * 6 - 0.5, 0, 5), i = Math.floor(u), f = clamp((u - i - 0.2) / 0.6); turn = i + f * f * (3 - 2 * f); planet?.turn(turn); show(Math.round(u));
  if (people.getBoundingClientRect().bottom > 0) { const p = share(people); front(p > 0.76 ? 3 : Math.min(2, Math.floor(p / 0.25))); } if (!pointed) open_(Math.min(2, Math.floor(share(hold) * 3)));
}
function show(i) { if (i === step) return; step = i; STEPS.forEach((li, k) => { li.classList.toggle('now', k === i); li.classList.toggle('past', k < i); $('button', li).toggleAttribute('aria-current', k === i); }); bars.forEach((b, k) => b.classList.toggle('past', k <= i)); if (calm) planet?.turn(turn = i); }
// the people: 0 to 2 stands in front, 3: all three side by side. The projects: which picture is open
const crew = $$('.crew li'), group = $('.crew'), shots = $$('.shot'), hold = $('#hold'); let lead = -1, shot = -1, pointed = false;
function front(i) { if (i === lead) return; lead = i; group.classList.toggle('all', i === 3); crew.forEach((li, k) => li.classList.toggle('on', k === i)); }
function open_(i) { if (i === shot) return; shot = i; shots.forEach((b, k) => b.classList.toggle('on', k === i)); }
// the pictures further down are fetched while the services are on the screen, so nobody scrolls faster than they load
new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); $$('.quote img, .aside img, #contact img, .crest, .crew img, .frames img:first-child').forEach((i) => { i.fetchPriority = 'auto'; i.loading = 'eager'; }); }, { rootMargin: '120% 0px' }).observe(people);
front(calm ? 3 : 0); open_(0); shots.forEach((b, i) => { b.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { pointed = true; open_(i); } }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { pointed = true; open_(i); } }); }); $('.shots').addEventListener('pointerleave', () => { pointed = false; });
if (matchMedia('(hover: hover)').matches) crew.forEach((li, i) => li.addEventListener('pointerenter', () => { if (lead !== 3) front(i); }));
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { measure(); ask(); });
STEPS.forEach((li, i) => $('button', li).addEventListener('click', () => { if (calm) return show(i); const r = process.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + 0.5) / 6, behavior: 'smooth' }); })); show(0);

// ---------------------------------------------------------------- the planet: built shortly before it is seen, drawn only while it is
const globe = $('#globe'); let seen = false;
let build = () => { build = () => {}; import('./globe.js').then((m) => m.planet(globe, { calm })).then((p) => { planet = p; p.turn(turn, true); p.run(seen); }).catch((e) => { console.info('No planet here:', e.message); globe.hidden = true; }); };
let rest = 0; const calmly = () => { clearTimeout(rest); rest = setTimeout(() => { removeEventListener('scroll', calmly); build(); }, 260); };
const before = (margin, act) => new IntersectionObserver((all, me) => { if (all.at(-1).isIntersecting) { me.disconnect(); act(); } }, { rootMargin: margin }).observe(process);
before('700% 0px', () => { addEventListener('scroll', calmly, { passive: true }); calmly(); }); before('150% 0px', () => { removeEventListener('scroll', calmly); clearTimeout(rest); build(); });       // in the first pause of the scrolling, at the latest just before it is needed
new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; planet?.run(seen); }).observe(globe);

// ---------------------------------------------------------------- films: fetched shortly before they are seen; only a film in view is running
const clips = $$('.window video'), size = innerWidth < innerHeight * 0.72 ? 'tall' : innerWidth * devicePixelRatio > 1100 && !navigator.connection?.saveData ? 1920 : 960;
Promise.race([scene, new Promise((r) => setTimeout(r, 6000))]).then(() => clips.forEach((v) => { v.poster = `${v.dataset.src}${size === 'tall' ? '-tall' : ''}.webp`; }));       // the opening comes down first.       // upright screens get upright films, cut around the subject
const shown = new Set(), load = (v) => { if (!v || v.src) return; v.preload = 'auto'; v.src = `${v.dataset.src}-${size}.mp4`; }, roll = () => clips.forEach((v) => { if (!shown.has(v)) { if (!v.paused) v.pause(); } else { load(v); if (v.paused) v.play().catch(() => {}); } });
if (!calm) {
  new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); clips.forEach((v, i) => v.addEventListener('canplay', () => { roll(); setTimeout(() => load(clips[i + 1]), 500); }, { once: true })); load(clips[0]); }, { rootMargin: '120% 0px' }).observe($('#films'));       // one after the other, starting a screen ahead
  const view = new IntersectionObserver((all) => { all.forEach(({ target, isIntersecting }) => shown[isIntersecting ? 'add' : 'delete']($('video', target))); roll(); }); $$('.window').forEach((w) => view.observe(w));
  // a browser may refuse to start a film (window in the background, battery saver): it is asked again as soon as something changes
  document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); }); for (const e of ['focus', 'pointerup', 'scrollend']) addEventListener(e, () => { if (shown.size) roll(); }, { passive: true });
}

// ---------------------------------------------------------------- the dot: numbers, print screen, brands, buttons
const tally = numbers($('.count'), { calm });
// one shot over three screens: the camera closes in on the astronaut and goes round to the right shoulder, the numbers come up beside it; then it goes round the front and draws back, and the astronaut stands behind the cards. Measured in screens scrolled
const deck = $('#services .cards'), five = [...deck.children], rows = () => getComputedStyle(deck).borderTopWidth !== '0px', gone = (e) => +gsap.getProperty(e, 'y') || 0;
if (!calm) {
  flight = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate() { const y = gone(deck); walk.lifts[0] = y + gone(five[3]); walk.lifts[1] = y + gone(five[4]); } })
    .to('#say', { autoAlpha: 0, duration: 0.24, ease: 'power1.in' }, 0.3).to(walk, { near: 1, duration: 1.25, ease: 'sine.inOut' }, 0.3)
    .set('#numbers', { visibility: 'visible' }, 0.9).fromTo('#numbers', { '--veil': 0 }, { '--veil': 1, duration: 0.45 }, 0.95).fromTo('#numbers > h2, #numbers > p', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.34, stagger: 0.07, ease: 'power2.out' }, 0.98).fromTo('#numbers dl > div', { opacity: 0, y: () => innerHeight * 0.22 }, { opacity: 1, y: 0, duration: 0.42, stagger: 0.08, ease: 'power3.out' }, 1.04).to(tally, { p: 1, duration: 0.5, ease: 'power1.inOut' }, 1.3)
    .to('#numbers, #edge', { autoAlpha: 0, duration: 0.24, ease: 'power1.in' }, 2.08).to('#numbers > h2, #numbers > p, #numbers dl', { y: -50, duration: 0.26, ease: 'power1.in' }, 2.08).to(walk, { on: 1, duration: 1.15, ease: 'sine.inOut' }, 2.08)
    .set('#services', { visibility: 'visible' }, 2.3).fromTo('#services h2', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }, 2.5).fromTo(deck, { y: () => rows() ? innerHeight * 0.8 : 0 }, { y: 0, duration: 0.7, ease: 'power3.out' }, 2.36).fromTo(five, { y: () => rows() ? 0 : innerHeight * 0.75 }, { y: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 2.36).fromTo('#services .one', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 3.0).to({}, { duration: 0.01 }, TRIP - 0.01);
  addEventListener('resize', () => { const t = flight.time(); flight.time(0).invalidate().time(t); });
}
if (!calm) {
  // the brands roll on two rows, against each other, and pick up the pace of the page. Under the pointer a row slows down
  const rows = $$('.roll ul').map((ul, i) => { const own = [...ul.children]; for (let n = 0; n < 2; n++) own.forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', true); $('img', c).alt = ''; ul.append(c); }); const o = { ul, x: i * 0.5, way: i ? 1 : -1, ease: 1, slow: 1 }; ul.addEventListener('pointerenter', () => { o.slow = 0.12; }); ul.addEventListener('pointerleave', () => { o.slow = 1; }); return o; }); let rolling = false;
  new IntersectionObserver((all) => { rolling = all.at(-1).isIntersecting; }, { rootMargin: '20% 0px' }).observe($('.roll'));
  gsap.ticker.add((_, ms) => { if (!rolling) return; const s = Math.min(ms, 60) / 1000; for (const o of rows) { const w = (o.ul.scrollWidth + 10) / 3; o.ease += (o.slow - o.ease) * (1 - Math.exp(-s * 6)); o.x = (o.x + o.way * s * innerWidth * (0.035 + Math.min(pace, 5) * 0.16) * o.ease / w + 1) % 1; o.ul.style.transform = `translate3d(${(-(o.x + 0.5) * w).toFixed(2)}px, 0, 0)`; } });
}
// a button fills from where the pointer came in
$$('.pill').forEach((b) => b.addEventListener('pointerenter', (e) => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.style.setProperty('--px', `${x}px`); b.style.setProperty('--py', `${y}px`); b.style.setProperty('--far', Math.ceil(2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))) + 4); }));
// moving across a project leafs through its pictures
$$('.shot').forEach((b) => { const big = $$('.frames img', b), small = $$('.leaf i', b), on = (k) => { big.forEach((e, i) => e.classList.toggle('on', i === k)); small.forEach((e, i) => e.classList.toggle('on', i === k)); }; on(0); b.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = b.getBoundingClientRect(); on(Math.floor(clamp((e.clientX - r.left) / r.width, 0, 0.999) * big.length)); }); b.addEventListener('pointerleave', () => on(0)); });

// ---------------------------------------------------------------- scroll stories. Everything is in place without them; they only say how it arrives
if (!calm) document.fonts.ready.then(() => {
  // headings come up line by line; a new width splits them anew
  $$('.wrap > h2, .head h2, .aside h2').forEach((h) => SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, onSplit: (s) => tell(h, (t) => t.from(s.lines, { yPercent: 118, stagger: 0.07, duration: 0.6, ease: 'power3.out' }), { from: 100, to: 72 }) }));
  // people: they come up from behind the dune, the title settles behind them. Scrolling on brings each to the front (read), and at the end the title makes way for the sentence
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top 70%', end: 'top top', scrub: true } }).fromTo('.crew img', { yPercent: (i) => [46, 30, 58][i] }, { yPercent: 0, duration: 1, ease: 'power1.out' }, 0).fromTo('.crew p', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.7).fromTo('.who', { y: () => innerHeight * 0.16 }, { y: 0, duration: 1 }, 0).fromTo('.crest', { yPercent: 16 }, { yPercent: 0, duration: 1 }, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top top', end: 'bottom bottom', scrub: true } }).to('.who', { opacity: 0, y: () => innerHeight * -0.06, duration: 0.10 }, 0.72).fromTo('.after', { opacity: 0, y: () => innerHeight * 0.05 }, { opacity: 1, y: 0, duration: 0.12 }, 0.80).to({}, { duration: 0.08 }, 0.92);
  // work: the three pictures open together and early, so they are there when the section is
  $$('.frames img:first-child, .cards img').forEach((i) => { i.loading = 'eager'; });
  tell('.stand', (t) => t.from('.shot:first-child .frames', { clipPath: 'inset(0% 0% 100% 0% round 28px)', duration: 0.6, clearProps: 'clipPath' }).from('.shot .cap', { autoAlpha: 0, y: 24, duration: 0.4, stagger: 0.07 }, 0.1), { from: 92, to: 52 });
  // films: the depths of css/site.css for browsers that cannot tie a movement to the scrollbar themselves
  if (!CSS.supports('animation-timeline: view()')) $$('.window').forEach((w) => { const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }), move = (s, k) => tl.fromTo($(s, w), { y: () => innerHeight * k }, { y: () => -innerHeight * k }, 0); move('.pane', -0.22); move('h2', 0.42); move('p', innerWidth > 820 ? 0.74 : 0.42); tl.fromTo($('video', w), { scale: 1.6 }, { scale: 1.16, duration: 0.5, ease: 'power1.out' }, 0).to($('video', w), { scale: 1.6, duration: 0.5, ease: 'power1.in' }, 0.5); });
  // words: read along, word by word. The photographs open and slip a little behind the page
  $$('.aloud').forEach((p) => SplitText.create(p, { type: 'words', onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.22 }, { opacity: 1, ease: 'none', stagger: 0.1, duration: 0.3, scrollTrigger: { trigger: p, start: 'top 88%', end: 'bottom 52%', scrub: true } }) }));
  $$('#words .head p').forEach((p) => tell(p, (t) => t.from(p, { autoAlpha: 0, y: 14, duration: 0.45 }), { from: 100, to: 86 })); tell('.quotes', (t) => t.from('.quote', { y: 80, duration: 0.6, stagger: 0.1, ease: 'power3.out' }), { from: 100, to: 60 });
  $$('.quote .pic img').forEach((i) => gsap.fromTo(i, { scale: 1.18, yPercent: -4 }, { scale: 1.04, yPercent: 2, ease: 'none', scrollTrigger: { trigger: i.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // questions: the astronaut comes up beside them
  gsap.fromTo('.aside img', { yPercent: 14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.aside', start: 'top bottom', end: 'top 20%', scrub: true } }); tell('.asked', (t) => t.from('.asked details', { y: 34, autoAlpha: 0, duration: 0.45, stagger: 0.05 }), { from: 98, to: 58 });
  // brands: the dots arrive one after the other
  tell('.roll', (t) => t.from('.roll li', { y: 40, autoAlpha: 0, duration: 0.45, stagger: { each: 0.03, grid: [2, 18], from: 'start' } }), { from: 96, to: 60 });
  // the end: the dunes come up a little slower than the page, the question follows
  if (innerWidth > 820) gsap.fromTo('#contact picture', { yPercent: -9 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true } }); tell('.end', (t) => t.from('.end > *', { y: 40, autoAlpha: 0, duration: 0.5, stagger: 0.08 }), { from: 96, to: 62 });
});

// ---------------------------------------------------------------- menu and pop-ups
function menu(on) { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); }
burger.addEventListener('click', () => menu(!nav.classList.contains('open'))); nav.addEventListener('click', () => menu(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); }); addEventListener('pointerdown', (e) => { if (!bar.contains(e.target)) menu(false); });
$$('[data-open]').forEach((b) => b.addEventListener('click', () => { menu(false); document.getElementById(b.dataset.open).showModal(); }));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }));

// the brief opens in the visitor's own mail program, filled in, ready to send
const form = $('#brief-form'), check = (el) => { const ok = el.value.trim() !== '' && el.checkValidity(); el.setAttribute('aria-invalid', !ok); return ok; }, must = $$('[required]', form);
must.forEach((el) => el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) check(el); }));
form.addEventListener('submit', (e) => {
  e.preventDefault(); const bad = must.filter((el) => !check(el)); if (bad.length) return bad[0].focus();
  const d = Object.fromEntries(new FormData(form)), lines = [`Name: ${d.name}`, `Email: ${d.email}`, d.phone && `Phone: ${d.phone}`, `Goal: ${d.goal}`, `Budget: ${d.budget}`, d.message && `\n${d.message}`].filter(Boolean).join('\n');
  location.href = `mailto:hello@mediahues.com?subject=${encodeURIComponent(`Brief from ${d.name}`)}&body=${encodeURIComponent(lines)}`; $('.note', form).textContent = 'Your email app should now be open with the brief filled in. Press send there. If nothing opened, write to hello@mediahues.com.';
});

// ---------------------------------------------------------------- liquid glass: a lens the shape of the header. Its rim bends the page behind it, the three colours by slightly different amounts
const chromium = !!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium');       // the only engine that lets a filter of ours work on the backdrop
let warmed = false; function cool() { if (!bar.classList.contains('warm')) return; bar.classList.remove('warm'); bar.offsetWidth; }
function lens() {
  const w = Math.round(bar.offsetWidth), h = Math.round(bar.offsetHeight); if (!w) return; const R = h / 2, RIM = R * 0.86, map = document.createElement('canvas'), core = document.createElement('canvas'); map.width = core.width = w; map.height = core.height = h; const mx = map.getContext('2d'), cx = core.getContext('2d'), M = mx.createImageData(w, h), C = cx.createImageData(w, h);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const px = i + 0.5, py = j + 0.5, dx = px - clamp(px, R, w - R), dy = py - R, d = Math.hypot(dx, dy) || 1, t = clamp((d - (R - RIM)) / RIM), bend = 1 - Math.sqrt(Math.max(0, 1 - t ** 3)), f = 1 - clamp((t - 0.42) / 0.4); M.data[k] = 127.5 - dx / d * bend * 127; M.data[k + 1] = 127.5 - dy / d * bend * 127; M.data[k + 3] = 255; C.data[k] = C.data[k + 1] = C.data[k + 2] = 255; C.data[k + 3] = 255 * f * f * (3 - 2 * f); }       // map: a bevel of glass, flat in the middle, steeper and steeper towards the edge. core: where it is frosted
  mx.putImageData(M, 0, 0); cx.putImageData(C, 0, 0); const S = h * 1.7, img = (c, n) => `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="${n}"/>`, one = (n, s, m) => `<feDisplacementMap in="soft" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" values="${m}" result="${n}"/>`;
  $('#lens').innerHTML = `<filter id="lens-bar" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${img(map, 'map')}${img(core, 'core')}<feGaussianBlur in="SourceGraphic" stdDeviation=".7" result="soft"/><feGaussianBlur in="SourceGraphic" stdDeviation="9" result="frost"/>${one('r', S * 1.09, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('g', S, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('b', S * 0.91, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen" result="edge"/><feComposite in="frost" in2="core" operator="in" result="mid"/><feMerge><feMergeNode in="edge"/><feMergeNode in="mid"/></feMerge></filter>`; bar.classList.add('lens');
  if (root.classList.contains('loading') && !warmed) { warmed = true; bar.classList.add('warm'); setTimeout(cool, 1200); }       // the first picture of the glass is a slow one: it is drawn unseen while the page loads
}
if (chromium) { let w = 0; new ResizeObserver(() => { if (bar.offsetWidth !== w) { w = bar.offsetWidth; lens(); } }).observe(bar); }
measure(); read();
