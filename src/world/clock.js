// The time where he is. `tzlookup` (CC0) gives the time zone of a place.
import { sun } from './sky.js';

/** Minutes since midnight on the clocks of `zone`. */
export function minutes(ms, zone) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ms), n = t => +p.find(x => x.type === t).value;
  return n('hour') * 60 + n('minute');
}
export const clock = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;

/** Sunrise and sunset on that day, in minutes on the clocks there; null where the sun stays up or down. */
export function sunTimes(lat, lon, ms, zone) {
  const start = ms - minutes(ms, zone) * 60_000, out = { rise: null, set: null }; let was = sun(lat, lon, start).height;
  for (let m = 1; m <= 1440; m++) { const h = sun(lat, lon, start + m * 60_000).height; if (was < -0.833 && h >= -0.833) out.rise ??= m % 1440; if (was >= -0.833 && h < -0.833) out.set ??= m % 1440; was = h; }
  return out;
}

/**
 * The moment to show at a place. `hour`: minutes on its clocks, 'rise', 'set', or null for now. `month`: 0 to 11, its latest one so
 * that satellites have seen it, or null for now.
 */
export function moment({ hour = null, month = null }, lat, lon, zone, real) {
  let ms = real;
  if (month != null) { const d = new Date(real); if (d.getUTCMonth() !== month) { d.setUTCDate(Math.min(28, d.getUTCDate())); d.setUTCMonth(month); if (d > real) d.setUTCFullYear(d.getUTCFullYear() - 1); ms = +d; } }
  if (typeof hour === 'string') hour = sunTimes(lat, lon, ms, zone)[hour];
  return hour == null ? ms : ms + (hour - minutes(ms, zone)) * 60_000;
}

/** How long, as 4:05 or 1:04:05. */
export function lasted(s) { const t = Math.floor(s), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, two = n => String(n).padStart(2, '0'); return h ? `${h}:${two(m)}:${two(t % 60)}` : `${m}:${two(t % 60)}`; }
export const km = m => m < 100_000 ? (m / 1000).toFixed(m < 10_000 ? 2 : 1) : String(Math.round(m / 1000));
