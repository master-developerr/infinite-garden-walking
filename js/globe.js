// "From idea to launch": a small round planet in three dimensions, grown over with grass. Six things stand on it, one for each step.
// Every step turns the whole planet by a sixth. It follows the scrollbar directly; he walks as fast as it turns. All sizes in metres.
import * as THREE from 'three';

const R = 1.8, SIXTH = Math.PI / 3, PHI = 25 * Math.PI / 180;       // PHI: he walks towards us and a little to the right
const UP = new THREE.Vector3(0, 1, 0), AHEAD = new THREE.Vector3(Math.sin(PHI), 0, Math.cos(PHI)), AXIS = new THREE.Vector3(-Math.cos(PHI), 0, Math.sin(PHI));       // turning about AXIS brings what lies ahead of him up to his feet
const COLS = 8, ROWS = 6, FRAMES = COLS * ROWS, CYCLES = 1.5, REST = 14 / 48;       // CYCLES: walk cycles for one sixth of the way round
const INK = '#14213a', PAPER = '#ffffff', HUE = '#f36c4c', STEEL = '#fbb97c';
const rnd = (() => { let s = 90210; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; }; })();

const GLSL = `precision highp float; uniform vec3 uSun, uAxis; uniform float uTime;
  float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // sunlight from the upper left, dim towards the underside, and the soft shadow he throws
  float light(vec3 n, vec3 P) { float s = dot(n, uSun), l = 0.74 + 0.50 * smoothstep(-0.35, 0.9, s); l *= mix(0.66, 1.0, smoothstep(-1.0, 0.0, n.y)); vec3 q = P - vec3(0.16, ${R.toFixed(2)}, -0.05); return l * (1.0 - 0.46 * exp(-(q.x * q.x * 5.0 + q.z * q.z * 9.0 + q.y * q.y * 3.0))); }`;

export async function planet(canvas, { calm = false, base = './' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); renderer.setClearColor(0xffffff, 0); renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 1, 60), ball = new THREE.Group(), sun = new THREE.Vector3(-0.48, 0.74, 0.47).normalize(); scene.add(ball);
  const lamp = new THREE.DirectionalLight(0xffffff, 2.5); lamp.position.copy(sun).multiplyScalar(10); scene.add(lamp, new THREE.HemisphereLight(0xffffff, 0xc4d2b4, 2.1));
  const tl = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), load = async (n) => { const t = new THREE.Texture(await tl.loadAsync(base + n)); t.flipY = false; t.needsUpdate = true; return t; }, walk = await load('images/walk.webp'); walk.colorSpace = THREE.NoColorSpace; walk.anisotropy = 4; walk.generateMipmaps = false; walk.minFilter = THREE.LinearFilter;
  const uniforms = { uSun: { value: sun }, uAxis: { value: AXIS }, uTime: { value: 0 } }, mat = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...o });

  // ---------------------------------------------------------------- where each thing stands
  const spots = Array.from({ length: 6 }, (_, k) => { const side = -0.50; return UP.clone().applyAxisAngle(AXIS, -k * SIXTH - 0.20).multiplyScalar(Math.cos(side)).addScaledVector(AXIS, Math.sin(side)).normalize(); });

  // ---------------------------------------------------------------- ground and grass
  ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(R, 24), mat(`${GLSL} varying vec3 vN, vW, vL; void main() { vL = normalize(position); vN = mat3(modelMatrix) * vL; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    `${GLSL} varying vec3 vN, vW, vL; void main() { float a = n3(vL * 9.0), b = n3(vL * 34.0), path = smoothstep(0.17, 0.10, abs(dot(vL, uAxis)) + (a - 0.5) * 0.05); vec3 c = mix(vec3(0.13, 0.34, 0.11), vec3(0.30, 0.56, 0.18), a * 0.6 + b * 0.4); c = mix(c, mix(vec3(0.72, 0.68, 0.46), vec3(0.88, 0.83, 0.62), b), path * 0.85); gl_FragColor = vec4(c * light(normalize(vN), vW), 1.0); }`)));
  // every plant is a flat picture that stands on the ground, points away from the middle and turns to face us; those behind the planet are not drawn
  const STAND = `attribute vec3 aN; attribute vec4 aK; varying vec3 vC; varying float vH, vL; void plant(vec2 q, float size, float lean) { vec3 n = normalize(mat3(modelMatrix) * aN), P = n * ${R.toFixed(2)}, V = normalize(cameraPosition - P); if (dot(n, V) < -0.22) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), V)), top = cross(V, right), rise = normalize(n - V * dot(n, V) * 0.86 + top * 0.30), s = normalize(cross(rise, V)); float r = (aK.y - 0.5) * lean, c = cos(r), d = sin(r); vec3 s2 = s * c + rise * d, r2 = rise * c - s * d;
    float wind = sin(uTime * 1.5 + dot(aN, vec3(4.0, 3.0, 5.0))) * 0.05 + sin(uTime * 2.7 + aK.y * 40.0) * 0.02; vec3 W = P + s2 * (q.x + wind * q.y) * size + r2 * (q.y - 0.05) * size + n * 0.05 * size; vH = q.y; vL = light(n, W); gl_Position = projectionMatrix * viewMatrix * vec4(W, 1.0); }`;
  const field = (geo, count, ok, vs, fs, kind) => { const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index); const N = [], K = [], v = new THREE.Vector3(); for (let i = 0; i < count; i++) { const y = 1 - 2 * (i + 0.5) / count, a = i * 2.399963 + rnd(-0.5, 0.5), s = Math.sqrt(1 - y * y); v.set(Math.cos(a) * s, y + rnd(-0.02, 0.02), Math.sin(a) * s).normalize(); if (!ok(v)) continue; N.push(v.x, v.y, v.z); K.push(rnd(0.72, 1.2), rnd(), rnd(), kind ? kind() : 0); } g.setAttribute('aN', new THREE.InstancedBufferAttribute(new Float32Array(N), 3)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 4)); g.instanceCount = N.length / 3; const m = new THREE.Mesh(g, mat(vs, fs, { side: THREE.DoubleSide })); m.frustumCulled = false; ball.add(m); };
  const tuft = new THREE.BufferGeometry(), tp = [], ti = []; for (let b = 0; b < 7; b++) { const x = (b - 3) * 0.10 + rnd(-0.03, 0.03), t = x * 2.1 + rnd(-0.12, 0.12), h = rnd(0.6, 1), o = tp.length / 3; tp.push(x - 0.035, 0, 0, x + 0.035, 0, 0, t, h, 0); ti.push(o, o + 1, o + 2); } tuft.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tuft.setIndex(ti);
  field(tuft, 11500, (n) => Math.abs(n.dot(AXIS)) * R > 0.17, `${GLSL}${STAND} void main() { float dry = n3(aN * 3.4 + 7.0); vC = mix(mix(vec3(0.16, 0.44, 0.14), vec3(0.36, 0.68, 0.22), aK.z), vec3(0.60, 0.80, 0.30), smoothstep(0.45, 0.8, dry) * 0.75); plant(position.xy, 0.19 * aK.x, 0.9); }`, `precision highp float; varying vec3 vC; varying float vH, vL; void main() { gl_FragColor = vec4(vC * (0.55 + 0.6 * vH) * vL, 1.0); }`);

  // ---------------------------------------------------------------- the six things, in the brand's navy, coral and peach on white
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
  const facingUs = new THREE.Quaternion().setFromUnitVectors(UP, spots[0]).slerp(new THREE.Quaternion(), 0.72), things = MAKE.map((make, k) => { const at = new THREE.Group(), g = new THREE.Group(), turned = new THREE.Quaternion().setFromAxisAngle(AXIS, -k * SIXTH); make(g); at.quaternion.copy(turned).multiply(facingUs); at.position.copy(spots[k]).multiplyScalar(R + 0.10); at.add(g); at.scale.setScalar(0.7); ball.add(at); return at; });

  // ---------------------------------------------------------------- him
  const F = { value: 0 }, HIGH = 1.98, him = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({ uniforms: { tWalk: { value: walk }, uF: F }, transparent: true, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `precision highp float; uniform sampler2D tWalk; uniform float uF; varying vec2 vUv; void main() { vec2 c = vec2(mod(uF, ${COLS}.0), floor(uF / ${COLS}.0)); vec4 t = texture2D(tWalk, vec2((c.x + vUv.x) / ${COLS}.0, 1.0 - (c.y + 1.0 - vUv.y) / ${ROWS}.0)); if (t.a < 0.03) discard; gl_FragColor = vec4(pow(t.rgb, vec3(1.12)) * mix(0.90, 1.0, vUv.y), t.a); }` }));
  him.scale.set(HIGH * (walk.image.width / COLS) / (walk.image.height / ROWS), HIGH, 1); him.position.y = R - 0.05; him.renderOrder = 5; scene.add(him);

  // ---------------------------------------------------------------- one step at a time
  let angle = 0, goal = 0, now = 0, last = 0, on = false, step = 0; const grown = things.map(() => 0);
  function pose(dt) {
    angle += (goal - angle) * (1 - Math.exp(-dt * 13));       // close behind the finger, only the jerks of a mouse wheel are taken out
    const idle = calm ? 0 : Math.sin(now * 0.6) * 0.012; ball.quaternion.setFromAxisAngle(AXIS, angle + idle); uniforms.uTime.value = now;
    F.value = Math.floor(((angle / SIXTH * CYCLES * 1 + REST) % 1 + 1) % 1 * FRAMES) % FRAMES; things.forEach((o, k) => { const want = k === step ? 1 : 0; grown[k] += (want - grown[k]) * (calm ? 1 : 1 - Math.exp(-dt * 8)); o.scale.setScalar(0.62 + 0.52 * grown[k]); });
  }
  const draw = () => renderer.render(scene, camera);
  function frame(ms) { const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0); last = ms; now += dt; pose(dt); draw(); }
  let ready = false; const breath = () => new Promise((done) => setTimeout(done, 40));       // built in small pieces, so that scrolling never stumbles over it
  const touch = matchMedia('(pointer: coarse)').matches; let wide0 = 0, tall0 = 0;
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || (touch && w === wide0 && h <= tall0)) return; wide0 = w; tall0 = h; renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; const tall = 6.15, wide = 5.15, half = Math.tan(11 * Math.PI / 180), d = Math.max(tall / 2 / half, wide / 2 / half / camera.aspect), tilt = 11 * Math.PI / 180; camera.position.set(0, 0.93 + Math.sin(tilt) * d, Math.cos(tilt) * d); camera.lookAt(0, 0.93, 0); camera.updateProjectionMatrix(); if (ready && !on) draw(); }
  new ResizeObserver(resize).observe(canvas); resize(); pose(1); await breath(); await renderer.compileAsync(scene, camera); await breath(); renderer.initTexture(walk);
  const parts = [...ball.children, him]; for (const o of parts) o.visible = false; for (const o of parts) { o.visible = true; await breath(); draw(); } ready = true;
  return {
    turn(u, now_ = calm) { goal = u * SIXTH; step = Math.round(u); if (now_) { angle = goal; pose(1); draw(); } },       // u: 0 to 5, in steps
    run(v) { on = v && !calm; last = 0; renderer.setAnimationLoop(on ? frame : null); },
    renderer, look: () => ({ angle, step, tris: renderer.info.render.triangles }),
  };
}
