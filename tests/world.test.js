import test from 'node:test';
import assert from 'node:assert/strict';
import { light, moon, sun } from '../src/world/sky.js';
import { gold, green } from '../src/world/season.js';
import { dot, greenness, kind, periods } from '../src/world/land.js';
import { clock, km, lasted, minutes, moment, sunTimes } from '../src/world/clock.js';
import { colours, mix } from '../src/world/map.js';
import { Trees } from '../src/world/trees.js';
import { Where, facts } from '../src/world/where.js';

const at = Date.parse, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, expected ${b} ± ${by}`);

test('the sun stands overhead on the equator at the equinox, and low in a northern winter', () => {
  const noon = sun(0, 0, at('2025-03-20T12:07:00Z'));
  near(noon.height, 90, 0.5, 'equinox');
  near(sun(51.4779, 0, at('2025-06-21T12:02:00Z')).height, 61.96, 0.1, 'Greenwich, midsummer noon');
  near(sun(51.4779, 0, at('2025-12-21T11:58:00Z')).height, 15.09, 0.1, 'Greenwich, midwinter noon');
  near(sun(51.4779, 0, at('2025-06-21T12:02:00Z')).az, 180, 1, 'south at noon');
  assert.ok(sun(20, 80, at('2025-06-21T00:30:00Z')).az < 90, 'rises in the east');
});

test('the moon keeps its real phases', () => {
  // Two eclipses: a new moon of 8 April 2024 and a full moon of 14 March 2025.
  assert.ok(moon(20, 80, at('2024-04-08T18:21:00Z')).lit < 0.005);
  assert.ok(moon(20, 80, at('2025-03-14T06:55:00Z')).lit > 0.995);
  near(moon(20, 80, at('2025-03-06T16:32:00Z')).lit, 0.5, 0.03, 'first quarter');
  assert.ok(moon(20, 80, at('2025-03-06T16:32:00Z')).age < 0.5, 'waxing');
});

test('in an eclipse of the sun the moon stands before it', () => {
  // Totality over Mazatlán, Mexico, 8 April 2024.
  const t = at('2024-04-08T18:09:00Z'), s = sun(23.22, -106.42, t), m = moon(23.22, -106.42, t);
  near(m.height, s.height, 0.7, 'height'); near(m.az, s.az, 2.5, 'direction');
});

test('a full moon lights the night, a new moon does not', () => {
  const full = light(20, 80, at('2025-03-14T18:30:00Z')), dark = light(20, 80, at('2025-03-29T18:30:00Z'));
  assert.equal(full.day, 0); assert.ok(full.moon > 0.15); assert.ok(dark.moon < 0.01);
  assert.equal(light(20, 80, at('2025-03-14T06:30:00Z')).day, 1);
});

test('the land browns before the rains, and the north turns gold in October', () => {
  assert.ok(green(20, at('2025-04-15')) < 0.2); assert.ok(green(20, at('2025-09-15')) > 0.9);
  assert.ok(green(45, at('2025-01-15')) < 0.2); assert.ok(gold(45, at('2025-10-15')) > 0.9); assert.equal(gold(20, at('2025-10-15')), 0);
});

test('satellite colours are read as kinds of land and greenness', () => {
  assert.equal(kind(0x218A21), 'evergreen'); assert.equal(kind(0x123456), null);
  assert.equal(greenness(0x056400), 0.8); assert.equal(greenness(0xF1ECEC), null);
  assert.deepEqual(periods(at('2026-12-23T00:00:00Z'), 2), ['2026-12-19', '2026-12-03']);
  assert.deepEqual(dot(0, 0), { x: 128, y: 128, px: 0, py: 0 });
});

test('the clock is that of the place, and the sun rises when it does there', () => {
  const t = at('2026-06-20T10:00:00Z');
  assert.equal(clock(minutes(t, 'Europe/Paris')), '12:00'); assert.equal(clock(minutes(t, 'Asia/Kolkata')), '15:30');
  const d = sunTimes(48.8566, 2.3522, t, 'Europe/Paris');
  near(d.rise, 5 * 60 + 47, 2, 'sunrise in Paris'); near(d.set, 21 * 60 + 58, 2, 'sunset in Paris');
  assert.deepEqual(sunTimes(69.65, 18.96, t, 'Europe/Oslo'), { rise: null, set: null }, 'midnight sun in Tromsø');
  assert.equal(lasted(65.9), '1:05'); assert.equal(lasted(3725), '1:02:05'); assert.equal(km(1234), '1.23'); assert.equal(km(12345), '12.3');
});

test('colours go from night to day', () => {
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(colours(1, 60).ground.toUpperCase(), '#DFE0C8'); assert.equal(colours(0, -40).ground.toUpperCase(), '#121A1B');
});

test('time and season are now, until they are chosen', () => {
  const real = at('2026-12-23T10:00:00Z'), go = pick => moment(pick, 28.6, 77.2, 'Asia/Kolkata', real), iso = ms => new Date(ms).toISOString().slice(0, 16);
  assert.equal(go({}), real);
  assert.equal(iso(go({ month: 6 })), '2026-07-23T10:00', 'the last July'); assert.equal(go({ month: 11 }), real);
  assert.equal(iso(moment({ month: 11 }, 28.6, 77.2, 'Asia/Kolkata', at('2026-03-31T10:00:00Z'))), '2025-12-28T10:00', 'a December that has been');
  assert.equal(iso(go({ hour: 0 })), '2026-12-22T18:30', 'midnight in Delhi');
  near(minutes(go({ hour: 'set', month: 6 }), 'Asia/Kolkata'), 19 * 60 + 17, 2, 'sunset in Delhi in July');
  assert.equal(iso(moment({ hour: 'set' }, 69.65, 18.96, 'Europe/Oslo', at('2026-06-20T10:00:00Z'))), '2026-06-20T10:00', 'no sunset: as it is');
});

test('a tree stays where it is as he goes by', () => {
  const t = new Trees(); t.at = () => 1; const where = f => new Set(f.features.map(x => x.geometry.coordinates[0][0].map(v => v.toFixed(7)).join()));
  const a = where(t.near(47.0002, 8.0002, 100)), b = where(t.near(47.0003, 8.0004, 200)); assert.ok(a.size > 100);
  assert.ok([...a].filter(k => !b.has(k)).length < a.size * 0.02);
  t.at = () => 3; assert.equal(t.near(47, 8, 100).features.length, 0);
});

test('the road is told in words, and only details of that very road', () => {
  const piece = { cls: 'primary', oneway: 1, brunnel: 'bridge' }, seen = { road: 'Oike Street', type: 'primary', tags: { lanes: '3', maxspeed: '50', surface: 'asphalt' } };
  assert.deepEqual(facts(piece, 'Oike Street', seen), [['Kind', 'Main road'], ['Speed limit', '50 km/h'], ['Lanes', '3'], ['Surface', 'Asphalt'], ['Direction', 'One way'], ['On', 'A bridge']]);
  assert.deepEqual(facts(piece, 'Other Street', seen), [['Kind', 'Main road'], ['Direction', 'One way'], ['On', 'A bridge']]);
});

test('the search is asked seldom', async () => {
  let n = 0; const w = new Where(async () => (n++, { ok: true, json: async () => ({ category: 'highway', type: 'primary', address: { road: 'A', suburb: 'B', city: 'C', country: 'D' } }) }));
  assert.deepEqual((await w.look(10, 10, 60, 10000)).area, ['B', 'C', 'D']);
  await w.look(10.0001, 10, 60, 60000); await w.look(10.1, 10, 60, 13000); assert.equal(n, 1); await w.look(10.1, 10, 60, 15000); assert.equal(n, 2);
});
