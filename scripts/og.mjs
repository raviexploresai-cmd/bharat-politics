// Draws the picture shown when a page is shared: public/img/og.png, 1200 by 630.
// Run by hand after changing the name or the design: node scripts/og.mjs
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
const font = (p) => `url('data:font/woff2;base64,${fs.readFileSync(path.resolve('node_modules', p)).toString('base64')}')`;
const dots = [0, 1, 2, 3, 4, 5].flatMap((r) => { const R = 470 + r * 41, n = Math.round((Math.PI * R) / 40); return Array.from({ length: n }, (_, i) => { const a = Math.PI * (1 - i / (n - 1)); return `<circle cx="${(600 + R * Math.cos(a)).toFixed(1)}" cy="${(1012 - R * Math.sin(a)).toFixed(1)}" r="12.5" />`; }); }).join('');
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Eczar; src: ${font('@fontsource-variable/eczar/files/eczar-latin-wght-normal.woff2')}; font-weight: 400 800; }
@font-face { font-family: Anek; src: ${font('@fontsource-variable/anek-latin/files/anek-latin-latin-standard-normal.woff2')}; font-weight: 100 800; font-stretch: 75% 125%; }
body { margin: 0; width: 1200px; height: 630px; background: #0e1230; color: #f3ecdc; position: relative; overflow: hidden; font-family: Eczar; }
svg { position: absolute; inset: 0; fill: #dcbd74; }
div { position: absolute; inset: 0 0 auto; padding-top: 92px; text-align: center; }
h1 { font-weight: 500; font-size: 124px; line-height: 1; letter-spacing: -.03em; margin: 0; }
p { font-family: Anek; font-stretch: 88%; font-weight: 550; font-size: 37px; color: #dcbd74; margin: 20px 0 0; }
</style><svg viewBox="0 0 1200 630">${dots}</svg><div><h1>Bharat Politics</h1><p>The Complete Political History of India</p></div>`;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
await p.screenshot({ path: 'public/img/og.png' });
await b.close();
console.log('public/img/og.png', fs.statSync('public/img/og.png').size, 'bytes');
