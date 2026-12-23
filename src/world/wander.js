// Finds him a way of his own: always on to somewhere new, never over ground he has been on.
import { bend, pointOn } from './roads.js';

const CELL = 8, FAR = 1100, FREE = 25, DEG = Math.PI / 180;
const LIKING = { service: 1.8, busway: 2, raceway: 2, track: 1.2, motorway: 1.6, trunk: 1.2 };

export class Wander {
  constructor(roads, heading, random = Math.random) { Object.assign(this, { roads, random, bearing: heading, been: new Set(), again: 0, stuck: 0 }); }
  mark(x, y) { this.been.add(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`); }
  /** Whether he has been within some ten metres. */
  knows(x, y) { const a = Math.floor(x / CELL), b = Math.floor(y / CELL); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (this.been.has(`${a + i},${b + j}`)) return true; return false; }

  /** The way on from the end of the one he has, as legs {piece, from, to}, or null. Works in small steps: `next()` until done. */
  * find({ piece, along, up }) {
    // On roughly as before. Only the first part of a way is taken; the rest stays in hand as a sure way out, should nothing better come.
    const drift = (this.random() - 0.5) * 70, side = this.random() < 0.5 ? 1 : -1, spare = this.spare; this.spare = null;
    const tries = [[0, FAR], [50, FAR], [-50, FAR], spare, [0, FAR / 2], [90, FAR / 2], [-90, FAR / 2], [150, FAR / 2], [-150, FAR / 2], [0, FAR / 5], [120, FAR / 5], [-120, FAR / 5]];
    for (const t of tries) {
      if (!t) continue;
      const bearing = this.bearing + (drift + t[0] * side) * DEG, legs = t === spare ? spare : yield* this.#search(piece, along, up, bearing, t[1], false);
      if (!legs) continue;
      if (t !== spare) this.bearing += bend(this.bearing, bearing) * 0.7;
      return this.#take(legs);
    }
    // Shut in, on a small island or at the end of a valley: the shortest way over known ground to somewhere new.
    this.again++; const some = this.stuck; this.stuck = 0;
    for (const far of [FAR / 2, FAR / 8]) { const legs = yield* this.#search(piece, along, up, this.bearing, far, true); if (legs) { this.mark(...pointOn(legs.at(-1).piece, legs.at(-1).to)); return this.#take(legs, true); } }
    // Nowhere to go from here but back; if that does not help either, all of it is known: begin anew.
    this.stuck = some; if (++this.stuck > 3) { this.stuck = 0; this.been.clear(); }
    return null;
  }
  #take(legs, all = false) {
    let n = 0, i = 0; const long = l => Math.abs(l.to - l.from), half = legs.reduce((s, l) => s + long(l), 0) * 0.4;
    while (i < legs.length && (all || n < Math.max(half, 120))) n += long(legs[i++]);
    const mine = legs.slice(0, i); if (i < legs.length) this.spare = legs.slice(i);
    for (const l of mine) for (let s = 0; s <= long(l); s += 4) this.mark(...pointOn(l.piece, l.from + Math.sign(l.to - l.from) * s));
    return mine;
  }

  * #search(piece, along, up, bearing, far, known) {
    const [x0, y0] = pointOn(piece, along), dx = Math.sin(bearing), dy = Math.cos(bearing), salt = this.random() * 1e4, heap = new Heap(), done = new Set();
    const toward = (p, at, dir) => { const a = pointOn(p, at), b = pointOn(p, at + dir * 6); return Math.atan2(b[0] - a[0], b[1] - a[1]); }, came = toward(piece, along, up ? -1 : 1) + Math.PI;
    const push = (p, at, cost, prev, from, dir) => { const [x, y] = pointOn(p, at), ahead = (x - x0) * dx + (y - y0) * dy; heap.push({ p, at, cost, prev, from, dir, x, y, f: cost + (known ? 0 : 1.3 * Math.max(0, far - ahead)) }); };
    push(piece, along, 0, null, along, up ? 1 : -1);
    for (let n = 0, a; (a = heap.pop()) && n < 25000; n++) {
      if (n % 25 === 24) yield;
      const key = `${a.p.id}:${Math.round(a.at)}`; if (done.has(key)) continue; done.add(key);
      const links = this.roads.meets(a.p);
      if (a.prev && Math.hypot(a.x - x0, a.y - y0) > far && this.roads.has(a.x, a.y) && !(known && this.knows(a.x, a.y)) && links.some(l => l.other !== a.p && Math.abs(l.along - a.at) < 2.5)) return legsTo(a);
      for (const l of links) if (Math.abs(l.along - a.at) < 2.5) push(l.other, l.at, a.cost + 1, a, l.at, 0);
      const like = (LIKING[a.p.cls] ?? 1) * (1 + 1.2 * Math.abs(Math.sin(a.p.id * 12.9898 + salt)));
      for (const dir of [1, -1]) {
        // Never straight back the way he came along the same road.
        if (a.dir && a.dir !== dir) continue;
        if (!known && Math.hypot(a.x - x0, a.y - y0) < 5 && Math.abs(bend(came, toward(a.p, a.at, dir))) > 2.6) continue;
        let to = dir > 0 ? a.p.length : 0;
        for (const l of links) if ((l.along - a.at) * dir > 0.5 && (l.along - to) * dir < 0) to = l.along;
        const long = Math.abs(to - a.at); if (long < 0.5) continue;
        let old = 0;
        for (let s = 3; s < long; s += 6) { const [x, y] = pointOn(a.p, a.at + dir * s); if (Math.hypot(x - x0, y - y0) > FREE && this.knows(x, y)) { old += 6; if (!known) break; } }
        if (old && !known) continue;
        push(a.p, to, a.cost + long * like + old * 5, a, a.at, dir);
      }
    }
    return null;
  }
}

function legsTo(a) {
  const legs = [];
  for (; a; a = a.prev) if (Math.abs(a.at - a.from) > 0.01) { const l = legs[0]; if (l && l.piece === a.p && Math.abs(l.from - a.at) < 0.01) l.from = a.from; else legs.unshift({ piece: a.p, from: a.from, to: a.at }); }
  return legs;
}

class Heap {
  #a = [];
  push(v) { const a = this.#a; let i = a.push(v) - 1; while (i) { const j = i - 1 >> 1; if (a[j].f <= v.f) break; a[i] = a[j]; i = j; } a[i] = v; }
  pop() {
    const a = this.#a, top = a[0], v = a.pop(); if (!a.length) return top;
    let i = 0; for (;;) { let j = 2 * i + 1; if (j >= a.length) break; if (j + 1 < a.length && a[j + 1].f < a[j].f) j++; if (a[j].f >= v.f) break; a[i] = a[j]; i = j; }
    a[i] = v; return top;
  }
}
