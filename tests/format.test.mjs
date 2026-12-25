import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crore, days, duration, fmtDate, geLabel, inkOn, luminance, num, ordinal, pct } from '../src/lib/format.ts';
import { seats } from '../src/lib/hemicycle.ts';
import { fold, near, search, build } from '../src/lib/search-core.ts';
import { json } from './read.mjs';

test('numbers follow Indian grouping', () => {
  assert.equal(num(12345678), '1,23,45,678'); assert.equal(num(null), '–'); assert.match(crore(31846694), /^3\.18 crore$/); assert.equal(pct(33.333, 2), '33.33%');
});
test('dates and lengths of time', () => {
  assert.equal(fmtDate('1975-06-25'), '25 June 1975'); assert.equal(fmtDate('1949-05'), 'May 1949'); assert.equal(geLabel(1951), '1951–52'); assert.equal(ordinal(42), '42nd'); assert.equal(ordinal(111), '111th');
  assert.equal(days('1996-05-16', '1996-06-01'), 16); assert.match(duration('1977-03-24', '1979-07-28'), /^2 years, 126 days$/);
});
test('text on every party colour is readable', () => {
  for (const p of Object.values(json('src/data/parties.json'))) {
    const L = luminance(p.color), ink = inkOn(p.color), I = luminance(ink === '#fff' ? '#ffffff' : ink); const ratio = (Math.max(L, I) + 0.05) / (Math.min(L, I) + 0.05);
    assert.ok(ratio >= 4.5, `${p.id} ${p.color}: ${ratio.toFixed(2)}`);
  }
});
test('a hemicycle has one place for each seat', () => {
  for (const n of [30, 60, 117, 294, 403, 543]) { const { pts } = seats(n); assert.equal(pts.length, n); assert.equal(new Set(pts.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)).size, n); }
});
test('search ignores accents, case and small slips', () => {
  assert.equal(fold('Rāṣṭrapati Bhavan'), 'rastrapati bhavan'); assert.ok(near('kesavananda', 'kesavanada', 2)); assert.ok(!near('modi', 'nehru', 1));
  const ix = build([['Indira Gandhi', '/a/', 1, 'Mrs Gandhi', '', 5], ['Rajiv Gandhi', '/b/', 1, '', '', 5], ['Green Revolution', '/c/', 2, '', '', 3]]);
  assert.equal(search(ix, 'indira').hits[0].row[1], '/a/'); assert.equal(search(ix, 'grene revolution').hits[0].row[1], '/c/'); assert.equal(search(ix, 'zzzz').hits.length, 0);
});
