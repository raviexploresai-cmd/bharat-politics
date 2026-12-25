import fs from 'node:fs';
import { terms, rulesIn, electionsIn, unit, units, general, party, person, TODAY, type Unit, type PartyRow, type AE, type Term, type Rule } from './data';
import coalitions from '@/data/coalitions.json';
import aeDates from '@/data/elections/assembly-dates.json';
import { aeKey, aeLabel } from './ae';
import { fmtDate } from './format';

/** Earlier units this one grew out of, oldest first, without repeating any. */
export function lineage(id: string): Unit[] {
  const out: Unit[] = [];
  const walk = (i: string) => { for (const f of unit(i).from) { walk(f); if (!out.some((u) => u.id === f)) out.push(unit(f)); } };
  walk(id);
  return out;
}
export const successors = (id: string) => units.filter((u) => u.from.includes(id));

export type Row = { kind: 'term'; t: Term } | { kind: 'rule'; r: Rule };
/** Chief Ministers and spells of President's Rule in one list, by date. */
export const rowsOf = (id: string): Row[] =>
  [...terms('chief-minister', id).map((t) => ({ kind: 'term' as const, t })), ...rulesIn(id).map((r) => ({ kind: 'rule' as const, r }))].sort((a, b) => (a.kind === 'term' ? a.t.start : a.r.start).localeCompare(b.kind === 'term' ? b.t.start : b.r.start));

let ge: Record<number, { s: string; name: string; seats: number; to: number | null; el: number; p: PartyRow[] }[]> | undefined;
/** Lok Sabha results inside one state or territory. */
export function lokSabhaIn(id: string) {
  ge ??= Object.fromEntries(general.map((g) => [g.year, JSON.parse(fs.readFileSync(`public/data/ge/${g.year}.json`, 'utf8')).states]));
  return general.flatMap((g) => { const s = ge![g.year].find((x) => x.s === id); return s ? [{ year: g.year, ...s }] : []; });
}

/** Government formed after an assembly election: the first Chief Minister sworn in from the polling year onward. */
export function chiefAfter(a: AE): Term | undefined {
  const line = terms('chief-minister', a.u).sort((x, y) => x.start.localeCompare(y.start));
  return line.find((t) => t.asm?.includes(a.year) && !(a.key && a.key !== String(a.year)));
}
type Coalition = [start: string, end: string | 0, name: string, parties: string[], note: string];
/** Coalition ministries recorded for a unit, oldest first. */
export const coalitionsIn = (id: string) => ((coalitions as unknown as Record<string, Coalition[]>)[id] ?? []).map(([start, end, name, ps, note]) => ({ start, end: end || undefined, name, parties: ps, note })).sort((a, b) => a.start.localeCompare(b.start));
export const coalitionOf = (t: Term) => coalitionsIn(t.unit!).filter((c) => c.start < (t.end ?? '9999') && (c.end ?? '9999') > t.start);

const pollDays = aeDates as unknown as Record<string, [string]>;
const gap = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export interface Departure { how: string; next?: Term; /** Sources of a written explanation. */ cites?: string[]; /** The central rule that followed, when nothing else has been written about the end of the term. */ rule?: Rule }
/** How a term ended: the written explanation if there is one, otherwise worked out from the terms, elections and spells of central rule around it. */
export function departure(t: Term): Departure | undefined {
  if (!t.end || t.end.length < 10) return t.exit ? { how: t.exit, cites: t.cites } : undefined;
  const u = unit(t.unit!), after = terms('chief-minister', u.id).filter((x) => x.start >= t.end! && x !== t).sort((a, b) => a.start.localeCompare(b.start))[0];
  const rule = rulesIn(u.id).find((r) => Math.abs(gap(t.end!, r.start)) <= 12 && (!after || r.start <= after.start));
  const next = after && !rule && after.person !== t.person && gap(t.end, after.start) <= 45 ? after : undefined;
  if (t.exit) return { how: rule ? `${t.exit} Central rule followed on ${fmtDate(rule.start)}.` : t.exit, next: next && !t.exit.includes(person(next.person).name) ? next : undefined, cites: t.cites };
  const died = person(t.person).died;
  const p = (x: Term) => (x.party ?? []).at(-1), mine = p(t), theirs = next && p({ ...next, party: next.party?.slice(0, 1) });
  if (died && died.length === 10 && Math.abs(gap(t.end, died)) <= 1) return { how: 'Died in office.', next };
  if (u.ended && Math.abs(gap(t.end, u.ended)) <= 3) return { how: 'The term ended when the state was reorganised.' };
  if (rule) return { how: `Central rule followed on ${fmtDate(rule.start)}.`, rule };
  if (!next) return undefined;
  // an election explains the change only if the new ministry followed the vote within ten weeks
  const poll = electionsIn(u.id).find((e) => { const d = pollDays[`${u.id}-${aeKey(e)}`]?.[0]; return d ? d > t.start && gap(d, next.start) >= 0 && gap(d, next.start) <= 70 : false; });
  const undated = electionsIn(u.id).some((e) => !pollDays[`${u.id}-${aeKey(e)}`] && e.year === Number(next.start.slice(0, 4)));
  const same = mine && theirs && mine === theirs;
  if (poll) return { how: same ? `The party kept office at the ${aeLabel(poll)} election under a new leader.` : `Left office after the ${aeLabel(poll)} election.`, next };
  if (undated) return { how: same ? 'Handed over to a colleague from the same party.' : 'Another party formed the next government.', next };
  return { how: same ? 'Replaced by a colleague from the same party between elections.' : 'The government changed without an election.', next };
}

export interface PartyLine { id: string; runs: number; best?: { a: AE; p: PartyRow }; last?: { a: AE; p?: PartyRow }; led: number; heads: number; ls?: { year: number; won: number; seats: number } }
/** Parties that mattered in one unit: assembly record, time in office and best Lok Sabha result. */
export function partiesIn(id: string, top = 12): PartyLine[] {
  const line = electionsIn(id), cms = terms('chief-minister', id), ls = lokSabhaIn(id), ids = new Set<string>();
  for (const a of line) for (const p of a.parties) if (p[2] > 0 || p[4] >= 5) ids.add(p[0]);
  for (const t of cms) for (const p of t.party ?? []) ids.add(p);
  if (!line.length) for (const s of ls) for (const p of s.p) if (p[2] > 0 || p[4] >= 10) ids.add(p[0]);
  for (const x of ['ind', 'oth', 'nota']) ids.delete(x);
  const out = [...ids].map((pid): PartyLine => {
    const mine = line.flatMap((a) => { const p = a.parties.find((x) => x[0] === pid); return p ? [{ a, p }] : []; }), l = ls.flatMap((s) => { const p = s.p.find((x) => x[0] === pid); return p && p[2] ? [{ year: s.year, won: p[2], seats: s.seats }] : []; }).sort((a, b) => b.won / b.seats - a.won / a.seats)[0];
    const terms_ = cms.filter((t) => (t.party ?? [])[0] === pid);
    const led = terms_.reduce((n, t) => n + gap(t.start.padEnd(10, '-01'), (t.end ?? TODAY).padEnd(10, '-01')), 0);
    return { id: pid, runs: mine.length, best: [...mine].sort((a, b) => b.p[2] / b.a.seats - a.p[2] / a.a.seats || b.p[4] - a.p[4])[0], last: line.length ? { a: line.at(-1)!, p: line.at(-1)!.parties.find((x) => x[0] === pid) } : undefined, led, heads: new Set(terms_.map((t) => t.person)).size, ls: l };
  });
  const weight = (x: PartyLine) => x.led / 365 + 40 * ((x.best?.p[2] ?? 0) / (x.best?.a.seats || 1)) + 12 * ((x.last?.p?.[2] ?? 0) / (x.last?.a.seats || 1)) + 10 * ((x.ls?.won ?? 0) / (x.ls?.seats || 1));
  return out.sort((a, b) => weight(b) - weight(a)).slice(0, top);
}
export const strip = (a: { parties: PartyRow[] }, top = 8) => {
  const real = a.parties.filter((p) => p[2] > 0 && p[0] !== 'ind' && p[0] !== 'oth');
  const out = real.slice(0, top).map((p) => ({ id: p[0], abbr: party(p[0]).abbr || party(p[0]).name, name: party(p[0]).name, color: party(p[0]).color, seats: p[2] }));
  const rest = real.slice(top).reduce((s, p) => s + p[2], 0) + (a.parties.find((p) => p[0] === 'oth')?.[2] ?? 0);
  const ind = a.parties.find((p) => p[0] === 'ind')?.[2] ?? 0;
  if (rest) out.push({ id: '_rest', abbr: 'Others', name: 'Other parties', color: '#8f8a80', seats: rest });
  if (ind) out.push({ id: 'ind', abbr: 'Ind.', name: 'Independents', color: '#cfc6b2', seats: ind });
  return out;
};
export { aeKey, electionsIn, person };
