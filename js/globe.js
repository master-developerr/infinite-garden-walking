// "From idea to launch": a planet of sand, so large that only its back is seen. Six things stand on it, one for each step, and the astronaut walks from one to the next.
// The whole planet turns under the boots. It follows the scrollbar directly; the legs go as fast as it turns. All sizes in metres.
import * as THREE from 'three';

const R = 8, STEP = 0.42, PHI = 65 * Math.PI / 180;       // STEP: the angle from one thing to the next; PHI: the astronaut walks to the right and a little towards us
const UP = new THREE.Vector3(0, 1, 0), AXIS = new THREE.Vector3(-Math.cos(PHI), 0, Math.sin(PHI));       // turning about AXIS brings what lies ahead up to the boots
const COLS = 8, ROWS = 4, FRAMES = COLS * ROWS, CYCLE = 1.32, REST = 9 / 32;       // CYCLE: metres for two steps
const INK = '#14213a', PAPER = '#ffffff', HUE = '#f36c4c', STEEL = '#fbb97c';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// the lie of the land: flat where the astronaut walks, dunes to both sides
const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }, noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t; return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };
const land = (n) => { const side = n.dot(AXIS) * R, off = soft(0.9, 2.6, Math.abs(side)); if (off <= 0) return 0; const a = noise(n.x * 3.1 + 5, n.y * 3.1, n.z * 3.1), b = noise(n.x * 7 + 1, n.y * 7 + 3, n.z * 7), crest = 1 - Math.hypot(a * 2 - 1, 0.16); return off * (crest * crest * 0.72 + b * 0.05); };

export async function planet(canvas, { calm = false, base = './' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); renderer.setClearColor(0xffffff, 0); renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), ball = new THREE.Group(), sun = new THREE.Vector3(0.62, 0.62, 0.48).normalize(); camera.matrixAutoUpdate = false; scene.add(ball); ball.position.y = -R;
  const lamp = new THREE.DirectionalLight(0xfff4e4, 2.6); lamp.position.copy(sun).multiplyScalar(10); scene.add(lamp, new THREE.HemisphereLight(0xffffff, 0xe2c7a2, 2.0));
  const load = async (n) => { const t = new THREE.Texture(await new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }).loadAsync(base + n)); t.flipY = false; t.needsUpdate = true; return t; }, walk = await load('images/walk-desert.webp'); walk.colorSpace = THREE.NoColorSpace; walk.anisotropy = 4;

  // ---------------------------------------------------------------- the sand: broad light from the land itself, ripples and grains worked out for every dot, and the prints of the boots behind
  const uniforms = { uSun: { value: sun }, uAxis: { value: AXIS }, uAngle: { value: 0 }, uFade: { value: new THREE.Vector2(0, 1) } }, ground = new THREE.BufferGeometry(), n = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), bump = (v, to) => to.copy(v).multiplyScalar(R + land(v)), pause = () => new Promise((r) => setTimeout(r, 0));
  // only the belt that ever comes into view: ALONG x ACROSS points, from behind the first thing to beyond the last
  const ALONG = 420, ACROSS = 132, FROM = 1.65, SPAN = FROM * 2 + STEP * 5, WIDE = 1.42, at = new Float32Array((ALONG + 1) * (ACROSS + 1) * 3), nor = at.slice(), face = [], p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), e = 0.012; let rested = performance.now();
  for (let i = 0, k = 0; i <= ALONG; i++) {
    const a = FROM - SPAN * i / ALONG, flat = UP.clone().applyAxisAngle(AXIS, a);
    for (let j = 0; j <= ACROSS; j++, k += 3) {
      const c = (j / ACROSS * 2 - 1) * WIDE; n.copy(flat).multiplyScalar(Math.cos(c)).addScaledVector(AXIS, Math.sin(c)); t.crossVectors(AXIS, flat); b.crossVectors(n, t); bump(n, p0); bump(t.multiplyScalar(e).add(n).normalize(), p1).sub(p0); bump(b.multiplyScalar(e).add(n).normalize(), p2).sub(p0); p1.cross(p2).normalize(); if (p1.dot(n) < 0) p1.negate();
      p0.toArray(at, k); p1.toArray(nor, k); if (i < ALONG && j < ACROSS) { const o = i * (ACROSS + 1) + j, q = o + ACROSS + 1; face.push(o, q, o + 1, o + 1, q, q + 1); }
    }
    if (performance.now() - rested > 7) { await pause(); rested = performance.now(); }
  }
  ground.setAttribute('position', new THREE.BufferAttribute(at, 3)); ground.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); ground.setIndex(face); ball.add(new THREE.Mesh(ground, new THREE.ShaderMaterial({ uniforms, transparent: true, side: THREE.DoubleSide, vertexShader: 'varying vec3 vG, vL, vW; void main() { vL = position; vG = normal; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `precision highp float; varying vec3 vG, vL, vW; uniform vec3 uSun, uAxis; uniform float uAngle; uniform vec2 uFade;
    float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
    void main() { vec3 up = vec3(0., 1., 0.), east = normalize(cross(up, uAxis)); float side = dot(vL, uAxis), round_ = atan(dot(vL, east), dot(vL, up)), way = round_ * ${R.toFixed(1)};       // side, way: metres across the path and along it
      vec2 q = vec2(way, side); float bend = n2(q * .8) * 5. + n2(q * 2.3) * 1.3, d = length(vW - cameraPosition), px = max(fwidth(way), fwidth(side)), wave = q.x * 15. + q.y * 6. + bend * 2.2, rip = cos(wave) * smoothstep(.16, .03, px) * (.45 + .55 * n2(q * .6 + 9.)) * .20, grain = (n2(q * 95.) - .5) * smoothstep(.02, .004, px);
      vec3 along = normalize(cross(uAxis, normalize(vL))), N = normalize(vG - along * rip + uAxis * rip * .35);
      float foot = 0., walked = way - uAngle * ${R.toFixed(1)}; if (walked < .1 && walked > -7.) { float k = way / ${(CYCLE / 2).toFixed(3)}, c = floor(k + .5), which = mod(c, 2.) * 2. - 1.; vec2 f = vec2((k - c) * ${(CYCLE / 2).toFixed(3)}, side - which * .12); float r = length(f / vec2(.17, .075)); foot = (1. - smoothstep(.75, 1.05, r)) * smoothstep(-7., -2., walked); N = normalize(N + along * f.x * -5. * smoothstep(.6, .95, r) * (1. - smoothstep(.95, 1.35, r)) * smoothstep(-7., -2., walked)); }
      float s = sin(uAngle), co = cos(uAngle); vec3 W = N * co + cross(uAxis, N) * s + uAxis * dot(uAxis, N) * (1. - co);
      float lit = dot(W, uSun), l = smoothstep(-.15, .95, lit); vec3 c = mix(vec3(.700, .570, .450), vec3(.952, .858, .725), l); c *= 1. + grain * .10; c *= 1. - foot * .16;
      vec3 p = vW; float sh = exp(-(pow((p.x + .10) * 2.6, 2.) + pow((p.z + .06) * 3.4, 2.) + p.y * p.y * 2.)); vec2 off = vec2(-.79, -.61); float t = dot(p.xz, off), o = abs(dot(p.xz, vec2(-off.y, off.x))); sh = max(sh, smoothstep(.0, .15, t) * smoothstep(2.6, .4, t) * smoothstep(.26, .10, o) * .9 * smoothstep(-1., -.3, p.y)); c *= 1. - .40 * sh;
      float far = smoothstep(2., 9., length(p.xz)) * .35; c = mix(c, vec3(.985, .955, .905), far); gl_FragColor = vec4(c, smoothstep(uFade.x, uFade.y, gl_FragCoord.y)); }` })));

  // ---------------------------------------------------------------- the six things, in the ink, coral and apricot of the page, on white
  const paint = (color, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness }), ink = paint(INK), paper = paint(PAPER, 0.6), hue = paint(HUE), steel = paint(STEEL, 0.35);
  const box = (w, h, d, r = 0.05) => { const x = w / 2, y = h / 2, s = new THREE.Shape(); r = Math.min(r, x * 0.98, y * 0.98); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return solid(s, d); };
  const solid = (s, d) => { const b = Math.min(0.02, d * 0.3); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 20 }).translate(0, 0, -d / 2 + b); };
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, round = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 48), facing = (o) => { o.rotation.x = Math.PI / 2; return o; };
  const MAKE = [
    (g) => { put(g, box(0.86, 1.12, 0.09, 0.07), paper, 0, 0.62); put(g, box(0.50, 0.13, 0.03, 0.05), hue, -0.09, 0.97, 0.05); for (let i = 0; i < 4; i++) put(g, box([0.64, 0.64, 0.64, 0.38][i], 0.055, 0.03, 0.027), ink, [0, 0, 0, -0.13][i], 0.74 - i * 0.14, 0.05); },       // the brief: a sheet
    (g) => { const s = new THREE.Shape(), w = 0.55, h = 0.36, r = 0.24; s.moveTo(-w + r, -h); s.lineTo(-0.24, -h); s.lineTo(-0.34, -h - 0.25); s.lineTo(0.02, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); put(g, solid(s, 0.2), hue, 0, 0.82); for (const x of [-0.24, 0, 0.24]) put(g, new THREE.SphereGeometry(0.066, 24, 16), paper, x, 0.82, 0.10); },       // the call: a speech bubble
    (g) => { [[0.56, hue], [0.41, paper], [0.27, hue], [0.12, paper]].forEach(([r, m], i) => facing(put(g, round(r, 0.12), m, 0, 0.68, i * 0.022))); for (const x of [-0.26, 0.26]) { const leg = put(g, round(0.03, 0.62), ink, x, 0.18, -0.12); leg.rotation.z = x * 0.7; } const a = put(g, round(0.022, 0.62), ink, 0.13, 0.80, 0.33); a.rotation.set(1.18, 0, -0.42); },       // the plan: a target, met
    (g) => { put(g, box(0.98, 0.62, 0.40, 0.10), paper, 0, 0.42); put(g, box(0.40, 0.18, 0.30, 0.06), ink, -0.10, 0.78); facing(put(g, round(0.25, 0.20), ink, 0.02, 0.42, 0.25)); facing(put(g, round(0.19, 0.10), steel, 0.02, 0.42, 0.33)); facing(put(g, round(0.145, 0.04), ink, 0.02, 0.42, 0.38)); put(g, new THREE.SphereGeometry(0.055, 24, 16), hue, 0.36, 0.60, 0.19); put(g, box(0.16, 0.08, 0.12, 0.03), hue, 0.32, 0.76); },       // the shoot: a camera
    (g) => { const p = [[0, 0.02], [0.17, 0.02], [0.23, 0.16], [0.27, 0.42], [0.25, 0.70], [0.17, 0.93]].map(([x, y]) => new THREE.Vector2(x, y)), nose = [[0.17, 0.93], [0.11, 1.05], [0.045, 1.14], [0, 1.17]].map(([x, y]) => new THREE.Vector2(x, y)); put(g, new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(30), 48), paper, 0, 0.14); put(g, new THREE.LatheGeometry(new THREE.SplineCurve(nose).getPoints(16), 48), hue, 0, 0.14); facing(put(g, round(0.115, 0.06), ink, 0, 0.74, 0.235)); facing(put(g, round(0.08, 0.05), steel, 0, 0.74, 0.255)); const f = new THREE.Shape(); f.moveTo(0, 0.42); f.quadraticCurveTo(0.26, 0.26, 0.27, -0.06); f.quadraticCurveTo(0.12, 0.05, 0, 0.05); for (let i = 0; i < 3; i++) { const a = -Math.PI / 6 + i * Math.PI * 2 / 3, o = new THREE.Group(); put(o, solid(f, 0.07), hue, 0.20, 0.16); o.rotation.y = a; g.add(o); } g.rotation.z = -0.1; },       // the launch: a rocket
    (g) => { [[0.34, steel], [0.62, ink], [1.02, hue]].forEach(([h, m], i) => put(g, box(0.27, h, 0.27, 0.05), m, -0.34 + i * 0.34, h / 2 + 0.02)); },       // the reading: three bars that climb
  ];
  // each stands beside the path, a little ahead of where the astronaut stops, turned to us and with its foot in the sand
  const things = MAKE.map((fill, k) => { const o = new THREE.Group(), g = new THREE.Group(), turned = new THREE.Quaternion().setFromAxisAngle(AXIS, -k * STEP - 0.165), way = UP.clone().applyAxisAngle(AXIS, -k * STEP - 0.165).multiplyScalar(Math.cos(0.055)).addScaledVector(AXIS, -Math.sin(0.055)); fill(g); g.rotation.y = 0.12; o.quaternion.copy(turned); o.position.copy(way).multiplyScalar(R - 0.02); o.add(g); ball.add(o); return o; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; void main() { float a = 1. - smoothstep(.1, 1., length(v)); gl_FragColor = vec4(.30, .20, .10, a * a * .42); }' })); things.forEach((o) => { const b = blob.clone(); b.position.set(-0.25, 0.035, -0.10); o.add(b); });

  // ---------------------------------------------------------------- the astronaut: 32 pictures of the walk, taken in the scene of the opening (tools/_studio.mjs)
  const F = { value: 0 }, HIGH = 2.0, him = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: { tWalk: { value: walk }, uF: F }, transparent: true, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `precision highp float; uniform sampler2D tWalk; uniform float uF; varying vec2 vUv; void main() { vec2 c = vec2(mod(uF, ${COLS}.), floor(uF / ${COLS}.)), u = clamp(vUv, .004, .996); gl_FragColor = texture2D(tWalk, vec2((c.x + u.x) / ${COLS}., 1. - (c.y + 1. - u.y) / ${ROWS}.)); }` }));
  him.scale.set(HIGH * (walk.image.width / COLS) / (walk.image.height / ROWS), HIGH, 1); him.renderOrder = 5; him.position.y = -0.045; scene.add(him);

  // ---------------------------------------------------------------- one step at a time
  let angle = 0, goal = 0, now = 0, last = 0, on = false, step = 0; const grown = things.map(() => 0);
  function pose(dt) {
    angle += (goal - angle) * (1 - Math.exp(-dt * 11));       // close behind the finger, only the jerks of a mouse wheel are taken out
    ball.quaternion.setFromAxisAngle(AXIS, angle); uniforms.uAngle.value = angle; F.value = Math.floor(((angle * R / CYCLE + REST) % 1 + 1) % 1 * FRAMES) % FRAMES;
    things.forEach((o, k) => { const want = k === step ? 1 : 0; grown[k] += (want - grown[k]) * (calm ? 1 : 1 - Math.exp(-dt * 7)); const sunk = soft(0.78, 1.25, angle / STEP - k); o.visible = sunk < 1; o.scale.setScalar(0.72 + 0.38 * grown[k]); o.children[0].position.y = (calm ? 0 : grown[k] * (0.035 + 0.035 * Math.sin(now * 1.6))) - sunk * 1.7; });       // the thing of this step is a little larger and floats; one that lies far behind has sunk into the sand
  }
  const draw = () => renderer.render(scene, camera);
  function frame(ms) { const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0); last = ms; now += dt; pose(dt); draw(); }
  const breath = () => new Promise((done) => setTimeout(done, 40)), touch = matchMedia('(pointer: coarse)').matches, small = /Intel(?!.*Arc)|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader/i.test((() => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; })()); let ready = false, wide0 = 0, tall0 = 0;
  // the boots stand on a fixed point of the screen; one metre is m pixels there
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (touch && w === wide0 && h <= tall0)) return; wide0 = w; tall0 = h; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.25 : 2)); renderer.setSize(w, h, false);
    const up = w < h * 0.9 || w <= 700, m = up ? Math.min(h * 0.155, w * 0.31) : Math.min(h * 0.185, w * 0.115), fx = up ? w * 0.34 : w * 0.60, fy = up ? h * 0.70 : h * 0.70, D = 34, tilt = 0.14, near = 1, k = near / D / m; camera.projectionMatrix.makePerspective(-fx * k, (w - fx) * k, fy * k, (fy - h) * k, near, 80); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.matrix.makeRotationX(-tilt).setPosition(0, Math.sin(tilt) * D, Math.cos(tilt) * D); camera.matrix.decompose(camera.position, camera.quaternion, camera.scale); camera.matrixWorld.copy(camera.matrix); camera.matrixWorldInverse.copy(camera.matrix).invert(); const r = renderer.getPixelRatio(); uniforms.uFade.value.set(0, h * r * 0.17); if (ready && !on) draw();
  }
  new ResizeObserver(resize).observe(canvas); resize(); pose(1); await breath(); await renderer.compileAsync(scene, camera); await breath(); renderer.initTexture(walk); await breath(); draw(); ready = true;
  return {
    turn(u, now_ = calm) { goal = u * STEP; step = Math.round(u); if (now_) { angle = goal; pose(1); draw(); } },       // u: 0 to 5, in steps
    run(v) { on = v && !calm; last = 0; renderer.setAnimationLoop(on ? frame : null); },
    renderer, look: () => ({ angle, step, tris: renderer.info.render.triangles }),
  };
}
