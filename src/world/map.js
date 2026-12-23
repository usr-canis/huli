// The real map, without people's names on it: land, water, roads and raised buildings, on real hills.
// Colours from Hejje's live map, by day and by night, and in between.
const DAY = { ground: '#E6EAD8', water: '#AECBD0', green: '#B9CFA3', top: '#CDD1BA', minor: '#DDE0CC', major: '#D6D8C2', edge: '#B4BFA0', sky: '#A9C7D6', haze: '#DCE5DC' };
const NIGHT = { ground: '#0E1A13', water: '#0C1D24', green: '#14271A', top: '#213126', minor: '#18251C', major: '#1C2B21', edge: '#0A130D', sky: '#070D14', haze: '#0B1512' };
const DAWN = { sky: '#6D7FA0', haze: '#F0B684' };
const part = (c, i) => parseInt(c.slice(1 + 2 * i, 3 + 2 * i), 16);
export const mix = (a, b, f) => '#' + [0, 1, 2].map(i => Math.round(part(a, i) + (part(b, i) - part(a, i)) * f).toString(16).padStart(2, '0')).join('');

/** The colours at a light: `day` 0 to 1, and the sun's height for the red of dawn and dusk. */
export function colours(day, sunHeight) {
  const c = Object.fromEntries(Object.keys(DAY).map(k => [k, mix(NIGHT[k], DAY[k], day)])), low = Math.max(0, 1 - Math.abs(sunHeight + 1) / 8);
  return { ...c, sky: mix(c.sky, DAWN.sky, low * 0.6), haze: mix(c.haze, DAWN.haze, low * 0.8) };
}

const is = (...v) => ['in', ['get', 'class'], ['literal', v]], wide = (...s) => ['interpolate', ['exponential', 2], ['zoom'], ...s];
export function style(c) {
  const of = (id, type, layer, paint, more = {}) => ({ id, type, source: 'map', 'source-layer': layer, paint, ...more });
  const road = (id, filter, color, width) => of(id, 'line', 'transportation', { 'line-color': color, 'line-width': width }, { filter, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  const height = ['coalesce', ['get', 'render_height'], 6];
  return {
    version: 8,
    sources: {
      map: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenMapTiles © OpenStreetMap' },
      hills: { type: 'raster-dem', tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Terrain Tiles: Mapzen, AWS Open Data' },
    },
    terrain: { source: 'hills', exaggeration: 1 },
    sky: { 'sky-color': c.sky, 'horizon-color': c.haze, 'fog-color': c.haze, 'sky-horizon-blend': 0.8, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.2 },
    layers: [
      { id: 'ground', type: 'background', paint: { 'background-color': c.ground } },
      of('green', 'fill', 'landcover', { 'fill-color': c.green, 'fill-opacity': 0.6 }, { filter: is('wood', 'grass', 'farmland', 'wetland') }),
      of('park', 'fill', 'park', { 'fill-color': c.green }),
      of('water', 'fill', 'water', { 'fill-color': c.water }),
      of('stream', 'line', 'waterway', { 'line-color': c.water, 'line-width': wide(12, 0.6, 20, 60) }),
      road('minor', is('minor', 'service', 'track'), c.minor, wide(13, 0.5, 20, 70)),
      road('major-edge', is('primary', 'secondary', 'tertiary', 'trunk', 'motorway'), c.edge, wide(13, 1.4, 20, 150)),
      road('major', is('primary', 'secondary', 'tertiary', 'trunk', 'motorway'), c.major, wide(13, 1.2, 20, 136)),
      of('buildings', 'fill-extrusion', 'building', { 'fill-extrusion-color': c.top, 'fill-extrusion-height': height, 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] }, { minzoom: 13 }),
    ],
  };
}
