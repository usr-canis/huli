// Trees, drawn where the map says there is wood, park or a street to line. Which ones stand where is made up; the woods are real.
import { decode, latOf, lonOf, onTiles } from './tiles.js';
const S = 1024, STEP = 13, KIND = { wood: 1, grass: 2, none: 3, street: 4 };
const spin = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };

export class Trees {
  #masks = new Map();
  /** What is at every two metres of a tile, painted once: red says which kind. */
  mask(tx, ty, bytes) {
    const key = `${tx}/${ty}`; if (this.#masks.has(key) || !bytes.length) return;
    const x = new OffscreenCanvas(S, S).getContext('2d', { willReadFrequently: true }), l = decode(bytes, ['landcover', 'landuse', 'park', 'water', 'building', 'transportation']);
    const shape = f => { x.beginPath(); for (const r of f.lines) { r.forEach(([a, b], i) => i ? x.lineTo(a * S, b * S) : x.moveTo(a * S, b * S)); if (f.type === 3) x.closePath(); } };
    const fill = (list, k) => { x.fillStyle = `rgb(${k * 50},0,0)`; for (const f of list) { shape(f); x.fill('evenodd'); } }, draw = (list, k, w) => { x.strokeStyle = `rgb(${k * 50},0,0)`; x.lineWidth = w; for (const f of list) { shape(f); x.stroke(); } };
    const streets = (l.transportation ?? []).filter(f => ['primary', 'secondary', 'tertiary', 'minor'].includes(f.tags.class) && !f.tags.brunnel), of = (n, ...c) => (l[n] ?? []).filter(f => c.includes(f.tags.class));
    draw(streets, KIND.street, 9);
    fill(l.park ?? [], KIND.grass); fill([...of('landcover', 'grass', 'wetland'), ...of('landuse', 'cemetery', 'zoo')], KIND.grass); fill(of('landcover', 'wood'), KIND.wood);
    fill(of('landuse', 'pitch', 'stadium'), KIND.none); fill(l.water ?? [], KIND.none); draw(l.building ?? [], KIND.none, 3); fill(l.building ?? [], KIND.none);
    draw((l.transportation ?? []).filter(f => !f.tags.brunnel || f.tags.brunnel === 'bridge'), KIND.none, 5.5);
    const d = x.getImageData(0, 0, S, S).data, m = new Uint8Array(S * S); for (let i = 0; i < m.length; i++) m[i] = Math.round(d[4 * i] / 50);
    this.#masks.set(key, m); if (this.#masks.size > 12) this.#masks.delete(this.#masks.keys().next().value);
  }
  at(lat, lon) { const t = onTiles(lat, lon), a = Math.floor(t.x), b = Math.floor(t.y), m = this.#masks.get(`${a}/${b}`); return m ? m[Math.floor((t.y - b) * S) * S + Math.floor((t.x - a) * S)] : 0; }

  /** The trees within `far` metres of a place, as shapes for the map. */
  near(lat, lon, far) {
    // On a grid fixed to the ground, so that a tree stays where it was when he comes nearer.
    const ky = 110_540, dy = STEP / ky, row = Math.round(lat / dy), features = [], n = Math.ceil(far / STEP);
    for (let i = -n; i <= n; i++) {
      const la = (row + i) * dy, kx = 111_320 * Math.cos(Math.round(la * 50) / 50 * Math.PI / 180), dx = STEP / kx, col = Math.round(lon / dx);
      for (let j = -n; j <= n; j++) {
        if (i * i + j * j > n * n) continue;
        const r = k => spin((row + i) % 9973, (col + j) % 9973, k), y = la + (r(1) - 0.5) * dy * 0.9, x = (col + j + (r(2) - 0.5) * 0.9) * dx, k = this.at(y, x);
        if (r(3) > (k === KIND.wood ? 0.92 : k === KIND.grass ? 0.3 : k === KIND.street ? 0.34 : 0)) continue;
        const cold = Math.min(1, Math.max(0, (Math.abs(lat) - 40) / 22)), fir = k === KIND.wood && r(4) < cold * 0.8, big = (0.75 + r(5) * 0.6) * (k === KIND.street ? 0.85 : 1), tone = 1 + Math.floor(r(6) * 3);
        const part = (w, b, h, c, turn) => { const p = []; for (let q = 0; q <= 6; q++) { const a = (q % 6 + turn) * Math.PI / 3; p.push([x + Math.cos(a) * w * big / kx, y + Math.sin(a) * w * big / ky]); } features.push({ type: 'Feature', properties: { b: b * big, h: h * big, k: c }, geometry: { type: 'Polygon', coordinates: [p] } }); };
        part(0.35, 0, 2.6, 0, 0);
        if (fir) { part(2.5, 1.6, 4.4, 4, r(7)); part(1.8, 4.4, 7, 4, r(8)); part(0.9, 7, 9.6, 4, r(9)); } else { part(2.2, 2.2, 3.6, tone, r(7)); part(2.9, 3.6, 5.6, tone % 3 + 1, r(8)); part(1.8, 5.6, 7, tone, r(9)); }
      }
    }
    return { type: 'FeatureCollection', features };
  }
}
