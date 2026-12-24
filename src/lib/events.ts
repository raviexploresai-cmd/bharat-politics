/** Dated events: hand-written ones from data/curated/events, joined with those that follow from the records. */
import json from '@/data/events.json';
import { terms, rulesIn, electionsIn, party, person, unit, units, general, officeName, ruleName } from './data';
import { aeHref, leader, majority } from './ae';
import { geLabel } from './format';

export type EventType = 'government' | 'election' | 'law' | 'constitution' | 'reorganisation' | 'movement' | 'conflict' | 'economy' | 'foreign' | 'court' | 'crisis' | 'party' | 'society';
export interface Ev { id: string; date: string; title: string; type: EventType; text?: string; units?: string[]; link?: string; href?: string; cites?: string[]; local?: 1; auto?: boolean }
export const TYPE_LABEL: Record<EventType, string> = {
  government: 'Government', election: 'Election', law: 'Law', constitution: 'Constitution', reorganisation: 'States and borders', movement: 'Movement', conflict: 'Conflict', economy: 'Economy', foreign: 'Foreign relations', court: 'Court', crisis: 'Crisis', party: 'Party', society: 'Society',
};
export const events = json as Ev[];
export const national = events.filter((e) => !e.local);

const names = (ps?: string[]) => (ps ?? []).map((p) => party(p).abbr || party(p).name).join(', ');
/** Changes of Chief Minister, central rule and assembly elections of one unit, from the data tables. */
export function autoEvents(u: string): Ev[] {
  const out: Ev[] = [];
  const cms = terms('chief-minister', u);
  cms.forEach((t, i) => {
    const again = cms.slice(0, i).some((x) => x.person === t.person);
    out.push({ id: `cm-${u}-${t.start}`, date: t.start, type: 'government', auto: true, units: [u], href: `/people/${t.person}/`, title: `${person(t.person).name} ${again ? 'returns as' : 'becomes'} ${officeName(t)}`, text: names(t.party) ? `Party: ${names(t.party)}.` : undefined });
  });
  for (const r of rulesIn(u)) out.push({ id: `pr-${r.id}`, date: r.start, type: 'constitution', auto: true, units: [u], href: `/centre-state/presidents-rule/#${r.id}`, title: `${ruleName(r)} imposed`, text: r.reason });
  for (const a of electionsIn(u)) {
    const l = leader(a);
    out.push({ id: `ae-${u}-${a.key ?? a.year}`, date: a.key ?? String(a.year), type: 'election', auto: true, units: [u], href: aeHref(a), title: `Assembly election${a.label ? `, ${a.label}` : ''}`, text: `${party(l[0]).name} won ${l[2]} of ${a.seats} seats${l[2] < majority(a.seats) ? ', short of a majority' : ''}.` });
  }
  return out;
}
export const byDate = (a: Ev, b: Ev) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
export function eventsFor(u: string): Ev[] {
  const x = unit(u);
  const own = events.filter((e) => e.units?.includes(u));
  // days already covered by a written event are not repeated
  const seen = new Set(own.filter((e) => e.type === 'government').map((e) => e.date));
  return [...own, ...autoEvents(u).filter((e) => !(e.type === 'government' && seen.has(e.date)))].filter((e) => !x.ended || e.date <= x.ended).sort(byDate);
}
export const elections = general.map((g) => ({ year: g.year, label: geLabel(g.year) }));
export const allUnits = units;
