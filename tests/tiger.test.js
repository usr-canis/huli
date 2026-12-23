import test from 'node:test';
import assert from 'node:assert/strict';
import TigerKit from '../src/tiger/tiger.js';

const run = (m, seconds, v, parked) => { for (let i = 0; i < seconds * 60; i++) m.step(1 / 60, v, parked, false); };

test('his gait follows his speed, one at a time', () => {
  const m = new TigerKit.Mind(); run(m, 3, 9); assert.equal(m.act, 'walk'); run(m, 4, 30); assert.equal(m.act, 'trot'); run(m, 4, 75); assert.equal(m.act, 'run');
});
test('at rest he sits, and sleeps when he lies down', () => {
  const m = new TigerKit.Mind(); run(m, 5, 0); assert.equal(m.act, 'sit'); run(m, 12, 0, { now: false }); assert.equal(m.act, 'sleep');
});
test('nothing in his body snaps while he speeds up and slows down', () => {
  // The largest change from one step to the next. Quick movement shrinks with the step; a snap would not.
  const largest = hz => {
    const m = new TigerKit.Mind(); let was = null, most = 0;
    for (let i = 0; i < hz * 40; i++) {
      m.step(1 / hz, 40 + 40 * Math.sin(i / hz * 0.3), null, false);
      if (was && i > hz) for (let k = 0; k < was.length; k++) most = Math.max(most, Math.abs(m.pose[k] - was[k]));
      was = Float32Array.from(m.pose);
    }
    return most;
  };
  const coarse = largest(60), fine = largest(480);
  assert.ok(fine < coarse / 4, `${coarse} at 60 a second, ${fine} at 480`);
});
