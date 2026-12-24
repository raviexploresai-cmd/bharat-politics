// Checks every internal link, image and script reference in the built site.
// Usage: node scripts/check-links.mjs [dist] [--anchors]
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'dist';
const checkAnchors = process.argv.includes('--anchors');
const pages = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'pagefind') walk(p); } else if (e.name.endsWith('.html')) pages.push(p);
  }
})(root);

const redirects = existsSync(join(root, '_redirects'))
  ? readFileSync(join(root, '_redirects'), 'utf8').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter((s) => s?.startsWith('/')) : [];
const cache = new Map();
const target = (path) => {
  if (cache.has(path)) return cache.get(path);
  const p = join(root, decodeURIComponent(path));
  let file = null;
  if (existsSync(p) && statSync(p).isFile()) file = p;
  else if (existsSync(join(p, 'index.html'))) file = join(p, 'index.html');
  else if (existsSync(`${p.replace(/\/$/, '')}.html`)) file = `${p.replace(/\/$/, '')}.html`;
  else if (redirects.some((r) => (r.endsWith('*') ? path.startsWith(r.slice(0, -1)) : r === path))) file = 'redirect';
  cache.set(path, file);
  return file;
};
const ids = new Map();
const idsOf = (file) => {
  if (!ids.has(file)) ids.set(file, new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(file);
};

const missing = new Map(); const badAnchor = new Map(); let count = 0;
const add = (map, key, from) => { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(from); };
for (const file of pages) {
  const html = readFileSync(file, 'utf8'); const from = `/${relative(root, file).replace(/index\.html$/, '')}`;
  const seen = new Set([...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1].replaceAll('&amp;', '&')));
  for (const url of seen) {
    if (/^(https?:|mailto:|data:|javascript:|\/\/)/.test(url)) continue;
    count++;
    const [noHash, hash] = url.split('#'); const path = noHash.split('?')[0];
    const abs = path === '' ? from : path.startsWith('/') ? path : new URL(path, `http://x${from}`).pathname;
    const t = target(abs);
    if (!t) add(missing, abs, from);
    else if (checkAnchors && hash && t.endsWith('.html') && !idsOf(t).has(decodeURIComponent(hash))) add(badAnchor, `${abs}#${hash}`, from);
  }
}
const print = (title, map) => {
  if (!map.size) return;
  console.log(`\n${title}: ${map.size}`);
  for (const [k, v] of [...map].sort((a, b) => b[1].size - a[1].size)) console.log(`  ${k}  (${v.size}: ${[...v].slice(0, 2).join(', ')})`);
};
console.log(`${pages.length} pages, ${count} internal references checked`);
print('Missing targets', missing); print('Missing anchors', badAnchor);
process.exit(missing.size + badAnchor.size ? 1 : 0);
