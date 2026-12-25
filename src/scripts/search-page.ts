import { KINDS, bit, type KindId } from '@/lib/kinds';
import type { Hit } from '@/lib/search-core';
import { ask, el, hitLink, loadNames } from './search';

interface Doc { url: string; excerpt: string; meta: { title: string }; sub_results: { title: string; url: string }[] }
interface Pagefind { init(): Promise<void>; options(o: object): Promise<void>; debouncedSearch(q: string | null, o: { filters?: Record<string, string[]> }, ms?: number): Promise<{ results: { id: string; data(): Promise<Doc> }[]; totalFilters?: Record<string, Record<string, number>> } | null> }

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = $<HTMLInputElement>('q'), chips = $('chips'), said = $('said'), cols = $('cols'), start = $('start');
const STEP = 12;
let kind: KindId | '' = '', turn = 0, shown = STEP, pf: Promise<Pagefind> | undefined;

const engine = () => (pf ??= import(/* @vite-ignore */ `${location.origin}/pagefind/pagefind.js`).then(async (m: Pagefind) => { await m.options({ excerptLength: 28 }); await m.init(); return m; }));
const url = () => { const p = new URLSearchParams(); const q = input.value.trim(); if (q) p.set('q', q); if (kind) p.set('type', kind); const s = p.toString(); return s ? `/search/?${s}` : '/search/'; };

function drawChips(all: Hit[]) {
  const n = KINDS.map(([id, , many]) => ({ id, many, n: all.filter((h) => h.row[2] & bit(id)).length })).filter((x) => x.n || x.id === kind);
  chips.hidden = n.length < 2 && !kind;
  const chip = (id: KindId | '', text: string, count: number) => {
    const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': String(kind === id) }, text, el('span', {}, String(count)));
    b.addEventListener('click', () => { kind = kind === id ? '' : id; shown = STEP; run(); chips.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus(); });
    return b;
  };
  chips.replaceChildren(chip('', 'Everything', all.length), ...n.map((x) => chip(x.id, x.many, x.n)));
}

async function run() {
  const q = input.value.trim(), me = ++turn;
  history.replaceState(null, '', url());
  document.title = q ? `${q}: search | Bharat Politics` : 'Search | Bharat Politics';
  start.hidden = !!q; cols.hidden = !q;
  if (!q) { chips.hidden = true; said.textContent = ''; return; }
  text(q, me);
  let f;
  try { f = await ask(q); } catch { if (me === turn) said.textContent = 'The list of names could not be loaded. Check your connection and try again.'; return; }
  if (me !== turn) return;
  drawChips(f.hits);
  const hits = kind ? f.hits.filter((h) => h.row[2] & bit(kind as KindId)) : f.hits;
  $('names').hidden = !hits.length;
  $('hits').replaceChildren(...hits.slice(0, shown).map((h) => el('li', {}, hitLink(h.row, true))));
  $('hits').classList.toggle('pics', hits.slice(0, shown).some((h) => h.row[7]));
  const more = $('more'); more.hidden = hits.length <= shown; more.textContent = `Show more (${hits.length - shown} left)`;
  said.textContent = f.partial ? `No page is named “${q}”. These come closest.` : hits.length ? '' : `No page is named “${q}”.`;
  const top = hits[0]?.row, rel = (top?.[6] ?? []).map((i) => f.ix.rows[i]).filter(Boolean);
  $('rel').hidden = !rel.length;
  if (top) { $('relto').textContent = `to ${top[0]}`; $('rels').replaceChildren(...rel.map((r) => el('li', {}, hitLink(r)))); }
}

async function text(q: string, me: number) {
  const box = $('full'), list = $('texts'), note = $('fsaid'), more = $('fmore');
  let res;
  try { res = await (await engine()).debouncedSearch(q, kind ? { filters: { type: [kind] } } : {}, 180); } catch { if (me === turn) { box.hidden = false; list.replaceChildren(); more.hidden = true; note.textContent = 'The full text could not be searched. The names above still work.'; } return; }
  if (!res || me !== turn) return;
  const all = res.results; let at = 0;
  box.hidden = false; list.replaceChildren();
  note.textContent = all.length ? '' : `The words “${q}” do not occur together in the text of any page.`;
  const next = async () => {
    const docs = await Promise.all(all.slice(at, at + 8).map((r) => r.data()));
    if (me !== turn) return;
    at += 8;
    list.append(...docs.map((d) => {
      const p = el('p'); p.innerHTML = d.excerpt; // Pagefind escapes the page text and adds only <mark>
      const subs = d.sub_results.filter((s) => s.url.includes('#') && s.title !== d.meta.title).slice(0, 3);
      return el('li', {}, el('h3', {}, el('a', { href: d.url }, d.meta.title)), p, ...(subs.length ? [el('p', { class: 'subs' }, ...subs.map((s) => el('a', { href: s.url }, s.title)))] : []));
    }));
    more.hidden = at >= all.length; more.textContent = `Show more (${all.length - at} left)`;
  };
  more.onclick = next;
  await next();
}

const p = new URLSearchParams(location.search);
input.value = p.get('q') ?? '';
const t = p.get('type'); if (KINDS.some((k) => k[0] === t)) kind = t as KindId;
input.addEventListener('input', () => { shown = STEP; run(); });
$('sf').addEventListener('submit', (e) => { e.preventDefault(); shown = STEP; run(); $('hits').querySelector('a')?.focus(); });
$('more').addEventListener('click', () => { const n = shown; shown += 24; run().then(() => $('hits').querySelectorAll<HTMLElement>('a')[n]?.focus()); });
if (!input.value) input.focus();
loadNames().catch(() => {});
run();
