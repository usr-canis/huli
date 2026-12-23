// Smooth movement along a way (from Hejje): places arrive now and then, the picture moves on every frame.
// A new place is not jumped to but blended in, and it never slides backwards while moving.
const KY = 110_540, STILL = 0.05, JUMP = 120, COAST = 3, BLEND = 0.5, TURN = 0.3, R = Math.PI / 180;
/** From one compass direction to another, the short way round. */
export const angle = (from, to) => (((to - from) % 360) + 540) % 360 - 180;

export class Glide {
  constructor() { this.x = this.y = this.heading = this.v = this.ahead = this.since = 0; this.p = null; }
  get lat() { return this.lat0 + this.y / KY; }
  get lon() { return this.lon0 + this.x / this.kx; }

  /** `path`: [[lat, lon], …], the way ahead from here; `v` in m/s. */
  fix(path, heading, v) {
    const first = !this.p, [la, lo] = path[0];
    if (first) { this.lat0 = la; this.lon0 = lo; this.kx = KY * Math.cos(la * R); }
    const p = [];
    for (const [a, b] of path) {
      const q = [(b - this.lon0) * this.kx, (a - this.lat0) * KY], l = p.at(-1);
      if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) >= 0.5) p.push(q);
    }
    if (p.length === 1) { const h = (heading ?? this.heading) * R; p.push([p[0][0] + Math.sin(h) * 10, p[0][1] + Math.cos(h) * 10]); }
    this.p = p; this.v = v >= STILL ? v : 0; this.since = this.ahead = 0;
    if (first || Math.hypot(p[0][0] - this.x, p[0][1] - this.y) > JUMP) { [this.x, this.y] = p[0]; this.heading = heading ?? this.#way(); }
  }

  /** One frame of `dt` seconds. */
  step(dt) {
    if (!this.p || dt <= 0) return;
    const a = this.#at(this.ahead), going = this.v > 0 && this.since < COAST;
    this.since += dt;
    if (going) this.ahead += this.v * dt;
    const b = this.#at(this.ahead), k = 1 - Math.exp(-dt / BLEND), dir = this.#way();
    let dx = b[0] - a[0] + (a[0] - this.x) * k, dy = b[1] - a[1] + (a[1] - this.y) * k;
    if (going) {
      const ux = Math.sin(dir * R), uy = Math.cos(dir * R), along = dx * ux + dy * uy;
      if (along < 0) { dx -= along * ux; dy -= along * uy; }
      this.heading = (this.heading + angle(this.heading, dir) * (1 - Math.exp(-dt / TURN)) + 360) % 360;
    }
    this.x += dx; this.y += dy;
  }

  #at(d) {
    for (let i = 0, p = this.p; ; i++) {
      const [x, y] = p[i], [u, w] = p[i + 1], len = Math.hypot(u - x, w - y);
      if (d <= len || i === p.length - 2) return [x + (u - x) * d / len, y + (w - y) * d / len];
      d -= len;
    }
  }
  #way() { const a = this.#at(Math.max(0, this.ahead - 1)), b = this.#at(this.ahead + 2); return (Math.atan2(b[0] - a[0], b[1] - a[1]) / R + 360) % 360; }
}
