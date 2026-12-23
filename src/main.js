// A tiger on the real roads of the world. The map draws it, `Runner` keeps him on the road, this joins them and the buttons.
import TigerKit from './tiger/tiger.js';
import { clock, km, lasted, minutes, moment, sunTimes } from './world/clock.js';
import { Lights } from './world/lights.js';
import { land } from './world/land.js';
import { colours, style, wall, WALLS } from './world/map.js';
import { anywhere, search } from './world/places.js';
import { Roads } from './world/roads.js';
import { Runner } from './world/runner.js';
import { gold, green } from './world/season.js';
import { light, moon, sun } from './world/sky.js';
import { Tiles } from './world/tiles.js';
import { Where, facts } from './world/where.js';

const $ = id => document.getElementById(id), asked = new URLSearchParams(location.search), DEG = 180 / Math.PI;
const NEAR = 19.3, LOW = 66, WIDE = 52, tiles = new Tiles(), lights = new Lights(), trees = new Worker('src/world/trees-worker.js', { type: 'module' }), where = new Where();
// The model's gaits go by the speeds of Hejje's map: his real walk, trot and run in metres a second, and what they are there.
const GAIT = [[0, 0], [1.4, 12], [3.5, 30], [8, 55], [17, 80]];
const gait = v => { let i = 1; while (i < GAIT.length - 1 && GAIT[i][0] < v) i++; const [a, b] = [GAIT[i - 1], GAIT[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, (v - a[0]) / (b[0] - a[0])); };

let map, tiger, mind, roads, he, zone = 'UTC', shift = 0, pick = {}, lush = 1, night = false, zoom = NEAR, time = 0, journey = 0, held = {};
const TESTED = asked.has('t') ? Date.parse(asked.get('t')) - Date.now() : 0, real = () => Date.now() + TESTED, now = () => real() + shift, here = () => [roads.lat(he.y), roads.lon(he.x)];

/** The map tiles around him: nine, so the road never ends before the next has come. */
async function around(r, x, y) {
  const [a, b] = r.tileAt(x, y), todo = [];
  for (const i of [0, -1, 1]) for (const j of [0, -1, 1]) if (!r.tiles.has(`${a + i}/${b + j}`)) todo.push([a + i, b + j]);
  await Promise.all(todo.map(async ([i, j]) => { const b = await tiles.get(14, i, j); trees.postMessage({ mask: [i, j, b] }); r.add(i, j, b); }));
}

async function go(place) {
  const mine = ++journey; say(place ? place.name ? `Going to ${place.name}…` : 'Going there…' : 'Finding a place…'); document.body.classList.remove('awake'); shut();
  try {
    for (let i = 0; i < 60; i++) {
      const at = place ?? await anywhere(tiles); if (!at) continue;
      const r = new Roads(at.lat, at.lon); await around(r, 0, 0);
      const hit = r.start(0, 0);
      if (mine !== journey) return;
      if (!hit || !place && r.buildings < 300) { if (place) throw Error(`There are no roads near ${place.name || 'there'}. Try another place.`); continue; }
      roads = r; he = new Runner(r, hit); time = 0; zone = tzlookup(at.lat, at.lon); zoom = NEAR; he.town = at.name; held = {}; seen = null; trail = []; plant(true);
      settle(); follow();
      await new Promise(done => { const t = setTimeout(done, 9000); map.once('idle', () => { clearTimeout(t); done(); }); });
      if (mine !== journey) return;
      say(''); document.body.classList.add('awake'); return;
    }
    throw Error('No place found. Is there a connection?');
  } catch (e) { console.error(e); if (mine === journey) { say(e.message.startsWith('There') || e.message.startsWith('No place') ? e.message : 'The map could not be loaded. Is there a connection?'); if (he) document.body.classList.add('awake'); else if (!$('where').open) $('where').showModal(); } }
}
let quiet; function say(text) { clearTimeout(quiet); $('say').textContent = text; if (text && he) quiet = setTimeout(() => { $('say').textContent = ''; }, 5000); }

/** Sets the clock to what was chosen, or to now, and the land to that time of year. */
let grown = 0;
function settle() {
  const [lat, lon] = here(), mine = ++grown; shift = moment(pick, lat, lon, zone, real()) - real();
  lush = green(lat, now()); shine(); words();
  land(lat, lon, now()).then(l => { if (mine === grown && l.green != null) { lush = l.green; shine(); } }).catch(() => {});
}

/** Trees around him, again every so often as he goes. */
trees.onmessage = ({ data }) => { if (data.id === journey) map.getSource('trees').setData(data.trees); };
let planted = [0, 0], seen = null, trail = [];
function plant(anew) {
  if (!anew && Math.hypot(he.x - planted[0], he.y - planted[1]) < 70) return;
  planted = [he.x, he.y]; trees.postMessage({ near: [...here(), step > 1 ? 200 : 340], id: journey });
}

/** Light and colours for this moment and place. */
let painted = '';
function shine() {
  const [lat, lon] = here(), t = now(), s = sun(lat, lon, t), m = moon(lat, lon, t), l = light(lat, lon, t), c = colours(Math.min(1, l.day + l.moon * 0.5), s.height, lush, gold(lat, t));
  night = l.day < 0.35; document.body.classList.toggle('night', night);
  lights.sun = s; lights.moon = { ...m, south: lat < s.dec, day: l.day > 0.5 };
  if (JSON.stringify(c) !== painted) {
    painted = JSON.stringify(c); const to = style(c);
    for (const layer of to.layers) for (const [k, v] of Object.entries(layer.paint)) if (k.endsWith('color') || layer.id === 'lamps') map.setPaintProperty(layer.id, k, v);
    for (let i = 0; i < WALLS; i++) { const p = wall(i, c, Math.min(1, l.day)); if (map.hasImage(`wall-${i}`)) map.updateImage(`wall-${i}`, p); else map.addImage(`wall-${i}`, p); }
    map.setSky(to.sky); $('map').style.backgroundColor = c.haze; // seen between the ground's far edge and the sky
  }
  const by = s.height > -4 ? s : m;
  map.setLight({ anchor: 'map', position: [1.5, by.az, Math.max(10, 90 - Math.max(8, by.height))], color: s.height > -4 && s.height < 8 ? '#FFE8D0' : '#FFFFFF', intensity: 0.12 + 0.16 * l.day });
  map.triggerRepaint();
}

function words() {
  const [lat, lon] = here(), road = roads.nameAt(he.x, he.y), place = roads.placeAt(he.x, he.y), m = minutes(now(), zone);
  $('road').textContent = road || seen?.road || place || he.town; const named = roads.namedAt(he.x, he.y); $('ref').textContent = named?.ref && named.ref !== road ? named.ref : '';
  $('area').textContent = seen ? [...new Set([place || seen.part, seen.town, seen.country])].filter(v => v && v !== road).join(', ') : [place, he.town].filter((v, i, l) => v && v !== road && l.indexOf(v) === i).join(', ');
  const open = $('spot').open, r = roads, h = he;
  where.look(lat, lon, open ? 60 : 400).then(s => { if (r !== roads || h !== he || !s || s === seen) return; seen = s; words(); }).catch(() => {});
  if (open) tell(road, named);
  $('clock').textContent = clock(m); $('phase').className = night ? 'moon' : 'sun'; $('phase').style.setProperty('--age', lights.moon.age.toFixed(2));
  $('hour').value = m; $('hour-is').textContent = clock(m);
  const month = +new Intl.DateTimeFormat('en', { timeZone: zone, month: 'numeric' }).format(now()) - 1; $('month').value = month;
  $('month-is').textContent = new Intl.DateTimeFormat('en', { timeZone: zone, month: 'long', year: 'numeric' }).format(now());
  const day = sunTimes(lat, lon, now(), zone);
  for (const [id, at] of [['rise', day.rise], ['set', day.set]]) { $(id).disabled = at == null; $(id).querySelector('b').textContent = at == null ? '–' : clock(at); }
}
/** The sheet about where he is: the road's details, and the place on a map from above. */
let small = null;
function tell(road, named) {
  const [lat, lon] = here(), piece = he.road, list = facts({ ...piece, ref: named?.ref }, road, seen);
  $('spot-road').textContent = $('road').textContent; $('spot-area').textContent = seen ? seen.area.join(', ') : $('area').textContent;
  list.push(['Place', `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lon).toFixed(4)}° ${lon < 0 ? 'W' : 'E'}`]); const up = map.queryTerrainElevation?.([lon, lat]); if (up != null) list.push(['Height', `${Math.round(map.transform.elevation ?? up)} m above sea`]);
  $('facts').replaceChildren(...list.flatMap(([k, v]) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; return [a, b]; }));
  if (small?.getSource('trail')) { small.getSource('trail').setData(path()); small.dot.setLngLat([lon, lat]); }
}
const path = () => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...trail, [he.x, he.y]].map(([x, y]) => [roads.lon(x), roads.lat(y)]) } });
function spot() {
  const [lat, lon] = here(); $('spot').showModal(); words();
  const c = JSON.parse(painted), s = style(c); delete s.terrain; delete s.sky; delete s.sources.hills; delete s.sources.trees; s.layers = s.layers.filter(l => !['trees', 'buildings', 'roofs', 'dark', 'lamps', 'mark'].includes(l.id));
  s.sources.trail = { type: 'geojson', data: path() }; s.layers.splice(s.layers.findIndex(l => l.type === 'symbol'), 0, { id: 'trail', type: 'line', source: 'trail', paint: { 'line-color': '#F07A1A', 'line-width': 4 }, layout: { 'line-cap': 'round', 'line-join': 'round' } });
  small = new maplibregl.Map({ container: 'above', style: s, center: [lon, lat], zoom: 13, attributionControl: false, pitchWithRotate: false, dragRotate: false, fadeDuration: 0 });
  const e = document.createElement('i'); e.className = 'dot'; small.dot = new maplibregl.Marker({ element: e }).setLngLat([lon, lat]).addTo(small);
}

/** He goes his own way, and one only watches. */
let awake = null;
function wander(on = !he?.wander) {
  if (!he) return;
  if (on) he.roam(); else he.settle();
  figures();
}
async function stayOn(on) { try { if (on && !awake) { awake = 1; awake = await navigator.wakeLock.request('screen'); awake.onrelease = () => { awake = null; }; } else if (!on && awake?.release) { await awake.release(); awake = null; } } catch { awake = null; } }

function figures() {
  const w = !!he.wander; if (document.body.classList.toggle('wandering', w) !== !!awake) stayOn(w);
  $('wander').querySelector('span').textContent = w ? 'Take over' : 'Wander'; $('wander').setAttribute('aria-pressed', w);
  $('speed').textContent = Math.round(he.v * 3.6); $('far').textContent = km(he.run); $('time').textContent = lasted(time);
  const n = he.next; $('left').classList.toggle('on', n?.side === -1); $('right').classList.toggle('on', n?.side === 1); $('round').classList.toggle('on', he.turning);
  $('turn').textContent = n ? `${n.side < 0 ? 'Left' : 'Right'} in ${n.metres < 1000 ? Math.max(10, Math.round(n.metres / 10) * 10) + ' m' : (n.metres / 1000).toFixed(1) + ' km'}` : he.turning ? 'Turning round' : he.waiting && he.v < 1 ? 'Loading the road…' : '';
}

let bearing = 0, swing = 0, sway = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)');
function follow(dt = 1e3) {
  // While he wanders the view drifts slowly from one side of him to the other.
  sway += dt < 1 ? dt : 0; const aside = he.wander && !calm.matches ? 48 * Math.sin(sway / 9) : 0; bearing -= swing; swing += (aside - swing) * (1 - Math.exp(-dt / 2));
  const [lat, lon] = here(), to = he.heading * DEG, by = ((to - bearing) % 360 + 540) % 360 - 180;
  bearing += by * (1 - Math.exp(-dt / 0.45));
  bearing += swing;
  // Faster, and the view draws back a little.
  map.jumpTo({ center: [lon, lat], zoom: zoom - 0.25 * he.v / 17, pitch: LOW, bearing, padding: { top: innerHeight * (innerHeight < 480 ? 0 : 0.22), bottom: 0, left: 0, right: 0 } });
}
/** His way for the next sixty metres, seen through the houses that stand before it. */
function draw() { ahead(); him(); }
function ahead() {
  const c = $('way'), dpr = Math.min(2, devicePixelRatio), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr), x = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else x.clearRect(0, 0, w, h);
  x.fillStyle = night ? '#F1EFE4' : '#FFFFFF'; x.strokeStyle = '#1B171299'; x.lineWidth = dpr;
  // Fixed to the road, so that he runs over them.
  for (let s = Math.ceil((he.s + 5) / 5) * 5; s < he.s + 60 && s < he.way.at(-1).s; s += 5) {
    const [a, b] = he.at(s), p = map.project([roads.lon(a), roads.lat(b)]), far = (s - he.s) / 60, r = (6 - 3.5 * far) * dpr; if (p.y < 0 || p.y > innerHeight) continue;
    x.globalAlpha = Math.min(1, (s - he.s - 3) / 4) * (1 - far) * 0.9; x.beginPath(); x.ellipse(p.x * dpr, p.y * dpr, r, r * 0.6, 0, 0, 7); x.stroke(); x.fill();
  }
}
function him() {
  const [lat, lon] = here(), h = he.heading, step = 1, p = map.project([lon, lat]), kx = roads.kx, q = map.project([lon + Math.cos(h) * step / kx, lat - Math.sin(h) * step / 110_540]);
  // As large as life when near; from further off never too small to see.
  const metre = Math.max(Math.hypot(q.x - p.x, q.y - p.y) / step, 27 + 5 * (map.getZoom() - 18)), size = Math.ceil(metre * 5 / 20) * 20, dpr = Math.min(2.5, devicePixelRatio), c = $('tiger');
  if (c.width !== Math.round(size * dpr)) { c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px'; }
  c.style.transform = `translate(${p.x - size / 2}px,${p.y - size / 2}px)`;
  tiger.draw({ pose: mind.pose, yaw: h - bearing / DEG + (mind.turn || 0), pitch: (90 - LOW) / DEG + 0.17, scale: metre * dpr, dark: night, tt: mind.tt || 0, outline: 1, breath: mind.breath, shut: false });
}

/** A phone that cannot keep up gets a lighter picture, in two steps: fewer dots, then less that only adorns. */
let step = 0, counted = 0, spent = 0;
function lighten(dt) {
  if (step > 1 || document.hidden || !document.body.classList.contains('awake') || dt >= 0.5) { counted = spent = 0; return; }
  spent += dt; if (++counted < 100 && spent < 4) return;
  const slowly = spent / counted > 1 / 33; counted = spent = 0; if (!slowly) return;
  step++; map.setPixelRatio(Math.min(devicePixelRatio, step > 1 ? 1 : 1.5));
  if (step > 1) { for (const id of ['relief', 'dark', 'shore', 'ties']) map.setLayoutProperty(id, 'visibility', 'none'); plant(true); }
}

let last = 0, slow = 0, lit = 0, fetching = false;
function frame(t) {
  requestAnimationFrame(frame);
  lighten((t - last) / 1000); const dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (!he) return;
  if (he.wander && (held.go || held.brake)) wander(false);
  he.step(dt, held.go, held.brake); mind.step(dt, gait(he.v), null, false);
  if (he.v > 0) { time += dt; document.body.classList.add('going'); }
  follow(dt); draw();
  if (t - slow > 250) {
    slow = t; figures(); plant(); if (!trail.length || Math.hypot(he.x - trail.at(-1)[0], he.y - trail.at(-1)[1]) > 8) trail.push([he.x, he.y]);
    if (!fetching) { const r = roads; fetching = true; around(r, he.x, he.y).catch(() => {}).finally(() => { fetching = false; }); }
  }
  if (t - lit > 2000) { lit = t; shine(); words(); }
}

// Buttons, and the same on a keyboard.
const shut = () => document.querySelectorAll('dialog[open]').forEach(d => d.close());
function hold(id, name) {
  const b = $(id), set = on => { held[name] = on; b.classList.toggle('on', on); };
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); set(true); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false));
}
const turn = side => { if (he && !he.turn(side)) say(`No road to the ${side < 0 ? 'left' : 'right'} soon.`); if (he) figures(); };
const round = () => { if (he) { he.uturn(); figures(); } };
function listen() {
  hold('go', 'go'); hold('brake', 'brake');
  $('left').onclick = () => turn(-1); $('right').onclick = () => turn(1); $('round').onclick = round; $('wander').onclick = () => wander(); $('title').onclick = spot;
  $('spot').addEventListener('close', () => { small?.remove(); small = null; });
  const keys = { ArrowUp: 'go', w: 'go', ArrowDown: 'brake', s: 'brake', ' ': 'brake' };
  addEventListener('keydown', e => { if (e.target.matches('input') || document.querySelector('dialog[open]')) return; if (keys[e.key]) { held[keys[e.key]] = true; e.preventDefault(); } else if (!e.repeat && ['ArrowLeft', 'a'].includes(e.key)) turn(-1); else if (!e.repeat && ['ArrowRight', 'd'].includes(e.key)) turn(1); else if (!e.repeat && e.key === 'u') round(); else if (!e.repeat && e.key === 'r') wander(); });
  addEventListener('keyup', e => { if (keys[e.key]) held[keys[e.key]] = false; });
  addEventListener('blur', () => { held = {}; });
  // Two fingers, or the wheel, for nearer and further.
  const f = new Map(); let gap = 0; const m = $('map'), apart = () => { const [a, b] = f.values(); return Math.hypot(a[0] - b[0], a[1] - b[1]); }, by = d => { zoom = Math.min(20.5, Math.max(16, zoom + d)); };
  m.addEventListener('pointerdown', e => { f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) gap = apart(); });
  m.addEventListener('pointermove', e => { if (!f.has(e.pointerId)) return; f.set(e.pointerId, [e.clientX, e.clientY]); if (f.size === 2) { const g = apart(); by(Math.log2(g / gap)); gap = g; } });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) m.addEventListener(n, e => f.delete(e.pointerId));
  m.addEventListener('wheel', e => by(-e.deltaY / 400), { passive: true });

  for (const [b, d] of [['when', 'sky'], ['find', 'where']]) $(b).onclick = () => { $(d).showModal(); if (he) words(); };
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  $('hour').oninput = e => { pick.hour = +e.target.value; settle(); };
  $('month').oninput = e => { pick.month = +e.target.value; settle(); };
  for (const id of ['rise', 'set']) $(id).onclick = () => { pick.hour = id; settle(); };
  $('real').onclick = () => { pick = {}; settle(); };
  $('away').onclick = () => $('spot').close();
  $('random').onclick = () => go();
  $('form').onsubmit = async e => {
    e.preventDefault(); const text = $('text').value.trim(); if (!text) return;
    $('found').textContent = 'Searching…';
    try {
      const list = await search(text); $('found').textContent = list.length ? '' : 'Nothing found by that name.';
      for (const p of list) { const b = document.createElement('button'), s = document.createElement('small'); b.type = 'button'; b.textContent = p.name; s.textContent = p.where; b.append(s); b.onclick = () => go(p); $('found').append(b); }
    } catch { $('found').textContent = 'The search did not answer. Try again in a moment.'; }
  };
}

async function begin() {
  map = new maplibregl.Map({ container: 'map', style: style(colours(1, 40)), interactive: false, pixelRatio: Math.min(2, devicePixelRatio), attributionControl: false, maxPitch: 80, maxZoom: 21, fadeDuration: 200, center: [20, 30], zoom: 2, canvasContextAttributes: { antialias: true } });
  const [body] = await Promise.all([fetch('src/tiger/tiger.json').then(r => r.json()), new Promise(ok => map.once('load', ok))]);
  map.addLayer(lights, 'ground'); map.setVerticalFieldOfView(WIDE);
  if (asked.has('at')) window.huli = { map, lights, he: () => he, zoom: z => { zoom = z; } }; // for trying things out
  tiger = TigerKit.make($('tiger'), body); mind = new TigerKit.Mind();
  if (!tiger) { say('This phone cannot draw him.'); return; }
  listen(); requestAnimationFrame(t => { last = t; frame(t); });
  const [lat, lon] = (asked.get('at') ?? '').split(',').map(Number);
  await go(asked.has('at') ? { lat, lon, name: '' } : undefined);
}
begin().catch(e => { console.error(e); say('The map could not be loaded. Is there a connection?'); });
