// How green the land usually is, by place and time of year (from Hejje). 0 is bare, 1 is lush.
// Near the tropics it follows the rains, further north the summer. South of the equator it is half a year later.
const RAINS = [0.5, 0.35, 0.2, 0.1, 0.2, 0.5, 0.8, 0.95, 1, 0.95, 0.8, 0.65];
const SUMMERS = [0.1, 0.1, 0.3, 0.7, 0.95, 1, 0.95, 0.85, 0.7, 0.5, 0.2, 0.1];
const LEAVES_TURN = [0, 0, 0, 0, 0, 0, 0, 0, 0.25, 1, 0.6, 0];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function dayOf(lat, ms) {
  const d = new Date(ms), day = Math.floor((ms - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86_400_000) + 1;
  return (day + (lat < 0 ? 182 : 0)) % 365;
}
function at(months, day) {
  const m = (day - 15) / 30.42 + 12, i = Math.floor(m);
  return months[i % 12] + (months[(i + 1) % 12] - months[i % 12]) * (m - i);
}
/** 0 where there is no winter, 1 where the year turns around it. */
export const wintry = lat => clamp((Math.abs(lat) - 28) / 10, 0, 1);

export function green(lat, ms) {
  const day = dayOf(lat, ms), rainy = 0.85 + (at(RAINS, day) - 0.85) * clamp(Math.abs(lat) / 10, 0.25, 1);
  return rainy + (at(SUMMERS, day) - rainy) * wintry(lat);
}
/** How far the leaves have turned gold. */
export const gold = (lat, ms) => at(LEAVES_TURN, dayOf(lat, ms)) * wintry(lat);
