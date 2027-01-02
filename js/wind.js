// One wind for everything that moves in the sand scene: the grains that creep along the ground, the wisps of a gust, the dust a boot throws up, the far haze, and the astronaut's own helmet.
// A steady breeze that swells and slackens slowly, smooth patches of faster air that travel through it (so that grains move in clusters, not all at once), and now and then a gust: it
// rises, crosses the scene from behind him to in front of him as a front, and dies away. Gusts come every 7 to 18 seconds and last 1.5 to 4. Directions never change suddenly.
// Everything is a smooth function of time and place (no random number is drawn per frame); the only random choices are when the next gust comes and how long it lasts.
// Units: metres and seconds; x along the path (towards the way he walks), z across it (towards us). Tune: BREEZE, PATCH, GUST, FRONT, EVERY, LASTS.
export const WIND = { BREEZE: 0.62, PATCH: 0.16, GUST: 0.95, FRONT: 5.0, EVERY: [7, 18], LASTS: [1.5, 4.0] };
const sm = (u) => (u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u) ** 2);

export class Wind {
  constructor() { this.t = 0; this.ph = Math.random() * 60; this.born = -99; this.len = 0; this.next = 3 + Math.random() * 5; this.vx = 0; this.vz = 0; this.g = 0; this.swell = 1; this.run = Math.random() * 20; }       // run: metres of wind that have passed so far
  update(dt) {
    this.t += dt;
    if (this.t >= this.next) { this.born = this.t; this.len = WIND.LASTS[0] + Math.random() * (WIND.LASTS[1] - WIND.LASTS[0]); this.next = this.t + WIND.EVERY[0] + Math.random() * (WIND.EVERY[1] - WIND.EVERY[0]); }
    this.swell = 1 + 0.22 * Math.sin(this.t * 0.31 + this.ph) * Math.sin(this.t * 0.113 + 1.7);
    this.g = this.gust(0); this.run += dt * (WIND.BREEZE * this.swell + WIND.GUST * this.g);       // how hard the gust blows where he stands, 0 to 1 (smooth in, smooth out)
  }
  // strength of the gust at x metres along the path: the front arrives at x a little later the further x lies in the lee
  gust(x) { return sm((this.t - this.born - x / WIND.FRONT - 0.6) / this.len); }
  // the air at (x, z): sets this.vx, this.vz (m/s) and returns the gust part
  sample(x, z) {
    const t = this.t, p = this.ph, g = this.gust(x), patch = Math.sin(x * 0.55 - t * 0.7 + p) * Math.sin(z * 0.8 + t * 0.23 + p * 1.3) + 0.6 * Math.sin(x * 1.3 - t * 1.1 + z * 0.5 + p * 0.7);
    const s = WIND.BREEZE * this.swell * (1 + WIND.PATCH * patch) + WIND.GUST * g * (0.85 + 0.15 * Math.sin(x * 2.1 - t * 3 + p)), a = 0.16 + 0.10 * Math.sin(t * 0.06 + p) + 0.05 * g;       // a: the slow turn of the direction, in radians, towards us
    this.vx = s * Math.cos(a); this.vz = s * Math.sin(a) + 0.04 * patch; return g;
  }
}
