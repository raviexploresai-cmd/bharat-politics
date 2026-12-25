/** Dated events: hand-written ones from data/curated/events, joined with those that follow from the records. */
import json from '@/data/events.json';
import aeDates from '@/data/elections/assembly-dates.json';
import { terms, rulesIn, electionsIn, party, person, unit, units, general, officeName, ruleName, TODAY, type Term } from './data';
import { aeHref, leader, majority } from './ae';
import { geLabel } from './format';
import { TYPES } from './timeline-text';

export type EventType = 'government' | 'election' | 'law' | 'constitution' | 'reorganisation' | 'movement' | 'conflict' | 'economy' | 'foreign' | 'court' | 'crisis' | 'party' | 'society';
export interface Ev { id: string; date: string; title: string; type: EventType; text?: string; units?: string[]; link?: string; href?: string; cites?: string[]; local?: 1; auto?: boolean }
export const TYPE_LABEL = TYPES as Record<EventType, string>;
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
    const l = leader(a), polled = (aeDates as Record<string, string[]>)[`${u}-${a.key ?? a.year}`]?.[0];
    out.push({ id: `ae-${u}-${a.key ?? a.year}`, date: polled ?? a.key ?? String(a.year), type: 'election', auto: true, units: [u], href: aeHref(a), title: `Assembly election${a.label ? `, ${a.label}` : ''}`, text: `${polled ? 'Last day of polling. ' : ''}${party(l[0]).name} won ${l[2]} of ${a.seats} seats${l[2] < majority(a.seats) ? ', short of a majority' : ''}.` });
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
/**
 * Written events of a state that fall inside one Chief Minister's term. An event known only by its month or year counts
 * if the whole of that month or year lies inside the term. The change of office is told elsewhere on the page, so the first
 * day keeps only the birth of the state, and the last day only a death or a conflict.
 */
export function eventsDuring(t: Term): Ev[] {
  const last = t.end ?? TODAY;
  return events.filter((e) => {
    if (!e.units?.includes(t.unit!)) return false;
    if (t.unit === 'delhi' && !e.local && e.type === 'government') return false; // Prime Ministers sworn in there
    if (e.date.length === 4) return t.start <= `${e.date}-01-01` && `${e.date}-12-31` <= last;
    if (e.date.length === 7) return t.start <= `${e.date}-01` && e.date < last.slice(0, 7);
    if (e.date === t.start) return e.type === 'reorganisation';
    if (e.date === last) return e.type === 'crisis' || e.type === 'conflict';
    return t.start < e.date && e.date < last;
  });
}
export const elections = general.map((g) => ({ year: g.year, label: geLabel(g.year) }));
export const allUnits = units;
