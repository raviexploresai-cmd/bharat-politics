// Checks that the addresses of the sources and picture pages still answer. Needs an open internet connection and takes a while.
//   npm run links:external                 every source and picture
//   npm run links:external -- news paper   only sources of these kinds
//   npm run links:external -- pictures     only the picture pages on Wikimedia Commons (asked 50 at a time)
import { readFileSync } from 'node:fs';

const data = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}.json`, import.meta.url), 'utf8'));
const want = process.argv.slice(2), AGENT = { 'User-Agent': 'link-check/1.0 (static encyclopaedia)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const gone = [], unsure = []; let good = 0;

if (!want.length || want.includes('pictures')) {
  const files = [...new Set(data('images').map((i) => i.file.replace(/^File:/, '').replaceAll('_', ' ')))];
  for (let i = 0; i < files.length; i += 50) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: files.slice(i, i + 50).map((f) => `File:${f}`).join('|') });
    let r; // Commons limits how fast a program may ask, so wait and try again
    for (let n = 0; n < 4; n++) { r = await fetch('https://commons.wikimedia.org/w/api.php', { method: 'POST', headers: AGENT, body: q }); if (r.status !== 429) break; await wait(1000 * Math.max(8, Number(r.headers.get('retry-after')) || 0)); }
    if (!r.ok) { unsure.push(`${files.length - i} pictures not checked: Commons answered ${r.status}`); break; }
    for (const p of (await r.json()).query.pages) if (p.missing) gone.push(`picture ${p.title}`); else good++;
    await wait(700);
  }
}

const list = want.length ? data('sources').filter((s) => want.includes(s.kind)) : want.includes('pictures') ? [] : data('sources');
const urls = new Map(list.map((s) => [s.url.split('#')[0], s.id]).filter(([u]) => /^https?:/.test(u)));
const hosts = Map.groupBy(urls.keys(), (u) => new URL(u).host);
// one address at a time on each website, and up to twelve websites at once
const queue = [...hosts.values()];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let l; (l = queue.shift()); ) for (const u of l) {
    try {
      const r = await fetch(u, { headers: AGENT, redirect: 'follow', signal: AbortSignal.timeout(20000) }); await r.body?.cancel();
      if (r.status === 404 || r.status === 410) gone.push(`${r.status} ${urls.get(u)} ${u}`); else if (r.ok) good++; else unsure.push(`${r.status} ${urls.get(u)} ${u}`);
    } catch (e) { unsure.push(`${e.cause?.code ?? e.name} ${urls.get(u)} ${u}`); }
    await wait(250);
  }
}));
console.log(`${good} answer, ${gone.length} are gone, ${unsure.length} could not be judged (blocked, too slow, or closed to programs)`);
if (gone.length) console.log(gone.join('\n'));
if (unsure.length) console.log(`Not judged, first 40:\n${unsure.slice(0, 40).join('\n')}`);
process.exit(gone.length ? 1 : 0);
