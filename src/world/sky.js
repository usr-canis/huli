// Where the sun and the moon stand, for any place and moment. Angles in degrees, time in epoch ms.
const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R), mod = (a, n) => ((a % n) + n) % n;
const days = ms => ms / 86_400_000 + 2440587.5 - 2451545;

function tilt(ms) { return 23.4393 - 3.563e-7 * days(ms); }

/** The sun's longitude along the ecliptic. */
function sunLongitude(ms) {
  const t = days(ms) / 36525, m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const c = sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * m) * (0.019993 - 0.000101 * t) + sin(3 * m) * 0.000289;
  return mod(280.46646 + t * (36000.76983 + t * 0.0003032) + c - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t), 360);
}

/** The moon along and above the ecliptic, and its distance in km: the largest terms only, good to about a third of a degree. */
function moonOrbit(ms) {
  const d = days(ms), L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d;
  const D = 297.850 + 12.190749 * d, S = 357.529 + 0.98560028 * d;
  const lon = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(S) - 0.114 * sin(2 * F);
  const lat = 5.128 * sin(F) + 0.281 * sin(M + F) + 0.278 * sin(M - F) + 0.173 * sin(2 * D - F);
  return { lon: mod(lon, 360), lat, km: 385001 - 20905 * cos(M) - 3699 * cos(2 * D - M) - 2956 * cos(2 * D) };
}

/** From the ecliptic to height above the horizon and compass direction. */
function seen(lon, lat, ms, la, lo) {
  const e = tilt(ms), dec = Math.asin(sin(lat) * cos(e) + cos(lat) * sin(e) * sin(lon)) / R;
  const ra = Math.atan2(sin(lon) * cos(e) - Math.tan(lat * R) * sin(e), cos(lon)) / R;
  const hour = 280.46061837 + 360.98564736629 * days(ms) + lo - ra;
  const height = Math.asin(sin(la) * sin(dec) + cos(la) * cos(dec) * cos(hour)) / R;
  const az = Math.atan2(sin(hour), cos(hour) * sin(la) - Math.tan(dec * R) * cos(la)) / R + 180;
  return { height, az: mod(az, 360) };
}

export function sun(lat, lon, ms) { return seen(sunLongitude(ms), 0, ms, lat, lon); }

/** The moon: height, az, `lit` (0 new to 1 full) and `age` (0 new, 0.5 full, towards 1 waning). */
export function moon(lat, lon, ms) {
  const m = moonOrbit(ms), p = seen(m.lon, m.lat, ms, lat, lon), apart = mod(m.lon - sunLongitude(ms), 360);
  // Seen from the ground, not from the middle of the earth, it stands up to a degree lower.
  p.height -= Math.asin(6378 / m.km) / R * cos(p.height);
  return { ...p, lit: (1 - cos(apart) * cos(m.lat)) / 2, age: apart / 360 };
}

/** How much light there is, 0 (a moonless night) to 1 (day), and how much of it is the moon's. */
export function light(lat, lon, ms) {
  const s = sun(lat, lon, ms).height, m = moon(lat, lon, ms), day = Math.min(1, Math.max(0, (s + 12) / 18));
  const night = Math.max(0, sin(m.height)) * m.lit ** 2 * 0.25;
  return { day: day * day * (3 - 2 * day), moon: night };
}
