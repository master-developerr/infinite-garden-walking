// Everything on the page but the walking scene (js/main.js): glass header, rolling numbers, scroll stories, films, planet, pop-ups.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const bar = $('#bar'), nav = $('#nav'), burger = $('.burger'), people = $('#people'), flood = $('.flood'), process = $('#process'), tones = $$('[data-tone]');

// ---------------------------------------------------------------- scrolling: one reading of the page for each picture drawn
const STEPS = $$('.steps li'), bars = $$('.bars i'); let step = -1, asked = false, planet = null;
const share = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };       // 0 when a pinned section arrives, 1 when it lets go
function read() {
  asked = false; const on = scrollY > 24; if (on !== bar.classList.contains('on')) { bar.classList.toggle('on', on); bar.inert = !on; if (!on) menu(false); }
  const under = tones.find((el) => { const r = el.getBoundingClientRect(); return r.top <= 42 && r.bottom > 42; }), at = people.getBoundingClientRect(); bar.classList.toggle('dark', under?.dataset.tone === 'dark');
  if (calm) return;
  if (at.top < innerHeight && at.bottom > 0) flood.style.setProperty('--p', share(people).toFixed(4));
  show(Math.min(5, Math.floor(share(process) * 6)));
}
function show(i) { if (i === step) return; step = i; STEPS.forEach((li, k) => { li.classList.toggle('now', k === i); li.classList.toggle('past', k < i); $('button', li).toggleAttribute('aria-current', k === i); }); bars.forEach((b, k) => b.classList.toggle('past', k <= i)); planet?.go(i); }
const ask = () => { if (!asked) { asked = true; requestAnimationFrame(read); } }; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
STEPS.forEach((li, i) => $('button', li).addEventListener('click', () => { if (calm) return show(i); const r = process.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + 0.5) / 6, behavior: 'smooth' }); })); show(0);

// ---------------------------------------------------------------- the planet: built shortly before it is seen, drawn only while it is
const globe = $('#globe'); let seen = false;
new IntersectionObserver((all, me) => { if (!all.at(-1).isIntersecting) return; me.disconnect(); import('./globe.js').then((m) => m.planet(globe, { calm })).then((p) => { planet = p; p.go(step); p.run(seen); }).catch((e) => { console.info('No planet here:', e.message); globe.hidden = true; }); }, { rootMargin: '150% 0px' }).observe(process);
new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; planet?.run(seen); }).observe(globe);

// ---------------------------------------------------------------- numbers roll up once, digit by digit
if (!calm) { const roll = new IntersectionObserver((all) => all.forEach(({ target, isIntersecting }) => { if (isIntersecting) { target.classList.add('in'); roll.unobserve(target); } }), { threshold: 0.5 });
  $$('[data-roll]').forEach((b) => { const text = b.textContent; b.setAttribute('aria-label', text); b.setAttribute('role', 'img'); b.innerHTML = [...text].map((c, i) => c === '+' ? '<i class="plus">+</i>' : `<i class="digit" style="--n:${c};--d:${i * 0.12}s"><i>${c}</i><i>${[...'0123456789'].map((n) => `<i>${n}</i>`).join('')}</i></i>`).join(''); roll.observe(b.parentElement); }); }
else $$('[data-roll]').forEach((b) => { b.innerHTML = b.textContent.replace('+', '<i class="plus">+</i>'); });

// ---------------------------------------------------------------- films: fetched shortly before they are seen, playing only while they are
const size = innerWidth * devicePixelRatio > 1100 && !navigator.connection?.saveData ? 1920 : 960, films = $$('.window video');
if (!calm) { const soon = new IntersectionObserver((all) => all.forEach(({ target: v, isIntersecting }) => { if (isIntersecting) { v.src = `${v.dataset.src}-${size}.mp4`; soon.unobserve(v); } }), { rootMargin: '120% 0px' }), playing = new IntersectionObserver((all) => all.forEach(({ target, isIntersecting }) => { const v = $('video', target); isIntersecting ? v.play().catch(() => {}) : v.pause(); })); films.forEach((v) => { soon.observe(v); playing.observe(v.closest('.window')); }); }

// ---------------------------------------------------------------- services: one open, its picture beside it
const rows = $$('.row'), views = $$('.view img'), pick = (i) => { rows.forEach((r, k) => { r.classList.toggle('now', k === i); $('button', r).setAttribute('aria-expanded', k === i); }); views.forEach((v, k) => v.classList.toggle('now', k === i)); };
rows.forEach((r, i) => { const b = $('button', r); b.addEventListener('click', () => pick(i)); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(i); }); });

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
function lens() {
  const w = Math.round(bar.offsetWidth), h = Math.round(bar.offsetHeight), c = document.createElement('canvas'); if (!w) return; c.width = w; c.height = h; const x = c.getContext('2d'), I = x.createImageData(w, h), R = h / 2, RIM = R * 0.92;
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const px = i + 0.5, py = j + 0.5, cx = clamp(px, R, w - R), dx = px - cx, dy = py - R, d = Math.hypot(dx, dy) || 1, t = clamp((d - (R - RIM)) / RIM), bend = 1 - Math.sqrt(Math.max(0, 1 - t ** 3.2)); I.data[k] = 127.5 - dx / d * bend * 127; I.data[k + 1] = 127.5 - dy / d * bend * 127; I.data[k + 2] = 0; I.data[k + 3] = 255; }       // a bevel of glass: flat in the middle, steeper and steeper towards the edge
  x.putImageData(I, 0, 0); const S = h * 1.15, one = (n, s, m) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G" result="d${n}"/><feColorMatrix in="d${n}" values="${m}" result="${n}"/>`;
  $('#lens').innerHTML = `<filter id="lens-bar" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="map"/>${one('r', S * 1.04, '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('g', S, '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0')}${one('b', S * 0.96, '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0')}<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/></filter>`; bar.classList.add('lens');
}
if (chromium && matchMedia('(pointer: fine)').matches) { let w = 0; new ResizeObserver(() => { if (bar.offsetWidth !== w) { w = bar.offsetWidth; lens(); } }).observe(bar); }
read();
