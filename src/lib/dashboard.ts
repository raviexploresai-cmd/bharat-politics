/** Series behind the national dashboard. Every lane shares one time axis, so x() is the only scale for dates. */
import coalitionsJson from '@/data/coalitions.json';
import amendmentsJson from '@/data/amendments.json';
import { general, parties, party, person, terms, TODAY, type GE } from './data';
import { GE_META } from './ge';
import { controlOn } from './control';
import { standing } from './status';
import { unitsOn } from './geo';
import { decYear, fmtDate, geLabel, yearOf } from './format';

export const FROM = 1947, TO = 2027;
export const x = (d: string) => (100 * (decYear(d) - FROM)) / (TO - FROM);
const pos = (n: number) => +n.toFixed(3);

export interface Bar { id: string; l: number; w: number; color: string; text: string; title: string; href?: string; acting?: boolean; row?: number }
/** Rows for labels that do not fit inside their bar, so that no two overlap. Widths are estimates for the narrowest layout. */
export function stack<T extends { l: number; text: string }>(items: T[], px = 1080, cw = 7.7): (T & { row: number; right: boolean })[] {
  const ends: number[] = [];
  return items.map((i) => {
    const w = i.text.length * cw + 16, at = (i.l * px) / 100, right = at + w > px, a = right ? at - w : at;
    let row = ends.findIndex((e) => e <= a);
    if (row < 0) row = ends.length;
    ends[row] = right ? at + 4 : a + w;
    return { ...i, row, right };
  });
}

const SHORT: Record<string, string> = { 'jawaharlal-nehru': 'Jawaharlal Nehru', 'lal-bahadur-shastri': 'Shastri', 'pv-narasimha-rao': 'Narasimha Rao', 'p-v-narasimha-rao': 'Narasimha Rao', 'atal-bihari-vajpayee': 'Vajpayee', 'h-d-deve-gowda': 'Deve Gowda', 'inder-kumar-gujral': 'Gujral', 'gulzarilal-nanda': 'Nanda', 'sarvepalli-radhakrishnan': 'Radhakrishnan', 'fakhruddin-ali-ahmed': 'Fakhruddin Ahmed', 'neelam-sanjiva-reddy': 'Sanjiva Reddy', 'ramaswamy-venkataraman': 'Venkataraman', 'shankar-dayal-sharma': 'S. D. Sharma', 'a-p-j-abdul-kalam': 'Abdul Kalam', 'b-d-jatti': 'Jatti', 'mohammad-hidayatullah': 'Hidayatullah' };
const spell = (office: string, color: (p?: string) => string): Bar[] =>
  terms(office).filter((t) => (t.end ?? '9999') > '1947-08-15').sort((a, b) => a.start.localeCompare(b.start)).map((t) => {
    const l = x(t.start < '1947-08-15' ? '1947-08-15' : t.start), name = person(t.person).name, acting = !!t.acting || (office === 'president' && !t.asm?.length);
    return { id: t.person, l: pos(l), w: pos(x(t.end ?? TODAY) - l), color: color(t.party?.[0]), text: SHORT[t.person] ?? name, acting, href: `/people/${t.person}/`,
      title: `${name}${acting ? ' (acting)' : ''}, ${fmtDate(t.start)} to ${t.end ? fmtDate(t.end) : 'today'}${t.party?.[0] ? `, ${party(t.party[0]).name}` : ''}` };
  });
export const primeMinisters = spell('prime-minister', (p) => (p ? party(p).color : '#777'));
export const presidents = spell('president', () => '#5a5f93');

type Row = [start: string, end: string | 0, name: string, parties: string[], note: string];
/** Union governments by the number of parties with ministers. Spells with no row were single-party Congress governments. */
export const ministries = (() => {
  const rows = (coalitionsJson as unknown as Record<string, Row[]>).india, out: { start: string; end: string; name: string; parties: string[]; note: string }[] = [];
  let at = '1947-08-15';
  for (const [s, e, name, ps, note] of [...rows].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (s > at) out.push({ start: at, end: s, name: 'Congress government', parties: ['inc'], note: 'The Congress had a majority of its own.' });
    out.push({ start: s, end: e || TODAY, name, parties: ps, note }); at = e || TODAY;
  }
  return out.map((m) => ({ ...m, l: pos(x(m.start)), w: pos(x(m.end) - x(m.start)), n: m.parties.length, color: party(m.parties[0]).color }));
})();

export const GROUPS = [
  { id: 'inc', name: 'Congress', color: party('inc').color }, { id: 'sangh', name: 'BJP and Jana Sangh', color: party('bjp').color }, { id: 'janata', name: 'Janata and socialist parties', color: party('janata-dal').color },
  { id: 'left', name: 'Communist and left parties', color: party('cpim').color }, { id: 'rest', name: 'Regional and other parties', color: '#a58f5c' }, { id: 'ind', name: 'Independents', color: '#d5cbb4' },
] as const;
const FAM = new Map(parties.map((p) => [p.id, p.family]));
export const groupOf = (id: string) => (id === 'inc' ? 'inc' : id === 'bjp' || id === 'bjs' ? 'sangh' : id === 'ind' ? 'ind' : FAM.get(id) === 'janata' || FAM.get(id) === 'socialist' ? 'janata' : FAM.get(id) === 'left' ? 'left' : 'rest');

const sum = (g: GE, k: 2 | 4) => Object.fromEntries(GROUPS.map((q) => [q.id, g.parties.filter((p) => groupOf(p[0]) === q.id).reduce((a, p) => a + p[k], 0)])) as Record<string, number>;
export const houses = general.map((g, i) => {
  const m = GE_META[g.year], next = general[i + 1] && GE_META[general[i + 1].year].first, seats = sum(g, 2), votes = sum(g, 4);
  // small parties are not listed one by one in the national table, so the remainder of the votes belongs to "other parties"
  votes.rest += 100 - Object.values(votes).reduce((a, b) => a + b, 0);
  const at = `${m.first.slice(0, 4)}-${m.first.slice(5, 7)}-01`;
  return { year: g.year, label: geLabel(g.year), l: pos(x(m.first)), w: pos(x(next ?? TODAY) - x(m.first)), mid: pos(x(at)), total: g.seats, seats, votes, electors: g.electors, turnout: g.turnout, first: m.first };
});

/** Governments of states and territories by the party of the Chief Minister, sampled every quarter. */
export const states = (() => {
  const keys = ['inc', 'sangh', 'janata', 'left', 'rest', 'rule'] as const, at: { d: string; n: Record<string, number> }[] = [];
  for (let y = 1950; y <= yearOf(TODAY); y++) for (const m of ['02', '05', '08', '11']) {
    const d = `${y}-${m}-15`; if (d > TODAY) break;
    const n: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
    for (const c of controlOn(d)) if (c.rule) n.rule++; else if (c.party) { const g = groupOf(c.party); n[g === 'ind' ? 'rest' : g]++; }
    if (!at.length || keys.some((k) => at.at(-1)!.n[k] !== n[k])) at.push({ d, n });
  }
  const max = Math.max(...at.map((a) => keys.reduce((t, k) => t + a.n[k], 0)));
  const areas = keys.map((k, i) => {
    const lo = (a: (typeof at)[number]) => keys.slice(0, i).reduce((t, q) => t + a.n[q], 0), pts = [...at, { d: TODAY, n: at.at(-1)!.n }], Y = (v: number) => pos(100 - (100 * v) / (max + 1));
    let up = '', down = '';
    pts.forEach((p, j) => { const X = pos(x(p.d) * 10), prev = pts[Math.max(0, j - 1)]; up += j ? `H${X}V${Y(lo(p) + p.n[k])}` : `M${X} ${Y(lo(p) + p.n[k])}`; const q = pts[pts.length - 1 - j], r = pts[Math.max(0, pts.length - 2 - j)]; down += `L${pos(x(q.d) * 10)} ${Y(lo(j ? q : r))}${j < pts.length - 1 ? `V${Y(lo(r))}` : ''}`; void prev; });
    return { k, d: `${up}${down}Z` };
  });
  return { at, max: max + 1, areas, keys };
})();

/** Number of states and Union Territories from 1950, at every date when either changed. */
export const counts = (() => {
  const cuts = ['1950-01-26', '1953-10-01', '1954-07-01', '1956-11-01', '1960-05-01', '1961-08-11', '1961-12-20', '1962-08-16', '1963-12-01', '1966-11-01', '1971-01-25', '1972-01-21', '1975-05-16', '1987-02-20', '1987-05-30', '2000-11-01', '2000-11-09', '2000-11-15', '2014-06-02', '2019-10-31', '2020-01-26'];
  return cuts.map((d) => { const s = [...new Set(unitsOn(d))].map((u) => standing(u, d)); return { d, states: s.filter((k) => ['state', 'a', 'b', 'c'].includes(k)).length, uts: s.filter((k) => k === 'ut' || k === 'd').length }; });
})();

export const amendments = (amendmentsJson as { no: number; date: string }[]).map((a) => ({ ...a, l: pos(x(a.date)) }));
