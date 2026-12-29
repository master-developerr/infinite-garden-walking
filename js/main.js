// The opening. Two pictures taken apart into layers, and a flight through the flowers from one to the other: first the walk through the meadow, then the astronaut beside the numbers.
// Every layer is a photograph on its own plane (three.js); the pointer, a tilted phone and the scrollbar move near things further than far ones. All colours are mixed as they are seen on the screen, so nothing is converted.
import * as THREE from 'three';
import { walk } from './walk.js';

const $ = (s) => document.querySelector(s), stage = $('#stage'), hero = $('#hero'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const renderer = new THREE.WebGLRenderer({ canvas: stage, antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '', low = /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu) || matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.05, 40), near = { uTime: { value: 0 }, uSize: { value: new THREE.Vector2(1, 1) }, uDay: { value: 0 } };

// ------------------------------------------------------------------ the sky, the same behind both pictures: pale blue above, cream towards the ground, a little cloud. uDay: 0 for the walk, 1 for the numbers, where it is lighter on the right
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

// the walk: a film with its own cut-out underneath. The old sky was evened out to grey and is replaced by ours; the ground slides under the pointer, he stays one piece. Left and right of the film the meadow goes on
const meadow = layer(1, `${SKY} uniform sampler2D tFilm; uniform vec2 uLean, uPx; uniform float uHim;
  float fold(float x) { return .009 + .982 * (1. - abs(1. - abs(x))); }
  vec3 at(vec2 u) { return texture(tFilm, vec2(fold(u.x), .5 + .5 * clamp(u.y, .003, .997))).rgb; }
  void main() {
    vec2 u = vUv; float y = 1. - u.y, body = (1. - smoothstep(.10, .17, abs(u.x - uHim))) * (1. - smoothstep(.80, .95, y)), near = mix(pow(smoothstep(.5, 1.05, y), 1.3), .42, body); u -= uLean * near;
    vec3 c = at(u); float own = smoothstep(.03, .97, texture(tFilm, vec2(fold(u.x), .5 * clamp(u.y, .003, .994))).r);
    vec3 crisp = clamp(c + (c - .25 * (at(u + vec2(uPx.x, 0.)) + at(u - vec2(uPx.x, 0.)) + at(u + vec2(0., uPx.y)) + at(u - vec2(0., uPx.y)))) * .75, 0., 1.);
    float l = dot(crisp, vec3(.3, .59, .11)); crisp = mix(vec3(l), crisp, 1.14) * vec3(1.035, 1.005, .985); crisp += .05 * crisp * (1. - crisp);
    float haze = smoothstep(.68, .545, y) * (1. - body) * .30; crisp = mix(crisp, vec3(.985, .90, .83), haze);
    gl_FragColor = vec4(mix(sky(gl_FragCoord.xy) * min(c / .8392, 1.06), crisp, own) + grain(gl_FragCoord.xy), 1.);
  }`, { tFilm: val(null), uLean: val(new THREE.Vector2()), uPx: val(new THREE.Vector2(1 / 1296, 1 / 736)), uHim: val(0.694) });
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

// little dots of the three colours drift around the walk, as the dot of the i does everywhere on the page
const M = 15, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 aAt; uniform float uTime, uShow, uDot, uTall; uniform vec2 uLean; varying float vK, vA; void main() { vec2 p = aAt.xy + vec2(sin(uTime * .21 + aAt.z * 9.), sin(uTime * .33 + aAt.z * 23.)) * .035 + uLean * aAt.w; vK = aAt.z; vA = uShow * (uTall > .5 ? 1. - smoothstep(.05, .2, p.y) : 1.); gl_Position = vec4(p, 0., 1.); gl_PointSize = uDot * (.4 + aAt.w); }', fragmentShader: 'precision highp float; varying float vK, vA; void main() { float d = length(gl_PointCoord - .5) * 2., a = (1. - smoothstep(.72, 1., d)) * vA; vec3 c = vK < .5 ? vec3(.953, .424, .298) : vK < .8 ? vec3(.984, .725, .486) : vec3(.93, .40, .60); gl_FragColor = vec4(c * a, a); }', uniforms: { ...near, uShow: val(0), uDot: val(8), uTall: val(0), uLean: val(new THREE.Vector2()) }, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
{ let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; dust.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); dust.geometry.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(Array.from({ length: M }, () => { const x = r() * 1.9 - 0.95; return [x, x < 0.12 ? -0.35 - r() * 0.4 : x > 0.42 ? 0.36 + r() * 0.45 : r() * 0.9 - 0.1, r(), r() * r()]; }).flat()), 4)); dust.frustumCulled = false; dust.renderOrder = 4; scene.add(dust); }

// ------------------------------------------------------------------ where everything stands, in pixels of the page. hs: the height that shows while the bars of a phone are there
const small = document.createElement('i'); small.id = 'small'; hero.append(small); const size = { w: 1, h: 1, hs: 1, tall: false, narrow: false }, look = { x: 0, y: 0 }, lean = { x: 0, y: 0 }; let scale = 1, fly = 0, open = 0;
const best = () => Math.min(devicePixelRatio, low ? 1.5 : 2, 3200 / Math.max(size.w, size.h)), place = (mesh, x, y, w, h, zoom = 1, fx = 0, fy = 0) => { x = fx + (x - fx) * zoom; y = fy + (y - fy) * zoom; w *= zoom; h *= zoom; mesh.material.uniforms.uRect.value.set((x + w / 2) / size.w * 2 - 1, 1 - (y + h / 2) / size.h * 2, w / size.w, h / size.h); };
function resize(w = hero.clientWidth, h = $('#scene').clientHeight) { size.w = w; size.h = h; size.hs = Math.min(h, small.offsetHeight || h); size.narrow = w / size.hs < 0.8 || w <= 700; camera.aspect = w / h; camera.updateProjectionMatrix(); const r = best() * scale; renderer.setPixelRatio(r); renderer.setSize(w, h, false); near.uSize.value.set(Math.floor(w * r), Math.floor(h * r)); dust.material.uniforms.uDot.value = clamp(w / 90, 7, 16) * r; dust.material.uniforms.uTall.value = +size.narrow; const t = w / h < 0.8; if (t !== size.tall || !film.src) { size.tall = t; pick(); } }
function pose() {
  const { w, h, hs, tall, narrow } = size, pw = tall ? 720 : 1296, ph = 736, cx = tall ? 0.458 : 0.694, k = fly, a = k < 0.5, lx = look.x, ly = look.y; sky.visible = meadow.visible || !a; meadow.visible = a; land.visible = him.visible = !a; near.uDay.value = a ? 0 : 1;
  if (a) {       // the walk. While the writing arrives the camera looks a little lower on wide screens, a little higher on phones, to make room
    const rest = tall ? 0.16 * hs : 0.115 * hs, said = tall ? 0.27 * hs : 0.165 * hs, top = mix(rest, said, soft(0, 1, open)), s = Math.max(w * 1.05 / (pw * (tall ? 1 : 1.24)), (h * 1.06 - Math.min(rest, said)) / ph, tall ? 0 : w * 0.96 / pw * Math.min(1, h * 1.35 / (w * 0.5625))), W = pw * s, H = ph * s, e = soft(0, 0.55, k); let x = tall ? clamp(w / 2 - cx * W, w * 1.03 - W, -0.03 * w) : Math.min((narrow ? 0.6 : 0.665) * w - cx * W, -0.03 * w);
    const way = film.duration ? film.currentTime / film.duration * 24 : 0, i = Math.floor(way) % 24, stray = going ? mix(WEAVE[i], WEAVE[i + 1], way % 1) * s * (tall ? 0.85 : 0.55) : 0; x -= stray; const x0 = tall ? x : x - 0.25 * W, W0 = tall ? W : W * 1.5; sheet(tall); place(meadow, x0 - lx * W * 0.004, top + ly * 5, W0, H, 1 + e * e * 1.5 + k * 0.12, x + cx * W, top + H * 0.66); meadow.material.uniforms.uLean.value.set(lx * 0.013, ly * -0.012); meadow.material.uniforms.uHim.value = cx; meadow.material.uniforms.uPx.value.set(1 / pw, 1 / ph);
  } else {       // the numbers. He comes in from the side and settles, slower than the hill behind him
    const q = 1 - soft(0.46, 1, k), u = hs / 900, wide = land.material.uniforms.tMap.value?.image.width > 1000, lw = wide ? 1600 : 680, lh = 500; let s, x, y;
    if (narrow) { y = hs * 0.215; s = Math.max((h * 1.05 - y) / lh, w * 1.1 / (wide ? 700 : 680)); x = -(wide ? 180 : 60) * s; } else { s = Math.max(w * 1.05 / 1600, u); y = h * 1.025 - lh * s; x = (w - lw * s) / 2; if (!wide) { s = w * 1.05 / lw; y = h * 1.025 - lh * s; x = -w * 0.025; } }
    place(land, x - lx * 5, y + ly * 4, lw * s, lh * s, 1 + q * 0.42, w * 0.32, h * 0.6); land.material.uniforms.uLean.value.set(lx * 0.007, ly * -0.009);
    const sway = Math.sin(near.uTime.value * 0.7) * 2.2, tw = narrow ? Math.min(w * 0.62, hs * 0.37) : Math.min(404 * u, w * 0.31), th = tw * 2042 / 1070, tx = narrow ? -w * 0.155 : 36 * u, ty = narrow ? hs * 0.125 : 170 * u; him.material.uniforms.uFade.value = narrow ? 0.34 : 0.001; place(him, tx - lx * 15 - q * w * 0.1, ty + ly * 7 + sway, tw, Math.max(th, 1), 1 + q * 0.62, w * 0.1, h * 0.55);
  }
  blossoms.visible = k > 0.001 && k < 0.999; blossoms.material.uniforms.uFly.value = k; const v = 1 - Math.abs(k - 0.5) / 0.21; veil.visible = v > 0; veil.material.uniforms.uVeil.value = clamp(v * 1.5); veil.material.uniforms.uFly.value = k; const show = a ? soft(0.2, 1, open) * (1 - soft(0, 0.2, k)) : 0; dust.visible = show > 0; dust.material.uniforms.uShow.value = show * 0.9; dust.material.uniforms.uLean.value.set(-lx * 0.05, -ly * 0.05);
}
// the astronaut weaves a little on the way; the camera follows, though not entirely (pixels of the film, over one round of it)
const WEAVE = [0, -7, -16, -28, -41, -52, -60, -67, -70, -72, -71, -68, -64, -58, -50, -41, -32, -23, -14, -6, -1, 3, 4, 4, 0];
// on wide screens the plane is half as wide again as the film, and the film goes on mirrored at both ends
const wideQuad = quad.clone(); { const uv = wideQuad.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 1.5 - 0.25); } const sheet = (tall) => { meadow.geometry = tall ? quad : wideQuad; };

// ------------------------------------------------------------------ the film: begins with a still picture of its first moment, and moves as soon as the browser lets it
const film = document.createElement('video'); film.muted = film.loop = film.playsInline = true; film.preload = 'auto'; film.setAttribute('muted', ''); film.setAttribute('playsinline', ''); const reel = new THREE.VideoTexture(film); reel.generateMipmaps = false; const url = (p) => new URL(p, import.meta.url).href, first = {}; let going = false;
function pick() { film.src = url(size.tall ? '../media/walk-tall.mp4' : '../media/walk.mp4'); going = false; const n = size.tall ? 'walk-tall' : 'walk'; meadow.material.uniforms.tFilm.value = first[n] || null; if (!first[n]) picture(n).then((t) => { first[n] = t; if (!going) meadow.material.uniforms.tFilm.value = t; }); if (ready) play(); }
const play = () => { if (seen && fly < 0.5 && !document.hidden) film.play().catch(() => {}); else film.pause(); }; film.addEventListener('playing', () => { const on = () => { going = true; meadow.material.uniforms.tFilm.value = reel; }; film.requestVideoFrameCallback ? film.requestVideoFrameCallback(on) : setTimeout(on, 60); });
for (const e of ['pointerup', 'focus', 'scrollend']) addEventListener(e, () => { if (ready && film.paused) play(); }, { passive: true }); document.addEventListener('visibilitychange', () => { if (ready) play(); });

// parallax: pointer, or a tilted phone, on top of a slow drift
addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { lean.x = e.clientX / innerWidth * 2 - 1; lean.y = 1 - e.clientY / innerHeight * 2; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { lean.x = lean.y = 0; }); let level = null;
addEventListener('deviceorientation', (e) => { if (e.gamma === null || matchMedia('(pointer: fine)').matches) return; level ??= [e.gamma, e.beta]; level[0] += (e.gamma - level[0]) * 0.01; level[1] += (e.beta - level[1]) * 0.01; lean.x = clamp((e.gamma - level[0]) / 22, -1, 1); lean.y = clamp((e.beta - level[1]) / 22, -1, 1); });

let last = 0, slow = 16, warm = 0, ceiling = 1, seen = true, ready = false, spot = 0, moved = 0;
function advance(dt) { near.uTime.value += dt; const l = 1 - Math.exp(-dt * 2.4), t = near.uTime.value; look.x += (lean.x * 0.85 + 0.42 * Math.sin(t * 0.21) - look.x) * l; look.y += (lean.y * 0.85 + 0.25 * Math.sin(t * 0.16) - look.y) * l; const was = fly < 0.5; fly = walk.fly; open = walk.open; if (was !== fly < 0.5) play(); film.playbackRate = clamp(0.62 + walk.rate * 0.24, 0.8, 1.7); }
const draw = () => { pose(); renderer.render(scene, camera); };
function frame(now) {
  const raw = now - last; last = now; advance(Math.min(raw / 1000, 0.05)); if (scrollY !== spot) { spot = scrollY; moved = now; }       // a new size costs a moment, so it is only ever taken while the page stands still
  if (raw < 300 && now - moved > 400 && ++warm > 30) { slow = slow * 0.95 + raw * 0.05; if (slow > 21 && scale > 0.55) { scale *= 0.88; ceiling = scale; slow = 16; warm = 0; resize(); } else if (warm > 240 && slow < 17.4 && scale < ceiling - 0.01) { scale = Math.min(ceiling, scale * 1.1); warm = 0; resize(); } } draw();
}
function run() { if (!ready) return; last = performance.now(); warm = 0; renderer.setAnimationLoop(seen ? frame : null); play(); }       // out of sight: everything rests
new IntersectionObserver((all) => { const now = all.at(-1).isIntersecting; if (now !== seen) { seen = now; run(); } }, { rootMargin: '-1px' }).observe(hero);

// ------------------------------------------------------------------ loading. A dropped connection is tried again
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), again = async (f) => { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (i === 3) throw e; await wait(600 * 2 ** i); } } }, loader = new THREE.TextureLoader();
async function picture(n, cut) { const t = await again(() => loader.loadAsync(url(`../images/scene/${n}.webp`))); t.colorSpace = THREE.NoColorSpace; if (cut) { t.premultiplyAlpha = true; t.anisotropy = 2; } else { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.needsUpdate = true; return t; }
resize(); const s = size.narrow && size.w * Math.min(devicePixelRatio, 2) < 1000 ? '-s' : ''; let done = 0; const step = (p, share) => p.then((v) => { done += share; walk.loaded = 0.08 + 0.8 * done; return v; });
const [,, hill, man, bloom] = await Promise.all([step(picture(size.tall ? 'walk-tall' : 'walk').then((t) => { first[size.tall ? 'walk-tall' : 'walk'] = t; if (!going) meadow.material.uniforms.tFilm.value = t; }), 0.25), step(Promise.race([new Promise((r) => { if (film.readyState > 3) r(); film.addEventListener('canplaythrough', r, { once: true }); film.addEventListener('error', r, { once: true }); }), wait(3500)]), 0.35), step(picture('land' + s, true), 0.12), step(picture('astronaut' + s, true), 0.18), step(picture('blossom', true), 0.1)]);
land.material.uniforms.tMap.value = hill; him.material.uniforms.tMap.value = man; blossoms.material.uniforms.tMap.value = bloom; for (const t of [hill, man, bloom]) renderer.initTexture(t);
await renderer.compileAsync(scene, camera); for (const k of [0.3, 0.7, 0.98, 0]) { fly = k; open = 1; draw(); walk.loaded += 0.02; await wait(16); } open = 0; draw(); walk.loaded = 1;       // both pictures and the flight are drawn once unseen, so that nothing has to be prepared while scrolling
new ResizeObserver(() => { if (hero.clientWidth === size.w && $('#scene').clientHeight === size.h) return; resize(); if (seen) draw(); }).observe(hero);
ready = true; document.documentElement.dataset.scene = 'ready'; run();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.intro = { gpu, low, film, walk, size, info: () => ({ fps: Math.round(1000 / slow), scale, ratio: renderer.getPixelRatio(), going, paused: film.paused }), hold(f, o = 1) { renderer.setAnimationLoop(null); fly = f; open = o; look.x = look.y = 0; draw(); }, run };       // for trying things out on this computer only
