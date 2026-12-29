// The opening. First the desert, a scene made entirely in code (js/desert.js); then, after a flight through flowers, the astronaut beside the numbers.
// The numbers are photographs on planes: the pointer, a tilted phone and the scrollbar move near things further than far ones. Their colours are mixed as they are seen on the screen, so nothing is converted.
import * as THREE from 'three';
import { walk } from './walk.js';
import { Desert, LENGTH } from './desert.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), hero = $('#hero'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: true, alpha: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false; renderer.setClearColor(new THREE.Color().setRGB(.992, .992, .990)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '', low = /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, wish = /[?&]4k\b/.test(location.search), desert = new Desert(renderer, low, !low || wish), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 40), near = { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uDay: { value: 1 } };

// ------------------------------------------------------------------ the sky behind the numbers: pale blue above, cream towards the ground, a little cloud, lighter on the right
const SKY = /* glsl */ `
  uniform float uTime, uDay; uniform vec2 uSize;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float cloud(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  vec3 sky(vec2 px) {
    vec2 p = px / uSize; float h = 1. - p.y;
    vec3 a = mix(vec3(.780, .868, .945), vec3(.918, .938, .955), smoothstep(-.02, .36, h)); a = mix(a, vec3(.996, .936, .892), smoothstep(.22, .62, h)); a = mix(a, vec3(.996, .884, .816), smoothstep(.5, .78, h));
    vec3 b = mix(mix(vec3(.770, .850, .915), vec3(.905, .930, .950), smoothstep(0., .5, h)), vec3(.985, .975, .965), smoothstep(.18, .85, p.x + h * .25)); b = mix(b, vec3(.995, .945, .912), smoothstep(.4, .75, h));
    vec3 c = mix(a, b, uDay); vec2 q = vec2(px.x / uSize.y * 1.7 + uTime * .006 + uDay * 3., h * 4.6); float n = cloud(q) * .55 + cloud(q * 2.1 + 7.) * .3 + cloud(q * 4.3 + 3.) * .15;
    return mix(c, vec3(1., .990, .982), smoothstep(.5, .86, n) * (1. - smoothstep(.25, .6, h)) * .62);
  }
  float grain(vec2 px) { return (hash(px + fract(uTime) * 61.) - .5) * .016; }`;
const quad = new THREE.PlaneGeometry(2, 2), VERT = /* glsl */ `uniform vec4 uRect; varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(uRect.xy + position.xy * uRect.zw, 0., 1.); }`;
const layer = (order, fragmentShader, uniforms, transparent = false) => { const m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `precision highp float; varying vec2 vUv;\n${fragmentShader}`, uniforms: { ...near, uRect: { value: new THREE.Vector4(0, 0, 1, 1) }, ...uniforms }, transparent, premultipliedAlpha: true, depthTest: false, depthWrite: false })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
const val = (v) => ({ value: v }), sky = layer(0, `${SKY} void main() { gl_FragColor = vec4(sky(gl_FragCoord.xy) + grain(gl_FragCoord.xy), 1.); }`, {});

// the numbers: hillside, and in front of it the astronaut, large
const land = layer(2, `uniform float uTime; uniform sampler2D tMap; uniform vec2 uLean; void main() { float n = smoothstep(.72, 0., vUv.y); vec2 u = vUv - uLean * n; u.x += sin(uTime * 1.2 + u.x * 46. + u.y * 9.) * .0007 * n; gl_FragColor = texture(tMap, u); }`, { tMap: val(null), uLean: val(new THREE.Vector2()) }, true);
const him = layer(3, 'uniform sampler2D tMap; uniform vec3 uLight; uniform float uFade; void main() { vec4 c = texture(tMap, vUv) * smoothstep(0., uFade, vUv.y); gl_FragColor = vec4(c.rgb * uLight, c.a); }', { tMap: val(null), uFade: val(0.001), uLight: val(new THREE.Vector3(1.03, 1.03, 1.05)) }, true);

// ------------------------------------------------------------------ the flight: blossoms out of focus come towards the lens. In the middle one is so close that it is nothing but colour, and there the picture changes
const N = low ? 34 : 46, blossoms = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  vertexShader: /* glsl */ `attribute vec4 aAt; attribute vec3 aKind; uniform float uFly, uTime; varying vec2 vUv; varying float vA, vB;
    void main() { float d = aAt.z - uFly * 15.; vB = mix(3.6, 1.2, smoothstep(.6, 4., d)); vA = smoothstep(.22, .75, d) * (1. - smoothstep(5., 8., d)) * smoothstep(0., .07, uFly) * (1. - smoothstep(.9, 1., uFly)); float s = sin(aKind.y + uTime * .5 + uFly * aKind.z), c = cos(aKind.y + uTime * .5 + uFly * aKind.z); vec2 p = mat2(c, s, -s, c) * position.xy * aAt.w * vec2(1., .92);
      vUv = (uv + vec2(mod(aKind.x, 4.), 1. - floor(aKind.x / 4.))) / vec2(4., 2.); gl_Position = vA < .003 ? vec4(2., 2., 2., 1.) : projectionMatrix * vec4(aAt.xy + p + vec2(0., soft(uFly)), -max(d, .1), 1.); }`.replace('soft(uFly)', 'smoothstep(.1, .5, uFly) * .75 - smoothstep(.5, .95, uFly) * .5'),
  fragmentShader: 'precision highp float; uniform sampler2D tMap; varying vec2 vUv; varying float vA, vB; void main() { gl_FragColor = texture(tMap, vUv, vB) * vA; }', uniforms: { ...near, uFly: val(0), tMap: val(null) }, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }), N);
{ let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, at = new Float32Array(N * 4), kind = new Float32Array(N * 3); const deep = Array.from({ length: N }, (_, i) => 1.2 + 14 * (i + r()) / N).sort((a, b) => b - a); deep.forEach((d, i) => { const a = r() * 6.283, q = 0.25 + 1.5 * Math.sqrt(r()); at.set([Math.cos(a) * q * 1.5, Math.sin(a) * q * 0.8 - 0.55, d, 0.85 + r() * 0.9], i * 4); kind.set([Math.floor(r() * 8), (r() - 0.5) * 1.5, (r() - 0.5) * 1.1], i * 3); }); blossoms.geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); blossoms.geometry.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 3)); blossoms.frustumCulled = false; blossoms.renderOrder = 6; scene.add(blossoms); }       // far ones first, so near ones lie on top
const veil = layer(5, `${SKY} uniform float uVeil, uFly; void main() { vec2 p = (gl_FragCoord.xy - .5 * uSize) / uSize.y, q = p * 1.1 + vec2(uFly * 1.3, -uFly * 2.2); float n = cloud(q * 1.6 + 4.), m = cloud(q * 1.1 + 19.), r = length(p * vec2(.75, 1.)); vec3 c = mix(vec3(.957, .424, .298), vec3(.984, .725, .486), smoothstep(.25, .75, n)); c = mix(c, vec3(.93, .36, .56), smoothstep(.56, .9, m) * .4); c = mix(c, vec3(1., .86, .74), smoothstep(.62, .95, 1. - n) * .5); float a = smoothstep(0., 1., clamp(uVeil * 2.1 - (.35 + n * .55 - r * .35), 0., 1.)) * smoothstep(0., .12, uVeil); gl_FragColor = vec4((c + grain(gl_FragCoord.xy)) * a, a); }`, { uVeil: val(0), uFly: val(0) }, true);

// ------------------------------------------------------------------ where everything stands, in pixels of the page. hs: the height that shows while the bars of a phone are there
const small = document.createElement('i'); small.id = 'small'; hero.append(small); const size = { w: 1, h: 1, hs: 1, tall: false, narrow: false }, look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }; let scale = 1, fly = 0;
const best = () => { const all = 3840 / Math.max(size.w, size.h); return wish ? all : low ? Math.min(devicePixelRatio, 1.5, all) : Math.min(Math.max(devicePixelRatio, 2), all); }, place = (mesh, x, y, w, h, zoom = 1, fx = 0, fy = 0) => { x = fx + (x - fx) * zoom; y = fy + (y - fy) * zoom; w *= zoom; h *= zoom; mesh.material.uniforms.uRect.value.set((x + w / 2) / size.w * 2 - 1, 1 - (y + h / 2) / size.h * 2, w / size.w, h / size.h); };
function resize(w = hero.clientWidth, h = $('#scene').clientHeight) {
  const hs = Math.min(h, small.offsetHeight || h), other = w !== size.w || h !== size.h || hs !== size.hs; size.w = w; size.h = h; size.hs = hs; size.narrow = w / hs < 0.8 || w <= 700; camera.aspect = w / h; camera.updateProjectionMatrix(); const r = best() * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false); near.uSize.value.set(Math.floor(w * r), Math.floor(h * r)); if (other && desert.earth) { desert.resize({ ...size, narrow: size.narrow && w < hs * 1.2, foot: $('#say .lead').offsetTop }); } desert.sharp(r);
}
function pose() {
  const { w, h, hs, narrow } = size, k = fly, lx = look.x, ly = look.y; sky.visible = land.visible = him.visible = k >= 0.5;
  if (k >= 0.5) {       // the numbers. He comes in from the side and settles, slower than the hill behind him
    const q = 1 - soft(0.46, 1, k), u = hs / 900, wide = land.material.uniforms.tMap.value?.image.width > 1000, lw = wide ? 1600 : 680, lh = 500; let s, x, y;
    if (narrow) { y = hs * 0.215; s = Math.max((h * 1.05 - y) / lh, w * 1.1 / (wide ? 700 : 680)); x = -(wide ? 180 : 60) * s; } else { s = Math.max(w * 1.05 / 1600, u); y = h * 1.025 - lh * s; x = (w - lw * s) / 2; if (!wide) { s = w * 1.05 / lw; y = h * 1.025 - lh * s; x = -w * 0.025; } }
    place(land, x - lx * 5, y + ly * 4, lw * s, lh * s, 1 + q * 0.42, w * 0.32, h * 0.6); land.material.uniforms.uLean.value.set(lx * 0.007, ly * -0.009);
    const sway = Math.sin(near.uTime.value * 0.7) * 2.2, tw = narrow ? Math.min(w * 0.62, hs * 0.37) : Math.min(404 * u, w * 0.31), th = tw * 2042 / 1070, tx = narrow ? -w * 0.155 : 36 * u, ty = narrow ? hs * 0.125 : 170 * u; him.material.uniforms.uFade.value = narrow ? 0.34 : 0.001; place(him, tx - lx * 15 - q * w * 0.1, ty + ly * 7 + sway, tw, Math.max(th, 1), 1 + q * 0.62, w * 0.1, h * 0.55);
  }
  blossoms.visible = k > 0.001 && k < 0.999; blossoms.material.uniforms.uFly.value = k; const v = 1 - Math.abs(k - 0.5) / 0.21; veil.visible = v > 0; veil.material.uniforms.uVeil.value = clamp(v * 1.5); veil.material.uniforms.uFly.value = k;
}

const url = (p) => new URL(p, import.meta.url).href;
// parallax: pointer, or a tilted phone, on top of a slow drift
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { lean.x = lean.y = 0; }); let level = null;
addEventListener('deviceorientation', (e) => { if (e.gamma === null || matchMedia('(pointer: fine)').matches) return; level ??= [e.gamma, e.beta]; level[0] += (e.gamma - level[0]) * 0.01; level[1] += (e.beta - level[1]) * 0.01; lean.x = clamp((e.gamma - level[0]) / 22, -1, 1); lean.y = clamp((e.beta - level[1]) / 22, -1, 1); });

let last = 0, slow = 16, warm = 0, drawn = 0, full = 1, tired = 16, ceiling = 1, seen = true, ready = false, spot = 0, moved = 0;
function advance(dt) { near.uTime.value += dt; const l = 1 - Math.exp(-dt * 2.4), t = near.uTime.value; look.x += (lean.x * 0.85 + 0.42 * Math.sin(t * 0.21) - look.x) * l; look.y += (lean.y * 0.85 + 0.25 * Math.sin(t * 0.16) - look.y) * l; fly = walk.fly; if (walk.skip && desert.clock < LENGTH) { desert.seek(LENGTH); walk.skip = false; } if (walk.go && fly < 0.5) desert.update(dt, look, walk.rate); walk.time = desert.clock; }
const draw = () => { pose(); renderer.clear(); if (fly < 0.5) { desert.near = 1 + soft(0, 0.62, fly) * 5; desert.draw(look); } if (fly > 0.001) renderer.render(scene, camera); };
function frame(now) {
  const raw = now - last; last = now; advance(Math.min(raw / 1000, 0.05)); if (scrollY !== spot) { spot = scrollY; moved = now; }       // a new size costs a moment, so it is only ever taken while the page stands still
  // the words have come down and nobody scrolls: everything moves slowly now, so small graphics chips draw fewer pictures, but in full sharpness
  if (low && fly > 0.02 && fly < 0.98) { const swift = Math.min(full, Math.sqrt(1.15e6 / (size.w * size.h)) / best()); if (scale > swift + 0.04) { scale = swift; resize(); } draw(); return; }       // in the flight all is out of focus anyway
  if (low && (fly === 0 || fly === 1) && (desert.clock > LENGTH + 0.5 || fly) && now - moved > 400) {
    if (scale !== full) { scale = full; warm = 0; resize(); drawn = 0; } if (now - drawn < 23) return; const gap = now - drawn; drawn = now; if (gap < 300 && ++warm > 40) { tired = tired * 0.95 + gap * 0.05; if (tired > 42 && full > 0.5) { full *= 0.85; tired = 24; warm = 0; } } slow = 16; draw(); return;
  }
  if (raw < 300 && now - moved > 400 && ++warm > 30) { slow = slow * 0.95 + raw * 0.05; if (slow > 21 && scale > 0.5 && !wish) { scale = Math.max(0.5, scale * (low ? 0.88 : clamp(Math.sqrt(16 / slow), 0.55, 0.88))); ceiling = scale; slow = 16; warm = 0; resize(); } else if (warm > 240 && slow < 17.4 && scale < ceiling - 0.01) { scale = Math.min(ceiling, scale * 1.1); warm = 0; resize(); } } draw();
}
function run() { if (!ready) return; last = performance.now(); warm = 0; renderer.setAnimationLoop(seen && !calm ? frame : null); if (calm) draw(); }       // out of sight: everything rests
new IntersectionObserver((all) => { const now = all.at(-1).isIntersecting; if (now !== seen) { seen = now; run(); } }, { rootMargin: '-1px' }).observe(hero);

// ------------------------------------------------------------------ loading. A dropped connection is tried again
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), again = async (f) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i === 3) throw e; await wait(600 * 2 ** i); } } }, loader = (cut) => new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: cut ? 'premultiply' : 'none', colorSpaceConversion: 'none' });       // unpacked beside the page, so that nothing stops
async function picture(n, cut) { const t = new THREE.Texture(await again(() => loader(cut).loadAsync(url(`../images/scene/${n}.webp`)))); t.flipY = false; t.colorSpace = THREE.NoColorSpace; if (cut) t.anisotropy = 2; else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return t; }
const s = innerWidth <= 700 && innerWidth * Math.min(devicePixelRatio, 2) < 1000 ? '-s' : ''; let done = 0; const step = (p, share) => p.then((v) => { done += share; walk.loaded = 0.08 + 0.8 * done; return v; });
const wanted = calm ? null : Promise.all([picture('land' + s, true), picture('astronaut' + s, true), picture('blossom', true)]).then((all) => { [land, him, blossoms].forEach((m, i) => { m.material.uniforms.tMap.value = all[i]; }); return all; });       // needed only after the first scroll, so the desert does not wait for them
await step(again(() => desert.load()), 0.75); resize(); if (low && !calm && !wish) { scale = clamp(Math.sqrt(0.95e6 / (size.w * size.h)) / best(), 0.6, 1); resize(); } await step(desert.ready(), 0.25); if (calm || walk.skip) { desert.seek(LENGTH); walk.skip = false; walk.time = LENGTH; } draw(); walk.loaded = 1;
if (wanted) wanted.then(async (all) => { while (walk.time < LENGTH + 0.8 && scrollY < 4) await wait(60); for (const t of all) { renderer.initTexture(t); warm = -30; await wait(30); } await renderer.compileAsync(scene, camera); const was = fly; for (const k of [0.3, 0.7, 0.98]) { fly = k; pose(); scene.visible = true; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.render(scene, camera); renderer.setScissorTest(false); warm = -30; slow = Math.min(slow, 16); await wait(30); } fly = was; if (s) return; const t = await again(() => loader(false).loadAsync(url('../textures/earth-4k.webp'))).catch(() => null); if (!t) return; while (scrollY > 4 && fly < 0.5 && fly > 0) await wait(100); const map = new THREE.Texture(t); map.flipY = false; map.colorSpace = THREE.NoColorSpace; map.anisotropy = 4; map.needsUpdate = true; renderer.initTexture(map); warm = -30; desert.surface(map); });       // when the rope has been pulled, or at the first scroll: drawn once into a single pixel, so that nothing has to be prepared while scrolling
let calmed = 0; new ResizeObserver(() => { if (hero.clientWidth === size.w && $('#scene').clientHeight === size.h) return; clearTimeout(calmed); calmed = setTimeout(() => { resize(); if (seen) draw(); }, 120); }).observe(hero);
ready = true; document.documentElement.dataset.scene = 'ready'; run();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.intro = { gpu, low, walk, size, desert, info: () => ({ fps: Math.round(1000 / slow), scale, ratio: renderer.getPixelRatio(), clock: desert.clock }), hold(f, t = LENGTH) { renderer.setAnimationLoop(null); fly = f; look.x = look.y = 0; if (Math.abs(desert.clock - t) > 0.01) desert.seek(t); draw(); }, run };       // for trying things out on this computer only
