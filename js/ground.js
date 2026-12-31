// The ground the camel walks on: dunes that run by under it. Everything is drawn from one formula, so the ground can slide for ever; the camel stays where it is.
// Along the walk the dunes repeat every PERIOD metres, so the slide has no seam. Near the camel the sand is almost flat; further out the crests rise and wind.
import * as THREE from 'three';
import { fx } from './fx.js';

export const PERIOD = 48;
const soft = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const DUNE = /* glsl */ `
  const float K = 6.2831853 / ${PERIOD.toFixed(1)};
  float crest(float u) { return pow(.5 + .5 * sin(u - .9 * sin(u)), 1.8); }
  // p: along the walk (slid), depth. d: how far from the camel's lane
  float dune(vec2 p) {
    float d = max(-p.y - 1.2, 0.);
    float bend = sin(p.x * K * 2. + 1.3) * 3.2 + sin(p.x * K * 3. + 4.1) * 1.7 + sin(p.x * K * 5. + 2.2) * .8;
    float big = crest((p.y + bend) * .21 + sin(p.x * K) * .6) * (.16 + .085 * d) * smoothstep(5., 18., d);
    float mid = crest((p.y + bend * .55) * .43 + 1.7 + sin(p.x * K * 2.) * .4) * (.07 + .036 * d) * smoothstep(2., 8., d);
    float small = crest((p.y * .9 - p.x * .35 + bend * .3) * 1.05 + 2.4) * .045 * smoothstep(.8, 4., d) * (1. - smoothstep(14., 40., d));
    float swell = (sin(p.x * K * 4. + p.y * .31 + .7) * .5 + sin(p.x * K * 7. - p.y * .55) * .3 + .8) * .035;
    return big + mid + small + swell * smoothstep(0., 3., d + 1.2);
  }`;

export class Ground {
  constructor(grain, shade, sun, haze) {
    this.u = { tGrain: { value: grain }, uTime: { value: 0 }, uScroll: { value: 0 }, uFade: { value: 0 }, uSun: { value: sun }, uCenter: { value: 0 }, uOff: { value: 0 }, uFar: { value: 1 }, fxSoft: fx('shadow', 'Soft sun shadow', 1, 3), fxHaze: fx('haze', 'Haze: far dunes melt away', 1) };
    const m = new THREE.ShadowMaterial({ transparent: false }); m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uScroll; varying vec3 vW;\n${DUNE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 q = vec2(position.x + uScroll, position.z); transformed.y = dune(q); vW = vec3(position.x, transformed.y, position.z);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D tGrain; uniform float uTime, uScroll, uFade, uCenter, uOff, fxSoft, fxHaze; uniform vec3 uSun; varying vec3 vW;\n${DUNE}`).replace('#include <shadowmask_pars_fragment>', `#include <shadowmask_pars_fragment>\n${shade}`)
        .replace(/gl_FragColor = vec4\( color, opacity[^;]*;/, `vec2 p = vec2(vW.x + uScroll, vW.z); float away = max(-p.y, 0.), reach = .04 + away * .012, fine = 1. - smoothstep(18., 60., away);
          vec3 N = normalize(vec3(dune(p - vec2(reach, 0.)) - dune(p + vec2(reach, 0.)), 2. * reach, dune(p - vec2(0., reach)) - dune(p + vec2(0., reach)))) ;
          vec3 g0 = texture2D(tGrain, p * .021).rgb, g1 = texture2D(tGrain, p * vec2(.31, .62)).rgb, g2 = texture2D(tGrain, p * 1.9).rgb;
          // wind ripples run across the dune: fine ridges that bend with the noise, gone in the distance
          float rip = sin((p.y * 9. + p.x * 2.1) + (g0.r - .5) * 13. + (g1.g - .5) * 4.), rip2 = sin((p.y * 23. - p.x * 4.) + (g1.r - .5) * 9.);
          vec2 slope = vec2((g2.r - .5) * .55 + rip2 * .05, rip * .22 + (g1.b - .5) * .30) * fine * (1. - .45 * smoothstep(0., 3., -vW.z)) * (.55 + .45 * smoothstep(-3., 6., -vW.z) + .0);
          N = normalize(N + vec3(slope.x * .40, 0., slope.y * .62));
          float lit = dot(N, uSun), light = max(lit, 0.), edge = smoothstep(-.22, .10, lit) * (1. - smoothstep(.10, .46, lit));
          vec3 tone = mix(vec3(.690, .545, .390), vec3(.745, .605, .450), g0.g) * (1. + ((g1.b - .5) * .07 + (g2.b - .5) * .05) * fine);
          vec3 sunC = tone * vec3(1.12, 1., .85) * light * 1.12, sky = tone * (mix(vec3(.46, .37, .29), vec3(.50, .53, .60), N.y * .5 + .5) * .66 + vec3(.20, .085, .025) * edge), col = sunC + sky;
          float sunny = fxSoft > .01 ? sunShade(fxSoft) : getShadowMask(); col = sky + sunC * mix(.0, 1., sunny);
          gl_FragColor = vec4(col, 1.);`)
        .replace('#include <fog_fragment>', `vec3 V = normalize(cameraPosition - vW - vec3(0., uOff, 0.)), c = gl_FragColor.rgb; float gone = max(-p.y, 0.);
          float haze = 1. - (1. - (1. - exp(-pow(gone / 46., 1.4))) * .93) * (1. - smoothstep(20., 62., gone) * fxHaze); c = mix(c, vec3(dot(c, vec3(.3, .59, .11))) * vec3(1.02, 1., .985), haze * .45 * fxHaze);
          { float melt = smoothstep(.020, -.017, V.y) * smoothstep(9., 22., gone) * .74 * fxHaze; haze = 1. - (1. - haze) * (1. - melt); } c = mix(c, vec3(.992, .992, .990), haze);
          c = mix(c, vec3(.992, .992, .990), smoothstep(.25, 1., uFade));
          gl_FragColor.rgb = c + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 160.;`);
    };
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  // rows get wider and further apart towards the horizon. half(z): the half width of the picture at depth z
  build(low, near, half, cx) {
    const nx = low ? 170 : 300, nz = low ? 130 : 230, pos = new Float32Array((nx + 1) * (nz + 1) * 3), index = new Uint32Array(nx * nz * 6); let v = 0, k = 0;
    for (let j = 0; j <= nz; j++) { const t = j / nz, z = near + 0.4 - (near + 85) * (0.10 * t + 0.90 * Math.pow(t, 3.1)), w = half(z) * 1.12 + 0.6; for (let i = 0; i <= nx; i++, v += 3) { pos[v] = cx + (i / nx * 2 - 1) * w; pos[v + 1] = 0; pos[v + 2] = z; } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; index.set([a, b, c, b, d, c], k); k += 6; }
    const g = this.mesh.geometry; g.dispose(); this.mesh.geometry = new THREE.BufferGeometry(); this.mesh.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3)); this.mesh.geometry.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(pos, (_, i) => (i % 3 === 1 ? 1 : 0)), 3)); this.mesh.geometry.setIndex(new THREE.BufferAttribute(index, 1));
    this.u.uCenter.value = cx; this.u.uFar.value = half(near - 40) * 1.12 + 0.6;
  }
  slide(metres) { this.u.uScroll.value = ((metres % PERIOD) + PERIOD) % PERIOD; }
}
