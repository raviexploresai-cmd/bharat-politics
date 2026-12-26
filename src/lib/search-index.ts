/** Rows for the search box: every page, person, party, election, amendment, event and year, with other names people use. */
import fs from 'node:fs';
import { getCollection } from 'astro:content';
import amendments from '@/data/amendments.json';
import governments from '@/data/governments.json';
import { assembly, general, holder, nameOn, parties, party, people, rules, ruleName, terms, termsOf, TODAY, unit, units, electionsIn, type Person } from './data';
import { aeHref, aeLabel, leader } from './ae';
import { chiefAfter } from './states';
import { fmtDate, geLabel, ordinal, yearOf } from './format';
import { headline } from './people';
import { events, national, TYPE_LABEL } from './events';
import { registry } from './links';
import { photos } from './archive';
import { primeMinisters } from './ge';
import { mentions } from './mentions';
import { ministry } from './ministers';
import { allSections } from './nav';
import { bit, kindOf, type KindId } from './kinds';
import { fold, type Row } from './search-core';

const curated = new Map<string, string>();
for (const l of fs.readFileSync('data/curated/search-aliases.tsv', 'utf8').split('\n').slice(1)) { const [id, a] = l.split('\t'); if (a) curated.set(id, a); }

const cut = (s: string, n = 108) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:.]$/, '')}…`);
const list = (...xs: (string | undefined | false)[]) => [...new Set(xs.filter(Boolean) as string[])].join('; ');
const ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth'];

/** "NTR" and "NT" for N. T. Rama Rao: the ways initials are run together. */
function initials(name: string): string {
  const w = name.replace(/\(.*?\)/g, '').split(/[\s.]+/).filter(Boolean);
  const all = w.map((x) => x[0]).join('').toUpperCase();
  return w.length >= 3 && all.length <= 4 && /\b[A-Z]\./.test(name) ? all : '';
}

const KIND_OF_SECTION: Record<string, KindId> = {
  '/timeline/': 'event', '/history/': 'event', '/contemporary/': 'event', '/archive/': 'document', '/elections/general/': 'election', '/elections/states/': 'election', '/elections/compare/': 'election', '/elections/constituencies/': 'seat', '/data/parties/': 'party', '/states/': 'state', '/chief-ministers/': 'cm',
  '/centre-state/': 'centre', '/centre-state/presidents-rule/': 'centre', '/prime-ministers/': 'pm', '/presidents/': 'president', '/parties/': 'party', '/people/': 'leader', '/constitution/': 'constitution', '/constitution/amendments/': 'amendment', '/parliament/': 'parliament', '/judiciary/': 'case', '/policies/': 'policy',
  '/movements/': 'movement', '/ideologies/': 'idea', '/data/governments/': 'government',
};

export async function searchRows(): Promise<Row[]> {
  const rows: Row[] = [];
  const rel = new Map<string, string[]>();
  const add = (title: string, url: string, kinds: number, alias: string, sub: string, rank: number, related: string[] = [], img?: 0 | 1) => {
    rows.push(img ? [title, url, kinds, alias, sub, rank, [], 1] : [title, url, kinds, alias, sub, rank]);
    if (related.length) rel.set(url, related);
  };
  const reg = await registry();
  const alias = (id: string) => curated.get(id);

  for (const s of allSections) add(s.title, s.href, bit(KIND_OF_SECTION[s.href] ?? 'data'), list(alias(s.href.slice(1, -1))), s.about, 9);

  // people
  const pick = async (p: Person) => {
    const ts = termsOf(p.id), has = (o: string) => ts.some((t) => t.office === o);
    const now = ts.some((t) => !t.end);
    let k = 0;
    if (has('prime-minister')) k |= bit('pm');
    if (has('president')) k |= bit('president');
    if (has('chief-minister')) k |= bit('cm');
    if (!k) k = bit('leader');
    const rank = has('prime-minister') ? 10 : has('president') ? 7.5 : has('chief-minister') ? 5.5 : has('deputy-prime-minister') || curated.has(`people/${p.id}`) ? 5 : ts.length ? 3 : 2.5;
    const r = [...ts.filter((t) => t.unit).slice(-3).map((t) => `/states/${t.unit}/`), ...ts.flatMap((t) => t.party ?? []).slice(-2).filter((x) => !party(x).auto).map((x) => `/parties/${x}/`), ...(await mentions('people', p.id)).slice(0, 4).map((l) => l.href)];
    if (has('prime-minister')) r.unshift('/prime-ministers/');
    add(p.name, `/people/${p.id}/`, k, list(p.article && fold(p.article) !== fold(p.name) && p.article.replace(/ \(.*\)$/, ''), initials(p.name), alias(`people/${p.id}`)), cut(headline(p.id, 2), 96), rank + (now ? 1 : 0), [...new Set(r)].slice(0, 6), p.img ? 1 : 0);
  };
  for (const p of people) await pick(p);

  // states and territories
  for (const u of units) {
    const cm = holder('chief-minister', u.id), a = electionsIn(u.id).at(-1);
    const live = u.kind !== 'former';
    add(u.name, `/states/${u.id}/`, bit('state'), list(...u.alias, u.code, u.native, / /.test(u.name) && u.name.replaceAll(' ', ''), u.name !== nameOn(u.id, '1960-01-01') && nameOn(u.id, '1960-01-01'), `${u.name} politics`, alias(`states/${u.id}`)),
      live ? `${u.kind === 'state' ? 'State' : 'Union Territory'}, formed ${yearOf(u.formed)}${cm ? `. Chief Minister: ${people.find((p) => p.id === cm.person)!.name}` : ''}` : `Former state, until ${yearOf(u.ended ?? '')}`,
      live ? 10 : 5, [cm && `/people/${cm.person}/`, a && aeHref(a), `/elections/constituencies/${u.id}/`, ...(await mentions('units', u.id)).slice(0, 4).map((l) => l.href)].filter(Boolean) as string[]);
  }

  // parties
  const won = new Map<string, number>();
  for (const g of general) for (const p of g.parties) won.set(p[0], (won.get(p[0]) ?? 0) + p[2]);
  for (const p of parties) {
    if (p.auto || ['ind', 'oth'].includes(p.id)) continue;
    const plain = p.abbr?.replace(/[^A-Za-z]/g, '');
    const heads = [...terms('prime-minister'), ...terms('chief-minister')].filter((t) => !t.end && t.party?.at(-1) === p.id).map((t) => `/people/${t.person}/`);
    add(p.name, `/parties/${p.id}/`, bit('party'), list(p.abbr, plain && plain !== p.abbr && plain, / /.test(p.name) && p.name.replace(/ (Party|Dal)$/, '').replaceAll(' ', ''), alias(`parties/${p.id}`)), [p.abbr && p.abbr !== p.name ? p.abbr : '', p.founded ? `founded ${yearOf(p.founded)}` : '', p.ended ? `ended ${yearOf(p.ended)}` : ''].filter(Boolean).join(', '),
      3.5 + Math.min(5.5, Math.log2((won.get(p.id) ?? 0) + 1) / 1.9), [...heads.slice(0, 3), `/data/parties/?party=${p.id}`, ...(await mentions('parties', p.id)).slice(0, 3).map((l) => l.href)]);
  }

  // elections
  general.forEach((g, i) => {
    const l = g.parties.find((p) => p[0] !== 'ind')!;
    add(`General election, ${geLabel(g.year)}`, `/elections/general/${g.year}/`, bit('election'), list(`${g.year} Lok Sabha election`, g.year === 1951 && '1952', `${ORD[i + 1]} Lok Sabha`, `${ordinal(i + 1)} Lok Sabha`, 'national election; parliamentary election', alias(`elections/${g.year}`)), `${party(l[0]).name} won ${l[2]} of ${g.seats} seats`, 8,
      [...primeMinisters(g.year).slice(0, 3).map((p) => `/people/${p.person}/`), i ? `/elections/general/${general[i - 1].year}/` : '', general[i + 1] ? `/elections/general/${general[i + 1].year}/` : '', `/elections/compare/?a=${general[Math.max(0, i - 1)].year}&b=${g.year}`].filter(Boolean));
  });
  for (const a of assembly) {
    const then = nameOn(a.u, `${a.year}-06-01`).replace(' State', ''), l = leader(a), line = electionsIn(a.u);
    const cm = chiefAfter(a);
    add(`${then} Assembly election, ${aeLabel(a)}`, aeHref(a), bit('election'), list(then !== unit(a.u).name && unit(a.u).name, unit(a.u).code, a.year === 1951 && '1952', 'Vidhan Sabha election; state election'), `${party(l[0]).name} won ${l[2]} of ${a.seats} seats`, line.at(-1) === a ? 5 : 3.5, [cm && `/people/${cm.person}/`, `/states/${a.u}/`, line.at(-1) !== a && aeHref(line.at(-1)!)].filter(Boolean) as string[]);
  }

  // articles
  const fm = new Map<string, { aliases: string[]; related: string[]; people: string[]; order?: number }>();
  for (const c of ['history', 'constitution', 'parliament', 'cases', 'policies', 'movements', 'ideologies', 'centre-state', 'contemporary', 'documents'] as const) for (const e of await getCollection(c as 'history')) fm.set(`${c}/${e.id}`, e.data as never);
  const done = new Set(rows.map((r) => r[1]));
  for (const l of reg.values()) {
    const f = fm.get(l.id);
    if (!f && done.has(l.href)) continue;
    if (!f && /^(states|people|parties|elections)\//.test(l.id)) continue;
    const old = rows.find((r) => r[1] === l.href);
    if (old) { old[3] = list(old[3], ...(f?.aliases ?? []), alias(l.id), l.title); continue; }
    const r = [...(f?.related ?? []).map((x) => reg.get(x)?.href), ...(f?.people ?? []).slice(0, 2).map((x) => `/people/${x}/`)].filter(Boolean) as string[];
    const mi = /^parliament\/ministers\/(.+)/.exec(l.id);
    add(l.title, l.href, bit(kindOf(l.kind === 'Register' ? 'Data' : l.kind)), list(...(f?.aliases ?? []), mi ? `${ministry(mi[1]).name} minister; ${ministry(mi[1]).name} ministry; ${ministry(mi[1]).post}` : undefined, alias(l.id)), cut(l.summary ?? ''), 7, r.slice(0, 6));
  }

  // amendments, governments, central rule, events and years
  for (const a of amendments as { no: number; year: number; date: string; theme: string; what: string; pm: string; related?: string[] }[])
    add(`${ordinal(a.no)} Amendment (${a.year})`, `/constitution/amendments/#a${a.no}`, bit('amendment'), `${a.no} amendment; Constitution (Amendment) Act; amendment on ${a.theme}`, cut(a.what), [1, 7, 24, 25, 42, 44, 52, 61, 73, 74, 86, 101, 103, 106, 107].includes(a.no) ? 5.5 : 3, (a.related ?? []).map((x) => reg.get(x)?.href).filter(Boolean) as string[]);
  for (const g of governments as { id: string; name: string; start: string; end?: string; type: string }[]) {
    const pms = [...new Set(terms('prime-minister').filter((t) => t.start >= g.start && t.start < (g.end ?? '9999')).map((t) => t.person))];
    add(g.name, `/data/governments/#${g.id}`, bit('government'), 'Union government; central government', `${g.end && yearOf(g.end) === yearOf(g.start) ? yearOf(g.start) : `${yearOf(g.start)} to ${g.end ? yearOf(g.end) : 'now'}`}. ${g.type}`, 5, pms.map((p) => `/people/${p}/`));
  }
  for (const r of rules) {
    const a = yearOf(r.start), b = yearOf(r.end || TODAY);
    add(`${ruleName(r)} in ${nameOn(r.unit, r.start)}, ${a === b ? a : `${a}–${String(b).slice(2)}`}`, `/centre-state/presidents-rule/#${r.id}`, bit('centre'), 'Article 356', cut(r.reason), 2, [`/states/${r.unit}/`, '/centre-state/centre-and-states-in-emergencies/']);
  }
  for (const e of national) add(e.title, `/timeline/#${e.id}`, bit('event'), '', `${fmtDate(e.date)}. ${TYPE_LABEL[e.type]}`, 3, e.link && reg.get(e.link) ? [reg.get(e.link)!.href] : []);
  for (const e of events.filter((x) => x.local && x.units?.length)) {
    const u = e.units![0];
    add(e.title, `/states/${u}/#${e.id}`, bit('event'), '', `${nameOn(u, e.date.length === 10 ? e.date : `${e.date.slice(0, 4)}-12-31`)}, ${fmtDate(e.date)}. ${TYPE_LABEL[e.type]}`, 2.5, [`/states/${u}/`, ...(e.link && reg.get(e.link) ? [reg.get(e.link)!.href] : [])]);
  }
  for (let y = 1947; y <= yearOf(TODAY); y++) {
    const n = national.filter((e) => e.date.startsWith(String(y))).length;
    const pms = [...new Set(terms('prime-minister').filter((t) => yearOf(t.start) <= y && yearOf(t.end ?? TODAY) >= y).map((t) => t.person))];
    add(`The year ${y}`, `/timeline/#y${y}`, bit('year'), `${y}; events of ${y}`, `${n ? `${n} ${n === 1 ? 'event' : 'events'}. ` : ''}Prime Minister: ${pms.map((p) => people.find((x) => x.id === p)!.name).join(', ')}`, 6, [`/atlas/?date=${y}-06-30`, ...general.filter((g) => g.year === y).map((g) => `/elections/general/${g.year}/`), ...pms.map((p) => `/people/${p}/`), ...assembly.filter((a) => a.year === y).slice(0, 3).map(aeHref)]);
  }
  for (const p of photos) add(cut(p.subject, 90), `/archive/${p.id}/`, bit('document'), 'photograph; photo; picture', `Photograph, ${p.date ? fmtDate(p.date) : 'undated'}`, 1.5, p.related && reg.get(p.related) ? [reg.get(p.related)!.href] : []);

  // related pages as positions in this list; pages with a query string are kept as text by the page itself
  const at = new Map(rows.map((r, i) => [r[1], i]));
  for (const r of rows) { const x = (rel.get(r[1]) ?? []).map((u) => at.get(u)).filter((i): i is number => i != null && rows[i] !== r); if (x.length || r[7]) r[6] = [...new Set(x)]; }
  const twice = rows.filter((r, i) => at.get(r[1]) !== i);
  if (twice.length) throw new Error(`Search index lists ${twice.length} addresses twice: ${twice.slice(0, 4).map((r) => r[1])}`);
  return rows;
}
