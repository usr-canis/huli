import test from 'node:test';
import assert from 'node:assert/strict';
import { light, moon, sun } from '../src/world/sky.js';
import { gold, green } from '../src/world/season.js';
import { angle, Glide } from '../src/world/glide.js';
import { dot, greenness, kind, periods } from '../src/world/land.js';
import { anywhere, RANGE, worth } from '../src/world/spawn.js';
import { colours, mix } from '../src/world/map.js';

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

test('he moves smoothly: no jump at a new place, no step back, and the short way round', () => {
  const g = new Glide(); g.fix([[20, 80]], 0, 1.4);
  let was = g.y;
  for (let i = 0; i < 300; i++) {
    if (i % 60 === 59) g.fix([[g.lat - 0.000005, g.lon]], 0, 1.4);
    g.step(1 / 60);
    assert.ok(g.y >= was && g.y - was < 0.06, `frame ${i}: ${g.y - was}`); was = g.y;
  }
  near(angle(350, 10), 20, 1e-9, 'turn');
});

test('he wakes within the range, and away from earlier places', () => {
  let n = 0; const random = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647, before = [];
  for (let i = 0; i < 200; i++) {
    const a = anywhere(random, before.slice(-3)), [w, s, e, nn] = RANGE[a.region];
    assert.ok(a.lon >= w && a.lon <= e && a.lat >= s && a.lat <= nn);
    for (const [la, lo] of before.slice(-3)) assert.ok(Math.hypot((la - a.lat) * 110.54, (lo - a.lon) * 110.54 * Math.cos(a.lat * Math.PI / 180)) > 150);
    before.push([a.lat, a.lon]);
  }
  assert.ok(worth({ buildings: 400, water: 1, green: 0 })); assert.ok(!worth({ buildings: 20, water: 1, green: 3 })); assert.ok(!worth({ buildings: 400, water: 0, green: 0 }));
});

test('colours go from night to day', () => {
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(colours(1, 60).ground.toUpperCase(), '#E6EAD8'); assert.equal(colours(0, -40).ground.toUpperCase(), '#0E1A13');
});
