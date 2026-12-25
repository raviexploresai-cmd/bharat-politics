// Serves the finished site the way Cloudflare Pages does: _headers, _redirects, 404.html and trailing slashes included.
// Usage: node scripts/serve.mjs [port] [folder]      or import { serve } in a test.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const TEXT = /^(text|application\/(json|xml)|image\/svg)/;
/** A pattern of _headers or _redirects ("/img/*", "/states/:unit/") as a regular expression. */
const pattern = (p) => new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '(?<splat>.*)').replace(/:([a-z]+)/g, '(?<$1>[^/]+)')}$`);
const lines = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')) : []);

export function rules(dir) {
  const headers = [], redirects = [];
  for (const l of lines(join(dir, '_headers'))) if (/^\s/.test(l)) { const i = l.indexOf(':'); headers.at(-1).set.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); } else headers.push({ path: l.trim(), re: pattern(l.trim()), set: [] });
  for (const l of lines(join(dir, '_redirects'))) { const [from, to, code = '302'] = l.trim().split(/\s+/); redirects.push({ from, re: pattern(from), to, code: Number(code) }); }
  return { headers, redirects };
}

export function serve({ port = 0, dir = 'dist' } = {}) {
  const { headers, redirects } = rules(dir);
  const file = (p) => { const f = join(dir, normalize(p)); return existsSync(f) && statSync(f).isFile() ? f : null; };
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost'), path = decodeURIComponent(url.pathname);
    for (const h of headers) if (h.re.test(path)) for (const [k, v] of h.set) res.setHeader(k, v);
    const go = (to, code) => { res.writeHead(code, { Location: to + (to.includes('?') ? '' : url.search) }); res.end(); };
    for (const r of redirects) { const m = path.match(r.re); if (m) return go(r.to.replace(/:([a-z]+)/g, (_, k) => m.groups[k]), r.code); }
    let f = path.endsWith('/') ? file(`${path}index.html`) : file(path), code = 200;
    if (!f && !path.endsWith('/') && file(`${path}/index.html`)) return go(`${path}/`, 308);
    if (!f) { f = file('/404.html'); code = 404; }
    const type = TYPES[extname(f)] ?? 'application/octet-stream'; let body = readFileSync(f);
    if (TEXT.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '')) { body = gzipSync(body, { level: 6 }); res.setHeader('Content-Encoding', 'gzip'); }
    res.writeHead(code, { 'Content-Type': type, 'Content-Length': body.length }); res.end(req.method === 'HEAD' ? undefined : body);
  });
  return new Promise((ok) => server.listen(port, () => ok({ url: `http://localhost:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await serve({ port: Number(process.argv[2] ?? 4321), dir: process.argv[3] ?? 'dist' });
  console.log(`${s.url} serves the finished site as Cloudflare Pages would. Stop it with Ctrl+C.`);
}
