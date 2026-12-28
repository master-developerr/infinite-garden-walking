// Media Hues: an astronaut walks for ever through a flower meadow, on plain white. The page scrolls as any page does; the scene only drifts a little behind it.
import * as THREE from 'three';
import { Field, SUN, canvasTex, shared } from './common.js';
import { Suit } from './suit.js';
import { Meadow } from './meadow.js';
import { Tread } from './tread.js';
import { Post } from './post.js';
import FILES from './files.js';
import { walk } from './walk.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s) => document.querySelector(s), stage = $('#stage'), hero = $('#hero'), scenery = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, alpha: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0x000000, 1);
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '', forced = new URLSearchParams(location.search).get('quality');       // ?quality=high or low overrides detection
const low = forced ? forced === 'low' : /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.3, 60), post = new Post(renderer, low), suit = new Suit(), meadow = new Meadow(low), field = new Field(), tread = new Tread(low), size = { w: 1, h: 1 };

// ------------------------------------------------------------------ sun shadow of the walker
const sunCam = new THREE.OrthographicCamera(-1.35, 1.35, 1.25, -1.25, 0.5, 16), casters = new THREE.Scene(), shade = new THREE.WebGLRenderTarget(low ? 1024 : 2048, low ? 1024 : 2048, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }); casters.add(suit.casters); shared.uShadowPx.value = 1 / shade.width;
sunCam.position.set(0, 0.98, 0).addScaledVector(SUN, 5); sunCam.lookAt(0, 0.98, 0); sunCam.updateMatrixWorld(); shared.uShadow.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
function castShadow() { shared.tShadow.value = null; renderer.setRenderTarget(shade); renderer.clear(); renderer.render(casters, sunCam); shared.tShadow.value = shade.depthTexture; }

const best = () => low ? Math.min(devicePixelRatio, 1.5) : Math.min(Math.max(devicePixelRatio, 1.5), 2.5, 3840 / Math.max(size.w, size.h)); let scale = 1;
const small = document.createElement('i'); small.id = 'small'; hero.append(small); let fit = 1;       // fit: how much of the picture shows while the bars of a phone are there
function resize(w = hero.clientWidth, h = hero.clientHeight) { size.w = w; size.h = h; const r = best() * scale; fit = Math.min(1, (small.offsetHeight || h) / h); camera.aspect = w / (h * fit); renderer.setPixelRatio(r); renderer.setSize(w, h, false); const W = Math.floor(w * r), H = Math.floor(h * r), m = low ? 0.3 : 0.5; post.setSize(W, H); meadow.mirror.setSize(Math.round(W * m), Math.round(H * m)); }

// ------------------------------------------------------------------ camera: still, but for the pointer, a slow drift, and a small rise while the page scrolls away
const TAN = Math.tan(17.5 * Math.PI / 180), LENS = 0.2232, FAR = 6.6, look = { x: 0, y: 0, s: 0 }, lean = { x: 0, y: 0 }, css = CSS.supports('animation-timeline: scroll()'); let level = null, dist = 0;
function aim() {
  const wide = camera.aspect > 1 ? 1 : 0.72, dx = look.x * 0.42 * wide, dy = look.y * 0.13 + look.s * 0.34; camera.position.set(dx, 0.85 + dy, FAR); camera.rotation.set(0, 0, 0); if (window.intro?.eye) { const e = window.intro.eye; camera.position.set(e[0], e[1], e[2]); camera.lookAt(e[3] ?? 0, e[4] ?? 1, e[5] ?? 0); } camera.updateMatrixWorld();
  // the lens is shifted, not tilted, so uprights stay upright, and slides back against each move so that he keeps his place while near and far slip past him
  camera.updateProjectionMatrix(); const e = camera.projectionMatrix.elements; if (!window.intro?.eye) { e[9] += LENS - dy / (TAN * FAR) * 0.7; e[8] -= dx / (TAN * camera.aspect * FAR) * 0.82; } e[5] *= fit; e[9] = fit * e[9] - (1 - fit); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); shared.uPixel.value = 2 / (e[5] * post.h);
}
function advance(dt) { shared.uTime.value += dt; const l = 1 - Math.exp(-dt * 2.4), t = shared.uTime.value; look.x += (lean.x * 0.85 + 0.42 * Math.sin(t * 0.21) - look.x) * l; look.y += (lean.y * 0.85 + 0.25 * Math.sin(t * 0.16) - look.y) * l; look.s += (Math.min(1, scrollY / size.h) - look.s) * (1 - Math.exp(-dt * 9)); dist += suit.speed * dt * walk.rate; suit.update(dt * walk.rate); }
let tick = 0; function draw() { aim(); meadow.update(dist, camera); tread.render(renderer, suit, dist, field.u.uLeg.value); field.render(renderer); const t = tick++; if (!low || !(t & 1)) castShadow(); if (!low || t % 3 === 1 || t < 3) meadow.castLeaves(renderer); if (!low || t % 3 === 2 || t < 3) meadow.reflect(renderer, scene, camera); post.crop(meadow.skyline(camera)); post.render(scene, camera); }
if (!calm) { // parallax: pointer, or a tilted phone, on top of the slow drift
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { lean.x = lean.y = 0; });
  addEventListener('deviceorientation', (e) => { if (e.gamma === null || matchMedia('(pointer: fine)').matches) return; level ??= [e.gamma, e.beta]; level[0] += (e.gamma - level[0]) * 0.01; level[1] += (e.beta - level[1]) * 0.01; lean.x = THREE.MathUtils.clamp((e.gamma - level[0]) / 22, -1, 1); lean.y = THREE.MathUtils.clamp((e.beta - level[1]) / 22, -1, 1); });
  if (!css) addEventListener('scroll', () => { scenery.style.transform = `translate3d(0, ${Math.min(Math.max(0, scrollY - size.h * 0.7), size.h) * 0.16}px, 0)`; }, { passive: true });       // browsers without scroll-driven CSS
}

let last = 0, slow = 16, warm = 0, ceiling = 1, seen = true, ready = false, spot = 0, moved = 0;
function frame(now) {
  const raw = now - last; last = now; advance(Math.min(raw / 1000, 0.05));
  if (scrollY !== spot) { spot = scrollY; moved = now; }       // a new size costs a moment, so it is only ever taken while the page stands still
  if (raw < 300 && now - moved > 400 && ++warm > 30) { slow = slow * 0.95 + raw * 0.05; if (slow > 21 && scale > 0.5) { scale *= 0.89; ceiling = scale; slow = 16; warm = 0; resize(); } else if (warm > 240 && slow < 17.4 && scale < ceiling - 0.01) { scale = Math.min(ceiling, scale * 1.1); warm = 0; resize(); } }       // too heavy: settle one step lower
  draw();       // last: a new size empties the canvas, so it has to be filled again in the same frame
}
const still = () => { post.fresh = true; for (let i = 0; i < 12; i++) draw(); };       // reduced motion: one finished picture, no walking
function run() { if (!ready) return; const go = seen && !calm; last = performance.now(); warm = 0; renderer.setAnimationLoop(go ? frame : null); }       // out of sight: the graphics chip rests
new IntersectionObserver((all) => { const now = all.at(-1).isIntersecting; if (now !== seen) { seen = now; run(); } }, { rootMargin: '-1px' }).observe(hero);

// ------------------------------------------------------------------ loading: small files, unpacked beside the page
const at = (p) => new URL(p, import.meta.url).href, wait = (ms) => new Promise((r) => setTimeout(r, ms)), again = async (f) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i === 3) throw e; await wait(600 * 2 ** i); } } };     // a dropped connection is tried again
const unpacker = new Worker(at('./unpack.js')), jobs = new Map(); let job = 0; unpacker.onmessage = ({ data: { id, out, error } }) => { const [yes, no] = jobs.get(id); jobs.delete(id); error ? no(new Error(error)) : yes(out); };
const model = (kind) => again(async () => { const r = await fetch(at('../models/' + FILES[kind][0])); if (!r.ok) throw new Error(`${kind} ${r.status}`); const parts = [], from = r.body.getReader(); for (let n = 0, c; !(c = await from.read()).done;) { parts.push(c.value); n += c.value.length; if (kind === 'walker') walk.loaded = Math.max(walk.loaded, 0.08 + 0.66 * Math.min(1, n / FILES[kind][1])); } const buf = await new Blob(parts).arrayBuffer(), id = ++job; return new Promise((yes, no) => { jobs.set(id, [yes, no]); unpacker.postMessage({ id, kind, buf }, [buf]); }); });
const tl = new THREE.TextureLoader(), picture = (n) => again(() => tl.loadAsync(at('../textures/' + n))), [noise, flora, walker] = await Promise.all([picture('noise.webp'), picture('flora-5.webp'), model('walker')]); walk.loaded = 0.8; suit.build(walker, low);
shared.tNoise.value = canvasTex(noise); shared.tNoise.value.anisotropy = 4; shared.tFlora.value = canvasTex(flora, THREE.ClampToEdgeWrapping); shared.tFlora.value.anisotropy = low ? 4 : 8;
scene.add(suit.group, meadow.group); resize(); aim(); suit.update(1 / 60); walk.loaded = 0.86; await renderer.compileAsync(scene, camera); walk.loaded = 0.92; if (calm) still(); else for (let i = 0; i < 4; i++) { draw(); walk.loaded += 0.02; await wait(16); } walk.loaded = 1;       // the first pictures are the slow ones: drawn one by one, so the loading keeps moving
new ResizeObserver(() => { if (hero.clientWidth === size.w && hero.clientHeight === size.h) return; resize(); if (calm) still(); else if (seen) draw(); }).observe(hero);
ready = true; document.documentElement.dataset.scene = 'ready'; run();
if (!low) model('gear').then((g) => { suit.refine(g); if (calm) still(); unpacker.terminate(); }).catch(() => {}); else unpacker.terminate();     // strong graphics: finer gear follows while he already walks
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.intro = { gpu, low, info: () => ({ fps: Math.round(1000 / slow), scale, ratio: renderer.getPixelRatio(), tris: renderer.info.render.triangles }), hold(t, s = 0) { renderer.setAnimationLoop(null); shared.uTime.value = t; dist = t * suit.speed; suit.phase = (0.08 + t / suit.period) % 1; look.x = look.y = 0; look.s = s; suit.update(0); still(); }, step(dt) { advance(dt); draw(); }, resize, run, scene, camera, renderer, post, suit, meadow, field, tread, shared, look, lean };       // for trying things out on this computer only
