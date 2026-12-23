// The first scene: he wakes somewhere, on the real map, under the real sun, and walks. It is here to show that the
// parts work together, not how the game will look (docs/PLAN.md).
import TigerKit from './tiger/tiger.js';
import { Glide } from './world/glide.js';
import { colours, style } from './world/map.js';
import { anywhere, worth } from './world/spawn.js';
import { light, moon, sun } from './world/sky.js';
import { land } from './world/land.js';
import { green } from './world/season.js';

const $ = id => document.getElementById(id), asked = new URLSearchParams(location.search), R = Math.PI / 180;
const CLOSE = 20.9, LOW = 72, WALK = 1.4, TROT = 3.5, clock = asked.has('t') ? Date.parse(asked.get('t')) : Date.now(), began = Date.now();
const now = () => clock + Date.now() - began;
const idle = map => new Promise(done => { const t = setTimeout(done, 15_000); map.once('idle', () => { clearTimeout(t); done(); }); });
const read = k => { try { return JSON.parse(localStorage.getItem(k)) ?? []; } catch { return []; } };

/** A town in the wild, somewhere in the range: found on the map itself. */
async function wake(map) {
  if (asked.has('at')) { const [lat, lon] = asked.get('at').split(',').map(Number); return { lat, lon }; }
  const before = read('woke');
  for (let i = 0; i < 12; i++) {
    const a = anywhere(Math.random, before);
    map.jumpTo({ center: [a.lon, a.lat], zoom: 8.5, pitch: 0 });
    await idle(map);
    const towns = map.querySourceFeatures('map', { sourceLayer: 'place', filter: ['in', ['get', 'class'], ['literal', ['town', 'city']]] });
    if (!towns.length) continue;
    const [lon, lat] = towns[Math.floor(Math.random() * towns.length)].geometry.coordinates;
    map.jumpTo({ center: [lon, lat], zoom: 14 });
    await idle(map);
    // The map keeps many houses as one feature: what counts is how many outlines it holds.
    const count = l => map.querySourceFeatures('map', { sourceLayer: l }).reduce((n, { geometry: g }) => n + (g.type.startsWith('Multi') ? g.coordinates.length : 1), 0);
    if (!worth({ buildings: count('building'), water: count('water') + count('waterway'), green: count('landcover') + count('park') })) continue;
    try { localStorage.setItem('woke', JSON.stringify([...before, [lat, lon]].slice(-20))); } catch { /* not kept, then */ }
    return { lat, lon };
  }
  throw Error('No place found. Is there a connection?');
}

async function begin() {
  const map = new maplibregl.Map({ container: 'map', style: style(colours(1, 40)), interactive: false, attributionControl: { compact: true }, maxPitch: 80, maxZoom: 22, fadeDuration: 0, center: [90, 25], zoom: 3 });
  await new Promise(ok => map.once('load', ok));
  const [body, at] = await Promise.all([fetch('src/tiger/tiger.json').then(r => r.json()), wake(map)]);
  const canvas = $('tiger'), tiger = TigerKit.make(canvas, body), mind = new TigerKit.Mind(), glide = new Glide();
  if (!tiger) throw Error('This phone cannot draw him.');
  let heading = asked.has('h') ? +asked.get('h') : Math.random() * 360, want = 0, turn = 0, last = 0, fixed = 0, lit = 0;
  glide.fix([[at.lat, at.lon]], heading, 0);
  map.jumpTo({ center: [at.lon, at.lat], zoom: CLOSE, pitch: LOW, bearing: heading });

  // Hold to walk, two fingers to trot, move sideways to turn. On a keyboard: arrows, and shift to trot.
  const down = new Map(), keys = new Set();
  const go = () => { want = down.size > 1 || keys.has('Shift') && keys.has('ArrowUp') ? TROT : down.size || keys.has('ArrowUp') ? WALK : 0; };
  addEventListener('pointerdown', e => { down.set(e.pointerId, [e.clientX, e.clientX]); go(); });
  addEventListener('pointermove', e => { const d = down.get(e.pointerId); if (d) d[1] = e.clientX; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { down.delete(e.pointerId); go(); });
  addEventListener('keydown', e => { keys.add(e.key); go(); });
  addEventListener('keyup', e => { keys.delete(e.key); go(); });

  let night = false;
  function shine() {
    const s = sun(glide.lat, glide.lon, now()), l = light(glide.lat, glide.lon, now()), c = colours(Math.min(1, l.day + l.moon), s.height);
    night = l.day < 0.35;
    map.setStyle(style(c), { diff: true });
  }
  shine();

  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const [first] = down.values(), side = first ? Math.max(-1, Math.min(1, (first[1] - first[0]) / 90)) : keys.has('ArrowRight') - keys.has('ArrowLeft');
    turn += (side * 50 - turn) * (1 - Math.exp(-dt / 0.25));
    if (glide.v > 0) heading = (heading + turn * dt + 360) % 360;
    if (t - fixed > 100) { fixed = t; glide.fix([[glide.lat, glide.lon]], heading, want); }
    glide.step(dt);
    // The model's gaits go by the speeds of Hejje's map: a real walk of 1.4 m/s is its 12 km/h.
    mind.step(dt, want * 8.6, null, false);
    if (t - lit > 30_000) { lit = t; shine(); }
    map.jumpTo({ center: [glide.lon, glide.lat], bearing: glide.heading, zoom: CLOSE, pitch: LOW });

    // One unit of the model is a metre, as large as the map's own metre where he stands.
    const h = glide.heading * R, step = 0.5, p = map.project([glide.lon, glide.lat]);
    const q = map.project([glide.lon + Math.cos(h) * step / (111320 * Math.cos(glide.lat * R)), glide.lat - Math.sin(h) * step / 110540]);
    const metre = Math.hypot(q.x - p.x, q.y - p.y) / step, side2 = Math.ceil(metre * 5), dpr = Math.min(2.5, devicePixelRatio);
    if (canvas.width !== Math.round(side2 * dpr)) { canvas.width = canvas.height = Math.round(side2 * dpr); canvas.style.width = canvas.style.height = side2 + 'px'; }
    canvas.style.transform = `translate(${p.x - side2 / 2}px,${p.y - side2 / 2}px)`;
    tiger.draw({ pose: mind.pose, yaw: mind.turn * 1.8, pitch: (90 - LOW) * R + 0.12, scale: metre * dpr, dark: night, tt: mind.tt || 0, outline: 1, breath: mind.breath, shut: false });
  }
  requestAnimationFrame(t => { last = t; frame(t); });
  document.body.classList.add('awake');
  const what = await land(at.lat, at.lon, now()), m = moon(at.lat, at.lon, now());
  // For whoever builds it, never for the player.
  console.info('huli', JSON.stringify({ at: [+at.lat.toFixed(3), +at.lon.toFixed(3)], land: what, usual: +green(at.lat, now()).toFixed(2), sun: Math.round(sun(at.lat, at.lon, now()).height), moon: +m.lit.toFixed(2) }));
}
begin().catch(e => { $('say').textContent = e.message; console.error(e); });
