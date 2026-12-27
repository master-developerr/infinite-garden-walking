// Everything on the page but the walking scene (js/main.js): loading, the name that becomes the header, bands of hue, scroll stories, planet, pop-ups. Motion runs on GSAP.
import { walk } from './walk.js';
const { gsap, ScrollTrigger, SplitText } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.defaults({ ease: 'power3.out', duration: 1 });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement, bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), process = $('#process');

// ---------------------------------------------------------------- loading: the dot of the i hops, floods the screen and draws back into its place. He sets off at the pace of half gravity and slows into his floating walk
const scene = import('./main.js').then(() => true, (e) => { console.info('No scene here:', e.message); return false; }), still = () => { const i = $('#first'); if (!i.src) i.src = i.dataset.src; };       // a finished picture stands in where the scene cannot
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
// the name shrinks from the opening into the header
const mark = $('#mark'), logo = $('.logo .wm'), dock = {};
function measure() { const w = mark.offsetWidth, l = logo.getBoundingClientRect(), b = bar.getBoundingClientRect(); mark.style.setProperty('--s', (l.width / w).toFixed(5)); mark.style.setProperty('--x', `${l.left - mark.offsetLeft}px`); mark.style.setProperty('--y', `${parseFloat(getComputedStyle(bar).top) + l.top - b.top - mark.offsetTop}px`); }
// one scroll, however small, tells the opening: the name leaves for the header and the words pop up in its place. Back at the top it all runs back
let told = false; const words = calm ? null : SplitText.create('#say p:first-child', { type: 'words' }).words; dock.k = 0;
function dress() { const docked = calm || dock.k === 1, on = calm ? scrollY > innerHeight * 0.3 : dock.k > 0.9; if (dock.on !== docked) { dock.on = docked; bar.classList.toggle('docked', docked); mark.classList.toggle('docked', docked && !calm); } if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; if (!on) menu(false); } }
const tale = calm ? null : gsap.timeline({ paused: true, onUpdate() { mark.style.setProperty('--k', dock.k.toFixed(4)); dress(); } })
  .to(dock, { k: 1, duration: 0.75, ease: 'power3.inOut' }, 0).set('#say', { visibility: 'visible' }, 0.38)
  .fromTo(words, { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'none', stagger: 0.07 }, 0.4).fromTo(words, { scale: 0.72, yPercent: 34, transformOrigin: '50% 100%' }, { scale: 1, yPercent: 0, duration: 0.62, ease: 'back.out(1.8)', stagger: 0.07 }, 0.4)
  .fromTo('#say p + p', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 1);
function read() {
  asked = false; if (calm) dress(); else if (scrollY > (told ? 2 : 10) !== told) { told = !told; if (told) { tale.timeScale(1).play(); if (scrollY > innerHeight * 1.5) tale.progress(1); } else tale.timeScale(1.7).reverse(); }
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

// ---------------------------------------------------------------- scroll stories. Everything is in place without them; they only say how it arrives
if (!calm) document.fonts.ready.then(() => {
  const once = (trigger, start = 'top 86%') => ({ trigger, start, once: true });
  $$('.wrap > h2').forEach((h) => SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 118, stagger: 0.09, ease: 'power4.out', scrollTrigger: once(h, 'top 92%') }) }));
  // services: the hue goes ahead, the picture follows
  $$('.hue').forEach((r) => gsap.timeline({ scrollTrigger: once(r, 'top 90%') }).from($('i', r), { scale: 0, duration: 0.6 }).from($('h3', r), { x: -28, autoAlpha: 0 }, 0).from($('p', r), { autoAlpha: 0, y: 14 }, 0.12).from($('.pic', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.8, ease: 'power3.inOut' }, 0).from($('img', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }, 0.22));
  // people: they drift in front of the title, each at a different depth. Then coral takes the ground while the title turns to ink, they dissolve into it, and the text appears below the title
  const crew = $$('.crew li'), sway = crew.map((li, i) => gsap.fromTo(li, { xPercent: [-5, 3, -8][i] }, { xPercent: [5, -3, 8][i], duration: [9, 11, 8][i], ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }));
  ScrollTrigger.create({ trigger: people, start: 'top bottom', end: 'bottom top', onToggle: (self) => sway.forEach((t) => t.paused(!self.isActive)) });
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top bottom', end: 'top top', scrub: true } }).fromTo(crew, { y: (i) => innerHeight * [0.26, 0.1, 0.34][i] }, { y: 0 }, 0).fromTo('.who', { y: () => innerHeight * -0.16 }, { y: 0 }, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top top', end: 'bottom bottom', scrub: 0.35 } })
    .fromTo('.who.ink', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.12).fromTo('.takeover', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.14).fromTo('.who', { scale: 1 }, { scale: 1.05, duration: 0.5 }, 0.12)
    .fromTo('.crew img', { opacity: 1 }, { opacity: 0, duration: 0.28 }, 0.3).fromTo('.after', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.2 }, 0.45).to({}, { duration: 0.35 }, 0.65);
  // numbers: the three fields rise together
  gsap.from('#numbers dl div', { clipPath: 'inset(100% 0% 0% 0%)', stagger: 0.07, duration: 0.8, ease: 'power3.inOut', scrollTrigger: once('#numbers dl', 'top 88%') });
  // work: the three pictures open together and early, so they are there when the section is
  $$('.frames img:first-child, .pic img').forEach((i) => { i.loading = 'eager'; });
  gsap.timeline({ scrollTrigger: once('#work', 'top 72%') }).from('.frames', { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: 'power3.out' }).from('.shot .hues', { scaleX: 0, transformOrigin: '0% 50%', duration: 0.6 }, 0.1);
  // films: the depths of css/site.css for browsers that cannot tie a movement to the scrollbar themselves
  if (!CSS.supports('animation-timeline: view()')) $$('.window').forEach((w) => { const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }), move = (s, k) => tl.fromTo($(s, w), { y: () => innerHeight * k }, { y: () => -innerHeight * k }, 0); move('.pane', 0.25); move('h2', 0.16); move('p', innerWidth > 820 ? 0.28 : 0.16); tl.fromTo($('video', w), { scale: 1.2 }, { scale: 1 }, 0); });
  // words: read along, word by word
  $$('#words p:first-child').forEach((p) => SplitText.create(p, { type: 'words', onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.2 }, { opacity: 1, ease: 'none', stagger: 0.1, duration: 0.3, scrollTrigger: { trigger: p, start: 'top 86%', end: 'bottom 60%', scrub: true } }) }));
  $$('#words p + p, #words figcaption').forEach((p) => gsap.from(p, { autoAlpha: 0, y: 14, scrollTrigger: once(p, 'top 92%') }));
  // brands: coral leaves the fields one after the other
  gsap.fromTo('#brands li', { '--w': 1 }, { '--w': 0, duration: 0.8, ease: 'power3.inOut', stagger: 0.05, scrollTrigger: once('#brands ul', 'top 82%') });
  // the end: the three colours rise, as they did at the beginning
  gsap.timeline({ scrollTrigger: once('#contact', 'top 97%') }).from('#contact > *', { clipPath: 'inset(100% 0% 0% 0%)', stagger: 0.09, duration: 0.8, ease: 'power3.inOut' });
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
  const w = Math.round(bar.offsetWidth), h = Math.round(bar.offsetHeight), c = document.createElement('canvas'); if (!w) return; c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h), R = h / 2, RIM = R * 0.92;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const px = i + 0.5, py = j + 0.5, cx = clamp(px, R, w - R), dx = px - cx, dy = py - R, d = Math.hypot(dx, dy) || 1, t = clamp((d - (R - RIM)) / RIM), bend = 1 - Math.sqrt(Math.max(0, 1 - t ** 3.2)); I.data[k] = 127.5 - dx / d * bend * 127; I.data[k + 1] = 127.5 - dy / d * bend * 127; I.data[k + 2] = 0; I.data[k + 3] = 255; }       // a bevel of glass: flat in the middle, steeper and steeper towards the edge
  x.putImageData(I, 0, 0); const S = h * 1.15, one = (n, s, m) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" values="${m}" result="${n}"/>`;
  $('#lens').innerHTML = `<filter id="lens-bar" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>${one('r', S * 1.04, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('g', S, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('b', S * 0.96, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/></filter>`; bar.classList.add('lens');
  if (root.classList.contains('loading') && !warmed) { warmed = true; bar.classList.add('warm'); setTimeout(cool, 1200); }       // the first picture of the glass is a slow one: it is drawn unseen while the page loads
}
if (chromium && matchMedia('(pointer: fine)').matches) { let w = 0; new ResizeObserver(() => { if (bar.offsetWidth !== w) { w = bar.offsetWidth; lens(); } }).observe(bar); }
measure(); read();
