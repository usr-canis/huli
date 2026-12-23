// The land as satellites saw it (from Hejje): what grows there (NASA's yearly MODIS land cover) and how green it
// was in those 16 days (MODIS NDVI). Both are map tiles in which every colour stands for a value; a dot is about 500 m.
const GIBS = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best';
const TYPES = 'MODIS_Combined_L3_IGBP_Land_Cover_Type_Annual', GREEN = 'MODIS_Terra_L3_NDVI_16Day', NEWEST = 2024, SIZE = 256;
export const ZOOM = 8;

/** Kinds of land: colour when bare, when lush. */
export const KINDS = {
  evergreen: [0x5C8650, 0x3F7443], deciduous: [0xA89666, 0x78A55C], mixed: [0x8E925E, 0x5F9050], shrub: [0xC2AE82, 0xA3B278],
  savanna: [0xBFB076, 0x8DB066], grass: [0xDCC890, 0xB4D086], wetland: [0xA9B38C, 0x86AE86], crops: [0xE4D1A2, 0xC4D894],
  town: [0xDBD5CC, 0xD8D8CC], snow: [0xFAFAFC, 0xFAFAFC], bare: [0xDDCBAA, 0xD6CCA8], water: [0xA9CBE0, 0xA9CBE0],
};
const COLOURS = new Map(Object.entries({
  '218A21': 'evergreen', '31CC31': 'evergreen', '98CC31': 'deciduous', '96FA96': 'deciduous', '8DBA8D': 'mixed', 'BA8D8D': 'shrub',
  'F5DEB3': 'shrub', 'DAEB9D': 'savanna', 'FFD500': 'savanna', 'F0B967': 'grass', '4783B5': 'wetland', 'FAEF73': 'crops',
  'FF0000': 'town', '999356': 'crops', 'FFFFFF': 'snow', 'BFBFBD': 'bare', '86CAE3': 'water',
}).map(([c, k]) => [parseInt(c, 16), k]));
const GREENS = new Map((`
  F1ECEC 0 F1ECED 5 EFE7E7 10 EFE7E8 15 ECE2E2 20 ECE2E3 25 E2D8D8 30 E2D8D9 35 E1D9D4 40 E1D9D5 45 E0DAD2 50 E0DAD3 55 DDD5CB 60 DDD5CC 65 E5DBCD 70
  E5DBCE 75 E1D2C5 80 E1D2C6 85 DFCEC1 90 DFCEC2 95 DDC9BC 100 DDC9BD 105 D7C4B3 110 D7C4B4 115 D1C0AB 120 D1C0AC 125 CDBA9E 130 CDBA9F 135 C8B5A5 140
  C8B5A6 145 C0B096 150 C0B097 155 B9AB9B 160 B9AB9C 165 B4A595 170 B4A596 175 B09F8E 180 B09F8F 185 B09B89 190 B09B8A 195 B19883 200 B19884 205 B0957D
  210 B0957E 215 B09278 220 B09279 225 AC8D73 230 AC8D74 235 A9896E 240 A9896F 245 A58468 250 A58469 255 A18063 260 A18064 265 9D7C5E 270 9D7C5F 275
  9A6E59 280 9A6E5A 285 965A46 290 965A47 295 BFDE77 300 BFDE78 308 B0CF68 315 B0CF69 323 A7CC4B 330 A7CC4C 338 A4C63D 345 A4C63E 353 A0C030 360 A0C031
  368 96BA20 375 96BA21 383 8FB715 390 8FB716 398 87B30A 405 87B30B 413 80B005 420 80B006 428 78AD00 435 78AD01 443 6EAA00 450 6EAA01 458 64A600 465
  64A601 473 5DA300 480 5DA301 488 56A100 495 56A101 503 529800 510 529801 518 539700 525 539701 533 4E9400 540 4E9401 548 489000 555 489001 563 438D00
  570 438D01 578 3E8A00 585 3E8A01 593 398700 600 398701 610 338300 620 338301 630 2E8000 640 2E8001 650 297D00 660 297D01 670 217800 680 217801 690
  1D7500 700 1D7501 710 197300 720 197301 730 126E00 740 126E01 750 0A6900 760 0A6901 770 086700 780 086701 790 056400 800 056401 810 006400 820 006401
  830 006000 840 006001 850 005A00 860 005A01 870 005400 880 005401 890 004800 900 004801 910 003C00 920 003C01 930 003600 940 003601 950 002400 960
  002401 970 001800 980 001801 990`).trim().split(/\s+/).reduce((a, v, i, l) => (i % 2 || a.push([parseInt(v, 16), l[i + 1] / 1000]), a), []));

/** `rgb` as 0xRRGGBB. */
export const kind = rgb => COLOURS.get(rgb) ?? null;
/** NDVI, or null where the satellite saw none (cloud, water). */
export const greenness = rgb => { const v = GREENS.get(rgb); return v > 0.02 ? v : null; };

/** The newest starts of 16 days at `ms`: greenness is published some five weeks late. */
export function periods(ms, n = 5) {
  const out = [];
  for (let d = new Date(ms); out.length < n;) {
    const jan = Date.UTC(d.getUTCFullYear(), 0, 1), day = Math.floor((d - jan) / 86_400_000);
    const start = jan + Math.floor(day / 16) * 16 * 86_400_000;
    out.push(new Date(start).toISOString().slice(0, 10));
    d = new Date(start - 86_400_000);
  }
  return out;
}

/** The dot a place falls on: tile and pixel. */
export function dot(lat, lon, z = ZOOM) {
  const n = SIZE << z, s = Math.sin(lat * Math.PI / 180), at = v => Math.min(n - 1, Math.max(0, Math.floor(v * n)));
  const x = at((lon + 180) / 360), y = at(0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI));
  return { x: x >> 8, y: y >> 8, px: x & 255, py: y & 255 };
}

const kept = new Map();
async function tile(layer, day, set, x, y) {
  const url = `${GIBS}/${layer}/default/${day}/GoogleMapsCompatible_Level${set}/${ZOOM}/${y}/${x}.png`;
  if (!kept.has(url)) kept.set(url, (async () => {
    const r = await fetch(url);
    if (!r.ok) return null;
    const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const c = new OffscreenCanvas(SIZE, SIZE).getContext('2d', { willReadFrequently: true });
    c.drawImage(b, 0, 0);
    return c.getImageData(0, 0, SIZE, SIZE).data;
  })().catch(() => { kept.delete(url); return null; }));
  return kept.get(url);
}
const read = (d, px, py) => { const i = (py * SIZE + px) * 4; return d && d[i + 3] ? d[i] << 16 | d[i + 1] << 8 | d[i + 2] : null; };

/** What grows at a place, and its measured NDVI; each null when unknown. */
export async function land(lat, lon, ms) {
  const { x, y, px, py } = dot(lat, lon), year = Math.min(NEWEST, new Date(ms).getUTCFullYear());
  const types = await tile(TYPES, `${year}-01-01`, 8, x, y);
  let green = null;
  for (const day of periods(ms)) { const d = await tile(GREEN, day, 9, x, y); if (d) { green = greenness(read(d, px, py)); break; } }
  return { kind: kind(read(types, px, py)), green };
}
