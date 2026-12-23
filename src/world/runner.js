// He runs on the roads and nowhere else. The way ahead is always laid out along connected roads; he only moves on it.
import { bend, pointOn } from './roads.js';
import { Wander } from './wander.js';

const AHEAD = 160, REACH = 2, STUB = 6, BACK = 2.75, DEG = Math.PI / 180;
/** Metres a second: fastest (60 km/h); how hard he speeds up, brakes, and leans into a corner. */
export const TOP = 60 / 3.6;
const SPIN = 200 * DEG, PUSH = 3.2, BRAKE = 8, SLOW = 4.5, LEAN = 6, CREEP = 1.2;

export class Runner {
  /** On `roads`, at the point of road `hit`, facing along it (`up`) or against it. */
  constructor(roads, hit, up = true) {
    this.roads = roads; this.v = 0; this.want = 0; this.s = 0; this.run = 0; this.asked = null; this.waiting = false; this.back = -1; this.wander = null; this.plan = [];
    // The way: points with their metre and the road they are on, the junctions on it, and the road it has got to.
    const at = pointOn(hit.piece, hit.along);
    this.way = [{ s: 0, x: at[0], y: at[1] }]; this.turns = []; this.end = { piece: hit.piece, along: hit.along, up };
    this.lay(AHEAD); this.heading = this.#aim(0); this.#stand();
  }

  /** The road under his feet, as the map has it. */
  get road() { return this.way.find(p => p.s > this.s && p.piece)?.piece ?? this.end.piece; }

  /** Lets him find his own way, at an easy pace, until `settle`. */
  roam(random = Math.random) {
    this.asked = null; this.wander = new Wander(this.roads, this.heading, random); this.pace = 0;
    for (let s = this.way[0].s; s <= this.way.at(-1).s; s += 4) this.wander.mark(...this.at(s));
  }
  /** Ends it: from here on he goes straight, or where he is asked to. */
  settle() {
    if (!this.wander) return;
    this.wander = null; this.plan = []; this.search = null;
    const m = this.s + REACH + 1, i = this.way.findIndex(p => p.s > m); if (i < 1) return;
    const { piece, along, up, s } = this.way[i], [x, y] = this.at(m), road = { piece, along: along - (up ? 1 : -1) * (s - m), up };
    this.way.splice(i, Infinity, { s: m, x, y, ...road }); this.turns = this.turns.filter(t => t.s <= m); this.end = road; this.lay(this.s + AHEAD);
  }
  #roam(dt) {
    const { wander: w } = this, ahead = this.way.at(-1).s - this.s + this.plan.reduce((n, l) => n + Math.abs(l.to - l.from), 0);
    if (!this.search && !this.lost && ahead < 450) { const l = this.plan.at(-1); this.search = w.find(l ? { piece: l.piece, along: l.to, up: l.to > l.from } : this.end); }
    // A little of the search in every frame, so that nothing stutters.
    for (const until = performance.now() + 3; this.search && performance.now() < until;) { const r = this.search.next(); if (r.done) { this.search = null; if (r.value) this.plan.push(...r.value); else this.lost = true; } }
    // He walks, trots and runs as he likes.
    if ((this.pace -= dt) < 0) { this.pace = 15 + w.random() * 25; this.easy = [4, 7, 8, 10, 12][Math.floor(w.random() * 5)]; }
    this.want += Math.max(-2 * dt, Math.min(PUSH * dt, this.easy - this.want));
  }

  /** The junction where a turn was asked for, and how far it is. */
  get next() { return this.asked && this.asked.s > this.s ? { side: this.asked.side, metres: this.asked.s - this.s } : null; }

  /** One frame. `go` and `brake` are whether each is held. */
  step(dt, go, brake) {
    if (this.wander) this.#roam(dt);
    if (brake) this.want = Math.max(0, Math.min(this.want, this.v) - BRAKE * dt);
    else if (go) this.want = Math.min(TOP, Math.max(this.want, CREEP) + PUSH * dt);
    this.lay(this.s + AHEAD);
    const may = Math.min(this.want, this.#limit());
    this.v += Math.max(-BRAKE * 1.5 * dt, Math.min(PUSH * 1.2 * dt, may - this.v));
    if (this.v < 0.02 && may === 0) this.v = 0;
    const last = this.way.at(-1).s, was = this.s;
    this.s = Math.min(last - 0.01, this.s + this.v * dt); this.run += Math.max(0, this.s - was);
    if (this.asked && this.asked.s <= this.s) this.asked = null;
    const [a, b] = this.#stand();
    const to = Math.hypot(b[0] - a[0], b[1] - a[1]) > REACH / 2 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : this.#aim(this.s + REACH);
    { const by = bend(this.heading, to) * (1 - Math.exp(-dt / 0.16)); this.heading += Math.max(-SPIN * dt, Math.min(SPIN * dt, by)); }
    while (this.way.length > 2 && this.way[1].s < this.s - 60) this.way.shift();
    while (this.turns.length && this.turns[0].s < this.s - 1) this.turns.shift();
  }

  /** Where he is: the middle between a little behind and a little ahead, so that he rounds a corner and never leaves the road. */
  #stand() { const a = this.at(this.s - REACH), b = this.at(this.s + REACH); this.x = (a[0] + b[0]) / 2; this.y = (a[1] + b[1]) / 2; return [a, b]; }

  /** The next road to that side: -1 left, 1 right, however late he is asked. Asked again it takes the one further round, if there is one. */
  turn(side) {
    this.settle();
    const from = Math.max(this.back, this.s + REACH + 0.5 + this.v * 0.1), again = this.asked?.side === side && this.asked.s > from ? this.asked : null;
    // A turn he is about to take stays: undoing it now would pull the road from under him.
    if (this.asked?.s > from && !again) this.#take(this.asked.junction, this.asked.junction.straight);
    this.asked = null;
    for (let look = AHEAD; look <= 2000; look += 200) {
      this.lay(this.s + look);
      const list = again ? [again.junction] : this.turns.filter(j => j.s > from);
      for (const j of list) {
        const than = again ? again.option.turn : j.straight.turn, o = j.options.filter(o => (o.turn - than) * side > 8 * DEG).sort((a, b) => (a.turn - b.turn) * side)[0];
        if (o) { this.#take(j, o); this.asked = { side, s: j.s, junction: j, option: o }; return true; }
        if (again) { this.asked = again; return true; }
      }
      if (this.waiting) break;
    }
    return false;
  }

  /** Round, and back along the same road: on the spot when he stands, else as soon as he has slowed down for it. */
  uturn() {
    if (this.turning) return;
    this.settle();
    const last = this.way.at(-1).s, m = this.v ? Math.max(this.s, Math.min(this.s + REACH + 1 + this.v * this.v / (2 * SLOW), last - 0.1)) : this.s;
    const i = Math.max(1, this.way.findIndex(p => p.s > m + 1e-6)), { piece, along, up, s } = this.way[i], [x, y] = this.at(m), here = along - (up ? 1 : -1) * (s - m), road = { piece, along: here, up };
    // Standing, what was ahead of him is now behind, so that he does not move while he turns.
    if (this.v) this.way.splice(i, Infinity, { s: m, x, y, ...road }); else { const [bx, by] = this.at(m + REACH); this.way = [{ s: m - REACH, x: bx, y: by, ...road }, { s: m, x, y, ...road }]; }
    this.turns = this.turns.filter(t => t.s < m && this.v); this.asked = null; this.back = m; this.end = { piece, along: here, up: !up };
    this.lay(this.s + AHEAD);
  }
  get turning() { return this.back > this.s; }

  /** Lays the way on to metre `to`, straight on at every junction, round at a dead end. */
  lay(to) {
    this.waiting = false;
    for (let i = 0; i < 400 && this.way.at(-1).s < to; i++) if (!this.#on()) { this.waiting = true; return; }
  }

  /** On to the next junction or the end of this road. False when the map there has not arrived. */
  #on() {
    if (this.plan.length) {
      const l = this.plan.shift(); this.#draw(l.piece, l.from, l.to); this.end = { piece: l.piece, along: l.to, up: l.to > l.from, fresh: true };
      return true;
    }
    if (this.wander && !this.lost) return false;
    this.lost = false;
    const { piece: p, along, up } = this.end, sign = up ? 1 : -1, links = this.roads.meets(p), left = up ? p.length - along : along;
    const ahead = links.map(l => ({ ...l, d: (l.along - along) * sign })).filter(l => l.d > (this.end.fresh ? SAME_SPOT : 0.01) && l.d <= left + 0.01);
    const d = ahead.length ? Math.min(...ahead.map(l => l.d)) : left;
    const here = along + sign * d, [x, y] = pointOn(p, here);
    if (left - d < 0.5 && !this.roads.has(x, y) && this.roads.tiles.size) return false;
    this.#draw(p, along, here);
    const s = this.way.at(-1).s, came = this.#came(), options = [];
    const add = (piece, at, dir) => {
      const room = dir ? piece.length - at : at;
      if (room < STUB && !this.roads.meets(piece).some(l => l.other !== p && (l.along - at) * (dir ? 1 : -1) > 0.01)) return;
      const b = pointOn(piece, at + (dir ? 1 : -1) * Math.min(room, 8)), a = pointOn(piece, at);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.5) return;
      const turn = bend(came, Math.atan2(b[0] - a[0], b[1] - a[1]));
      if (Math.abs(turn) > BACK) return;
      // The same road drawn twice, where two tiles overlap, is one road.
      const same = options.find(o => Math.abs(o.turn - turn) < 12 * DEG);
      if (!same) options.push({ piece, along: at, up: dir, turn }); else if (room > (same.up ? same.piece.length - same.along : same.along) + 1 && same.piece !== p) Object.assign(same, { piece, along: at, up: dir, turn });
    };
    if (left - d > 0.5) add(p, here, up);
    for (const l of ahead) if (l.d - d < SAME_SPOT) { add(l.other, l.at, true); add(l.other, l.at, false); }
    if (!options.length) {
      if (left - d > 0.5) { this.end = { piece: p, along: here, up, fresh: true }; return true; }
      this.end = { piece: p, along: here, up: !up, fresh: true }; this.bent = s;
      return p.length > 0.5;
    }
    const cost = o => Math.abs(o.turn) + (o.piece.cls === p.cls ? 0 : 20 * DEG), straight = options.reduce((a, b) => cost(b) < cost(a) ? b : a);
    if (options.length > 1) this.turns.push({ s, x, y, options, straight });
    this.end = { ...straight, fresh: true };
    return true;
  }

  /** Cuts the way at a junction and goes on by `option`. */
  #take(j, option) {
    while (this.way.at(-1).s > j.s + 1e-6) this.way.pop();
    this.turns = this.turns.filter(t => t.s <= j.s); this.end = { ...option, fresh: true };
  }
  #draw(p, from, to) {
    const up = to > from, mid = p.s.map((s, i) => [s, p.p[i]]).filter(([s]) => s > Math.min(from, to) + 0.01 && s < Math.max(from, to) - 0.01);
    if (to < from) mid.reverse();
    for (const [along, [x, y]] of [...mid, [to, pointOn(p, to)]]) { const l = this.way.at(-1), d = Math.hypot(x - l.x, y - l.y); if (d > 0.01) this.way.push({ s: l.s + d, x, y, piece: p, along, up }); }
  }
  #came() { const s = this.way.at(-1).s, from = Math.max(s - 6, this.back, this.bent ?? -1), a = this.at(from), b = this.way.at(-1); return s - from > 0.5 && s > 0.5 ? Math.atan2(b.x - a[0], b.y - a[1]) : this.#out(); }
  #out() { const { piece, along, up } = this.end, a = pointOn(piece, along), b = pointOn(piece, along + (up ? 5 : -5)); return Math.atan2(b[0] - a[0], b[1] - a[1]); }
  #aim(s) { const a = this.at(s), b = this.at(s + 3); return Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.01 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : this.heading ?? 0; }

  /** Where metre `s` of the way is. */
  at(s) {
    const w = this.way; if (s <= w[0].s) return [w[0].x, w[0].y];
    let a = 0, b = w.length - 1; if (s >= w[b].s) return [w[b].x, w[b].y];
    while (b - a > 1) { const m = a + b >> 1; if (w[m].s <= s) a = m; else b = m; }
    const f = (s - w[a].s) / (w[b].s - w[a].s); return [w[a].x + f * (w[b].x - w[a].x), w[a].y + f * (w[b].y - w[a].y)];
  }
  /** How fast he may be now, so that every bend ahead can be taken, and the end of the known way is not overrun. */
  #limit() {
    let v = TOP; const last = this.way.at(-1).s;
    for (let d = 0; d < 44 && this.s + d < last; d += 2) {
      const a = this.at(this.s + d - 4), m = this.at(this.s + d), b = this.at(this.s + d + 4);
      const k = Math.abs(bend(Math.atan2(m[0] - a[0], m[1] - a[1]), Math.atan2(b[0] - m[0], b[1] - m[1]))) / 4;
      if (k > 0.01) v = Math.min(v, Math.sqrt(Math.max(CREEP, Math.sqrt(LEAN / k)) ** 2 + 2 * SLOW * d));
    }
    return this.waiting ? Math.min(v, Math.sqrt(2 * SLOW * Math.max(0, last - this.s - 4))) : v;
  }
}
const SAME_SPOT = 2.5;
