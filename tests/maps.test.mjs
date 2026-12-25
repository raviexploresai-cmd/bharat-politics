// The names on the constituency shapes, tested against the coordinates of the towns that the seats are named after.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { feature } from 'topojson-client';

const json = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const towns = json('tests/seat-towns.json');
/** Distance from a point to a shape in map units (one unit is about 2.9 km); 0 inside it. */
function away(geometry, x, y) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = Infinity;
  for (const rings of polygons) {
    let inside = false;
    for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [ax, ay] = r[i], [bx, by] = r[j];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
      best = Math.min(best, Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y));
    }
    if (inside) return 0;
  }
  return best;
}
/** Each town of tests/seat-towns.json with its distance from the shape that carries its name. */
export function layer(name, topo = json(`public/geo/${name}.json`)) {
  const at = new Map(feature(topo, Object.values(topo.objects)[0]).features.filter((s) => s.geometry).map((s) => [`${s.properties.u ?? ''}|${s.properties.k}`, s]));
  return towns[name].map(([unit, k, town, x, y]) => { const s = at.get(`${name.startsWith('pc-') ? unit : ''}|${k}`); return { unit, k, town, name: s?.properties.n, d: s ? away(s.geometry, x, y) : Infinity }; });
}
const share = (rows, d) => rows.filter((r) => r.d <= d).length / rows.length;

// Some towns share their name with a village elsewhere in the state, or have a wrong position in the article, so a few misses are expected.
// The files from before 2008 are also shifted by up to 12 km, which does not matter on a map of one state.
test('the shapes on every constituency map hold the towns they are named after', () => {
  const bad = [];
  for (const name of Object.keys(towns)) {
    const rows = layer(name), near = share(rows, 5), close = share(rows, 1.5);
    if (rows.length >= 7 && near < 0.84) bad.push(`${name}: only ${Math.round(100 * near)}% of ${rows.length} towns are within 15 km of their shape`);
    if (rows.length >= 15 && !name.includes('pre2008') && close < 0.85) bad.push(`${name}: only ${Math.round(100 * close)}% of ${rows.length} towns are within 4 km of their shape`);
  }
  assert.deepEqual(bad, []);
});

test('the Lok Sabha maps have the large cities in the right seats', () => {
  for (const name of ['pc-pre2008', 'pc-post2008', 'pc-2024']) {
    const rows = layer(name);
    assert.ok(share(rows, 1.5) > 0.95, name);
    for (const city of ['Bhopal', 'Hoshangabad', 'Lucknow', 'Patna', 'Jaipur', 'Nagpur', 'Madurai', 'Guwahati', 'Srinagar', 'Ludhiana']) { const r = rows.find((x) => x.town.split(',')[0] === city); if (r) assert.ok(r.d < 1.5, `${name}: ${city} is ${Math.round(r.d * 2.918)} km from its seat`); }
  }
});

test('every seat on a map points to a shape in its layer', () => {
  const sizes = new Map(), size = (l) => { if (!sizes.has(l)) { const t = json(`public/geo/${l}.json`); sizes.set(l, Object.values(t.objects)[0].geometries); } return sizes.get(l); };
  for (const [dir, list] of [['ge', 'pcs'], ['ae', 'acs']]) for (const f of readdirSync(new URL(`../public/data/${dir}`, import.meta.url))) {
    const e = json(`public/data/${dir}/${f}`), seats = (e[list] ?? []).map((s) => (Array.isArray(s) ? s[1] : s)), used = seats.filter((s) => s.g != null).map((s) => s.g);
    if (!e.map) { assert.equal(used.length, 0, f); continue; }
    assert.equal(new Set(used).size, used.length, `${dir}/${f}: two seats share a shape`);
    for (const g of used) assert.ok(size(e.map[Math.floor(g / 1000)])?.[g % 1000]?.type, `${dir}/${f}: no shape ${g}`);
  }
});

if (process.argv.includes('--list')) for (const n of Object.keys(towns)) { const l = layer(n), far = l.filter((r) => r.d > 5); console.log(n, `${l.length} tested, ${l.filter((r) => !r.d).length} inside, ${far.length} far`, far.map((r) => `${r.k} ${r.name} ${Math.round(r.d * 2.918)} km`).join('; ')); }
