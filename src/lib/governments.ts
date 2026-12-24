import json from '@/data/governments.json';
import ind from '@/data/indicators.json';
import coalitions from '@/data/coalitions.json';
import amendments from '@/data/amendments.json';
import { TODAY, terms, person, rules, general, party } from './data';
import { GE_META } from './ge';
import { days, yearOf } from './format';

export interface Government { id: string; name: string; start: string; end?: string; type: string; priorities: string; laws: [title: string, page?: string][]; institutions: string; challenges: string; outcome: string; cites: string[] }
export const governments = json as unknown as Government[];
export const indicators = ind as unknown as Record<'growth' | 'inflation' | 'life' | 'infant' | 'fertility' | 'literacy' | 'literacyWomen' | 'population', [number, number][]> & { plans: [string, number, number, number, number][] };

/** Calendar years whose middle fell inside a term. A year is counted for one government only. */
export const fullYears = (a: string, b = TODAY) => Array.from({ length: yearOf(b) - yearOf(a) + 1 }, (_, i) => yearOf(a) + i).filter((y) => `${y}-07-01` >= a && `${y}-07-01` < b);
const mean = (s: [number, number][], ys: number[]) => { const v = s.filter((p) => ys.includes(p[0])).map((p) => p[1]); return v.length && v.length === ys.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
const at = (s: [number, number][], y: number) => s.find((p) => p[0] === y)?.[1] ?? null;

export function facts(g: Government) {
  const end = g.end || TODAY, ys = fullYears(g.start, end);
  const pms = terms('prime-minister').filter((t) => t.start < end && (t.end ?? '9999') > g.start && !t.acting);
  const lead = pms[0].party![0];
  // every Lok Sabha that sat for at least a hundred days of the term, or the one that made the government
  const over = (y: number) => { const m = GE_META[y], a = m.first > g.start ? m.first : g.start, b = (m.dissolved ?? TODAY) < end ? (m.dissolved ?? TODAY) : end; return b > a ? days(a, b) : 0; };
  const sat = general.filter((e) => over(e.year) >= 100), only = [...general].sort((a, b) => over(b.year) - over(a.year))[0];
  const houses = (sat.length ? sat : [only]).map((e) => {
    // the Janata Party fought 1977 on the Bharatiya Lok Dal symbol, and the reports list it under that name
    const row = e.parties.find((p) => p[0] === (e.year === 1977 && lead === 'janata' ? 'bld' : lead));
    return { year: e.year, of: e.seats, seats: row?.[2] ?? null, share: row?.[4] ?? null, note: e.year === 1977 && lead === 'janata' ? 'on the Lok Dal symbol' : '' };
  });
  const co = ((coalitions as any).india as [string, string | 0, string, string[], string][]).filter((c) => c[0] < end && (c[1] || '9999') > g.start);
  return {
    days: days(g.start, end), pms: pms.map((t) => ({ id: t.person, name: person(t.person).name })), lead, leadName: party(lead).name, color: party(lead).color,
    houses,
    partners: [...new Set(co.flatMap((c) => c[3]))].filter((p) => p !== lead), coalition: co.at(-1)?.[2], coNote: co.map((c) => c[4]).join(' '),
    amendments: (amendments as { date: string }[]).filter((a) => a.date >= g.start && a.date < end).length,
    rule: rules.filter((r) => r.start >= g.start && r.start < end).length,
    years: ys, growth: mean(indicators.growth, ys), inflation: mean(indicators.inflation, ys),
    life: [at(indicators.life, yearOf(g.start)), at(indicators.life, Math.min(2023, yearOf(end)))] as [number | null, number | null],
    infant: [at(indicators.infant, yearOf(g.start)), at(indicators.infant, Math.min(2023, yearOf(end)))] as [number | null, number | null],
  };
}
