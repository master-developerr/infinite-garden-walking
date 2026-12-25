// Sky, planetary ring and the convoy of ships.
import * as THREE from 'three';
import { COMMON, SKY, FAR, hx, shared } from './common.js';

export function makeSky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(FAR * 0.9, 32, 16), new THREE.ShaderMaterial({ uniforms: shared, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `${COMMON}${SKY} varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 R = ringAt(d); float px = R.x < 3.0 ? fwidth(R.x) : 1.0; gl_FragColor = vec4(sky(d, px), 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 10; return m;
}

// picture position in the reference, length in picture pixels, tilt
const FLEET = [[484, 295, 30], [543, 335, 40], [409, 332, 24], [411, 356, 42], [248, 440, 28], [524, 395, 15], [556, 393, 14], [590, 403, 15], [543, 447, 13], [1010, 300, 26], [1120, 372, 38], [1260, 350, 20], [-210, 372, 30], [-330, 330, 18]];
export class Ships {
  constructor() {
    const pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28, a = -Math.PI / 2 + Math.PI * t, r = Math.cos(a) ** 0.72, y = Math.sin(a) * (t > 0.5 ? 0.17 : 0.12); pts.push(new THREE.Vector2(Math.max(r * 0.5, 0.0001), y * 0.95 + (r > 0.96 ? 0 : 0))); }
    const g = new THREE.LatheGeometry(pts, 48), n = FLEET.length; this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: shared,
      vertexShader: 'varying vec3 vN, vP, vL; varying float vId; void main() { vL = position; vId = float(gl_InstanceID); mat3 m = mat3(instanceMatrix); vN = normalize(m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])))); vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${COMMON}${SKY} varying vec3 vN, vP, vL; varying float vId;
        void main() { vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float r = length(vL.xz) * 2.0, a = atan(vL.z, vL.x), nl = max(dot(N, uSun), 0.0); vec3 alb = mix(${hx('4a4346')}, ${hx('7c6d6b')}, smoothstep(-0.05, 0.12, vL.y)); alb *= 0.85 + 0.3 * smoothstep(0.02, 0.0, abs(r - 0.62)) * 0.0 + 0.15;
          vec3 c = alb * (uSunCol * nl * 1.1 + skySoft(N) * (0.40 + 0.35 * N.y)) + skySoft(reflect(-V, N)) * (0.10 + 0.6 * pow(1.0 - max(dot(N, V), 0.0), 3.0)) + uSunCol * 0.7 * pow(max(dot(reflect(-V, N), uSun), 0.0), 24.0);
          c += vec3(1.0, 0.62, 0.38) * smoothstep(0.16, 0.0, length(vL.xz - vec2(0.36, 0.0)) ) * step(vL.y, 0.0) * 1.4;
          float hz = 0.20 + 0.32 * smoothstep(0.0, 9.0, vId) * step(vId, 8.5) + 0.2 * step(8.5, vId); gl_FragColor = vec4(mix(c, skyBase(-V) * 1.04, hz), 1.0); }` }), n);
    this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); this.update(0);
  }
  update(t) { // the convoy creeps along its own line, each ship riding its own slow swell
    FLEET.forEach(([x, y, l], i) => { const D = 700 + i * 60, k = D / 2074, go = 15 * Math.sin(t * 0.045 + i * 0.35) + 5 * Math.sin(t * 0.13 + i * 2.1), bob = 1.8 * Math.sin(t * 0.4 + i * 1.7); this.o.position.set((x - 368 + go * 0.86) * k, 0.85 + (800 - y - go * 0.5 + bob) * k, -D); this.o.rotation.set(0.24 + 0.05 * Math.sin(t * 0.3 + i), 0, -0.56 + 0.05 * Math.sin(t * 0.23 + i * 1.3)); this.o.scale.setScalar(l * k); this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); }); this.mesh.instanceMatrix.needsUpdate = true; }
}
