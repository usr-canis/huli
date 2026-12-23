// The roads as a network, from map tiles (after Hejje's RoadNet). Metres east and north of where the journey began.
// Two roads connect where one ends at the other, and where they touch or cross on the same level. A road above or below only passes.
import { decode, latOf, lonOf, nameOf, onTiles, Z } from './tiles.js';

const CELL = 40, TOUCH = 1.6, SAME = 3, KY = 110_540;
const ROADS = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track', 'busway', 'raceway']);
/** From one direction to another in radians, the short way round. */
export const bend = (a, b) => { const d = (b - a) % (2 * Math.PI); return d > Math.PI ? d - 2 * Math.PI : d <= -Math.PI ? d + 2 * Math.PI : d; };

export class Roads {
  constructor(lat, lon) {
    Object.assign(this, { lat0: lat, lon0: lon, kx: 111_320 * Math.cos(lat * Math.PI / 180), pieces: [], names: [], places: [], tiles: new Set(), buildings: 0 });
    this.cells = new Map(); this.links = new Map();
  }
  x(lon) { return (lon - this.lon0) * this.kx; }
  y(lat) { return (lat - this.lat0) * KY; }
  lon(x) { return this.lon0 + x / this.kx; }
  lat(y) { return this.lat0 + y / KY; }

  /** The tile a point is on, and whether it is here. */
  tileAt(x, y) { const t = onTiles(this.lat(y), this.lon(x)); return [Math.floor(t.x), Math.floor(t.y)]; }
  has(x, y) { return this.tiles.has(this.tileAt(x, y).join('/')); }

  add(tx, ty, bytes) {
    if (this.tiles.has(`${tx}/${ty}`)) return;
    this.tiles.add(`${tx}/${ty}`); this.links.clear();
    if (!bytes.length) return;
    const l = decode(bytes, ['transportation', 'transportation_name', 'place', 'building']);
    const shape = line => line.map(([a, b]) => [this.x(lonOf(tx + a)), this.y(latOf(ty + b))]);
    for (const f of l.building ?? []) this.buildings += f.rings;
    for (const f of l.place ?? []) if (nameOf(f.tags)) this.places.push({ at: shape(f.lines[0])[0], name: nameOf(f.tags), kind: f.tags.class });
    for (const f of l.transportation_name ?? []) if (nameOf(f.tags) && ROADS.has(f.tags.class)) for (const line of f.lines) this.names.push({ name: nameOf(f.tags), ref: f.tags.ref, p: shape(line) });
    for (const { tags: t, lines } of l.transportation ?? []) {
      if (!ROADS.has(t.class)) continue;
      for (const line of lines) {
        const p = shape(line).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.05);
        if (p.length > 1) this.road(p, { cls: t.class, surface: t.surface, oneway: t.oneway, toll: t.toll, service: t.service, brunnel: t.brunnel, level: t.layer ?? (t.brunnel === 'bridge' ? 1 : t.brunnel === 'tunnel' ? -1 : 0) });
      }
    }
  }

  /** One line of road, in metres. */
  road(p, { cls = 'minor', level = 0, ...more } = {}) {
    const s = [0], id = this.pieces.length;
    for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    this.pieces.push({ ...more, id, p, s, cls, level, length: s.at(-1) }); this.links.clear();
    for (let i = 0; i < p.length - 1; i++) this.#over(p[i], p[i + 1], 0, k => { if (!this.cells.has(k)) this.cells.set(k, []); this.cells.get(k).push([id, i]); });
  }
  #over(a, b, wide, f) {
    const c = v => Math.floor(v / CELL);
    for (let x = c(Math.min(a[0], b[0]) - wide); x <= c(Math.max(a[0], b[0]) + wide); x++) for (let y = c(Math.min(a[1], b[1]) - wide); y <= c(Math.max(a[1], b[1]) + wide); y++) f(`${x},${y}`);
  }

  /** The nearest road to a point within `radius`: {piece, along, d}. */
  nearest(x, y, radius = 400) {
    let best = null; const seen = new Set();
    this.#over([x, y], [x, y], radius, k => {
      for (const ref of this.cells.get(k) ?? []) { if (seen.has(ref)) continue; seen.add(ref); const h = onto(this.pieces[ref[0]], ref[1], x, y); if (h.d <= radius && h.d < (best?.d ?? 1e9)) best = { piece: this.pieces[ref[0]], ...h }; }
    });
    return best;
  }

  /** The nearest road that leads somewhere: from it at least `far` metres of road can be reached. */
  start(x, y, far = 5000) {
    const near = this.pieces.map(p => { let d = 1e9; for (const q of p.p) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y)); return [d, p]; }).sort((a, b) => a[0] - b[0]);
    const dead = new Set();
    for (const [, p] of near) {
      if (dead.has(p)) continue;
      const seen = new Set([p]), todo = [p]; let metres = 0;
      while (todo.length && metres < far) { const q = todo.pop(); metres += q.length; for (const l of this.meets(q)) if (!seen.has(l.other)) { seen.add(l.other); todo.push(l.other); } }
      if (metres < far) { seen.forEach(q => dead.add(q)); continue; }
      let best = null;
      for (let i = 0; i < p.p.length - 1; i++) { const h = onto(p, i, x, y); if (h.d < (best?.d ?? 1e12)) best = { piece: p, ...h }; }
      return best;
    }
    return null;
  }

  /** Where `p` meets other roads: [{along, other, at}], in order. */
  meets(p) {
    if (this.links.has(p.id)) return this.links.get(p.id);
    const out = [], n = p.p.length;
    const link = (along, other, at) => { if (!out.some(l => l.other === other && Math.abs(l.along - along) < SAME && Math.abs(l.at - at) < SAME)) out.push({ along, other, at }); };
    // A ring in one piece: its end is its start.
    if (n > 3 && Math.hypot(p.p[0][0] - p.p[n - 1][0], p.p[0][1] - p.p[n - 1][1]) < TOUCH) { link(0, p, p.length); link(p.length, p, 0); }
    for (let i = 0; i < n - 1; i++) {
      const seen = new Set();
      this.#over(p.p[i], p.p[i + 1], TOUCH, k => {
        for (const ref of this.cells.get(k) ?? []) {
          const [id, j] = ref, q = this.pieces[id];
          if (q === p || seen.has(ref)) continue;
          seen.add(ref);
          const flat = q.level === p.level, end = (r, at) => at < TOUCH || at > r.length - TOUCH;
          for (const e of [i, i + 1]) if (e === 0 || e === n - 1) { const h = onto(q, j, ...p.p[e]); if (h.d < (flat || end(q, h.along) ? TOUCH : 1)) link(p.s[e], q, h.along); }
          for (const e of [j, j + 1]) if (e === 0 || e === q.p.length - 1) { const h = onto(p, i, ...q.p[e]); if (h.d < (flat || end(p, h.along) ? TOUCH : 1)) link(h.along, q, q.s[e]); }
          if (flat) { const c = cross(p, i, q, j); if (c) link(c[0], q, c[1]); }
        }
      });
    }
    out.sort((a, b) => a.along - b.along);
    this.links.set(p.id, out);
    return out;
  }

  /** The name of the road at a point, or ''. */
  nameAt(x, y, within = 15) { return this.namedAt(x, y, within)?.name ?? ''; }
  namedAt(x, y, within = 15) { return near(this.names, n => { let d = 1e9; for (let i = 0; i < n.p.length - 1; i++) d = Math.min(d, off(n.p[i], n.p[i + 1], x, y)[0]); return d; }, within); }
  /** The village, quarter or town around a point, or ''. */
  placeAt(x, y, kinds = ['suburb', 'quarter', 'neighbourhood', 'village', 'hamlet', 'town', 'city'], within = 4000) {
    return near(this.places.filter(p => kinds.includes(p.kind)), p => Math.hypot(p.at[0] - x, p.at[1] - y), within)?.name ?? '';
  }
}

function near(list, far, within) { let best = null, d = within; for (const a of list) { const e = far(a); if (e < d) { d = e; best = a; } } return best; }
function off(a, b, x, y) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, f = l ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
  return [Math.hypot(x - a[0] - f * dx, y - a[1] - f * dy), f];
}
function onto(p, i, x, y) { const [d, f] = off(p.p[i], p.p[i + 1], x, y); return { d, along: p.s[i] + f * (p.s[i + 1] - p.s[i]) }; }
function cross(p, i, q, j) {
  const [a, b] = [p.p[i], p.p[i + 1]], [c, d] = [q.p[j], q.p[j + 1]], rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-6) return null;
  const dx = c[0] - a[0], dy = c[1] - a[1], f = (dx * sy - dy * sx) / den, g = (dx * ry - dy * rx) / den;
  return f < 0 || f > 1 || g < 0 || g > 1 ? null : [p.s[i] + f * (p.s[i + 1] - p.s[i]), q.s[j] + g * (q.s[j + 1] - q.s[j])];
}
/** The point `along` metres along a piece. */
export function pointOn(p, along) {
  let i = 0; while (i < p.s.length - 2 && p.s[i + 1] < along) i++;
  const f = Math.min(1, Math.max(0, (along - p.s[i]) / (p.s[i + 1] - p.s[i])));
  return [p.p[i][0] + f * (p.p[i + 1][0] - p.p[i][0]), p.p[i][1] + f * (p.p[i + 1][1] - p.p[i][1])];
}
