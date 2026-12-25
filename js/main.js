// Media Hues - ring meadow. The astronaut walks on for ever; one scroll wakes the ring and carries you into its light, to white.
import * as THREE from 'three';
import { Field, SUN, canvasTex, shared } from './common.js';
import { makeSky, Ships } from './sky.js';
import { makeLand } from './land.js';
import { Suit } from './suit.js';
import { Meadow } from './meadow.js';
import { Tread } from './tread.js';
import { Post } from './post.js';
import FILES from './files.js';

const FLIGHT = 5.6, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, $ = (s) => document.querySelector(s), stage = $('#stage'), white = $('#white'), cue = $('#cue'), mark = $('#mark');
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, alpha: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(0x000000, 1);
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '', forced = new URLSearchParams(location.search).get('quality');       // ?quality=high or low overrides detection
const low = forced ? forced === 'low' : /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.3, 9000), post = new Post(renderer, low), suit = new Suit(), meadow = new Meadow(low), sky = makeSky(), ships = new Ships(), field = new Field(), tread = new Tread(low);
// the lens is shifted, not tilted, exactly like the reference: horizon at row 800 of 1308
const LENS = (800 - 654) / 654, view = { shift: 1, px: 0, py: 0, fov: 35 };
function lens() { camera.fov = view.fov; camera.updateProjectionMatrix(); const e = camera.projectionMatrix.elements; e[9] += LENS * view.shift + view.py; e[8] += view.px; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }

// ------------------------------------------------------------------ sun shadow of the walker
const sunCam = new THREE.OrthographicCamera(-1.35, 1.35, 1.25, -1.25, 0.5, 16), casters = new THREE.Scene(), shade = new THREE.WebGLRenderTarget(low ? 1024 : 2048, low ? 1024 : 2048, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }); casters.add(suit.casters); shared.tShadow.value = shade.depthTexture; shared.uShadowPx.value = 1 / shade.width;
function castShadow() { sunCam.position.set(0, 0.98, 0).addScaledVector(SUN, 5); sunCam.lookAt(0, 0.98, 0); sunCam.updateMatrixWorld(); shared.uShadow.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse); shared.tShadow.value = null; renderer.setRenderTarget(shade); renderer.clear(); renderer.render(casters, sunCam); shared.tShadow.value = shade.depthTexture; }

const best = () => low ? Math.min(devicePixelRatio, 1.25) : Math.min(Math.max(devicePixelRatio, 1.5), 3, 3840 / Math.max(innerWidth, innerHeight)); let scale = low ? 0.87 : 1;
function resize() { const w = innerWidth, h = innerHeight, r = best() * scale; camera.aspect = w / h; renderer.setPixelRatio(r); renderer.setSize(w, h, false); const W = Math.floor(w * r), H = Math.floor(h * r), m = low ? 0.35 : 0.5; post.setSize(W, H); meadow.mirror.setSize(Math.round(W * m), Math.round(H * m)); }

// ------------------------------------------------------------------ timeline: 0 = the walk, 1 = white
const seg = (p, a, b) => THREE.MathUtils.clamp((p - a) / (b - a), 0, 1), io = (t) => t * t * t * (t * (6 * t - 15) + 10);
const path = new THREE.CatmullRomCurve3([[0, 0.85, 6.6], [0.30, 1.0, 4.4], [1.20, 1.72, 0.7], [0.75, 2.7, -4.5], [0, 4.6, -13]].map((v) => new THREE.Vector3(...v)), false, 'centripetal'), ahead = new THREE.Vector3(), glintAt = new THREE.Vector3(), look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }; let level = null, dist = 0;
function apply(p) {
  const t = shared.uTime.value, fly = calm ? 0 : seg(p, 0.10, 1) ** 2.1, turn = io(seg(p, 0.06, 0.7)), k = 1 - io(seg(p, 0.2, 0.8)), aspect = innerWidth / innerHeight;
  path.getPointAt(fly, camera.position); const wide = aspect > 1 ? 1 : 0.72, dx = look.x * 0.42 * wide * k, dy = look.y * 0.13 * k; camera.position.x += dx; camera.position.y += dy + (calm ? 0 : 0.006 * Math.sin(t * 0.9)); view.shift = 1 - turn; const e0 = 1 / (Math.tan(17.5 * Math.PI / 180) * aspect), e5 = 1 / Math.tan(17.5 * Math.PI / 180); view.px = -e0 * dx / 6.6 * 0.82; view.py = -e5 * dy / 6.6 * 0.7; view.fov = 35 + 9 * io(seg(p, 0.35, 1));
  ahead.set(0, 0, -1).lerp(shared.uGlint.value, turn).normalize(); camera.up.set(0, 1, 0); camera.lookAt(ahead.add(camera.position)); if (window.intro?.eye) { const e = window.intro.eye; camera.position.set(e[0], e[1], e[2]); camera.lookAt(e[3] ?? 0, e[4] ?? 1, e[5] ?? 0); view.shift = 0; view.fov = e[6] ?? 35; } camera.updateMatrixWorld(); lens();
  shared.uPower.value = p > 0 ? 0.85 * io(seg(p, 0, 0.42)) + 3.6 * seg(p, 0.42, 1) ** 2.2 : 0; if (land) land.userData.eye.set((calm ? 0 : 95 * Math.sin(t * 0.021)) + look.x * 26 * k, 0.85 - 0.85 + 130 * io(fly), (calm ? 0 : 60 - 60 * Math.cos(t * 0.017)) + 700 * fly);
  glintAt.copy(shared.uGlint.value).multiplyScalar(1000).add(camera.position).project(camera); glintAt.set(glintAt.x * 0.5 + 0.5, glintAt.y * 0.5 + 0.5, aspect); const f = post.focus; f.uFocus.value = THREE.MathUtils.clamp(camera.position.length() * 1.0, 1.6, 7); f.uLens.value = 1 - 0.6 * turn;
  const w = calm ? io(p) : seg(p, 0.62, 1) ** 2.4; post.final.uniforms.uWhite.value = w; white.style.opacity = io(seg(p, 0.90, 1)); mark.style.opacity = 1 - seg(p, 0.16, 0.30); document.body.style.setProperty('--cue', 1 - seg(p, 0, 0.06)); cue.inert = p > 0.02;
}
function advance(dt) { shared.uTime.value += dt; const l = 1 - Math.exp(-dt * 2.4), t = shared.uTime.value; if (!calm) { look.x += (lean.x * 0.85 + 0.42 * Math.sin(t * 0.21) - look.x) * l; look.y += (lean.y * 0.85 + 0.25 * Math.sin(t * 0.16) - look.y) * l; } dist += suit.speed * dt; suit.update(dt); ships.update(calm ? 0 : t); }
let tick = 0; function draw() { shared.uPixel.value = 2 / (camera.projectionMatrix.elements[5] * post.h); meadow.update(dist, camera); tread.render(renderer, suit, dist, field.u.uLeg.value); field.render(renderer); if (!low || !(tick++ & 1)) castShadow(); if (meadow.poolSeen) { const hide = [...meadow.plants]; meadow.reflect(renderer, scene, camera, hide); } post.render(scene, camera, glintAt); }

// one gesture plays the whole flight; the opposite gesture plays it back
let progress = 0, goal = 0, wish = 0, ready = false, done = false, land = null; const go = (g) => { if (!ready) { wish = g; return; } if (goal === g) return;     // a scroll during loading is kept and played as soon as the scene is there
  goal = g; document.documentElement.dataset.intro = g ? 'opening' : 'closing'; };
addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 3) go(e.deltaY > 0 ? 1 : 0); }, { passive: false });
let touch = null; addEventListener('touchstart', (e) => { touch = e.touches[0].clientY; }, { passive: true }); addEventListener('touchmove', (e) => { e.preventDefault(); const d = touch - e.touches[0].clientY; if (Math.abs(d) > 24) go(d > 0 ? 1 : 0); }, { passive: false });
addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', 'End'].includes(e.key) || (e.key === ' ' && e.target !== cue)) go(1); if (['ArrowUp', 'PageUp', 'Home', 'Escape'].includes(e.key)) go(0); }); cue.addEventListener('click', () => go(1));
if (!calm) { // parallax: pointer, or a tilted phone, on top of a slow drift
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { lean.x = lean.y = 0; });
  addEventListener('deviceorientation', (e) => { if (e.gamma === null || matchMedia('(pointer: fine)').matches) return; level ??= [e.gamma, e.beta]; level[0] += (e.gamma - level[0]) * 0.01; level[1] += (e.beta - level[1]) * 0.01; lean.x = THREE.MathUtils.clamp((e.gamma - level[0]) / 22, -1, 1); lean.y = THREE.MathUtils.clamp((e.beta - level[1]) / 22, -1, 1); });
}

let last = 0, slow = 16, warm = 0, ceiling = 1;
function frame(now) {
  const raw = now - last, dt = Math.min(raw / 1000, 0.05); last = now; if (progress !== goal) progress = THREE.MathUtils.clamp(progress + Math.sign(goal - progress) * dt / (calm ? 1.2 : FLIGHT), 0, 1); else if (!progress && document.documentElement.dataset.intro === 'closing') document.documentElement.dataset.intro = 'ready';
  if (progress === 1) { if (!done) { done = true; apply(1); document.documentElement.dataset.intro = 'complete'; dispatchEvent(new CustomEvent('mediahues:intro-complete')); } return; }     // fully white: rest the GPU, hand over to the site
  done = false; advance(dt); apply(progress); draw();
  if (raw < 300 && ++warm > 30) { slow = slow * 0.95 + raw * 0.05; if (slow > 30 && scale > 0.5) { scale *= 0.87; ceiling = scale; slow = 16; warm = 0; resize(); } else if (warm > 240 && slow < 18.5 && scale < ceiling - 0.01) { scale = Math.min(ceiling, scale * 1.1); warm = 0; resize(); } }       // too heavy: settle one step lower
}

// ------------------------------------------------------------------ loading: small files, unpacked beside the page
const at = (p) => new URL(p, import.meta.url).href, wait = (ms) => new Promise((r) => setTimeout(r, ms)), again = async (f) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i === 3) throw e; await wait(600 * 2 ** i); } } };     // a dropped connection is tried again
const unpacker = new Worker(at('./unpack.js')), jobs = new Map(); unpacker.onmessage = ({ data: { id, out, error } }) => { const [yes, no] = jobs.get(id); jobs.delete(id); error ? no(new Error(error)) : yes(out); };
const got = {}, total = FILES.walker[1] + FILES.land[1], count = $('#count'), tell = () => { count.textContent = `Loading ${Math.min(99, Math.floor(100 * ((got.walker ?? 0) + (got.land ?? 0)) / total))}%`; };
const model = (kind) => again(async () => { const r = await fetch(at('../models/' + FILES[kind][0])); if (!r.ok) throw new Error(`${kind} ${r.status}`); const parts = [], rd = r.body.getReader(); got[kind] = 0; for (let c; !(c = await rd.read()).done;) { parts.push(c.value); got[kind] += c.value.length; if (!ready) tell(); } const buf = await new Blob(parts).arrayBuffer(), id = jobs.size + kind; return new Promise((yes, no) => { jobs.set(id, [yes, no]); unpacker.postMessage({ id, kind, buf }, [buf]); }); });
const tl = new THREE.TextureLoader(), picture = (n) => again(() => tl.loadAsync(at('../textures/' + n))), [noise, ring, flora, ground, walker] = await Promise.all([picture('noise.webp'), picture('ring.png'), picture('flora.webp'), model('land').then((d) => makeLand(d, low)), model('walker')]); suit.build(walker, low);
shared.tNoise.value = canvasTex(noise); shared.tNoise.value.anisotropy = 4; shared.tRing.value = Object.assign(canvasTex(ring, THREE.ClampToEdgeWrapping), { generateMipmaps: false, minFilter: THREE.LinearFilter }); shared.tFlora.value = Object.assign(canvasTex(flora, THREE.ClampToEdgeWrapping), { anisotropy: 4, premultiplyAlpha: false }); for (const m of [suit.uniforms]) m.tFlora = shared.tFlora; land = ground;
scene.add(suit.group, meadow.group, land, ships.mesh, sky); addEventListener('resize', resize); resize(); apply(0); advance(1 / 60); await renderer.compileAsync(scene, camera); draw();
ready = true; document.documentElement.dataset.intro = 'ready'; count.textContent = 'Scroll'; renderer.setAnimationLoop(frame); setTimeout(() => $('#first').remove(), 1500); if (wish) go(1);
if (!low) model('gear').then((g) => suit.refine(g)).catch(() => {});     // strong graphics: finer gear follows while he already walks
window.intro = { step(dt, walk = 1, time = 1) { shared.uTime.value += dt * time; dist += suit.speed * dt * walk; suit.update(dt * walk); apply(progress); draw(); }, go, gpu, low, info: () => ({ fps: Math.round(1000 / slow), scale, ratio: renderer.getPixelRatio(), progress, tris: renderer.info.render.triangles }), hold(p, t = null) { renderer.setAnimationLoop(null); progress = goal = p; if (t !== null) { shared.uTime.value = t; dist = t * suit.speed; suit.phase = (0.08 + t / suit.head.period) % 1; look.x = look.y = 0; for (let i = 0; i < 40; i++) { suit.update(1 / 60); } ships.update(t); } apply(p); post.fresh = true; for (let i = 0; i < 12; i++) draw(); }, run() { last = performance.now(); renderer.setAnimationLoop(frame); }, scene, camera, renderer, post, suit, meadow, field, tread, shared, lean, look, land };
