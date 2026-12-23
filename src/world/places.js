// Where in the world: a random town from the map itself, or one that was searched for.
import { decode, latOf, lonOf, nameOf } from './tiles.js';

/** A random town or city, any place on earth alike: {lat, lon, name}, or null when this try fell into the sea. */
export async function anywhere(tiles, random = Math.random) {
  // Even over the globe, not over the map, on which the north is far too large. Hardly anyone lives beyond 65° north or 50° south.
  const lat = Math.asin(-0.766 + random() * (0.906 + 0.766)) * 180 / Math.PI, z = 6, n = 2 ** z;
  const x = Math.floor(random() * n), y = Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * n);
  const bytes = await tiles.get(z, x, y);
  if (!bytes.length) return null;
  const towns = (decode(bytes, ['place']).place ?? []).filter(f => (f.tags.class === 'town' || f.tags.class === 'city') && nameOf(f.tags)).map(f => {
    const [a, b] = f.lines[0][0]; return { lat: latOf(y + b, z), lon: lonOf(x + a, z), name: nameOf(f.tags) };
  }).filter(t => Math.hypot(t.lat - 12.97, t.lon - 77.59) > 0.4);
  return towns.length ? towns[Math.floor(random() * towns.length)] : null;
}

/** Places of that name, from OpenStreetMap's search. Asked only when the search is sent, never while typing: its rules ask for that. */
export async function search(text, ask = (...a) => fetch(...a)) {
  const r = await ask('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ format: 'jsonv2', limit: 6, 'accept-language': 'en', q: text }));
  if (!r.ok) throw Error(`Search: ${r.status}`);
  return (await r.json()).map(p => { const [name, ...rest] = p.display_name.split(', '); return { lat: +p.lat, lon: +p.lon, name: p.name || name, where: rest.slice(-2).join(', ') }; });
}
