import fs from 'node:fs';
import { terms, rulesIn, electionsIn, unit, units, general, party, person, type Unit, type PartyRow, type AE, type Term, type Rule } from './data';
import { aeKey } from './ae';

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
