// Everything on the page but the walking scene (js/main.js): loading, the name that becomes the header, bands of hue, scroll stories, planet, pop-ups. Motion runs on GSAP.
import { walk } from './walk.js';
import { numbers, print } from './dots.js';
const { gsap, ScrollTrigger, SplitText } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.defaults({ ease: 'power3.out', duration: 1 });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement, bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), process = $('#process');

// ---------------------------------------------------------------- loading: the dot of the i hops, floods the screen and draws back into its place. He sets off at the pace of half gravity and slows into his floating walk
const scene = calm ? Promise.resolve(false) : import('./main.js').then(() => true, (e) => { console.info('No scene here:', e.message); return false; }), still = () => { const i = $('#first'); if (!i.src) i.src = innerWidth / innerHeight < 0.8 ? i.dataset.tall : i.dataset.src; };       // a finished picture stands in where the scene cannot
if (root.classList.contains('loading')) open(); else { $('#load').remove(); $('#wait').remove(); scene.then((ok) => ok || still()); }
async function open() {
  const line = $('#wait i'), ball = $('#ball'), flood = $('#load i'), cover = $('#load'), pause = (ms) => new Promise((r) => setTimeout(r, ms)); let p = 0, full; const filled = new Promise((r) => { full = r; }); walk.rate = 4.6;
  const tick = (_, ms) => { p += (walk.loaded - p) * (1 - Math.exp(-ms / 170)); if (p > 0.992) p = 1; line.style.transform = `translateX(${(p * 100 - 100).toFixed(1)}%)`; if (p === 1) full(); }; gsap.ticker.add(tick);
  const ok = await Promise.race([scene, new Promise((r) => setTimeout(r, 9000))]); if (!ok) still(); walk.loaded = 1; await filled; gsap.ticker.remove(tick);       // a very slow line: the page opens after 9 seconds with the still picture, the walk joins in when it is there
  await Promise.race([new Promise((r) => ball.addEventListener('animationiteration', r, { once: true })), pause(1800)]);       // the dot lands first
  // the dot grows until it covers the screen, and back again into the place it has in the opening. Both are plain scalings, which the browser draws without the help of the busy page
  const place = () => { const b = ball.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, far = 2.06 * Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]].map(([a, c]) => Math.hypot(a - x, c - y))), size = far / 3; flood.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;visibility:visible`; return [`scale(${(b.width / size).toFixed(5)})`, 'scale(3)']; };
  const slow = () => gsap.to(walk, { rate: 1, duration: 6.5, delay: 0.5, ease: 'power2.inOut' }), move = (from, to, duration, easing) => flood.animate([{ transform: from }, { transform: to }], { duration, easing, fill: 'both' }).finished;
  ball.style.animation = 'none'; cover.classList.add('on'); let [dot, all] = place(); ball.style.opacity = 0; await move(dot, all, 620, 'cubic-bezier(.65, 0, .35, 1)');
  root.classList.remove('loading'); history.scrollRestoration = 'auto'; cool(); ball.style.cssText += ';display:block;opacity:0'; [dot, all] = place(); flood.getAnimations().forEach((a) => a.cancel()); flood.style.transform = all; measure(); read(); ScrollTrigger.refresh(); ok ? slow() : scene.then(slow); await pause(120);
  await move(all, dot, 900, 'cubic-bezier(.7, 0, .2, 1)'); cover.remove(); $('#wait').remove(); ball.remove();
}

// ---------------------------------------------------------------- scrolling: one reading of the page for each picture drawn
const STEPS = $$('.steps li'), bars = $$('.bars i'); const dim = $$('.window'); let step = -1, turn = 0, asked = false, planet = null;
const share = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };       // 0 when a pinned section arrives, 1 when it lets go
// the name shrinks straight up into a small glass pill, and the pill opens into the header
const mark = $('#mark'), logo = $('.logo .wm'), dock = {};
function measure() { const w = mark.offsetWidth, l = logo.getBoundingClientRect(), b = bar.getBoundingClientRect(), home = logo.parentElement; bar.style.setProperty('--shift', `${bar.offsetWidth / 2 - home.offsetLeft - l.width / 2}px`); mark.style.setProperty('--s', (l.width / w).toFixed(5)); mark.style.setProperty('--x', `${b.left + b.width / 2 - l.width / 2 - mark.offsetLeft}px`); mark.style.setProperty('--y', `${parseFloat(getComputedStyle(bar).top) + l.top - b.top - mark.offsetTop}px`); }
// every arrival on the page is told by the scrollbar. A story starts when its section comes in, plays on by itself at an easy pace, runs faster the faster the page is scrolled,
// and is never behind: by the time its section has reached the reading height it is finished, whatever the speed. Nobody scrolls past something that is still on its way
const stories = new Map(); let flight = null, flown = 0, pace = 0, spot = scrollY, told = false, way = 0, foot = Infinity; ScrollTrigger.addEventListener('refresh', () => { foot = ScrollTrigger.maxScroll(window); });       // foot: as far as the page scrolls
function tell(key, make, { trigger = key, from = 98, to = 66 } = {}) {
  if (stories.get(key) === null) return; stories.get(key)?.at.kill(); const tl = make(gsap.timeline({ paused: true })); stories.set(key, { tl, p: 0, at: ScrollTrigger.create({ trigger, start: `top ${from}%`, end: `top ${to}%` }) });       // null: told already
}
gsap.ticker.add((_, ms) => {
  const y = scrollY, s = Math.min(ms, 60) / 1000; if (calm) return; const v = Math.abs(y - spot) / innerHeight / Math.max(ms / 1000, 0.008); pace += (v - pace) * (1 - Math.exp(-s / (v > pace ? 0.07 : 0.25))); spot = y; const rate = 1 + Math.min(pace, 8) * 0.8;       // pace: screens a second
  const goal = told ? Math.min(1, Math.max(way + s * rate / tale.duration(), y / (innerHeight * 0.42))) : Math.max(0, way - s * rate * 1.6 / tale.duration()); if (goal !== way) tale.progress(way = goal);
  if (flight) { const to = clamp((y / innerHeight - 0.55) / 1.05), was = flown; flown += (to - flown) * (1 - Math.exp(-s * 9)); if (Math.abs(to - flown) < 0.0004) flown = to; if (flown !== was) flight.progress(flown); }       // the flight to the numbers hangs on the scrollbar, on a soft spring
  const sun = Math.round(-70 + 62 * Math.sin(y / innerHeight * 1.3)); if (sun !== dock.sun) { dock.sun = sun; rim.style.setProperty('--sun', `${sun}deg`); }       // the light on the glass wanders with the page
  for (const [key, o] of stories) { if (!o || y < o.at.start) continue; o.p = Math.max(o.p + s * rate / o.tl.duration(), (y - o.at.start) / Math.max(1, Math.min(o.at.end, foot) - o.at.start)); o.tl.progress(Math.min(1, o.p)); if (o.p >= 1) { o.at.kill(); stories.set(key, null); } }
});
// the opening: the name shrinks into the glass, the glass opens, the letters of the line rise into the empty place and fill with colour. Back at the top it all runs back
const line = calm ? null : SplitText.create('#say .big', { type: 'words,chars', mask: 'words', wordsClass: 'wd' }); dock.k = 0; const rim = $('.rim') || bar;
function dress() { const docked = calm || dock.k > 0.995, on = calm ? scrollY > innerHeight * 0.3 : dock.k > 0.4; if (dock.on !== docked) { dock.on = docked; bar.classList.toggle('docked', docked); mark.classList.toggle('docked', docked && !calm); } if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; if (!on) menu(false); } }
const tale = calm ? null : gsap.timeline({ paused: true, onUpdate() { mark.style.setProperty('--k', dock.k.toFixed(4)); walk.open = clamp((this.progress() - 0.12) / 0.7); dress(); } })
  .to(dock, { k: 1, duration: 0.56, ease: 'power3.inOut' }, 0).fromTo(bar, { '--glass': 0 }, { '--glass': 1, duration: 0.18, ease: 'none' }, 0.46)
  .fromTo(bar, { '--open': 0 }, { '--open': 1, duration: 0.6, ease: 'power3.inOut' }, 0.54).fromTo('#nav a', { opacity: 0, x: (i) => (1.5 - i) * 22 }, { opacity: 1, x: 0, duration: 0.3, stagger: { each: 0.03, from: 'center' } }, 0.82).fromTo('#bar .pill, .burger', { opacity: 0 }, { opacity: 1, duration: 0.24 }, 0.86)
  .set('#say', { visibility: 'visible' }, 0.24).fromTo(line.chars, { yPercent: 112 }, { yPercent: 0, duration: 0.55, ease: 'power3.out', stagger: 0.016 }, 0.26)
  .fromTo(line.chars.filter((c) => c.closest('b')), { color: '#14213a' }, { color: '#e24a20', duration: 0.18, ease: 'none', stagger: 0.024 }, 0.66)
  .fromTo('#say p:not(.big)', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.36, stagger: 0.08 }, 0.8);
function read() {
  asked = false; if (calm) dress(); told = scrollY > (told ? 2 : 10);
  const at = people.getBoundingClientRect(); bar.classList.toggle('hued', !calm && at.top <= 42 && at.bottom > 42 && share(people) > 0.19); bar.classList.toggle('dark', dim.some((d) => { const r = d.getBoundingClientRect(); return r.top <= 24 && r.bottom > 42; })); if (calm) return;
  // the planet hangs on the scrollbar: it rests around the middle of each step and turns by a sixth in between
  const u = clamp(share(process) * 6 - 0.5, 0, 5), i = Math.floor(u), f = clamp((u - i - 0.2) / 0.6); turn = i + f * f * (3 - 2 * f); planet?.turn(turn); show(Math.round(u));
}
function show(i) { if (i === step) return; step = i; STEPS.forEach((li, k) => { li.classList.toggle('now', k === i); li.classList.toggle('past', k < i); $('button', li).toggleAttribute('aria-current', k === i); }); bars.forEach((b, k) => b.classList.toggle('past', k <= i)); if (calm) planet?.turn(turn = i); }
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
if (size === 'tall') clips.forEach((v) => { v.poster = `${v.dataset.src}-tall.webp`; });       // upright screens get upright films, cut around the subject
const shown = new Set(), load = (v) => { if (!v || v.src) return; v.preload = 'auto'; v.src = `${v.dataset.src}-${size}.mp4`; }, roll = () => clips.forEach((v) => { if (!shown.has(v)) { if (!v.paused) v.pause(); } else { load(v); if (v.paused) v.play().catch(() => {}); } });
if (!calm) {
  new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); clips.forEach((v, i) => v.addEventListener('canplay', () => { roll(); setTimeout(() => load(clips[i + 1]), 500); }, { once: true })); load(clips[0]); }, { rootMargin: '120% 0px' }).observe($('#films'));       // one after the other, starting a screen ahead
  const view = new IntersectionObserver((all) => { all.forEach(({ target, isIntersecting }) => shown[isIntersecting ? 'add' : 'delete']($('video', target))); roll(); }); $$('.window').forEach((w) => view.observe(w));
  // a browser may refuse to start a film (window in the background, battery saver): it is asked again as soon as something changes
  document.addEventListener('visibilitychange', () => { if (!document.hidden) roll(); }); for (const e of ['focus', 'pointerup', 'scrollend']) addEventListener(e, () => { if (shown.size) roll(); }, { passive: true });
}

// ---------------------------------------------------------------- the dot: numbers, print screen, brands, buttons
const tally = numbers($('.count'), { calm }), screen = print($('.print'));
// from the walk to the numbers: the writing goes, the camera flies through the flowers (js/main.js draws it), the title and the cards come up beside the astronaut, and the dots pour in
if (!calm) flight = gsap.timeline({ paused: true, defaults: { ease: 'none' } }).to(walk, { fly: 1, duration: 0.74, ease: 'sine.inOut' }, 0).to('#say', { opacity: 0, y: () => -innerHeight * 0.09, duration: 0.17, ease: 'power1.in' }, 0.02)
  .set('#numbers', { visibility: 'visible' }, 0.4).fromTo('#numbers .head > *, #numbers .note', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: 0.17, stagger: 0.035, ease: 'power2.out' }, 0.44).fromTo('#numbers dl > div', { opacity: 0, y: () => innerHeight * 0.34 }, { opacity: 1, y: 0, duration: 0.24, stagger: 0.035, ease: 'power3.out' }, 0.42)
  .to(tally, { p: 1, duration: 0.28, ease: 'power1.inOut' }, 0.72);
if (!calm) {
  // the brands roll on two rows, against each other, and pick up the pace of the page. Under the pointer a row slows down
  const rows = $$('.roll ul').map((ul, i) => { const own = [...ul.children]; for (let n = 0; n < 2; n++) own.forEach((li) => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', true); $('img', c).alt = ''; ul.append(c); }); const o = { ul, x: i * 0.5, way: i ? 1 : -1, ease: 1, slow: 1 }; ul.addEventListener('pointerenter', () => { o.slow = 0.12; }); ul.addEventListener('pointerleave', () => { o.slow = 1; }); return o; }); let rolling = false;
  new IntersectionObserver((all) => { rolling = all.at(-1).isIntersecting; }, { rootMargin: '20% 0px' }).observe($('.roll'));
  gsap.ticker.add((_, ms) => { if (!rolling) return; const s = Math.min(ms, 60) / 1000; for (const o of rows) { const w = (o.ul.scrollWidth + 10) / 3; o.ease += (o.slow - o.ease) * (1 - Math.exp(-s * 6)); o.x = (o.x + o.way * s * innerWidth * (0.035 + Math.min(pace, 5) * 0.16) * o.ease / w + 1) % 1; o.ul.style.transform = `translate3d(${(-(o.x + 0.5) * w).toFixed(2)}px, 0, 0)`; } });
}
// a button fills from where the pointer came in
$$('.pill, .send, .roll li').forEach((b) => b.addEventListener('pointerenter', (e) => { const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; b.style.setProperty('--px', `${x}px`); b.style.setProperty('--py', `${y}px`); b.style.setProperty('--far', Math.ceil(2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y))) + 4); }));
// moving across a project leafs through its pictures
$$('.shot').forEach((b) => { const big = $$('.frames img', b), small = $$('.film i', b), on = (k) => { big.forEach((e, i) => e.classList.toggle('on', i === k)); small.forEach((e, i) => e.classList.toggle('on', i === k)); }; on(0); b.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const r = b.getBoundingClientRect(); on(Math.floor(clamp((e.clientX - r.left) / r.width, 0, 0.999) * big.length)); }); b.addEventListener('pointerleave', () => on(0)); });

// ---------------------------------------------------------------- scroll stories. Everything is in place without them; they only say how it arrives
if (!calm) document.fonts.ready.then(() => {
  // headings come up line by line; a new width splits them anew
  $$('.wrap > h2, .head h2, .theirs h2').filter((h) => !h.closest('#numbers')).forEach((h) => SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, onSplit: (s) => tell(h, (t) => t.from(s.lines, { yPercent: 118, stagger: 0.07, duration: 0.6, ease: 'power3.out' }), { from: 100, to: 72 }) }));
  // services: the hue goes ahead, the picture follows
  $$('.hue').forEach((r) => tell(r, (t) => t.from($('i', r), { scale: 0, duration: 0.3 }).from($('h3', r), { x: -28, autoAlpha: 0, duration: 0.5 }, 0).from($('p', r), { autoAlpha: 0, y: 14, duration: 0.5 }, 0.06).from($('.pic', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.45, ease: 'power2.inOut' }, 0).from($('img', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.5, ease: 'power2.inOut' }, 0.12), { from: 100, to: 76 }));
  // people: they drift in front of the title, each at a different depth. Then the print dots grow into one another until the ground is coral, the title turns to ink, they step forward and dissolve, and the text appears below the title
  const flood = { p: 0 }, all = $$('.crew li'), crew = all.slice(0, 3), names = all.slice(3), sway = crew.map((li, i) => gsap.fromTo([li, names[i]], { xPercent: [-3, 2, -4][i] }, { xPercent: [3, -2, 4][i], duration: [9, 11, 8][i], ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }));
  ScrollTrigger.create({ trigger: people, start: 'top bottom', end: 'bottom top', onToggle: (self) => sway.forEach((t) => t.paused(!self.isActive)) });
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top bottom', end: 'top top', scrub: true } }).fromTo(all, { y: (i) => innerHeight * [0.26, 0.1, 0.34][i % 3] }, { y: 0 }, 0).fromTo('.who', { y: () => innerHeight * -0.12 }, { y: 0 }, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top top', end: 'bottom bottom', scrub: true } })
    .fromTo(flood, { p: 0 }, { p: 1, duration: 0.26, onUpdate: () => screen.set(flood.p) }, 0.08).fromTo('.who.ink', { opacity: 0 }, { opacity: 1, duration: 0.08 }, 0.15).fromTo('.who', { scale: 1 }, { scale: 1.03, duration: 0.5 }, 0.1)
    .fromTo(crew, { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.09, duration: 0.2, transformOrigin: '50% 60%', stagger: 0.03 }, 0.33).fromTo(names, { opacity: 1 }, { opacity: 0, duration: 0.1, stagger: 0.03 }, 0.33).fromTo('.after', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.14 }, 0.52).to({}, { duration: 0.34 }, 0.66);
  // work: the three pictures open together and early, so they are there when the section is
  $$('.frames img:first-child, .pic img').forEach((i) => { i.loading = 'eager'; });
  tell('.shots', (t) => t.from('.frames', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.5 }).from('.shot .hues', { scaleX: 0, transformOrigin: '0% 50%', duration: 0.5 }, 0.08), { from: 100, to: 70 });
  // films: the depths of css/site.css for browsers that cannot tie a movement to the scrollbar themselves
  if (!CSS.supports('animation-timeline: view()')) $$('.window').forEach((w) => { const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }), move = (s, k) => tl.fromTo($(s, w), { y: () => innerHeight * k }, { y: () => -innerHeight * k }, 0); move('.pane', -0.22); move('h2', 0.42); move('p', innerWidth > 820 ? 0.74 : 0.42); tl.fromTo($('video', w), { scale: 1.6 }, { scale: 1.16, duration: 0.5, ease: 'power1.out' }, 0).to($('video', w), { scale: 1.6, duration: 0.5, ease: 'power1.in' }, 0.5); });
  // words: read along, word by word. The photographs open and slip a little behind the page
  $$('.aloud').forEach((p) => SplitText.create(p, { type: 'words', onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.22 }, { opacity: 1, ease: 'none', stagger: 0.1, duration: 0.3, scrollTrigger: { trigger: p, start: 'top 88%', end: 'bottom 52%', scrub: true } }) }));
  $$('.more p, #words .by, .theirs .lead p').forEach((p) => tell(p, (t) => t.from(p, { autoAlpha: 0, y: 14, duration: 0.45 }), { from: 100, to: 86 })); tell('.card', (t) => t.from('.card', { y: 70, duration: 0.6 }).from('.card img', { clipPath: 'inset(0% 0% 100% 0% round 20px)', duration: 0.55, ease: 'power2.inOut' }, 0.1), { from: 100, to: 66 });
  tell('.band', (t) => t.from('.helmet', { xPercent: 34, yPercent: 12, scale: 1.12, transformOrigin: '100% 100%', duration: 0.7 }), { from: 88, to: 40 });
  // questions: the photograph moves inside its frame, the cards arrive one after the other
  gsap.fromTo('.aside img', { scale: 1.16, yPercent: -5 }, { scale: 1.02, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.aside', start: 'top bottom', end: 'top 10%', scrub: true } }); tell('.asked', (t) => t.from('.asked details', { y: 46, autoAlpha: 0, duration: 0.45, stagger: 0.05 }), { from: 98, to: 58 });
  // brands: the dots arrive one after the other
  tell('.roll', (t) => t.from('.roll li', { scale: 0.4, autoAlpha: 0, duration: 0.45, stagger: { each: 0.03, grid: [2, 18], from: 'start' } }), { from: 96, to: 60 });
  // the end: the three colours rise, as they did at the beginning
  tell('#contact', (t) => t.from('#contact > *', { clipPath: 'inset(100% 0% 0% 0%)', stagger: 0.07, duration: 0.5, ease: 'power2.inOut' }), { from: 100, to: 82 });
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
