import lineageJson from '@/data/party-lineage.json';
import { assembly, general, party, tenures, units, unit, type AE, type Term, type PartyRow } from './data';
import { aeKey } from './ae';
import { segments } from './people';

export interface LinEvent { year: number; type: 'split' | 'merger' | 'rename' | 'succession' | 'founded'; from: string[]; to: string[]; text: string }
export interface LinParty { id: string; name: string; abbr: string; family: string; start: number; end: number | null; page: boolean; color: string; how: string; note: string; spans?: [number, number | null][] }
export const lineage = lineageJson as unknown as { parties: LinParty[]; events: LinEvent[] };
export const lineageOf = (id: string) => lineage.events.filter((e) => e.from.includes(id) || e.to.includes(id));

export const FAMILY: Record<string, string> = {
  congress: 'Congress and parties that came out of it', sangh: 'Jana Sangh, Bharatiya Janata Party and allied organisations', left: 'Communist and left parties', socialist: 'Socialist parties', janata: 'Janata Party and its successors', liberal: 'Economic liberals and farmers’ parties of the 1950s to 1970s',
  dravidian: 'Dravidian parties', regional: 'Regional parties', kerala: 'Kerala Congress parties', ambedkarite: 'Ambedkarite and Dalit parties', muslim: 'Parties based among Muslims', ind: 'Independents', other: 'Other parties',
};
/** Lok Sabha record at every general election the party contested. */
export const lsRecord = (id: string) => general.flatMap((g) => { const p = g.parties.find((x) => x[0] === id); return p ? [{ year: g.year, contested: p[1], won: p[2], votes: p[3], share: p[4], seats: g.seats }] : []; });

export interface StateRow { u: string; runs: number; best: { a: AE; p: PartyRow }; last: { a: AE; p?: PartyRow }; final: { a: AE; p: PartyRow }; majorities: number }
/** Assembly record by state: best and most recent results. */
export function stateRecord(id: string): StateRow[] {
  const out: StateRow[] = [];
  for (const u of units) {
    const line = assembly.filter((a) => a.u === u.id).sort((a, b) => a.year - b.year || aeKey(a).localeCompare(aeKey(b)));
    const mine = line.flatMap((a) => { const p = a.parties.find((x) => x[0] === id); return p ? [{ a, p }] : []; });
    if (!mine.length) continue;
    const best = mine.reduce((m, x) => (x.p[2] / x.a.seats > m.p[2] / m.a.seats ? x : m));
    const last = line[line.length - 1];
    out.push({ u: u.id, runs: mine.length, best, last: { a: last, p: last.parties.find((x) => x[0] === id) }, final: mine[mine.length - 1], majorities: mine.filter((x) => x.p[2] > x.a.seats / 2).length });
  }
  return out.sort((a, b) => b.best.p[2] / b.best.a.seats - a.best.p[2] / a.best.a.seats);
}
/** Spells of Chief Ministers in this party. A term during which the holder changed party counts only for the time spent in it. */
export const chiefs = (id: string): Term[] => tenures.filter((t) => t.office === 'chief-minister').flatMap((t) => segments(t).filter((s) => s.party === id).map((s) => ({ ...t, start: s.start, end: s.end })));
export const pms = (id: string): Term[] => tenures.filter((t) => t.office === 'prime-minister' && t.party?.[0] === id);
/** States where the party's Chief Ministers have served, longest first. */
export function chiefStates(id: string) {
  const m = new Map<string, Term[]>();
  for (const t of chiefs(id)) m.set(t.unit!, [...(m.get(t.unit!) ?? []), t]);
  return [...m].map(([u, ts]) => ({ u: unit(u), ts })).sort((a, b) => b.ts.length - a.ts.length);
}
export const label = (id: string) => party(id).abbr || party(id).name;
