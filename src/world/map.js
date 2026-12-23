// How the map looks: land, water, roads with their markings, houses with windows, names; by day, at dusk and at night.
const DAY = { ground: '#DFE0C8', town: '#E5DFD0', works: '#DDD6CB', wood: '#86AE6B', grass: '#AFCB86', field: '#D9D59B', sand: '#EBDCAE', ice: '#F3F7FA', water: '#69AFCB', shore: '#9CCBD9', path: '#EADBBB', rail: '#978F84', minor: '#F6F3E9', major: '#FFF1C9', motorway: '#F3C97F', edge: '#B9AD94', mark: '#FFFFFF', roof: '#CDBFA9', shade: '#5B6B55', word: '#3B3A30', halo: '#FBFAF2', trunk: '#7A5C3E', leafA: '#5F9150', leafB: '#76A65C', leafC: '#8FBA6C', fir: '#41704F', sky: '#8FBCD8', haze: '#DCE8E6' };
const NIGHT = { ground: '#121A1B', town: '#161C20', works: '#171C1F', wood: '#0F2118', grass: '#14251B', field: '#1B2119', sand: '#23231C', ice: '#26303A', water: '#0B2433', shore: '#123244', path: '#2A2B27', rail: '#32343A', minor: '#2F3639', major: '#454740', motorway: '#5C5238', edge: '#0A0F11', mark: '#8D8871', roof: '#232B33', shade: '#04080A', word: '#D9D6C6', halo: '#0C1214', trunk: '#17130E', leafA: '#14291D', leafB: '#183023', leafC: '#1E3828', fir: '#10241C', sky: '#081120', haze: '#142030' };
const DAWN = { sky: '#6D7FA8', haze: '#F2B083' }, DRY = { day: '#E6D8A8', night: '#1B1A12' }, GOLD = { day: '#D9963F', night: '#2C1D0D' };
const part = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
export const mix = (a, b, f) => '#' + [0, 1, 2].map(i => Math.round(part(a, i) + (part(b, i) - part(a, i)) * f).toString(16).padStart(2, '0')).join('');

/** The colours at a light: `day` 0 to 1, and the sun's height for the red of dawn and dusk; `lush` 0 to 1 for how green the land is, `gold` for leaves that have turned. */
export function colours(day, sunHeight, lush = 1, gold = 0) {
  const c = Object.fromEntries(Object.keys(DAY).map(k => [k, mix(NIGHT[k], DAY[k], day)])), low = Math.max(0, 1 - Math.abs(sunHeight + 1) / 8);
  const dry = Math.max(0, 1 - lush * 1.6) * 0.7, brown = mix(DRY.night, DRY.day, day), turned = mix(GOLD.night, GOLD.day, day);
  for (const k of ['ground', 'grass', 'field']) c[k] = mix(c[k], brown, dry);
  for (const k of ['wood', 'leafA', 'leafB', 'leafC']) c[k] = mix(mix(c[k], brown, dry * 0.5), turned, gold * (k === 'leafB' ? 0.95 : 0.7));
  // The last sun warms everything it falls on.
  if (low && day > 0) for (const k of ['ground', 'town', 'works', 'grass', 'field', 'minor', 'major', 'roof', 'leafC', 'water']) c[k] = mix(c[k], mix('#3A2A2C', '#F0A66C', day), low * 0.22);
  return { ...c, sky: mix(c.sky, DAWN.sky, low * 0.6), haze: mix(c.haze, DAWN.haze, low * 0.85), lamp: Math.max(0, 1 - day * 1.6) };
}

const get = k => ['get', k], is = (...v) => ['in', get('class'), ['literal', v]], wide = (...s) => ['interpolate', ['exponential', 2], ['zoom'], ...s];
const BIG = ['primary', 'secondary', 'tertiary', 'trunk', 'motorway'], SMALL = ['minor', 'service', 'track', 'busway', 'raceway'], above = ['!=', get('brunnel'), 'tunnel'];
const NAME = ['coalesce', get('name:latin'), get('name:en'), get('name')], HEIGHT = ['coalesce', get('render_height'), 6], BASE = ['coalesce', get('render_min_height'), 0];
/** Walls come in this many colours, picked by the house's height, so that a house keeps its own. */
export const WALLS = 6;
const WALL = ['match', ['%', ['round', ['*', HEIGHT, 7]], WALLS], ...[0, 1, 2, 3, 4].flatMap(i => [i, `wall-${i}`]), 'wall-5'];

export function style(c) {
  const of = (id, type, layer, paint, more = {}) => ({ id, type, source: 'map', 'source-layer': layer, paint, ...more });
  const line = (id, filter, color, width, more = {}, paint = {}) => of(id, 'line', 'transportation', { 'line-color': color, 'line-width': width, ...paint }, { filter: ['all', above, filter], layout: { 'line-cap': 'round', 'line-join': 'round' }, ...more });
  const dem = { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, minzoom: 5, maxzoom: 13 };
  const words = (size, more) => ({ 'text-font': ['Noto Sans Bold'], 'text-field': NAME, 'text-size': size, ...more });
  const ink = { 'text-color': c.word, 'text-halo-color': c.halo, 'text-halo-width': 1.6 };
  return {
    version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      map: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenMapTiles © OpenStreetMap' },
      // Never coarser than zoom 5: from there to a close view MapLibre's sums overflow, and it fails.
      hills: { ...dem, attribution: 'Terrain Tiles: Mapzen, AWS Open Data' }, relief: dem,
      trees: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    },
    terrain: { source: 'hills', exaggeration: 1 },
    sky: { 'sky-color': c.sky, 'horizon-color': c.haze, 'fog-color': c.haze, 'sky-horizon-blend': 0.8, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.35 },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': c.ground } },
      of('town', 'fill', 'landuse', { 'fill-color': c.town }, { filter: is('residential', 'suburb', 'neighbourhood', 'quarter') }),
      of('works', 'fill', 'landuse', { 'fill-color': c.works }, { filter: is('commercial', 'industrial', 'retail', 'railway', 'garages') }),
      of('field', 'fill', 'landcover', { 'fill-color': c.field }, { filter: is('farmland') }),
      of('park', 'fill', 'park', { 'fill-color': c.grass, 'fill-opacity': 0.55 }),
      of('grass', 'fill', 'landcover', { 'fill-color': c.grass }, { filter: is('grass', 'wetland') }),
      of('yard', 'fill', 'landuse', { 'fill-color': c.grass }, { filter: is('cemetery', 'pitch', 'playground', 'stadium', 'zoo') }),
      of('wood', 'fill', 'landcover', { 'fill-color': c.wood }, { filter: is('wood') }),
      of('sand', 'fill', 'landcover', { 'fill-color': c.sand }, { filter: is('sand', 'rock') }),
      of('ice', 'fill', 'landcover', { 'fill-color': c.ice }, { filter: is('ice') }),
      { id: 'relief', type: 'hillshade', source: 'relief', paint: { 'hillshade-shadow-color': c.shade, 'hillshade-highlight-color': c.halo, 'hillshade-accent-color': c.shade, 'hillshade-exaggeration': 0.35 } },
      of('shore', 'line', 'water', { 'line-color': c.shore, 'line-width': wide(13, 1, 20, 70), 'line-blur': wide(13, 0.5, 20, 40) }),
      of('water', 'fill', 'water', { 'fill-color': c.water }),
      of('stream', 'line', 'waterway', { 'line-color': c.water, 'line-width': wide(12, 0.6, 20, 60) }),
      line('path', is('path', 'pedestrian'), c.path, wide(14, 0.3, 20, 13)),
      line('rail', is('rail', 'transit'), c.rail, wide(14, 0.5, 20, 26), {}, { 'line-opacity': 0.8 }),
      line('ties', is('rail', 'transit'), c.ground, wide(14, 0.3, 20, 16), { minzoom: 15, layout: {} }, { 'line-dasharray': [0.35, 0.35] }),
      line('minor-edge', is(...SMALL), c.edge, wide(13, 0.7, 20, 76)),
      line('major-edge', is(...BIG), c.edge, wide(13, 1.6, 20, 146)),
      line('minor', is(...SMALL), c.minor, wide(13, 0.5, 20, 66)),
      line('major', is(...BIG), ['match', get('class'), ['motorway', 'trunk'], c.motorway, c.major], wide(13, 1.2, 20, 132)),
      line('mark', is('primary', 'secondary', 'tertiary', 'trunk', 'motorway'), c.mark, wide(16, 0.4, 20, 5), { minzoom: 16, layout: {} }, { 'line-dasharray': [10, 12] }),
      line('lamps', is(...BIG, 'minor'), '#FFB765', wide(13, 1, 20, 190), {}, { 'line-blur': wide(13, 1, 20, 150), 'line-opacity': 0.45 * c.lamp }),
      // What a house takes from the light on the side away from the sun.
      of('dark', 'line', 'building', { 'line-color': c.shade, 'line-width': wide(14, 0.6, 20, 26), 'line-blur': wide(14, 0.4, 20, 20), 'line-opacity': 0.25 }, { minzoom: 14 }),
      of('street', 'symbol', 'transportation_name', ink, { minzoom: 14, filter: ['all', above, is(...BIG, 'minor', 'service', 'track')], layout: words(['match', get('class'), BIG, 14, 12], { 'symbol-placement': 'line-center', 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport', 'text-max-width': 9, 'text-padding': 16 }) }),
      { id: 'trees', type: 'fill-extrusion', source: 'trees', minzoom: 14, paint: { 'fill-extrusion-color': leaves(c), 'fill-extrusion-height': get('h'), 'fill-extrusion-base': get('b') } },
      // Roofs first: what lies under them is then not drawn, and no windows show on top.
      of('roofs', 'fill-extrusion', 'building', { 'fill-extrusion-color': roofs(c), 'fill-extrusion-opacity': 0.7, 'fill-extrusion-height': ['+', HEIGHT, 0.5], 'fill-extrusion-base': HEIGHT }, { minzoom: 13, filter: ['!=', get('hide_3d'), true] }),
      of('buildings', 'fill-extrusion', 'building', { 'fill-extrusion-pattern': WALL, 'fill-extrusion-opacity': 0.7, 'fill-extrusion-height': HEIGHT, 'fill-extrusion-base': BASE }, { minzoom: 13, filter: ['!=', get('hide_3d'), true] }),
      of('sight', 'symbol', 'poi', ink, { minzoom: 14, filter: ['all', ['has', 'name'], ['any', ['all', is('attraction', 'castle', 'museum', 'place_of_worship', 'stadium', 'railway', 'park', 'zoo', 'theatre', 'college', 'hospital', 'harbor', 'monument', 'aerialway'), ['<=', get('rank'), 25]], ['<=', get('rank'), 4]]], layout: words(12, { 'text-max-width': 8, 'text-padding': 24, 'symbol-sort-key': get('rank') }) }),
      of('lake', 'symbol', 'water_name', { ...ink, 'text-color': mix(c.water, c.word, 0.5) }, { layout: words(14, { 'text-max-width': 8 }) }),
      of('quarter', 'symbol', 'place', ink, { maxzoom: 17, filter: is('city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood', 'hamlet', 'island'), layout: words(['match', get('class'), ['city', 'town'], 20, ['village', 'suburb'], 16, 14], { 'text-max-width': 8, 'text-padding': 40 }) }),
    ],
  };
}
/** Tiles, slate, flat roofs: by the house's height, as with the walls. */
export const roofs = c => ['match', ['%', ['round', ['*', HEIGHT, 3]], 4], 0, c.roof, 1, mix(c.roof, '#B4654A', 0.4), 2, mix(c.roof, '#7C858B', 0.45), mix(c.roof, c.halo, 0.35)];
export const leaves = c => ['match', get('k'), 0, c.trunk, 1, c.leafA, 2, c.leafB, 3, c.leafC, c.fir];

const PLASTER = ['#E4D3B8', '#D8B99A', '#EAE2D2', '#C98F74', '#C9CCC8', '#DCC9A0'];
/** A wall with windows, four floors by four, as a picture for the map. At night some of the windows are lit. */
export function wall(i, c, day) {
  const S = 128, x = Object.assign(new OffscreenCanvas(S, S)).getContext('2d'), base = mix(mix('#1C232B', PLASTER[i], 0.12), PLASTER[i], day), dark = mix('#0B1016', '#5F7280', day);
  x.fillStyle = base; x.fillRect(0, 0, S, S);
  x.fillStyle = mix(base, c.shade, 0.18); for (let f = 0; f < 4; f++) x.fillRect(0, f * 32 + 30, S, 2);
  let k = i * 97 + 13; const random = () => (k = k * 16807 % 2147483647) / 2147483647; random(); random();
  for (let f = 0; f < 4; f++) for (let w = 0; w < 4; w++) {
    const lit = random() < 0.38 * c.lamp; x.fillStyle = lit ? mix('#E9A84E', '#FFD98C', random()) : mix(dark, base, 0.15 + 0.2 * random());
    const slim = i % 2 ? 12 : 16; x.fillRect(w * 32 + (32 - slim) / 2, f * 32 + 8, slim, 17);
  }
  return x.getImageData(0, 0, S, S);
}
