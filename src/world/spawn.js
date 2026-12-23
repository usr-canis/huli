// Where he wakes: a different place each time, anywhere tigers live or once lived.
// The boxes [west, south, east, north] are ROUGH. They are to be replaced by the published historical range.
export const RANGE = {
  'central India': [75, 18, 86, 25], 'Himalayan foothills': [78, 26.5, 92, 29.5], 'Bengal': [87, 21.6, 91, 25], 'western India': [73, 14.5, 77.5, 24.5],
  'Burma and Thailand': [95, 13, 102.5, 23], 'Indochina': [102.5, 10.5, 108.5, 21], 'Malaya': [100.5, 2, 103.7, 6.5], 'Sumatra': [97, -5.5, 105.5, 5],
  'Java': [106, -8.3, 114, -6.3], 'southern China': [107, 23, 119, 31], 'Manchuria and the Amur': [125, 42.5, 137, 50], 'Korea': [126.3, 34.8, 129.3, 41.5],
  'southern Caspian': [48.5, 36, 56, 38.2], 'Central Asia': [59, 40, 69, 46], 'eastern Anatolia': [38.5, 37, 44.5, 40.5],
};
const KY = 110.54, R = Math.PI / 180;

/** A random spot in a random part of the range. Places near `not` ([lat, lon] of earlier journeys) are avoided. */
export function anywhere(random = Math.random, not = []) {
  const names = Object.keys(RANGE);
  for (let i = 0; ; i++) {
    const region = names[Math.floor(random() * names.length)], [w, s, e, n] = RANGE[region];
    const lat = s + (n - s) * random(), lon = w + (e - w) * random();
    if (i > 30 || not.every(([a, b]) => Math.hypot((a - lat) * KY, (b - lon) * KY * Math.cos(lat * R)) > 150)) return { region, lat, lon };
  }
}

/** Whether a place is worth waking in: ruins to walk through and something wild. `seen` counts what the map has within a few km. */
export const worth = seen => seen.buildings >= 150 && seen.water + seen.green >= 1;
