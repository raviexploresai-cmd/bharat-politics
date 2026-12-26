// The finished site in dist: what search engines, screen readers and Cloudflare Pages will meet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { needsBuild, built, text, json, walk, has } from './read.mjs';

const files = built ? walk('dist') : []; const pages = files.filter((f) => f.endsWith('.html') && !f.startsWith('dist/pagefind/'));
const head = new Map(pages.map((f) => { const t = text(f); return [f, { t, h: t.slice(0, t.indexOf('</head>')) }]; }));
const url = (f) => f.replace(/^dist/, '').replace(/index\.html$/, '');
const pick = (h, re) => h.match(re)?.[1];
const all = (why) => { const bad = []; for (const [f, x] of head) { const w = why(x, url(f)); if (w) bad.push(`${url(f)}: ${w}`); } assert.deepEqual(bad.slice(0, 8), [], `${bad.length} pages`); };

test('each page has one title, one description, one main heading and a language', { skip: needsBuild }, () => {
  assert.ok(pages.length > 2400, `${pages.length} pages`);
  all(({ t, h }) => (!pick(h, /<title>([^<]{10,})<\/title>/) && 'no title') || (!pick(h, /<meta name="description" content="([^"]{40,})"/) && 'no description') || ((t.match(/<h1[\s>]/g) ?? []).length !== 1 && 'not one h1') || (!/<html lang="en-IN"/.test(t) && 'no language') || (!/<main[\s>]/.test(t) && 'no main') || (!/name="viewport"/.test(h) && 'no viewport'));
});
test('titles and descriptions are not repeated', { skip: needsBuild }, () => {
  for (const re of [/<title>([^<]+)<\/title>/, /<meta name="description" content="([^"]+)"/]) { const seen = new Map(); for (const [f, { h }] of head) { const v = pick(h, re); seen.set(v, [...(seen.get(v) ?? []), url(f)]); } assert.deepEqual([...seen].filter(([, l]) => l.length > 1).slice(0, 5), []); }
});
test('canonical addresses, social cards and structured data', { skip: needsBuild }, () => {
  all(({ h }, u) => { if (u === '/404.html') return null; const c = pick(h, /<link rel="canonical" href="([^"]+)"/); if (!c || new URL(c).pathname !== u) return `canonical ${c}`; if (!/property="og:title"/.test(h) || !/property="og:image"/.test(h)) return 'no social card'; return null; });
  all(({ t }) => { for (const m of t.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { return `structured data: ${e.message}`; } return null; });
});
test('nothing is loaded from another host', { skip: needsBuild }, () => {
  all(({ t }) => t.match(/<(?:script|img|iframe|video|audio|source|embed)\b[^>]*\ssrc(?:set)?="(?:https?:)?\/\/[^"]+/)?.[0] ?? t.match(/<link\b(?=[^>]*rel="(?:stylesheet|preload|icon|modulepreload)")[^>]*href="(?:https?:)?\/\/[^"]+/)?.[0]);
  for (const f of files.filter((x) => /\.css$/.test(x) && !x.startsWith('dist/pagefind/'))) assert.doesNotMatch(text(f), /url\(["']?(?:https?:)?\/\//, f);
});
test('images carry alternative text and a size', { skip: needsBuild }, () => {
  all(({ t }) => { for (const [tag] of t.matchAll(/<img\b[^>]*>/g)) { if (!/\salt=/.test(tag)) return `no alt: ${tag.slice(0, 90)}`; if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) return `no size: ${tag.slice(0, 90)}`; } return null; });
});
test('sitemap, robots and special files', { skip: needsBuild }, () => {
  const locs = files.filter((f) => /sitemap-\d+\.xml$/.test(f)).flatMap((f) => [...text(f).matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname));
  const want = pages.map(url).filter((u) => u !== '/404.html' && u !== '/search/'); assert.deepEqual(want.filter((u) => !locs.includes(u)).slice(0, 5), []); assert.equal(new Set(locs).size, want.length);
  assert.match(text('dist/robots.txt'), /Sitemap: https?:\/\/\S+sitemap-index\.xml/); for (const f of ['404.html', '_headers', '_redirects', 'favicon.svg']) assert.ok(has(`dist/${f}`), f);
});
test('every Chief Minister, Prime Minister, President and Chief Justice has a biography, and every ended term says how it ended', { skip: needsBuild }, () => {
  const by = Map.groupBy(json('src/data/tenures.json').filter((t) => t.office === 'chief-minister'), (t) => t.person);
  const page = (id) => text(`dist/people/${id}/index.html`), during = (t) => [...t.matchAll(/<div class="n during"[\s\S]*?<\/div>/g)].join('');
  for (const [id, terms] of by) {
    const t = page(id); assert.doesNotMatch(t, /A written biography has not been added yet/, id);
    assert.ok((t.match(/End of term:/g) ?? []).length >= terms.filter((x) => x.end).length, `${id}: a term without an ending`);
  }
  // the other offices whose holders all have one
  for (const x of json('src/data/tenures.json')) if (['prime-minister', 'president', 'chief-justice', 'cec', 'attorney-general', 'speaker', 'deputy-speaker', 'deputy-chairman-rajya-sabha'].includes(x.office)) assert.doesNotMatch(page(x.person), /A written biography has not been added yet/, x.person);
  // events belong to the term they happened in and to the State of that time; the change of office itself is not listed again
  assert.match(during(page('c-rajagopalachari')), /Andhra State formed/); assert.doesNotMatch(during(page('k-kamaraj')), /Andhra State formed/);
  assert.match(page('rabri-devi'), /during this term/); assert.doesNotMatch(during(page('rabri-devi')), /Lalu Prasad steps down/);
  // Bihar voted twice in 2005: the government of November rests on the second house
  assert.match(page('nitish-kumar'), /href="\/elections\/states\/bihar\/2005\/"/); assert.doesNotMatch(page('nitish-kumar').split('id="offices"')[1].split('</section>')[0], /bihar\/2005-02/);
});
test('no unfinished text', { skip: needsBuild }, () => { all(({ t }) => t.match(/lorem ipsum|\bTODO\b|\bTBD\b|coming soon|>\s*(?:undefined|NaN|null)\s*<|\[object Object\]|(?:undefined|NaN)(?: (?:seats?|votes?|years?)\b|%|–)/)?.[0]); });
test('within the free plan of Cloudflare Pages', { skip: needsBuild }, async () => {
  const { statSync } = await import('node:fs'); const { ROOT } = await import('./read.mjs');
  assert.ok(files.length < 20000, `${files.length} files`); for (const f of files) assert.ok(statSync(ROOT + f).size < 25 * 1024 * 1024, f);
});
