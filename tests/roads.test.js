import test from 'node:test';
import assert from 'node:assert/strict';
import { Roads } from '../src/world/roads.js';
import { Runner, TOP } from '../src/world/runner.js';

const net = (...lines) => { const r = new Roads(20, 80); for (const [p, more] of lines) r.road(p, more); return r; };
const run = (u, seconds, go = true, brake = false, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { u.step(1 / 60, go, brake); each(); } };
const cross = () => net([[[0, 0], [0, 200]]], [[[0, 200], [0, 900]]], [[[-900, 200], [0, 200]]], [[[0, 200], [900, 200]]]);

test('he goes straight on when nothing is asked', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 5)); run(u, 25);
  assert.ok(Math.abs(u.x) < 0.1 && u.y > 250, `${u.x}, ${u.y}`);
});

test('he turns where he is asked to, and never leaves the road', () => {
  for (const side of [-1, 1]) {
    const r = cross(), u = new Runner(r, r.nearest(0, 5)); let off = 0, step = 0, was = [u.x, u.y];
    assert.ok(u.turn(side)); assert.equal(u.next.side, side); assert.ok(Math.abs(u.next.metres - 195) < 1);
    run(u, 25, true, false, () => { off = Math.max(off, r.nearest(u.x, u.y).d); step = Math.max(step, Math.hypot(u.x - was[0], u.y - was[1])); was = [u.x, u.y]; });
    assert.ok(u.x * side > 50 && Math.abs(u.y - 200) < 0.1, `${u.x}, ${u.y}`); assert.equal(u.next, null);
    assert.ok(off < 1.5, `off the road by ${off}`); assert.ok(step <= TOP / 60 + 0.01, `a jump of ${step}`);
  }
});

test('he slows for a corner, and reaches 60 km/h on a straight', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 5)); let corner = 99, top = 0; u.turn(1);
  run(u, 40, true, false, () => { if (Math.abs(u.x) < 1.5 && Math.abs(u.y - 200) < 1.5) corner = Math.min(corner, u.v); top = Math.max(top, u.v); });
  assert.ok(corner < 6, `${corner}`); assert.ok(Math.abs(top - TOP) < 0.2, `${top}`);
});

test('a bridge is not a junction', () => {
  const r = net([[[0, 0], [0, 900]]], [[[-300, 200], [300, 200]], { level: 1 }]), u = new Runner(r, r.nearest(0, 5));
  assert.equal(r.meets(r.pieces[0]).length, 0); assert.equal(u.turn(1), false);
});

test('at a dead end he turns round', () => {
  const r = net([[[0, 0], [0, 120]]]), u = new Runner(r, r.nearest(0, 5)); let far = 0, spin = 0, was = u.heading;
  run(u, 60, true, false, () => { far = Math.max(far, u.y); spin = Math.max(spin, Math.abs(u.heading - was)); was = u.heading; });
  assert.ok(far > 115 && far <= 120.01, `${far}`); assert.ok(u.run > 250, `${u.run}`); assert.ok(spin < 0.07, `a snap of ${spin}`);
});

test('the brake stops him, and he stays', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 5)); run(u, 6); assert.ok(u.v > 8); run(u, 4, false, true); assert.equal(u.v, 0);
  const y = u.y; run(u, 2, false); assert.equal(u.y, y);
});

test('asking twice keeps the turn, or takes the road further round', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 5)); u.turn(1); assert.ok(u.turn(1)); assert.ok(u.turn(1)); run(u, 25); assert.ok(u.x > 50, `${u.x}`);
  const fork = net([[[0, 0], [0, 200]]], [[[0, 200], [0, 900]]], [[[0, 200], [500, 700]]], [[[0, 200], [900, 200]]]), w = new Runner(fork, fork.nearest(0, 5));
  w.turn(1); w.turn(1); run(w, 25); assert.ok(w.x > 50 && Math.abs(w.y - 200) < 0.1, `${w.x}, ${w.y}`);
});

test('at full speed he still takes a side road five metres ahead', () => {
  const r = net([[[0, 0], [0, 400]]], [[[0, 400], [0, 1200]]], [[[0, 400], [300, 400]]]), u = new Runner(r, r.nearest(0, 5)); let was = [u.x, u.y], step = 0;
  while (u.s < 390) u.step(1 / 60, true, false);
  assert.ok(u.v > 16, `${u.v}`); was = [u.x, u.y]; assert.ok(u.turn(1)); assert.ok(u.next.metres < 6);
  run(u, 6, true, false, () => { step = Math.max(step, Math.hypot(u.x - was[0], u.y - was[1])); was = [u.x, u.y]; });
  assert.ok(u.x > 15 && Math.abs(u.y - 400) < 0.1, `${u.x}, ${u.y}`); assert.ok(step <= TOP / 60 + 0.01, `a jump of ${step}`);
});

test('a small road that ends at another is joined to it, whatever level it is said to be on', () => {
  const r = net([[[0, 0], [0, 900]]], [[[0, 200], [300, 200]], { level: -1 }]), u = new Runner(r, r.nearest(0, 5)); assert.ok(u.turn(1)); run(u, 20); assert.ok(u.x > 50);
});

test('he starts on a road that leads somewhere', () => {
  const r = net([[[0, 0], [0, 40]]], [[[60, 0], [60, 6000]]]);
  assert.equal(r.nearest(0, 5).piece.id, 0); assert.equal(r.start(0, 5).piece.id, 1); assert.equal(r.start(0, 5, 1e6), null);
});

test('a U-turn takes him back along the same road, without a jump or a snap', () => {
  const r = net([[[0, 0], [0, 3000]]]), u = new Runner(r, r.nearest(0, 5)); run(u, 12);
  const from = u.y, was = { x: u.x, y: u.y, h: u.heading }; let far = 0, step = 0, spin = 0;
  u.uturn(); assert.ok(u.turning);
  run(u, 14, true, false, () => { far = Math.max(far, u.y); step = Math.max(step, Math.hypot(u.x - was.x, u.y - was.y)); spin = Math.max(spin, Math.abs(u.heading - was.h)); Object.assign(was, { x: u.x, y: u.y, h: u.heading }); });
  assert.ok(far - from < 40, `went on for ${far - from}`); assert.ok(u.y < from - 30, `${from} to ${u.y}`); assert.ok(!u.turning);
  assert.ok(step <= TOP / 60 + 0.01, `a jump of ${step}`); assert.ok(spin < 0.07, `a snap of ${spin}`); assert.ok(Math.abs(Math.cos(u.heading) + 1) < 0.01);
});

test('standing, he turns on the spot, and back again', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 100)); u.uturn(); run(u, 3, false);
  assert.ok(Math.hypot(u.x, u.y - 100) < 0.01, `${u.x}, ${u.y}`); assert.ok(Math.cos(u.heading) < -0.99);
  u.uturn(); run(u, 3, false); assert.ok(Math.cos(u.heading) > 0.99); assert.ok(u.turn(1)); run(u, 25); assert.ok(u.x > 50);
});

test('after a U-turn past a junction, left and right are those of the way back', () => {
  const r = cross(), u = new Runner(r, r.nearest(0, 5)); run(u, 20); assert.ok(u.y > 210, `${u.y}`);
  u.uturn(); assert.ok(u.turn(1)); run(u, 40);
  assert.ok(u.x < -50 && Math.abs(u.y - 200) < 0.1, `${u.x}, ${u.y}`);
});

test('a turn asked for while he is in another does not make him jump', () => {
  for (let late = 0; late < 60; late++) {
    const r = net([[[0, 0], [0, 60]]], [[[0, 60], [0, 900]]], [[[0, 60], [900, 60]]], [[[300, 60], [300, 900]]]), u = new Runner(r, r.nearest(0, 5)); let was = [u.x, u.y], step = 0;
    const each = () => { step = Math.max(step, Math.hypot(u.x - was[0], u.y - was[1])); was = [u.x, u.y]; };
    u.turn(1); while (u.s < 48 + late / 4) { u.step(1 / 60, true, false); each(); }
    u.turn(-1); run(u, 3, true, false, each);
    assert.ok(step <= TOP / 60 + 0.01, `a jump of ${step} when asked at metre ${48 + late / 4}`);
  }
});

/** A town of blocks, `n` streets each way, `gap` metres apart, some of them missing. */
function town(n, gap, lost = 0.15) {
  const r = new Roads(20, 80); let k = 7; const random = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (i < n - 1 && random() > lost) r.road([[i * gap, j * gap], [i * gap + gap, j * gap]]); if (j < n - 1 && random() > lost) r.road([[i * gap, j * gap], [i * gap, j * gap + gap]]); }
  r.has = () => true; return { r, random };
}

test('wandering, he never comes back to where he has been', () => {
  const { r, random } = town(40, 90), u = new Runner(r, r.nearest(900, 900)), been = new Map(); let step = 0, was = [u.x, u.y], again = 0, off = 0;
  u.roam(random);
  run(u, 240, false, false, () => {
    step = Math.max(step, Math.hypot(u.x - was[0], u.y - was[1])); was = [u.x, u.y]; off = Math.max(off, r.nearest(u.x, u.y).d);
    const c = `${Math.round(u.x / 5)},${Math.round(u.y / 5)}`; if (u.run - (been.get(c) ?? u.run) > 40) again++; if (!been.has(c)) been.set(c, u.run);
  });
  assert.ok(u.run > 1200, `only ${u.run} m`); assert.equal(again, 0); assert.ok(off < 1.5); assert.ok(step <= TOP / 60 + 0.01, `a jump of ${step}`);
});

test('a control takes him back at once, and turns work again', () => {
  const { r, random } = town(20, 90, 0), u = new Runner(r, r.nearest(900, 300)); u.roam(random); run(u, 20, false);
  const was = [u.x, u.y]; assert.ok(u.turn(1)); assert.equal(u.wander, null); assert.ok(u.next.metres < 100, `${u.next.metres}`);
  assert.deepEqual([u.x, u.y], was); run(u, 15); assert.equal(u.next, null);
});
