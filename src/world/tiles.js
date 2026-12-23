// Map tiles (OpenFreeMap, OpenMapTiles schema): where they lie, and what is in them.
const R = Math.PI / 180;
export const Z = 14;

/** Where a place lies on the tiles of zoom `z`, with fractions. */
export function onTiles(lat, lon, z = Z) {
  const n = 2 ** z, r = Math.min(85, Math.max(-85, lat)) * R;
  return { x: (lon + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
}
export const lonOf = (x, z = Z) => x / 2 ** z * 360 - 180;
export const latOf = (y, z = Z) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** z))) / R;

const text = new TextDecoder();
/** Reads a vector tile (Mapbox Vector Tile 2.1): `layers` by name, each a list of {type, tags, lines, rings}. Places are 0 to 1 across the tile. */
export function decode(bytes, layers) {
  const out = {}, view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0;
  const varint = () => { let v = 0, m = 1, b; do { b = bytes[p++]; v += (b & 127) * m; m *= 128; } while (b > 127); return v; };
  const each = (end, field) => { while (p < end) { const k = varint(), wire = k & 7, next = wire === 2 ? varint() : 0, at = p; if (field(k >> 3, wire, at + next) !== true || wire === 2) p = wire === 2 ? at + next : p; } };
  const skip = wire => { if (wire === 0) varint(); else if (wire === 1) p += 8; else if (wire === 5) p += 4; };
  const string = end => text.decode(bytes.subarray(p, end));
  each(bytes.length, (f, wire, end) => {
    if (f !== 3) return skip(wire);
    const keys = [], values = [], features = []; let name = '', extent = 4096;
    each(end, (g, w, e) => {
      if (g === 1) name = string(e);
      else if (g === 2) features.push([p, e]);
      else if (g === 3) keys.push(string(e));
      else if (g === 4) each(e, (h, x, z) => {
        if (h === 1) values.push(string(z));
        else if (h === 2) { values.push(view.getFloat32(p, true)); p += 4; }
        else if (h === 3) { values.push(view.getFloat64(p, true)); p += 8; }
        else if (h === 6) { const v = varint(); values.push(v % 2 ? -(v + 1) / 2 : v / 2); }
        else values.push(h === 7 ? varint() === 1 : varint());
      });
      else if (g === 5) extent = varint();
      else skip(w);
    });
    if (!layers.includes(name)) return;
    out[name] = features.map(([from, to]) => {
      const tags = {}, lines = []; let type = 0, rings = 0;
      p = from;
      each(to, (g, w, e) => {
        if (g === 2) while (p < e) { const k = varint(); tags[keys[k]] = values[varint()]; }
        else if (g === 3) type = varint();
        else if (g === 4) {
          let x = 0, y = 0, line = null;
          while (p < e) {
            const c = varint(), id = c & 7;
            if (id === 7) { rings++; continue; }
            for (let i = c >> 3; i > 0; i--) {
              const dx = varint(), dy = varint();
              x += dx >> 1 ^ -(dx & 1); y += dy >> 1 ^ -(dy & 1);
              if (id === 1) lines.push(line = []);
              line.push([x / extent, y / extent]);
            }
          }
        } else skip(w);
      });
      return { type, tags, lines, rings };
    });
  });
  return out;
}

/** Downloads tiles, each once. `ask` is fetch. A tile of open sea is empty; a failed one is asked for again later. */
export class Tiles {
  #kept = new Map(); #url = null;
  constructor(ask = (...a) => fetch(...a)) { this.ask = ask; }
  get(z, x, y) {
    const key = `${z}/${x}/${y}`;
    if (!this.#kept.has(key)) {
      this.#kept.set(key, this.#load(key).catch(e => { this.#kept.delete(key); throw e; }));
      if (this.#kept.size > 80) this.#kept.delete(this.#kept.keys().next().value);
    }
    return this.#kept.get(key);
  }
  async #load(key) {
    this.#url ??= this.ask('https://tiles.openfreemap.org/planet').then(r => r.json()).then(j => j.tiles[0]).catch(e => { this.#url = null; throw e; });
    const r = await this.ask((await this.#url).replace('{z}/{x}/{y}', key));
    if (r.status === 204 || r.status === 404) return new Uint8Array(0);
    if (!r.ok) throw Error(`Tile ${key}: ${r.status}`);
    return new Uint8Array(await r.arrayBuffer());
  }
}

export const nameOf = tags => tags['name:latin'] || tags['name:en'] || tags.name || '';
