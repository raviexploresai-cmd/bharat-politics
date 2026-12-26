// Uses the site in a real browser: npm run test:browser (needs a build and Chrome or Chromium; its path can be given in CHROME_PATH).
// The pages are served with the same headers, redirects and 404 page as on Cloudflare Pages.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { serve } from '../scripts/serve.mjs';

let site, chrome;
const open = async (path, { w = 1280, h = 900, js = true } = {}) => {
  const ctx = await chrome.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', javaScriptEnabled: js, hasTouch: w < 600 }); const p = await ctx.newPage(); p.bad = [];
  p.on('console', (m) => m.type() === 'error' && p.bad.push(m.text().slice(0, 160))); p.on('pageerror', (e) => p.bad.push(e.message.slice(0, 160)));
  p.on('response', (r) => r.status() >= 400 && r.url() !== site.url + path && p.bad.push(`${r.status()} ${r.url()}`)); p.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText ?? '') && p.bad.push(`${r.failure()?.errorText} ${r.url()}`));
  p.on('request', (r) => !r.url().startsWith(site.url) && !/^(data|blob):/.test(r.url()) && p.bad.push(`another host: ${r.url()}`));
  p.res = await p.goto(site.url + path, { waitUntil: 'load' }); p.shut = () => ctx.close(); return p;
};
const fine = (p, what = '') => assert.deepEqual(p.bad, [], `${what || p.url()} has errors`);
const text = (p, sel) => p.locator(sel).first().innerText();
/** Waits until a function run in the page returns something true. */
const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000 });

// BASE_URL=https://… tests a site that is already online instead of dist/.
before(async () => { site = process.env.BASE_URL ? { url: process.env.BASE_URL.replace(/\/$/, '') } : await serve(); chrome = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }); });
after(async () => { await chrome?.close(); site?.close?.(); });

const PAGES = ['/', '/timeline/', '/parliament/ministers/', '/parliament/ministers/food/', '/history/', '/history/nehru-era/', '/contemporary/', '/contemporary/manipur/', '/archive/', '/archive/documents/simla-agreement/', '/elections/general/', '/elections/general/1951/', '/elections/general/2024/', '/elections/states/', '/elections/states/uttar-pradesh/1951/', '/elections/states/kerala/2026/', '/elections/constituencies/', '/elections/constituencies/bihar/', '/elections/compare/', '/states/', '/states/telangana/', '/states/hyderabad-state/', '/chief-ministers/', '/centre-state/', '/centre-state/governors/', '/centre-state/presidents-rule/', '/prime-ministers/', '/presidents/', '/people/', '/people/jawaharlal-nehru/', '/people/b-d-jatti/', '/parties/', '/parties/inc/', '/parties/tujs/', '/parties/family-tree/', '/constitution/', '/constitution/amendments/', '/constitution/preamble/', '/constitution/election-commission/', '/parliament/', '/parliament/officers/', '/parliament/lok-sabha/', '/judiciary/', '/judiciary/cases/s-r-bommai/', '/policies/', '/policies/five-year-plans/', '/movements/', '/movements/jp-movement/', '/ideologies/', '/ideologies/marxism/', '/atlas/', '/data/', '/data/parties/', '/data/tenures/', '/data/compare/', '/data/governments/', '/about/', '/about/sources/', '/about/neutrality/', '/about/licences/', '/about/coverage/', '/search/'];
test('every kind of page opens on a computer and a phone: no errors, no missing files, nothing wider than the screen', async () => {
  const bad = [], queue = PAGES.flatMap((u) => [[u, 1280], [u, 390]]);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let x; (x = queue.shift()); ) {
      const [u, w] = x, p = await open(u, { w, h: 844 }); await p.waitForTimeout(250);
      const s = await p.evaluate(() => ({ h1: document.querySelector('h1')?.getBoundingClientRect().height ?? 0, over: document.documentElement.scrollWidth - innerWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.loading !== 'lazy').map((i) => i.src) }));
      if (p.res.status() !== 200 || !s.h1 || s.over > 0 || s.broken.length || p.bad.length) bad.push([u, w, p.res.status(), s, p.bad]);
      await p.shut();
    }
  }));
  assert.deepEqual(bad, []);
});

test('the menu works with a mouse, with the keyboard and on a phone', async () => {
  let p = await open('/history/emergency/');
  await p.getByText('Elections', { exact: true }).first().click(); await p.locator('details[open] a', { hasText: 'General elections' }).first().waitFor();
  await p.keyboard.press('Escape'); assert.equal(await p.locator('header details[open]').count(), 0); assert.equal(await p.evaluate(() => document.activeElement.tagName), 'SUMMARY');
  await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.press('Enter'); await p.waitForURL(/\/elections\//); fine(p); await p.shut();
  p = await open('/', { w: 390, h: 844 }); const b = p.getByRole('button', { name: 'Menu' }); await b.click(); assert.equal(await b.getAttribute('aria-expanded'), 'true');
  await p.locator('#site-nav summary', { hasText: 'States' }).click(); await p.locator('#site-nav details[open] a').first().click(); await p.waitForURL(/\/states\//); fine(p); await p.shut();
});
test('the first Tab offers a link past the menu', async () => {
  const p = await open('/states/bihar/'); await p.keyboard.press('Tab'); assert.match(await p.evaluate(() => document.activeElement.textContent), /skip|content/i);
  await p.keyboard.press('Enter'); assert.match(await p.evaluate(() => location.hash), /main|content/); await p.shut();
});
test('the search box opens with "/", understands a slip of the pen and goes to the result', async () => {
  const p = await open('/states/bihar/'); await p.keyboard.press('/'); const d = p.locator('dialog[open]'); await d.waitFor();
  await p.keyboard.type('indra gandhi'); await d.locator('a', { hasText: 'Indira Gandhi' }).first().waitFor(); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); // the first press empties the box, the second closes it
  assert.equal(await p.locator('dialog[open]').count(), 0); await p.keyboard.press('/'); await d.waitFor(); await d.locator('input').fill('emergency 1975'); await d.locator('a').first().waitFor(); await until(p, () => /Emergency/.test(document.querySelector('dialog[open] a')?.textContent)); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForURL(/emergency/); fine(p); await p.shut();
});
test('the search page finds names and words in the text, and narrows by kind', async () => {
  const p = await open('/search/?q=bank+nationalisation'); await p.locator('#hits a[href="/history/bank-nationalisation/"]').first().waitFor(); await p.locator('#texts li').first().waitFor();
  await p.locator('#q').fill('kerala'); await p.keyboard.press('Enter'); await p.locator('#hits a[href="/states/kerala/"]').first().waitFor(); const chips = p.locator('#chips button'); assert.ok((await chips.count()) > 3);
  await chips.filter({ hasText: /elections/i }).first().click(); await until(p, () => [...document.querySelectorAll('#hits a')].every((a) => /\/elections\//.test(a.getAttribute('href')))); fine(p); await p.shut();
});
test('the timeline filters by kind, word and place, and keeps the place in the address', async () => {
  const p = await open('/timeline/'); const n = async () => Number((await text(p, '#tl-s')).match(/\d+/)[0]); const all = await n(); assert.ok(all > 250);
  await p.locator('#tl-q').fill('emergency'); await until(p, (a) => Number(document.querySelector('#tl-s').textContent.match(/\d+/)[0]) < a / 5, all); const few = await n(); assert.ok(few > 2);
  await p.locator('#tl-q').fill(''); await p.locator('#tl-t').selectOption({ index: 2 }); await until(p, (a) => Number(document.querySelector('#tl-s').textContent.match(/\d+/)[0]) < a, all);
  await p.locator('#tl-t').selectOption(''); await p.locator('#tl-u').selectOption('tamil-nadu'); await until(p, () => /Tamil Nadu/.test(document.querySelector('#tl-s').textContent)); assert.match(p.url(), /tamil-nadu/); fine(p); await p.shut();
  const q = await open('/timeline/?state=punjab'); await until(q, () => /Punjab/.test(document.querySelector('#tl-s').textContent)); await q.shut();
});
test('a general election: chamber, map, seat table and filters', async () => {
  const p = await open('/elections/general/2024/'); await p.locator('#map').scrollIntoViewIfNeeded(); await until(p, () => document.querySelectorAll('.rmap .canvas path[data-i]').length > 540);
  const s = await p.locator('.rmap .canvas path[data-i]').nth(200).boundingBox(); await p.mouse.move(s.x + s.width / 2, s.y + s.height / 2); await p.locator('.rmap .tip').waitFor();
  const ex = p.locator('.ex'); await p.locator('#constituencies').scrollIntoViewIfNeeded(); await ex.locator('table.seats tbody tr').first().waitFor(); const total = await text(p, '.ex .count'); assert.match(total, /543/);
  await ex.locator('input[type=search]').fill('varanasi'); await until(p, () => document.querySelectorAll('.ex table.seats tbody tr').length === 1); const row = await text(p, '.ex table.seats tbody tr'); assert.match(row, /Narendra Modi/i); assert.match(row, /BJP/);
  await ex.locator('input[type=search]').fill(''); await ex.locator('select').first().selectOption({ label: 'Kerala (20)' }); await until(p, () => /\b20\b/.test(document.querySelector('.ex .count').textContent)); fine(p); await p.shut();
});
test('a state election has its map and members', async () => {
  const p = await open('/elections/states/west-bengal/2021/'); await p.locator('#map').scrollIntoViewIfNeeded(); await until(p, () => document.querySelectorAll('.rmap .canvas path[data-i]').length > 285);
  await p.locator('#seats, #constituencies').first().scrollIntoViewIfNeeded(); await p.locator('.ex input[type=search]').fill('nandigram'); await until(p, () => /Suvendu/i.test(document.querySelector('.ex table.seats tbody tr')?.textContent)); fine(p); await p.shut();
});
test('two general elections side by side', async () => {
  const p = await open('/elections/compare/?a=1984&b=1989'); await until(p, () => /414/.test(document.querySelector('.cge .two')?.textContent) && /197/.test(document.querySelector('.cge .two').textContent));
  const pair = p.locator('.cge .pre button').last(); await pair.click(); assert.equal(await pair.getAttribute('aria-pressed'), 'true'); await until(p, () => !/a=1984&b=1989/.test(location.search)); fine(p); await p.shut();
});
test('the atlas shows the borders and governments of a chosen day', async () => {
  const p = await open('/atlas/?date=1953-01-01'); await until(p, () => document.querySelectorAll('.at-stage path[data-k]').length > 20); await p.locator('.at-tab summary').click(); const rows = () => p.evaluate(() => [...document.querySelectorAll('.at-tab tbody tr')].map((r) => r.textContent));
  const old = await rows(); assert.ok(old.some((x) => /Hyderabad State/.test(x)) && old.some((x) => /Bombay State/.test(x)), old.slice(0, 3).join()); assert.ok(!old.some((x) => /^(Telangana|Gujarat|Kerala|Punjab, Haryana)/.test(x)));
  const r = p.locator('.at input[type=range]'); await r.focus(); await p.keyboard.press('End'); await until(p, () => /2026/.test(document.querySelector('.at .dt, .at .yr').textContent)); await until(p, () => /Telangana/.test(document.querySelector('.at-tab tbody').textContent)); assert.match(p.url(), /date=2026|atlas\/(\?|$)/);
  const n = await p.locator('.at input[name=layer]').count(); assert.ok(n >= 3); for (let i = 0; i < n; i++) { await p.locator('.at input[name=layer]').nth(i).check({ force: true }); await p.waitForTimeout(300); }
  assert.ok((await rows()).length >= 36); fine(p); await p.shut();
});
test('the ministers in charge on a chosen day', async () => {
  const p = await open('/parliament/ministers/'); await p.click('button[data-d="1975-06-25"]'); await until(p, () => location.search === '?date=1975-06-25');
  assert.match(await text(p, 'tr[data-m="agriculture"]'), /Jagjivan Ram/); assert.match(await text(p, 'tr[data-m="home"]'), /Kasu Brahmananda Reddy/); assert.match(await text(p, 'tr[data-m="textiles"]'), /No separate minister/);
  await p.fill('#mday', '1956-11-01'); await until(p, () => /1956-11-01/.test(location.search)); assert.match(await text(p, 'tr[data-m="railways"]'), /Lal Bahadur Shastri/); fine(p); await p.shut();
});
test('party, tenure and comparison explorers', async () => {
  let p = await open('/data/parties/?party=inc,bjp'); await p.locator('.px svg').first().waitFor(); assert.equal(await p.locator('.px-pick button.x').count(), 2); await p.locator('.px-pick select').selectOption({ index: 5 }); await until(p, () => document.querySelectorAll('.px-pick button.x').length === 3); fine(p); await p.shut();
  p = await open('/data/tenures/'); await p.locator('.tn input[type=date]').fill('1977-08-01'); await until(p, () => /1 August 1977|Aug 1977/.test(document.querySelector('.tn').textContent)); assert.match(await text(p, '.tn-low'), /Karpoori Thakur/); fine(p); await p.shut();
  p = await open('/data/compare/'); const kinds = p.locator('.cmp input[name=cmp-k]'); assert.ok((await kinds.count()) >= 9); for (let i = 0; i < 9; i++) { await kinds.nth(i).check({ force: true }); await p.locator('table.cmp-t tbody tr').first().waitFor(); await p.waitForTimeout(150); } fine(p); await p.shut();
});
test('lists can be narrowed', async () => {
  for (const [u, sel, word, want] of [['/people/', '#ppl li', 'rajagopalachari', /Rajagopalachari/], ['/chief-ministers/', '#cms li', 'mizoram', /Mizoram/], ['/constitution/amendments/', '#am li', '42', /42/], ['/parties/', '#pl li', 'telugu', /Telugu Desam/]]) {
    const p = await open(u); const all = await p.locator(`${sel}:visible`).count(); await p.locator('main input[type=search]').first().fill(word); await until(p, ([s, n]) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).length < n, [sel, all]); assert.match(await p.locator(`${sel}:visible`).first().innerText(), want); fine(p); await p.shut();
  }
});
test('a source number leads to the source, and the photographs name author and licence', async () => {
  let p = await open('/history/emergency/'); const a = p.locator('.prose sup a').first(); const to = await a.getAttribute('href'); await a.click(); assert.ok(await p.locator(to).isVisible()); assert.ok((await p.locator(`${to} a[href^=http]`).count()) > 0); await p.shut();
  p = await open('/archive/'); const n = await p.locator('#wall a').count(); assert.ok(n >= 60, `${n}`); await p.locator('#wall a').first().click(); await p.waitForURL(/\/archive\/.+/); assert.match(await text(p, 'main'), /licen[cs]e/i); fine(p); await p.shut();
});
test('unknown addresses, old addresses and missing slashes', async () => {
  let p = await open('/no-such-page/'); assert.equal(p.res.status(), 404); assert.ok((await p.locator('main a').count()) > 2); await p.shut();
  for (const [from, to] of [['/states/keralam/', '/states/kerala/'], ['/elections/', '/elections/general/'], ['/elections/states/bihar/', '/states/bihar/'], ['/states/bihar', '/states/bihar/']]) { p = await open(from); assert.equal(new URL(p.url()).pathname, to); assert.equal(p.res.status(), 200); await p.shut(); }
});
test('without JavaScript the articles, results and timeline can still be read', async () => {
  for (const [u, want] of [['/history/emergency/', /25 June 1975/], ['/elections/general/1977/', /295/], ['/timeline/', /Emergency/], ['/states/goa/', /1961/], ['/atlas/', /./]]) { const p = await open(u, { js: false }); const t = await p.locator('main').innerText(); assert.match(t, want, u); assert.ok(t.length > 400, `${u}: ${t.length}`); await p.shut(); }
});
test('the security headers are sent', async () => {
  const p = await open('/'); const h = p.res.headers(); assert.match(h['content-security-policy'], /default-src 'self'/); assert.equal(h['x-content-type-options'], 'nosniff'); assert.equal(h['x-frame-options'], 'DENY'); await p.shut();
});
