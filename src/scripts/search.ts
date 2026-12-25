/** Loads the index of names once, answers queries and draws result links. Used by the search box in the header, the search page and the seat finder. */
import { build, search, type Found, type Index, type Row } from '@/lib/search-core';
import { KINDS, bit } from '@/lib/kinds';
import { seatSlug } from '@/lib/seat-key';

type SeatFile = { ls: [string, string, [string, string, string?][]][]; ae: [string, string, string, string, [number, string][]][] };
let names: Promise<Index> | undefined, seats: Promise<Index> | undefined;
const get = <T,>(u: string): Promise<T> => fetch(u).then((r) => { if (!r.ok) throw new Error(`${r.status} for ${u}`); return r.json(); });

export const loadNames = () => (names ??= get<Row[]>('/data/search.json').then((rows) => build(rows)).catch((e) => { names = undefined; throw e; }));
/** Adds the 5,000 or so constituencies, which only matter once something has been typed. */
export const loadSeats = () => (seats ??= Promise.all([loadNames(), get<SeatFile>('/data/seats.json')]).then(([ix, f]) => {
  const rows: Row[] = [], k = bit('seat');
  for (const [u, state, list] of f.ls) for (const [name, span, was] of list) rows.push([name, `/elections/constituencies/${u}/#${seatSlug(name)}`, k, was ?? '', `Lok Sabha seat, ${state}, ${span}`, 2.5]);
  for (const [u, state, key, label, list] of f.ae) for (const [n, name] of list) rows.push([name, `/elections/states/${u}/${key}/?seat=${n}#constituencies`, k, '', `Assembly seat, ${state}, result of ${label}`, 1]);
  return build(rows, ix);
}).catch((e) => { seats = undefined; throw e; }));

export async function ask(q: string, opts: { kinds?: number; limit?: number } = {}): Promise<Found & { ix: Index }> {
  const ix = await (q.trim().length > 2 || opts.kinds === bit('seat') ? loadSeats().catch(loadNames) : loadNames());
  return { ...search(ix, q, opts), ix };
}
export const kindLabel = (mask: number) => KINDS.find((k) => mask & bit(k[0]))![1];

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string | undefined> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v != null) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}
/** One result: a plain link with its kind and a line of context. */
export function hitLink(row: Row, withImage = false): HTMLAnchorElement {
  const a = el('a', { href: row[1], class: 'hit' });
  a.append(el('span', { class: 'tx' }, el('b', {}, row[0]), ...(row[4] ? [el('span', { class: 'sub' }, row[4])] : [])), el('span', { class: 'kind' }, kindLabel(row[2])));
  if (withImage && row[7]) a.append(el('img', { src: `/img/people/${row[1].split('/')[2]}.webp`, alt: '', width: '44', height: '55', loading: 'lazy' }));
  return a;
}

/** Keeps a list of links in step with an input. Arrow keys move between the box and the links. */
export function suggest(input: HTMLInputElement, list: HTMLElement, status: HTMLElement, opts: { kinds?: number; limit?: number; empty?: () => Node[]; more?: (q: string) => Node | undefined } = {}) {
  let turn = 0;
  const draw = async () => {
    const q = input.value.trim(), me = ++turn;
    if (!q) { list.replaceChildren(...(opts.empty?.() ?? [])); status.textContent = ''; return; }
    try {
      const f = await ask(q, { kinds: opts.kinds, limit: opts.limit ?? 8 });
      if (me !== turn) return;
      const more = opts.more?.(q);
      list.replaceChildren(...f.hits.map((h) => el('li', {}, hitLink(h.row))), ...(more ? [el('li', { class: 'more' }, more)] : []));
      status.textContent = f.hits.length ? (f.partial ? 'No name matches every word. These come closest.' : `${f.hits.length} suggestion${f.hits.length === 1 ? '' : 's'}`) : 'No name matches.';
      status.classList.toggle('sr', f.hits.length > 0 && !f.partial);
    } catch {
      if (me === turn) { list.replaceChildren(); status.classList.remove('sr'); status.textContent = 'The list of names could not be loaded. Check your connection, or press Enter for the search page.'; }
    }
  };
  input.addEventListener('input', draw);
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const links = [...list.querySelectorAll<HTMLElement>('a, button')];
    if (!links.length) return;
    e.preventDefault();
    const i = links.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1);
    if (i < 0) input.focus(); else links[Math.min(i, links.length - 1)].focus();
  };
  input.addEventListener('keydown', keys); list.addEventListener('keydown', keys);
  return draw;
}
