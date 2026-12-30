// What light does between things: mist that has depth.

export const PAPER = '.992, .992, .990';
// mist lying between the dunes: followed step by step along the line of sight, thinner with height, brighter where less mist stands between it and the sun
export const MIST = (steps) => /* glsl */ `
  float mist(sampler2D map, vec3 q, float t) { return max(dot(texture2DLodEXT(map, q.xz * vec2(.062, .11) + vec2(-t * .008, t * .0012), 0.).rg, vec2(.62, .38)) - .40 - q.y * .42, 0.) * smoothstep(-.6, -3.6, q.z); }
  vec4 fog(sampler2D map, vec3 from, vec3 to, float t) { vec3 d = to - from; float a = clamp((from.z + .6) / max(-d.z, .001), 0., 1.), len = min(length(d) * (1. - a), 26.), sum = 0.; if (to.z > -.7) return vec4(0.); for (int i = 0; i < ${steps}; i++) { float k = (float(i) + .5) / float(${steps}); vec3 q = from + d * (a + (1. - a) * k); float m = mist(map, q, t); sum += m; } float thick = 1. - exp(-sum / float(${steps}) * len * .62); float lit = 1. - clamp(mist(map, from + d * (a + (1. - a) * .55) + vec3(.9, .10, .9), t) * 3.2, 0., 1.); return vec4(mix(vec3(.868, .884, .915), vec3(.994, .985, .968), lit), thick); }`.replace(/smoothstep\(-\.6, -3\.6, q\.z\)/, '(1. - smoothstep(-3.6, -.6, q.z))').replace(/texture2DLodEXT/g, 'textureLod');
