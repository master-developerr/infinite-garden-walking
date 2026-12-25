// The mountains and the valley: a carved height field drawn on a fan that starts at the camera.
import * as THREE from 'three';
import { COMMON, SKY, hx, shared } from './common.js';
const NX = 1280, NZ = 1024, CELL = 7;
export async function makeLand(url, low) {
  const buf = await (await fetch(url)).arrayBuffer(), H = new Float32Array(buf, 0, NX * NZ), half = new Uint16Array(NX * NZ); for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(H[i]);
  const th = new THREE.DataTexture(half, NX, NZ, THREE.RedFormat, THREE.HalfFloatType); Object.assign(th, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  const tl = new THREE.DataTexture(new Uint8Array(buf, NX * NZ * 4), NX, NZ, THREE.RGBAFormat); Object.assign(tl, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  const A = low ? 320 : 900, R = low ? 230 : 640, pos = new Float32Array((A + 1) * (R + 1) * 3), ix = new Uint32Array(A * R * 6); let o = 0;
  for (let j = 0; j <= R; j++) { const r = 90 * (6700 / 90) ** (j / R); for (let i = 0; i <= A; i++) { const a = (i / A - 0.5) * 1.75; pos[o++] = Math.sin(a) * r; pos[o++] = r; pos[o++] = -Math.cos(a) * r; } } o = 0;
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; ix[o++] = a; ix[o++] = a + 1; ix[o++] = b; ix[o++] = b; ix[o++] = a + 1; ix[o++] = b + 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  const u = { ...shared, tHeight: { value: th }, tLand: { value: tl }, uEye: { value: new THREE.Vector3() } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
    vertexShader: `${COMMON} uniform sampler2D tHeight; uniform vec3 uEye; varying vec3 vP; varying vec2 vH; const vec2 SZ = vec2(${NX}.0, ${NZ}.0);
      void main() { vec2 p = vec2(position.x + uEye.x, -position.z + uEye.z); vH = vec2(p.x / ${CELL}.0 / SZ.x + 0.5, p.y / ${CELL}.0 / SZ.y); float h = textureLod(tHeight, vH + 0.5 / SZ, 0.0).r; vP = vec3(position.x, h - uEye.y, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP + vec3(cameraPosition.x, 0.85, cameraPosition.z), 1.0); }`,
    fragmentShader: `${COMMON}${SKY} uniform sampler2D tLand; uniform vec3 uEye; varying vec3 vP; varying vec2 vH;
      void main() { vec4 t = texture(tLand, vH); vec2 g = t.xy * 2.0 - 1.0; vec3 N = normalize(vec3(g.x, sqrt(max(0.05, 1.0 - dot(g, g))), g.y)); vec3 d = normalize(vP); float D = length(vP), h = vP.y + uEye.y; vec2 w = vec2(vP.x + uEye.x, vP.z - uEye.z);
        float alb0; vec3 n1 = texture(tNoise, w * 0.0041).xyz, n2 = texture(tNoise, w * 0.017).xyz; N = normalize(N + vec3(n1.x - 0.5, 0.0, n1.y - 0.5) * 0.8 + vec3(n2.x - 0.5, 0.0, n2.y - 0.5) * 0.7);
        float st = texture(tNoise, vec2(w.x * 0.0007 + w.y * 0.0004, h * 0.021)).r - 0.5, st2 = texture(tNoise, vec2(w.x * 0.0021, h * 0.071)).g - 0.5; float steep = smoothstep(0.97, 0.80, N.y); alb0 = 1.0 + (st * 1.1 + st2 * 1.3) * steep + (n2.z - 0.5) * 0.7; N = normalize(N + vec3(0.0, (st + st2) * 0.9 * steep, 0.0)); float flat_ = smoothstep(0.80, 0.95, N.y), low = smoothstep(20.0, -80.0, h); vec3 alb = mix(${hx('564f5a')}, ${hx('7c6460')}, n1.z); alb = mix(alb, ${hx('5d5a58')}, flat_ * 0.5);
        float bloom = smoothstep(0.49, 0.62, texture(tNoise, w * vec2(0.0016, 0.0034)).r * 0.6 + n1.y * 0.4) * flat_ * low; alb = mix(alb, ${hx('cf6a5c')}, bloom * 0.95);
        alb *= max(alb0, 0.25); float lit = t.z * max(dot(N, uSun), 0.0); vec3 c = alb * (uSunCol * lit * 2.1 + vec3(0.26, 0.23, 0.32) * (0.35 + 0.9 * t.w) * (0.65 + 0.35 * N.y)) ;
        // air: violet close by, peach far away, and thicker in the hollows
        float hollow = exp(-max(h + 80.0, 0.0) / 150.0), f = 1.0 - exp(-D * (0.00050 + 0.00036 * hollow)); float far = smoothstep(700.0, 4600.0, D); vec3 air = mix(${hx('62657c')}, ${hx('7b7b88')}, smoothstep(600.0, 1900.0, D)); air = mix(air, ${hx('9c9091')}, smoothstep(1700.0, 3300.0, D)); air = mix(air, ${hx('c29f96')}, smoothstep(3200.0, 5600.0, D)); air = mix(air, skyBase(vec3(d.x, max(d.y, 0.09), d.z)), 0.25 * far);
        float roll = textureLod(tNoise, vec2(w.x * 0.00055 + uTime * 0.0022, h * 0.0032 + D * 0.0004), 0.0).r; f = sat(f * (0.80 + 0.42 * roll) + 0.18 * hollow * smoothstep(0.45, 0.75, roll)); air *= 1.0 + 0.16 * pow(max(dot(d, normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0), 2.0);
        c = mix(c, air, f); gl_FragColor = vec4(c + glint(d) * 0.6 * f, 1.0); }` }));
  m.frustumCulled = false; m.renderOrder = 8; m.userData.eye = u.uEye.value; return m;
}
