// The home screen: the astronaut rides a camel through the dunes. Everything is drawn from code: the camel (js/camel.js), the dunes that slide by under it (js/ground.js), the astronaut (js/suit.js).
// It builds on the desert of js/desert.js, which keeps the three views of the camera: the ride, the astronaut beside the numbers, the astronaut behind the service cards.
// Scrolling zooms from the whole camel into the astronaut; he stands up, the camel and the dunes sink away into the white page.
import * as THREE from 'three';
import { Desert as Base, LENGTH, V, clamp, mix, soft, SUN, FAR, STAND, lerp, SHADE, GRIP } from './desert.js';
import { Camel, SPEED } from './camel.js';
import { Ground } from './ground.js';

export { LENGTH };
const GY = -1.13, CAMX = -0.38, EYEH = 0.60, SEAT = 0.125, SUNR = V(-4.2, 7.0, 5.4).normalize();       // GY: where the sand lies, so that his hips on the seat are as high as when he stands. CAMX: the camel, so that the seat is above x = 0. EYEH: how high the camera is above the sand

// a cord from the halter to his hand: a thin tube that hangs a little in between
class Cord {
  constructor(r = 0.0075, n = 18, k = 6) {
    this.n = n; this.k = k; this.r = r; this.curve = new THREE.CatmullRomCurve3([V(), V(), V(), V()]); const g = new THREE.BufferGeometry(), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * k * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * k * 3), 3));
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = i * k + j, b = i * k + (j + 1) % k, c = a + k, d = b + k; idx.push(a, c, b, b, c, d); } g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6b2230, roughness: 0.55, metalness: 0 })); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
  }
  set(a, b, slack = 0.10) {
    const mid = a.clone().lerp(b, 0.5); mid.y -= slack; const mid2 = a.clone().lerp(b, 0.78); mid2.y -= slack * 0.55; this.curve.points = [a, mid, mid2, b]; const { n, k, r } = this, pos = this.mesh.geometry.attributes.position, up = V(0, 1, 0), t = V(), u = V(), v = V(), p = V();
    for (let i = 0; i <= n; i++) { const s = i / n; this.curve.getPointAt(s, p); this.curve.getTangentAt(s, t); u.crossVectors(t, up); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); v.crossVectors(t, u).normalize();
      for (let j = 0; j < k; j++) { const q = j / k * Math.PI * 2; pos.setXYZ(i * k + j, p.x + (u.x * Math.cos(q) + v.x * Math.sin(q)) * r, p.y + (u.y * Math.cos(q) + v.y * Math.sin(q)) * r, p.z + (u.z * Math.cos(q) + v.z * Math.sin(q)) * r); } }
    pos.needsUpdate = true; this.mesh.geometry.computeVertexNormals(); this.mesh.geometry.computeBoundingSphere();
  }
}

export class Desert extends Base {
  constructor(renderer, low, large) {
    super(renderer, low, large); this.gy = GY; this.dist = 0; this.back = 0; this.walk = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1; this.sink = 0;
    this.camel = new Camel(); this.camel.onStep = true; this.camel.fresh = {}; this.world = new THREE.Group(); this.world.add(this.camel.group); this.ground = new Ground(this.grain, SHADE, SUNR); this.sand.heaps = { ground: this.ground.mesh };       // the visor does not draw what the page already shows
    this.reins = [new Cord(), new Cord()]; this.day.copy(SUNR);
    const sun = this.sun; Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.7, bottom: -3.3, near: 1, far: 22 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(-0.3, 0.1, 0);
  }
  compose() {       // the headline takes its colours once the camel has settled into its walk
    const tl = this.tl = window.gsap.timeline({ paused: true }); tl.to(this.act, { hue: 1, duration: 1.7, ease: 'power1.inOut' }, 1.05).set({}, {}, LENGTH);
  }
  begin() { super.begin(); this.scene.add(this.world, this.ground.mesh, ...this.reins.map((c) => c.mesh)); this.sand.mesh.visible = false; this.earth.visible = false; this.rope.mesh.visible = false; }
  async load(progress) { await Promise.all([super.load(progress), this.camel.load()]); this.camel.update(0); this.world.position.set(CAMX, GY, 0); this.world.updateMatrixWorld(true); return this; }

  // where everything stands, in pixels of the page
  resize({ w, h, hs, narrow }) {
    const s = this.size = { w, h, hs, narrow }, L = this.letters;
    let em, left, b1, lead, gx, m, contact;
    if (narrow) { em = Math.min(0.145 * w, 0.105 * hs); left = Math.max(22, w * 0.06); b1 = Math.max(88, hs * 0.10) + 0.78 * em; m = Math.min(0.20 * hs, 0.225 * w); contact = 0.70 * hs; gx = w * 0.5 + 0.02 * m; }
    else { em = Math.min(0.07 * w, 0.108 * hs); left = Math.max(28, w * 0.056); b1 = Math.max(104, hs * 0.297); const wt = left + 4.75 * em + 0.03 * w; m = Math.min(0.22 * hs, (0.98 * w - wt) / 4.0); contact = 0.88 * hs; gx = clamp(0.56 * w, wt + 2.0 * m, 0.98 * w - 2.0 * m); }
    s.m = m; s.gx = gx; s.gy = contact + GY * m; s.em = em; s.cx = (w / 2 - gx) / m;
    const X = (px) => (px - gx) / m, Y = (py) => (s.gy - py) / m, root = document.querySelector('#say');
    L.layout([0, 1, 2].map((i) => ({ words: [i], left: X(left), base: Y(b1 + i * 0.98 * em) })), em / m, s);
    if (root) { const top = narrow ? contact + 0.05 * hs : b1 + 1.96 * em + 0.62 * em + 0.03 * hs; root.style.setProperty('--lead-top', `${top.toFixed(0)}px`); root.style.setProperty('--lead-left', `${left.toFixed(0)}px`); root.style.setProperty('--lead-w', `${(narrow ? w - 2 * left : Math.max(260, Math.min(480, gx - 1.9 * m - left - 10))).toFixed(0)}px`); }
    this.mirror.words(L, s); if (!this.mirror.board.parent) this.scene.add(this.mirror.board);
    this.views(arguments[0].cards || []); this.one = { at: V(0, 1.2, 0), turn: 0, tip: 0, far: FAR, m, x: gx, y: s.gy - 1.2 * m, aside: [s.cx, GY + EYEH - 1.2] };
    const top = this.sky = Y(0); this.high = Math.max(0.8, top - (L.low - em / m * 0.24));
    const ey = EYEH, t = ey / Math.max(0.2, GY + ey + (h - s.gy) / m); this.ground.build(this.low, FAR * (1 - t), (z) => (w / 2 / m) * (FAR - z) / FAR, s.cx); this.ground.u.uFar.value = 1e4; this.aim(0, 0); if (this.clock) this.seek(this.clock); else this.restart();
  }
  restart() {
    this.clock = 0; this.time = 0; this.dist = 0; this.back = this.walk ? SPEED * LENGTH / 2 : 0; this.tl.time(0); this.letters.reset(0); this.camel.phase = 0.12; this.camel.time = 0; this.camel.update(0); this.suit.trail.forEach((t) => { t.new = true; });
  }
  tick(dt, half = false) {
    this.clock += dt; this.time += dt; this.tl.time(Math.min(this.clock, LENGTH)); const a = this.a, r = this.walk * soft(0, LENGTH, this.clock), c = this.camel;
    this.dist += SPEED * r * dt; this.back = Math.max(0, this.back - SPEED * (this.walk - r) * dt); this.ease = r;
    c.walking = this.walk; this.sink = soft(0.30, 0.68, a) * 4.4; this.world.position.set(CAMX - this.back, GY - this.sink, 0); if (!half || this.a < 0.5) c.update(dt);
    this.world.updateMatrixWorld(true);
    if (!half && this.walk && this.sink < 0.3) for (const key of Object.keys(c.fresh)) if (c.fresh[key]) { c.fresh[key] = false; const f = c.leg[key].foot; if (f) this.puffs.blow(this.world.position.x + f.x, f.z, this.time, 2 + (Math.random() * 2 | 0), 0.42, this.world.position.y + 0.03); }
    if (!half) this.pose(); this.suit.flow(dt);
  }
  pose() {
    const t = this.time, a = this.a, c = this.camel, seat = c.at('seat'), breath = Math.sin(t * 1.7), sway = Math.sin(t * 0.52), hips = seat.clone().add(V(0.0, SEAT, 0)), yaw = -Math.PI / 2 + 0.05 * sway + 0.03 * Math.sin(t * 0.23);
    const ring = (n) => c.at(n), ringR = ring('ringR'), ringL = ring('ringL'), g = this.suit.grip;
    const leg = (k) => ({ at: hips.clone().add(V(0.13, -0.50, 0.34 * k)), yaw: yaw - 0.30 * k, pitch: -0.55, toe: 0.2 });
    const hold = (k) => hips.clone().add(V(0.46, 0.33, 0.21 * k)), p = {
      yaw, hips, tilt: [0.0, 0.03 * sway, 0.012 * Math.sin(t * 0.9)], chest: [-0.05 + 0.010 * breath, 0.07 * Math.sin(t * 0.31) + 0.02 * sway, 0.0], head: [0.02 + 0.03 * Math.sin(t * 0.6), 0.10 * Math.sin(t * 0.43) + 0.08 * Math.sin(t * 0.19), 0.02 * sway],
      feet: { R: leg(1), L: leg(-1) },
      hands: { R: { free: [0.05, 0.22, 0.32], hold: hold(1), along: V(1, -0.25, 0.1).normalize(), g: 1, shut: 0.85, open: 0, roll: 0, curl: GRIP }, L: { free: [0.05, 0.22, 0.32], hold: hold(-1), along: V(1, -0.25, -0.1).normalize(), g: 1, shut: 0.85, open: 0, roll: 0, curl: GRIP } } };
    if (a > 0) this.stand(p, breath); this.suit.pose(p);
    const show = a < 0.55 && this.sink < 1; this.reins.forEach((cord, i) => { cord.mesh.visible = show; if (show) cord.set(i ? ringL : ringR, g[i ? 'L' : 'R'], 0.07 + 0.03 * Math.sin(t * 1.9 + i)); });
  }
  draw(look) {
    this.look = look; const { a, b, day, ground } = this; this.aim(look.x, look.y); this.pose(); const open = a < 0.96;
    this.letters.draw(this.lift, this.act.hue, this.lens(), this.clock > 0 && a < 0.9, this.shine.value * (1 - soft(0.05, 0.4, a)));
    const k = this.suit.light, v = ground.u; k.uFace.value = this.now.turn; k.uSlide.value = 0.1 * this.dist; k.uHue.value = this.act.hue * (1 - soft(0, 0.4, a)); k.uSky.value = soft(0.2, 0.9, a);
    v.uTime.value = this.time; ground.slide(this.dist); v.uFade.value = soft(0.10, 0.70, a); ground.mesh.visible = open; ground.mesh.position.y = this.gy - this.sink; v.uOff.value = ground.mesh.position.y; this.camel.group.visible = a < 0.8;
    const paper = this.camel.paper; if (paper) paper.value = soft(0.28, 0.66, a); this.puffs.mesh.material.uniforms.uTime.value = this.time; this.puffs.mesh.material.uniforms.uDrift.value = SPEED * (this.ease ?? 1);
    this.sand.mesh.visible = false; this.wind.mesh.visible = false; this.earth.visible = false; this.rope.mesh.visible = false;
    const side = (t, x, y, z) => V(x * Math.cos(t) + z * Math.sin(t), y, -x * Math.sin(t) + z * Math.cos(t)).normalize(); day.copy(SUNR).lerp(side(this.two.turn, 0.62, 0.66, 0.42), soft(0.45, 0.95, a)).lerp(side(this.three.turn, -0.46, 0.80, 0.66), soft(0, 0.8, b)).normalize(); this.sun.position.copy(day).multiplyScalar(9).add(this.sun.target.position); this.sun.color.setRGB(1, mix(0.913, 0.985, soft(0.4, 1, a)), mix(0.791, 0.965, soft(0.4, 1, a))); this.sun.shadow.radius = mix(this.low ? 2.5 : 4, this.low ? 5 : 9, b); this.sun.target.position.x = mix(-0.3, 0, soft(0.2, 0.6, a));
    this.cards.forEach((c, i) => { const box = c.userData.box; c.visible = b > 0.02 && !!box; if (!c.visible) return; const lift = this.lifts[this.size.narrow ? 1 : i], at = this.spot(box.x, box.y + lift + box.h, this.gap), s = (this.now.far - this.gap) / this.now.far / this.now.m; c.matrix.copy(this.camera.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(at)).multiply(new THREE.Matrix4().makeScale(s, s, s)); c.matrixWorldNeedsUpdate = true; });
    const r = this.r, was = [r.toneMapping, r.outputColorSpace], n = this.frames = (this.frames ?? -1) + 1, sh = this.sun.shadow, all = !this.low || !n || this.clock === this.shown; sh.autoUpdate = false; if (all || n % 2 === 0) sh.needsUpdate = true; this.shown = this.clock;
    r.toneMapping = this.tone ?? THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; this.reflect(); if (this.after && this.level > 1) this.after.draw(); else r.render(this.scene, this.camera); [r.toneMapping, r.outputColorSpace] = was;
  }
}
