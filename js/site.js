// Everything on the page but the opening scene (js/main.js): loading, the name that becomes the header, bands of hue, scroll stories, planet, pop-ups. Motion runs on GSAP.
import { walk } from './walk.js';
import { numbers } from './dots.js';
import { Gesture, Glide, EASE, notched } from './steer.js';
import { work } from './showcase.js';
if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { document.documentElement.classList.remove('loading'); document.documentElement.dataset.scene = 'still'; const n = document.querySelector('#scene noscript'); if (n) n.outerHTML = n.textContent; document.querySelector('#bar').classList.add('on', 'docked'); throw new Error('GSAP did not load: the page stays still'); }
const { gsap, ScrollTrigger, SplitText } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.defaults({ ease: 'power3.out', duration: 1 });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement, bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), process = $('#process');

// ---------------------------------------------------------------- loading: the three bars of the E fill up while the desert is prepared. Then the name glides into the header and the astronaut sets off
const LANDED = 3.0, LENGTH_ = 4.2, scene = import('./main.js').then(() => true, (e) => { console.info('No scene here:', e.message); return false; }), still = () => { const n = $('#scene noscript'); if (n) n.outerHTML = n.textContent; root.dataset.scene = 'still'; };       // a finished picture stands in where the scene cannot
let begun = false, seated = false; bar.inert = true;       // the header cannot be reached before it is seen
if (root.classList.contains('loading')) open(); else { $('#mark').remove(); $('#wait').remove(); walk.skip = walk.go = begun = seated = true; scene.then((ok) => ok || still()); }
async function open() {
  const bars = $$('#mark .bar'); let p = 0, full; const filled = new Promise((r) => { full = r; });
  const tick = (_, ms) => { p += (walk.loaded - p) * (1 - Math.exp(-ms / 170)); if (p > 0.992) p = 1; bars.forEach((b, i) => { b.style.transform = `scaleX(${clamp(p * 3 - i).toFixed(3)})`; }); if (p === 1) full(); }; gsap.ticker.add(tick);
  const ok = await Promise.race([scene, new Promise((r) => setTimeout(r, 9000))]); if (!ok) still(); walk.loaded = 1; await filled; gsap.ticker.remove(tick);       // a very slow line: the page opens after 9 seconds with the still picture
  root.classList.replace('loading', 'glide'); $$('.cards img, .deck img').forEach((i) => { i.loading = 'eager'; }); history.scrollRestoration = 'auto'; cool(); measure(); read(); ScrollTrigger.refresh(); $('#wait').remove(); begun = walk.go = true; if (!ok) { seated = true; scene.then((late) => { if (late) walk.skip = true; }); }
}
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
  if (begun && y > innerHeight * 0.5 && !seated && (way < 1 || said < 1 || walk.time < LENGTH_)) { seated = walk.skip = true; }       // whoever leaves the opening before it is over finds it finished when coming back: the scene stands still while it is out of sight, so it must not stop half way
  if (begun && way < 1) tale.progress(way = seated ? 1 : Math.min(1, way + s * rate / tale.duration()));
  walk.rate = rate + (y > innerHeight * 0.1 ? 1.5 : 0) + (y > innerHeight * 0.4 ? 4 : 0); if (begun && said < 1 && (seated || walk.time > LANDED)) say.progress(said = seated ? 1 : Math.min(1, said + s * walk.rate / say.duration()));       // whoever scrolls on sees the rope being pulled faster
  if (flight) { const to = clamp(y / trip.long) * TRIP, was = flown, k = 11, far = flown - to, push = (drift + k * far) * s, fade = Math.exp(-k * s); flown = to + (far + push) * fade; drift = (drift - k * push) * fade; if (Math.abs(to - flown) < 0.0006 && Math.abs(drift) < 0.002) { flown = to; drift = 0; } if (flown !== was) flight.time(flown); }       // the camera hangs on the scrollbar, on a soft spring: it sets off gently and comes to rest gently, whatever the wheel does
  const sun = Math.round(-70 + 62 * Math.sin(y / innerHeight * 1.3)); if (sun !== dock.sun) { dock.sun = sun; rim.style.setProperty('--sun', `${sun}deg`); }       // the light on the glass wanders with the page
  for (const [key, o] of stories) { if (!o || y < o.at.start) continue; o.p = Math.max(o.p + s * rate / o.tl.duration(), (y - o.at.start) / Math.max(1, Math.min(o.at.end, foot) - o.at.start)); o.tl.progress(Math.min(1, o.p)); if (o.p >= 1) { o.at.kill(); stories.set(key, null); } }
});
// The page is steered: one scroll (a turn of the wheel, a swipe, a key) is one finished move, however short it was. Desert, numbers and services are stops on every screen; on wide screens every section further down is one too.
// Two sections are richer. Selected work: one scroll is one project, first the cards, then the three films, each a screen of its own. From idea to launch: one scroll walks the astronaut to the next step. In both, another scroll on the way sends the same movement further; it never stops in between and nothing queues up.
// What to tune: GESTURE and EASE in js/steer.js, and MOVE here. FILM: seconds from one film to the next; STEP: seconds in which the page goes on to the next step (the astronaut takes his own time, js/gait.js); FAR: how much longer a longer way takes (0.5: four steps take twice as long as one)
const MOVE = { FILM: 1.05, STEP: 1.0, FAR: 0.5 };
const pages = matchMedia('(min-width: 821px) and (min-height: 560px)'), tops = (el) => el.getBoundingClientRect().top + scrollY, films = $$('#films .window');
const stops = () => {       // each stop: where it lies; work: part of the selected work or its neighbour, where one may be sent on from; soft: [going down, going up]: only catches the page when a scroll would pass it
  const top = $('#home').offsetTop, s = [{ y: 0 }, { y: top + $('#numbers-at').offsetTop }, { y: top + $('#services-at').offsetTop }], wide = pages.matches;
  if (wide) s.push({ y: Math.round(tops($('#people'))) }, { y: Math.round(tops($('#showcase'))), cards: true, work: true });
  films.forEach((el, i) => s.push({ y: Math.round(tops(el)), film: true, work: true, soft: [!wide && !i, false] })); s.push({ y: Math.round(pos(0)), work: true }, { y: Math.round(pos(5)), soft: [false, !wide] });
  if (wide) s.push({ y: Math.round(tops($('#words'))) }, { y: Math.round(tops($('#faq'))) }, { y: Math.max(0, document.documentElement.scrollHeight - innerHeight) });
  return s;
};
const hop = new Glide((y) => scrollTo({ top: y, behavior: 'instant' })), st = new Glide((y) => scrollTo({ top: y, behavior: 'instant' })), nudge = new Gesture(); let echo = false, touch = null, settling = 0, flung = -1e9, before_ = scrollY;       // hop: from stop to stop; st: along the six steps; echo: this gesture has done its work, what is left of it is not a new one
const plain = (t) => t * 0.6 + (0.5 - Math.cos(Math.PI * t) / 2) * 0.4;
// the films hang on the page: u is how far a window is from filling the screen (1: a screen below, -1: a screen above). Page, film and title are set in the same moment, so no picture ever shows them apart. Under a finger the browser itself scrolls and the script follows one picture later, so there the depth is small. Where title and text stand under each other they move as one
const DEPTH = matchMedia('(pointer: coarse)').matches ? { film: -0.18, h2: 0.06, p: 0.06 } : { film: -0.75, h2: 0.20, p: 0.34 }, panes = films.map((w) => ({ w, top: 0, high: 1, at: null, parts: [[$('video', w), DEPTH.film], [$('h2', w), DEPTH.h2], [$('p', w), DEPTH.p]] }));
const lay = () => panes.forEach((o) => { o.top = tops(o.w); o.high = o.w.offsetHeight; o.at = null; });
function hang() { const y = scrollY; for (const o of panes) { const u = clamp((o.top - y) / o.high, -1.2, 1.2); if (u === o.at) continue; o.at = u; const one = innerWidth <= 820; for (const [e, k_] of o.parts) { const k = one && e.localName === 'p' ? DEPTH.h2 : k_; e.style.transform = u ? `translate3d(0,${(u * k * o.high).toFixed(2)}px,0)` : 'none'; } } }
if (!calm) { lay(); ScrollTrigger.addEventListener('refresh', lay); new ResizeObserver(lay).observe(document.body); }
// the time of the picture itself, not of the moment the script happens to run: on a fast screen whole milliseconds are far too coarse, and even movement comes out uneven
let drawn = 0; gsap.ticker.add(() => { const now = document.timeline.currentTime ?? performance.now(), dt = Math.min(now - drawn, 100) / 1000; drawn = now; if (calm) return; hop.tick(dt); st.tick(dt); hang(); });
function go(to, s = stops()) {       // to: the number of a stop
  const goal = s[to], from = hop.on ? hop.y : scrollY, far = Math.abs(goal.y - from) / innerHeight, film = goal.film || (goal.work && s.some((v) => v.film && Math.abs(v.y - from) < innerHeight * 0.9)); clearTimeout(settling); st.stop(); if (hop.on && !(goal.work && hop.work)) hop.stop();
  hop.to(goal.y, from, film ? clamp(MOVE.FILM * Math.max(far, 0.3) ** MOVE.FAR, 0.6, 1.9) : clamp(far * 1.05, 0.5, 1.95), film ? EASE.FILM : plain); hop.stop_ = to; hop.work = goal.work; if (goal.cards) work.enter(goal.y > from ? 1 : -1);
}
// the walk: where step i lies on the page, and on to it
const pos = (i) => process.offsetTop + (process.offsetHeight - innerHeight) * (i + 0.25) / 5.6, inside = (y, i = 4) => y > pos(0) - i && y < pos(5) + i;
function stepTo(i) { const from = st.on ? st.y : scrollY, far = Math.abs(pos(i) - from) / (pos(1) - pos(0)); hop.stop(); clearTimeout(settling); st.step = i; st.to(pos(i), from, clamp(MOVE.STEP * Math.max(far, 0.2) ** MOVE.FAR, 0.4, 2.6), EASE.WALK); }
// what one scroll in this direction does from here: a function, WAIT (the move under way is seen to its end first), or null: the page scrolls by itself. d: how far this turn would carry the page
const WAIT = () => {};
function plan(dir, d = Infinity) {
  const y = scrollY, near = 4, s = stops();
  if (st.on) { const to = clamp(st.step + dir, 0, 5); if (to !== st.step) return () => stepTo(to); if (Math.abs(st.goal - st.y) > (pos(1) - pos(0)) * 0.3) return WAIT; }
  else if (hop.on) { const to = hop.stop_ + dir; return hop.work && s[to]?.work ? () => go(to, s) : WAIT; }
  else if (inside(y, near)) { const l = [0, 1, 2, 3, 4, 5], to = dir > 0 ? l.find((k) => pos(k) > y + near) : l.findLast((k) => pos(k) < y - near); if (to !== undefined) return () => stepTo(to); }
  const here = s.find((v) => Math.abs(v.y - y) <= near); if (here?.cards && work.can(dir)) return () => work.go(dir);
  const i = dir > 0 ? s.findIndex((v) => v.y > y + near) : s.findLastIndex((v) => v.y < y - near), v = s[i]; if (!v) return null;
  if (v.soft?.[dir > 0 ? 0 : 1] && Math.abs(v.y - y) > d + near) return null; if (!pages.matches && dir < 0 && i === 2 && y > v.y + innerHeight * 1.1) return null;
  return () => go(i, s);
}
const busy = () => calm || !begun || root.classList.contains('loading') || !!$('dialog[open]') || nav.classList.contains('open');
if (!calm) {
  const wheel = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY || $('dialog[open]')) return; if (root.classList.contains('loading') || (!begun && scrollY < innerHeight)) { e.preventDefault(); return; }
    const d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1), dir = Math.sign(e.deltaY), hit = nudge.feed(dir * d, performance.now(), notched(e)), act = plan(dir, d); if (hit) echo = false;
    if (!act) { if (echo) e.preventDefault(); return; } e.preventDefault(); if (hit) { act(); echo = true; }
  };
  addEventListener('touchstart', (e) => { touch = e.touches.length === 1 && !busy() ? { x: e.touches[0].clientX, y: e.touches[0].clientY, way: 0, act: null, free: false } : null; flung = -1e9; }, { passive: true });
  const swipe = (e) => {
    if (!touch || touch.free || e.touches.length > 1) return; const dy = touch.y - e.touches[0].clientY, dx = touch.x - e.touches[0].clientX;
    if (!touch.way) { if (!st.on && !hop.on && Math.abs(dx) > Math.abs(dy) + 4) { touch.free = true; return; } if (!dy) return; touch.way = Math.sign(dy); touch.act = plan(touch.way, 0); if (!touch.act) { touch.free = true; return; } }
    if (e.cancelable) e.preventDefault(); if (touch.act && Math.abs(dy) > 18) { (Math.sign(dy) === touch.way ? touch.act : plan(-touch.way, 0) ?? WAIT)(); touch.act = null; }
  };
  const near = new Set(); let listening = false; const io = new IntersectionObserver((all) => { for (const o of all) o.isIntersecting ? near.add(o.target) : near.delete(o.target); const want = near.size > 0; if (want === listening) return; listening = want; for (const [n, f] of [['wheel', wheel], ['touchmove', swipe]]) want ? addEventListener(n, f, { passive: false }) : removeEventListener(n, f); }, { rootMargin: '15% 0px' }); for (const el of [$('#home'), $('#people'), $('#showcase'), ...films, process, $('#words'), $('#faq'), $('#contact')]) io.observe(el);       // further down the page nobody listens in, so it scrolls as lightly as before
  addEventListener('touchend', () => { if (touch?.free) { flung = performance.now(); settle(); } touch = null; }, { passive: true }); addEventListener('touchcancel', () => { touch = null; settle(); }, { passive: true }); addEventListener('click', () => { flung = -1e9; }, { capture: true });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || busy() || e.target.closest?.('input, textarea, select, [contenteditable]')) return; const on = e.target.closest?.('button, a, summary'), dir = e.key === 'ArrowDown' || e.key === 'PageDown' ? 1 : e.key === 'ArrowUp' || e.key === 'PageUp' ? -1 : e.key === ' ' && !on ? (e.shiftKey ? -1 : 1) : 0; if (!dir) return;
    const act = plan(dir, 60); if (act) { e.preventDefault(); if (!e.repeat) act(); }
  });
  STEPS.forEach((li, i) => $('button', li).addEventListener('click', () => stepTo(i)));
  // whoever drags the bar, or comes in with a swing, is taken to the nearest stop once the page has come to rest: nobody is left between two films, or half way to a step
  const settle = () => { clearTimeout(settling); if (hop.on || st.on) return; settling = setTimeout(() => {
    if (touch || hop.on || st.on || busy()) return; const s = stops(), y = scrollY, a = s.findIndex((v) => v.work), b = s.findLastIndex((v) => v.film), wide = pages.matches;
    if (y >= pos(0) - 4 && y <= pos(5.3)) { const to = clamp(Math.round((y - pos(0)) / (pos(1) - pos(0))), 0, 5); if (Math.abs(pos(to) - y) > 4) stepTo(to); return; }
    const i = s.reduce((m, v, k) => (Math.abs(v.y - y) < Math.abs(s[m].y - y) ? k : m), 0), far = Math.abs(s[i].y - y); if (far <= 4) return;
    const firm = y < s[2].y || (wide && y < s[a].y) || (y >= s[a].y && y <= s[b + 1].y); if (!firm && (!wide || far > innerHeight * 0.12 || performance.now() - nudge.last < 600)) return; go(i, s);
  }, 190); };
  // a swing of the finger that runs on into the films or the walk ends at their first picture, it does not rush through them
  const gate = () => { const was = before_, y = before_ = scrollY; if (touch || hop.on || st.on || performance.now() - flung > 4000) return; const s = stops(), f = s.filter((v) => v.film), zones = [[f[0].y, f.at(-1).y, () => go(s.indexOf(f[0]), s), () => go(s.indexOf(f.at(-1)), s)], [pos(0), pos(5), () => stepTo(0), () => stepTo(5)]]; for (const [a, b, top, end] of zones) { if (was < a - 4 && y > a + 4) return top(); if (was > b + 4 && y < b - 4) return end(); } };
  addEventListener('scroll', () => { gate(); settle(); }, { passive: true }); addEventListener('resize', () => { if (st.on) stepTo(st.step); settle(); });
}
// the opening: the name glides into the glass and the glass opens. When the line has been pulled down, the words and buttons around it follow
dock.k = 0; const rim = $('.rim') || bar;
function dress() { const docked = dock.k > 0.995, on = dock.k > 0.5; if (dock.on !== docked) { dock.on = docked; bar.classList.toggle('docked', docked); if (docked) { mark?.remove(); root.classList.remove('glide'); } } if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; } }
const tale = calm ? null : gsap.timeline({ paused: true, onUpdate() { mark?.style.setProperty('--k', dock.k.toFixed(4)); dress(); } })
  .to(dock, { k: 1, duration: 0.9, ease: 'power3.inOut' }, 0.05).fromTo(bar, { '--glass': 0 }, { '--glass': 1, duration: 0.3, ease: 'none' }, 0.72)
  .fromTo(bar, { '--open': 0 }, { '--open': 1, duration: 0.8, ease: 'power3.inOut' }, 0.92).fromTo('#nav a', { opacity: 0, x: (i) => (1.5 - i) * 22 }, { opacity: 1, x: 0, duration: 0.36, stagger: { each: 0.04, from: 'center' } }, 1.34).fromTo('#bar .pill, .burger', { opacity: 0 }, { opacity: 1, duration: 0.3 }, 1.4);
const say = calm ? null : gsap.timeline({ paused: true }).fromTo('#say .lead > *', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09 }, 0.1).fromTo('#say .tie path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut' }, 0.35).fromTo('#say .made', { autoAlpha: 0, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.6 }, 0.7).fromTo('#edge .from, #say .down', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, stagger: 0.08 }, 0.8);
if (calm) { dock.k = 1; dress(); }
// this one number, 0 to 5, is where the walk from Brief to Read stands: the movement under way (st), or the scrollbar. The planet asks for every picture where he should go: to the step under way at once, not along with the page (js/stride.js walks him there)
const lane = { top: 0, long: 1 }, survey = () => { lane.top = process.offsetTop; lane.long = Math.max(1, process.offsetHeight - innerHeight); }, where = () => clamp(((st.on ? st.y : scrollY) - lane.top) / lane.long * 5.6 - 0.25, 0, 5);
function read() {
  asked = false; survey();
  bar.classList.toggle('dark', dim.some((d) => { const r = d.getBoundingClientRect(); return r.top <= 24 && r.bottom > 42; })); if (calm) return;
  turn = where(); show(Math.round(turn));
}
function show(i) { if (i === step) return; step = i; STEPS.forEach((li, k) => { li.classList.toggle('now', k === i); li.classList.toggle('past', k < i); $('button', li).toggleAttribute('aria-current', k === i); }); bars.forEach((b, k) => b.classList.toggle('past', k <= i)); if (calm) planet?.turn(turn = i); }
const slow = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// the pictures further down are fetched while the services are on the screen, so nobody scrolls faster than they load
new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); $$('#contact img').forEach((i) => { i.fetchPriority = 'auto'; i.loading = 'eager'; }); }, { rootMargin: '120% 0px' }).observe(people);


const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { measure(); ask(); });
if (calm) STEPS.forEach((li, i) => $('button', li).addEventListener('click', () => show(i))); show(0);
// ---------------------------------------------------------------- the planet: built shortly before it is seen, drawn only while it is
const globe = $('#globe'); let seen = false;
if (!navigator.connection?.saveData) scene.then((ok) => { if (ok) setTimeout(() => import('./suit.js').then(({ SMALL }) => SMALL.forEach((f) => fetch('./textures/' + f, { priority: 'low' }).catch(() => {}))).catch(() => {}), 800); });       // the astronaut of the planet is the same body as the opening: his two lighter sheets come quietly after the opening, so that "Process" in the menu does not lead to an empty sky
let moved_ = 0, soon = false; addEventListener('scroll', () => { moved_ = performance.now(); }, { passive: true });
const atRest = () => new Promise((go_) => { const look = () => soon || performance.now() - moved_ > 260 ? go_() : setTimeout(look, 50); look(); });       // the heavy pieces of work wait until the page stands still, unless the planet is about to be seen
let build = () => { build = () => {}; import('./globe.js').then((m) => m.planet(globe, { calm, still: atRest, where: calm ? null : () => (st.on ? st.step : where()), bar: () => $('.steps ol').getBoundingClientRect().top - globe.getBoundingClientRect().top })).then((p) => { planet = p; if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { window.planetDebug = p; if (/[?&]walk\b/.test(location.search)) import('./walkdev.js').then((m) => m.watch(p, globe)); } p.turn(turn, true); p.run(seen); }).catch((e) => { console.info('No planet here:', e.message); globe.hidden = true; }); };
let rest = 0; const calmly = () => { clearTimeout(rest); rest = setTimeout(() => { removeEventListener('scroll', calmly); build(); }, 260); };
const before = (margin, act) => new IntersectionObserver((all, me) => { if (all.at(-1).isIntersecting) { me.disconnect(); act(); } }, { rootMargin: margin }).observe(process);
before('700% 0px', () => { addEventListener('scroll', calmly, { passive: true }); calmly(); }); before('150% 0px', () => { soon = true; removeEventListener('scroll', calmly); clearTimeout(rest); build(); });       // in the first pause of the scrolling, at the latest just before it is needed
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

// on phones the brands drift past: each row is followed by itself, so there is no end to be seen. Out of sight it rests; a tap stops it and starts it again. On wide screens, and without motion, they stand still
const band = $('.band'); if (!calm) { $$('ul', band).forEach((ul) => ul.append(...[...ul.children].map((li) => { const c = li.cloneNode(true); c.className = 'twin'; c.setAttribute('aria-hidden', 'true'); $('img', c).alt = ''; return c; }))); band.classList.add('run'); let held = false, near_ = false; const rest_ = () => band.classList.toggle('off', held || !near_); rest_(); new IntersectionObserver((all) => { near_ = all.at(-1).isIntersecting; rest_(); }).observe(band); band.addEventListener('click', () => { held = !held; rest_(); }); }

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
// a button fills from where the pointer came in
$$('.pill').forEach((b) => b.addEventListener('pointerenter', (e) => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.style.setProperty('--px', `${x}px`); b.style.setProperty('--py', `${y}px`); b.style.setProperty('--far', Math.ceil(2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))) + 4); }));
// ---------------------------------------------------------------- scroll stories. Everything is in place without them; they only say how it arrives
if (!calm) document.fonts.ready.then(() => {
  // headings come up line by line; a new width splits them anew
  $$('.wrap > h2, .head h2, .aside h2, #people h2, #words h2, #showcase h2').forEach((h) => SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, onSplit: (s) => tell(h, (t) => t.from(s.lines, { yPercent: 118, stagger: 0.07, duration: 0.6, ease: 'power3.out' }), { from: 100, to: 72 }) }));
  // films: the depths of css/site.css for browsers that cannot tie a movement to the scrollbar themselves
  tell('.asked', (t) => t.from('.asked details', { y: 34, autoAlpha: 0, duration: 0.45, stagger: 0.05 }), { from: 98, to: 58 });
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
