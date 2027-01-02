// One canvas for the first three screens, all of it drawn from code (js/desert.js): the desert, the astronaut beside the numbers, the astronaut behind the service cards. The scrollbar moves the camera (js/site.js says how far it is).
import * as THREE from 'three';
import { walk } from './walk.js';
import { Desert, LENGTH } from './desert.js';
import { FX } from './fx.js';
import { chip } from './bake.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), hero = $('#hero'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(new THREE.Color(0.992, 0.992, 0.990), 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;       // nothing is painted where the cards lie: the page shows through
const gl = renderer.getContext(), gpu = chip(gl), low = /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wish = /[?&]4k\b/.test(location.search), late = low || /[?&]plain\b/.test(location.search) ? null : import('./after.js'), desert = new Desert(renderer, low, !low || wish);

// ------------------------------------------------------------------ where everything stands, in pixels of the page. hs: the height that shows while the bars of a phone are there
const small = document.createElement('i'); small.id = 'small'; hero.append(small); const size = { w: 1, h: 1, hs: 1, narrow: false }, look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }; let scale = 1;
const best = () => { const all = (wish || !low ? 5120 : 3840) / Math.max(size.w, size.h); return wish ? all : low ? Math.min(devicePixelRatio, 2, all) : Math.min(Math.max(devicePixelRatio, 2), all); };       // up to 5K on a big screen; a slow machine gives up effects first and pixels last (never below about 4K on a big screen)
const spot = (e) => { let x = 0, y = 0; for (let o = e; o && o !== hero; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return { x, y, w: e.offsetWidth, h: e.offsetHeight, r: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0 }; };       // measured without the movement that is on it
function resize(w = hero.clientWidth, h = $('#scene').clientHeight) {
  const hs = Math.min(h, small.offsetHeight || h), other = w !== size.w || h !== size.h || hs !== size.hs; Object.assign(size, { w, h, hs, narrow: w / hs < 0.8 || w <= 700 }); const r = best() * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false);
  if (other && desert.earth) { const narrow = size.narrow && w < hs * 1.2, list = $('#services .cards'); desert.resize({ ...size, narrow, foot: $('#say .lead').offsetTop, edge: parseFloat(getComputedStyle($('#numbers')).paddingRight) || 0, cards: calm ? [] : getComputedStyle(list).borderTopWidth !== '0px' ? [spot(list)] : [...list.children].slice(-2).map(spot) }); } desert.sharp(r); desert.after?.size(w, h);       // on phones the cards are one sheet
}
// parallax: pointer, or a tilted phone, on top of a slow drift
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { lean.x = lean.y = 0; }); let level = null;
if (!matchMedia('(pointer: fine)').matches) addEventListener('deviceorientation', (e) => { if (e.gamma === null) return; level ??= [e.gamma, e.beta]; level[0] += (e.gamma - level[0]) * 0.01; level[1] += (e.beta - level[1]) * 0.01; lean.x = clamp((e.gamma - level[0]) / 22, -1, 1); lean.y = clamp((e.beta - level[1]) / 22, -1, 1); });

let last = 0, slow = 16, warm = 0, drawn = 0, full = 1, tired = 16, ceiling = 1, seen = true, ready = false, spotY = 0, moved = 0, time = 0, rank = low ? 0 : 2;       // slow: how long a picture takes. One long pause (a file is being unpacked) counts little. Too slow for a while: first a level of effects less, then fewer pixels
function advance(dt) {
  time += dt; const l = 1 - Math.exp(-dt * 2.4); look.x += (lean.x * 0.85 + 0.42 * Math.sin(time * 0.21) - look.x) * l; look.y += (lean.y * 0.85 + 0.25 * Math.sin(time * 0.16) - look.y) * l;
  if (walk.skip && desert.clock < LENGTH) { desert.seek(LENGTH); walk.skip = false; } desert.view(walk.near, walk.on, walk.lifts); if (walk.go) desert.update(dt, look, walk.rate); walk.time = desert.clock;
}
const draw = () => desert.draw(look);
function frame(now) {
  const raw = now - last; last = now; advance(Math.min(raw / 1000, 0.05)); if (scrollY !== spotY) { spotY = scrollY; moved = now; }       // a new size costs a moment, so it is only ever taken while the page stands still
  // the words have come down and nobody scrolls: everything moves slowly now, so small graphics chips draw fewer pictures, but in full sharpness
  if (low && desert.clock > LENGTH + 0.5 && now - moved > 400) {
    if (scale !== full) { scale = full; warm = 0; resize(); drawn = 0; } if (now - drawn < 23) return; const gap = now - drawn; drawn = now; if (gap < 300 && ++warm > 40) { tired = tired * 0.95 + Math.min(gap, 90) * 0.05; if (tired > 42 && full > (low ? 0.5 : 0.78)) { full = Math.max(low ? 0.5 : 0.75, full * 0.85); tired = 24; warm = 0; } } slow = 16; draw(); return;
  }
  if (raw < 300 && now - moved > 400 && ++warm > 30) { slow = slow * 0.95 + Math.min(raw, 40) * 0.05; if (slow > 21 && rank > 0) { desert.grade(--rank); slow = 16; warm = 0; } else if (slow > (low ? 30 : 21) && scale > (low ? 0.7 : 0.75) && !wish) { scale = Math.max(low ? 0.7 : 0.75, scale * (low ? 0.88 : clamp(Math.sqrt(16 / slow), 0.55, 0.88))); ceiling = scale; slow = 16; warm = 0; resize(); } else if (warm > 240 && slow < 17.4 && scale < ceiling - 0.01) { scale = Math.min(ceiling, scale * 1.1); warm = 0; resize(); } } draw();
}
function run() { if (!ready) return; last = performance.now(); warm = 0; renderer.setAnimationLoop(seen && !calm ? frame : null); if (calm) draw(); }       // out of sight: everything rests
new IntersectionObserver((all) => { const now = all.at(-1).isIntersecting; if (now !== seen) { seen = now; run(); } }, { rootMargin: '-1px' }).observe(hero);

// ------------------------------------------------------------------ loading. A dropped connection is tried again
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), again = async (f) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i === 3) throw e; await wait(600 * 2 ** i); } } };
let done = 0; const step = (p, share) => p.then((v) => { done += share; walk.loaded = 0.08 + 0.8 * done; return v; });
const extra = late?.then(({ After }) => { const a = desert.after = new After(renderer, desert.scene, desert.camera); a.warmed = a.warm(); }).catch(() => { desert.after = null; });       // without it the opening is a little plainer, nothing more
await step(again(() => desert.load()), 0.75); await document.fonts.ready; resize(); if (low && !calm && !wish) { scale = clamp(Math.sqrt(1.36e6 / (size.w * size.h)) / best(), 0.8, 1); if (scale < 1) resize(); } await extra; if (desert.after) resize(); desert.grade(rank); desert.mirror.whole = calm; await step(desert.ready(), 0.25); if (calm || walk.skip) { desert.seek(LENGTH); walk.skip = false; walk.time = LENGTH; } draw(); walk.loaded = 1;
let calmed = 0; new ResizeObserver(() => { if (hero.clientWidth === size.w && $('#scene').clientHeight === size.h) return; clearTimeout(calmed); calmed = setTimeout(() => { resize(); if (seen) draw(); }, 120); }).observe(hero);
ready = true; document.documentElement.dataset.scene = 'ready'; run();
// a phone may take the graphics memory away while the page is in the background. Meanwhile the canvas is empty; it is filled again as soon as the memory is back
stage.addEventListener('webglcontextlost', () => { ready = false; renderer.setAnimationLoop(null); stage.style.visibility = 'hidden'; });
stage.addEventListener('webglcontextrestored', async () => { try { await desert.revive(); } catch { return; } if (gl.isContextLost()) return; ready = true; run(); if (!seen) draw(); stage.style.visibility = ''; });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.intro = { gpu, FX, low, walk, size, desert, grade: (n) => { rank = n; desert.grade(n); draw(); }, redraw: draw, info: () => ({ level: ['low', 'medium', 'high'][rank], fps: Math.round(1000 / slow), scale, ratio: renderer.getPixelRatio(), clock: desert.clock }), hold(near, on = 0, t = LENGTH) { renderer.setAnimationLoop(null); look.x = look.y = 0; walk.near = near; walk.on = on; if (Math.abs(desert.clock - t) > 0.01 || near) { desert.view(near, on, [0, 0]); desert.seek(t); } desert.view(near, on, [0, 0]); draw(); }, run };       // for trying things out on this computer only
if (window.intro && /[?&]dev\b/.test(location.search)) import('./dev.js');
