// Everything the map knows about the road he is on and the place around it.
const KINDS = { motorway: 'Motorway', trunk: 'Trunk road', primary: 'Main road', secondary: 'Secondary road', tertiary: 'Local through road', minor: 'Street', service: 'Service road', track: 'Track', busway: 'Bus road', raceway: 'Race track' };
const TYPES = { residential: 'Residential street', living_street: 'Living street', unclassified: 'Minor road', pedestrian: 'Pedestrian street' };
const SERVICE = { alley: 'Alley', driveway: 'Driveway', parking_aisle: 'Parking lane', yard: 'Yard' };
const words = v => String(v).replaceAll('_', ' ').replaceAll(';', ', ').replace(/^./, a => a.toUpperCase());

/** Asks OpenStreetMap's search what is at a place; not more often than every few seconds, as its rules ask. */
export class Where {
  #at = 0; #kept = null;
  constructor(ask = (...a) => fetch(...a)) { this.ask = ask; }
  /** {road, area, facts, tags} near a place, or what was known last. `within` metres of the last answer nothing is asked. */
  async look(lat, lon, within, real = Date.now()) {
    const k = this.#kept, far = k ? Math.hypot((k.lat - lat) * 110_540, (k.lon - lon) * 111_320 * Math.cos(lat * Math.PI / 180)) : 1e9;
    if (far < within || real - this.#at < 4000) return k;
    this.#at = real;
    const r = await this.ask('https://nominatim.openstreetmap.org/reverse?' + new URLSearchParams({ format: 'jsonv2', zoom: 17, extratags: 1, 'accept-language': 'en', lat: lat.toFixed(5), lon: lon.toFixed(5) }));
    if (!r.ok) throw Error(`Where: ${r.status}`);
    const j = await r.json(), a = j.address ?? {}, first = (...n) => n.map(x => a[x]).find(Boolean);
    const town = first('city', 'town', 'village', 'municipality', 'hamlet', 'county'), part = first('suburb', 'neighbourhood', 'quarter', 'city_district', 'hamlet');
    const area = [part, town, first('state', 'province', 'region'), a.country].filter((v, i, l) => v && l.indexOf(v) === i);
    return this.#kept = { lat, lon, road: a.road ?? '', part, town, area, country: a.country ?? '', type: j.category === 'highway' ? j.type : '', tags: j.category === 'highway' ? j.extratags ?? {} : {} };
  }
}

/** The road in words, as [name, value]: from the map's own `piece`, and from what `seen` adds to it when it is the same road. */
export function facts(piece, name, seen) {
  const t = seen && (!name || seen.road === name || !seen.road) ? seen.tags : {}, out = [], add = (k, v) => { if (v != null && v !== '' && v !== false) out.push([k, v]); };
  add('Kind', SERVICE[piece.service] ?? (Object.keys(t).length ? TYPES[seen.type] : null) ?? KINDS[piece.cls]);
  add('Number', piece.ref || t.ref);
  add('Speed limit', t.maxspeed && (/^\d+$/.test(t.maxspeed) ? `${t.maxspeed} km/h` : words(t.maxspeed)));
  add('Lanes', t.lanes); add('Surface', t.surface ? words(t.surface) : piece.surface && words(piece.surface)); add('Condition', t.smoothness && words(t.smoothness));
  add('Direction', piece.oneway || t.oneway === 'yes' ? 'One way' : 'Both ways'); add('Street lights', t.lit === 'yes' ? 'Yes' : t.lit === 'no' ? 'No' : null);
  add('Toll', piece.toll || t.toll === 'yes' ? 'Yes' : null); add('Pavement', t.sidewalk && t.sidewalk !== 'no' ? words(t.sidewalk) : null); add('Width', t.width && `${t.width} m`);
  add('On', piece.brunnel === 'bridge' ? 'A bridge' : piece.brunnel === 'tunnel' ? 'A tunnel' : null);
  return out;
}
