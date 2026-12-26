// Runs axe-core (WCAG 2.2 A and AA rules plus best practices) on a sample of built pages.
// Usage: node scripts/a11y.mjs [baseUrl] [--rule=<axe rule id>] [path …]    Needs a build and Chrome. Without a base URL it serves dist itself.
// With --rule only that rule runs, and every different element is listed.
// Chrome is found at CHROME_PATH, or as the "chrome" channel.
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const site = args.some((a) => a.startsWith('http')) ? null : await serve();
const base = site?.url ?? args.find((a) => a.startsWith('http'));
const own = args.filter((a) => a.startsWith('/'));
const rule = args.find((a) => a.startsWith('--rule='))?.slice(7);
export const SAMPLE = [
  '/', '/timeline/', '/history/', '/history/emergency/', '/contemporary/', '/contemporary/delimitation/',
  '/elections/general/', '/elections/general/1977/', '/elections/general/2024/', '/elections/states/', '/elections/states/kerala/2026/', '/elections/constituencies/', '/elections/compare/',
  '/states/', '/states/tamil-nadu/', '/states/ladakh/', '/chief-ministers/', '/centre-state/', '/centre-state/presidents-rule/', '/centre-state/governors/',
  '/prime-ministers/', '/presidents/', '/people/', '/people/indira-gandhi/', '/people/nitish-kumar/', '/people/amit-shah/', '/parties/', '/parties/inc/', '/parties/family-tree/',
  '/constitution/', '/constitution/amendments/', '/constitution/fundamental-rights/', '/parliament/', '/parliament/officers/', '/parliament/ministers/', '/parliament/ministers/railways/', '/judiciary/', '/judiciary/cases/kesavananda-bharati/',
  '/policies/', '/policies/gst/', '/movements/', '/movements/naxalism/', '/ideologies/', '/ideologies/socialism/', '/archive/', '/archive/documents/simla-agreement/',
  '/atlas/', '/data/', '/data/tenures/', '/data/compare/', '/data/parties/', '/data/governments/', '/about/', '/about/licences/', '/about/coverage/', '/search/?q=emergency', '/404.html',
];
const pages = own.length ? own : SAMPLE;
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const found = new Map(), each = new Map(); let checks = 0;
for (const [w, h] of [[1280, 900], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', bypassCSP: true });
  const queue = pages.slice();
  await Promise.all(Array.from({ length: 4 }, async () => {
    const p = await ctx.newPage();
    for (let u; (u = queue.shift()); ) {
      await p.goto(base + u, { waitUntil: 'load' }); await p.waitForTimeout(350); await p.evaluate(axe);
      // Marks inside [data-chart] are as wide as the time they stand for, and the page gives the same links in a list or table.
      // WCAG 2.5.8 allows that, but axe can't judge it, so they are left out of the target-size rule.
      const r = await p.evaluate((rule) => window.axe.run(document, { resultTypes: ['violations'], runOnly: rule ? { type: 'rule', values: [rule] } : ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }).then((r) => {
        const inside = (n, sel) => { try { return document.querySelector(n.target[0])?.closest(sel); } catch { return null; } };
        for (const v of r.violations) v.nodes = v.nodes.filter((n) => !(v.id === 'target-size' && inside(n, '[data-chart]')));
        return { violations: r.violations.filter((v) => v.nodes.length) };
      }), rule);
      checks++;
      for (const v of r.violations) {
        if (rule) for (const n of v.nodes) {
          const msg = (n.any[0] ?? n.all[0] ?? n.none[0])?.message ?? ''; const cls = n.html.match(/^<\w+(?:[^>]*?class="([^"]*)")?/); const id = `${n.html.match(/^<\w+/)[0]} ${cls?.[1] ?? ''} :: ${msg}`;
          each.set(id, [...(each.get(id) ?? []), `${u} @${w} ${n.target.join(' ')}`]);
        }
        const k = `${v.id} (${v.impact}): ${v.help}`; if (!found.has(k)) found.set(k, []);
        found.get(k).push({ at: `${u} @${w}`, n: v.nodes.length, ex: `${v.nodes[0].target.join(' ')} :: ${(v.nodes[0].any[0] ?? v.nodes[0].all[0] ?? v.nodes[0].none[0])?.message ?? ''}` });
      }
    }
  }));
  await ctx.close();
}
await browser.close(); site?.close();
for (const [k, l] of [...found].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n${k}\n  ${l.length} page views, ${l.reduce((n, x) => n + x.n, 0)} elements`);
  for (const x of l.slice(0, 4)) console.log(`  - ${x.at} (${x.n}) ${x.ex.slice(0, 300)}`);
}
if (rule) for (const [k, l] of [...each].sort((a, b) => b[1].length - a[1].length)) console.log(`\n${l.length}× ${k.slice(0, 260)}\n   ${l[0].slice(0, 200)}`);
console.log(`\n${checks} page views checked, ${found.size} kinds of problem`);
process.exitCode = found.size ? 1 : 0;
