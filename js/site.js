// Everything on the page but the walking scene (js/main.js): loading, the name that becomes the header, bands of hue, scroll stories, planet, pop-ups. Motion runs on GSAP.
import { walk } from './walk.js';
const { gsap, ScrollTrigger, SplitText } = window; gsap.registerPlugin(ScrollTrigger, SplitText); gsap.defaults({ ease: 'power3.out', duration: 1 });
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const root = document.documentElement, bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), process = $('#process');

// ---------------------------------------------------------------- loading: the name fills with ink, navy, coral and peach grow, 80 / 15 / 5, then lift like a curtain. He sets off at the pace of half gravity and slows into his floating walk
const scene = import('./main.js').then(() => true, (e) => { console.info('No scene here:', e.message); return false; }), still = () => { const i = $('#first'); if (!i.src) i.src = i.dataset.src; };       // a finished picture stands in where the scene cannot
if (root.classList.contains('loading')) open(); else { $('#load').remove(); $('#wait').remove(); scene.then((ok) => ok || still()); }
async function open() {
  const cols = $$('#load i'), share = [0.62, 1, 0.8], count = $('#wait b'), name = $('#mark'); let p = 0, full; const filled = new Promise((r) => { full = r; }); walk.rate = 4.6;
  const tick = (_, ms) => { p += (walk.loaded - p) * (1 - Math.exp(-ms / 170)); if (p > 0.992) p = 1; name.style.setProperty('--p', p.toFixed(4)); count.textContent = `${Math.round(p * 100)}%`; cols.forEach((c, i) => gsap.set(c, { scaleY: 0.02 + 0.3 * p * share[i] })); if (p === 1) full(); }; gsap.ticker.add(tick);
  const ok = await Promise.race([scene, new Promise((r) => setTimeout(r, 9000))]); if (!ok) still(); walk.loaded = 1; await filled; gsap.ticker.remove(tick);       // a very slow line: the page opens after 9 seconds with the still picture, the walk joins in when it is there
  const slow = () => gsap.to(walk, { rate: 1, duration: 6.5, delay: 0.5, ease: 'power2.inOut' });
  gsap.timeline().to('#wait', { autoAlpha: 0, duration: 0.3 }).to(cols, { scaleY: 1, duration: 0.62, ease: 'power3.in', stagger: 0.055 }, 0)
    .add(() => { cool(); root.classList.remove('loading'); history.scrollRestoration = 'auto'; gsap.set(cols, { transformOrigin: '50% 0%' }); measure(); read(); ScrollTrigger.refresh(); ok ? slow() : scene.then(slow); })
    .to(cols, { scaleY: 0, duration: 0.95, ease: 'power3.inOut', stagger: 0.07 }, '>0.05').add(() => { $('#load').remove(); $('#wait').remove(); });
}

// ---------------------------------------------------------------- scrolling: one reading of the page for each picture drawn
const STEPS = $$('.steps li'), bars = $$('.bars i'); const dim = [people, ...$$('.window'), $('#words')]; let step = -1, turn = 0, asked = false, planet = null;
const share = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };       // 0 when a pinned section arrives, 1 when it lets go
// the name shrinks from the opening into the header
const mark = $('#mark'), logo = $('.logo .wm'), dock = {};
function measure() { const w = mark.offsetWidth, l = logo.getBoundingClientRect(), b = bar.getBoundingClientRect(); mark.style.setProperty('--s', (l.width / w).toFixed(5)); mark.style.setProperty('--x', `${l.left - mark.offsetLeft}px`); mark.style.setProperty('--y', `${parseFloat(getComputedStyle(bar).top) + l.top - b.top - mark.offsetTop}px`); }
function read() {
  asked = false; const way = clamp(scrollY / (innerHeight * 0.62)), k = way * way * (3 - 2 * way), docked = calm || way === 1; if (!calm && dock.k !== k) { dock.k = k; mark.style.setProperty('--k', k.toFixed(4)); } if (dock.on !== docked) { dock.on = docked; bar.classList.toggle('docked', docked); mark.classList.toggle('docked', docked && !calm); }
  const on = scrollY > innerHeight * (calm ? 0.3 : 0.57); if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; if (!on) menu(false); }
  const at = people.getBoundingClientRect(); bar.classList.toggle('hued', !calm && at.top <= 42 && at.bottom > 42 && share(people) > 0.19); bar.classList.toggle('dark', dim.some((d) => { const r = d === people ? at : d.getBoundingClientRect(); return r.top <= 24 && r.bottom > 42 && (d !== people || calm || share(people) <= 0.19); })); if (calm) return;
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

// ---------------------------------------------------------------- numbers: one band for each year, brand and event, in the proportions of the colour rule
const mix = (a, b, t) => `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * t))})`, hueAt = (t) => t < 0.8 ? mix([21, 23, 58], [66, 72, 146], t / 0.8) : t < 0.95 ? 'rgb(238 116 102)' : 'rgb(248 198 154)';       // 80 parts navy, 15 coral, 5 peach
for (const c of $$('[data-bands]')) {
  const n = +c.dataset.bands, x = c.getContext('2d'), hue = Array.from({ length: n }, (_, i) => hueAt((i + 0.5) / n)), lift = new Float32Array(n); let W = 0, H = 0, t = calm ? 9 : 0, last = 0, px = -1, id = 0;
  const draw = () => { x.clearRect(0, 0, W, H); const gap = c.clientWidth / n < 6 ? 0 : Math.round(Math.min(W / n * 0.34, 6 * W / c.clientWidth)); for (let i = 0; i < n; i++) { const a = Math.round(i * W / n), b = Math.round((i + 1) * W / n) - gap, g = 1 - (1 - clamp((t - i / n * 0.7) / 0.9)) ** 4, h = H * g * (0.86 + 0.14 * lift[i]); x.fillStyle = hue[i]; x.fillRect(a, H - h, b - a, h); } };
  const tick = (ms) => { const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0); last = ms; t += dt; let busy = t < 1.8; for (let i = 0; i < n; i++) { const want = px < 0 ? 0 : Math.exp(-((((i + 0.5) / n - px) * 7) ** 2)), d = want - lift[i]; lift[i] += d * (1 - Math.exp(-dt * 9)); if (Math.abs(d) > 0.004) busy = true; } draw(); if (busy) id = requestAnimationFrame(tick); else id = last = 0; }, wake = () => { if (!id && !calm) id = requestAnimationFrame(tick); };
  new ResizeObserver(() => { const d = Math.min(devicePixelRatio, 2); W = c.width = Math.round(c.clientWidth * d); H = c.height = Math.round(c.clientHeight * d); draw(); }).observe(c);
  new IntersectionObserver((all, me) => { if (all.at(-1).isIntersecting) { me.disconnect(); wake(); } }, { threshold: 0.4 }).observe(c);
  c.addEventListener('pointermove', (e) => { px = e.offsetX / c.clientWidth; wake(); }); c.addEventListener('pointerleave', () => { px = -1; wake(); });
}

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
  $$('.hue').forEach((r) => gsap.timeline({ scrollTrigger: once(r, 'top 90%') }).from($('i', r), { scale: 0, duration: 0.6 }).from($('h3', r), { x: -28, autoAlpha: 0 }, 0).from($('.more', r), { autoAlpha: 0, y: 14 }, 0.12).from($('.pic', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.8, ease: 'power3.inOut' }, 0).from($('img', r), { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.9, ease: 'power3.inOut' }, 0.22));
  // people: they drift in front of the title, each at a different depth. Then coral takes the ground while the title turns to ink, they dissolve into it, and the text appears below the title
  const crew = $$('.crew li'), sway = crew.map((li, i) => gsap.fromTo(li, { xPercent: [-5, 3, -8][i] }, { xPercent: [5, -3, 8][i], duration: [9, 11, 8][i], ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }));
  ScrollTrigger.create({ trigger: people, start: 'top bottom', end: 'bottom top', onToggle: (self) => sway.forEach((t) => t.paused(!self.isActive)) });
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top bottom', end: 'top top', scrub: true } }).fromTo(crew, { y: (i) => innerHeight * [0.26, 0.1, 0.34][i] }, { y: 0 }, 0).fromTo('.who', { y: () => innerHeight * -0.16 }, { y: 0 }, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: people, start: 'top top', end: 'bottom bottom', scrub: 0.35 } })
    .fromTo('.who.ink', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.12).fromTo('.takeover', { opacity: 0 }, { opacity: 1, duration: 0.1 }, 0.14).fromTo('.crew p', { color: '#fff' }, { color: '#15173a', duration: 0.05 }, 0.17).fromTo('.who', { scale: 1 }, { scale: 1.05, duration: 0.5 }, 0.12)
    .fromTo('.crew img', { opacity: 1 }, { opacity: 0, duration: 0.28 }, 0.3).fromTo('.after', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.2 }, 0.45).to({}, { duration: 0.35 }, 0.65);
  // work: three windows open one after the other, then their hues run out below them
  gsap.timeline({ scrollTrigger: once('.shots') }).from('.frames', { clipPath: 'inset(100% 0% 0% 0%)', stagger: 0.08, duration: 1.1, ease: 'power3.inOut' }).from('.shot .hues', { scaleX: 0, transformOrigin: '0% 50%', stagger: 0.08, duration: 0.8, ease: 'power3.inOut' }, 0.6).from('.cap', { autoAlpha: 0, y: 12, stagger: 0.1, duration: 0.7 }, 0.7);
  // films: the depths of css/site.css for browsers that cannot tie a movement to the scrollbar themselves
  if (!CSS.supports('animation-timeline: view()')) $$('.window').forEach((w) => { const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }), move = (s, k) => tl.fromTo($(s, w), { y: () => innerHeight * k }, { y: () => -innerHeight * k }, 0); move('.pane', 0.25); move('h2', 0.16); move('p', innerWidth > 820 ? 0.28 : 0.16); tl.fromTo($('video', w), { scale: 1.2 }, { scale: 1 }, 0); });
  // words: read along, word by word
  $$('#words p:first-child').forEach((p) => SplitText.create(p, { type: 'words', onSplit: (s) => gsap.fromTo(s.words, { opacity: 0.2 }, { opacity: 1, ease: 'none', stagger: 0.1, duration: 0.3, scrollTrigger: { trigger: p, start: 'top 86%', end: 'bottom 60%', scrub: true } }) }));
  $$('#words p + p, #words figcaption').forEach((p) => gsap.from(p, { autoAlpha: 0, y: 14, scrollTrigger: once(p, 'top 92%') }));
  // brands: navy leaves the fields one after the other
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
