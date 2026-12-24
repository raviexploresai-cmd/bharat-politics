import { tenures, rules, party, person, TODAY } from './data';
import { segments } from './people';
import { unitsOn, outlines } from './geo';

export interface Control { unit: string; party?: string; person?: string; rule?: boolean; color?: string }

/** Who governed each unit that existed on a date: the Chief Minister's party, or central rule. */
export function controlOn(date: string): Control[] {
  return [...new Set(unitsOn(date))].map((unit) => {
    if (rules.some((r) => r.unit === unit && r.start <= date && (!r.end || r.end > date))) return { unit, rule: true };
    const t = tenures.find((x) => x.office === 'chief-minister' && x.unit === unit && x.start <= date && (x.end ?? '9999') > date);
    if (!t) return { unit };
    const p = segments(t).filter((s) => s.start <= date).at(-1)?.party;
    return { unit, party: p, person: t.person, color: p ? party(p).color : undefined };
  });
}

/** Number of governments led by each party on a date, largest first. */
export function tally(date = TODAY): { party: string; n: number }[] {
  const m = new Map<string, number>();
  for (const c of controlOn(date)) if (c.party) m.set(c.party, (m.get(c.party) ?? 0) + 1);
  return [...m].map(([p, n]) => ({ party: p, n })).sort((a, b) => b.n - a.n || party(a.party).name.localeCompare(party(b.party).name));
}

const NONE = '#d9ceb4';
const round = (d: string) => {
  let last = '';
  return d.replace(/([ML])?(-?[\d.]+)[ ,](-?[\d.]+)/g, (_, c = 'L', x, y) => {
    const p = `${Math.round(+x / 3)} ${Math.round(+y / 3)}`;
    if (c !== 'M' && p === last) return '';
    last = p;
    return `${c}${p}`;
  }).replace(/M[^MZ]*?Z/g, (r) => ((r.match(/L/g)?.length ?? 0) < 2 ? '' : r));
};
/** A small stand-alone picture of the map on a date, for use where the full atlas would be too heavy. */
export function thumbnail(date: string): string {
  const who = new Map(controlOn(date).map((c) => [c.unit, c]));
  const paths = [...outlines(date)].map(([id, s]) => {
    const c = who.get(id);
    return `<path d="${round(s.d)}" fill="${c?.rule ? 'url(#h)' : c?.color ?? NONE}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 333 380" width="500" height="570"><defs><pattern id="h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#cfc7b5"/><rect width="3" height="6" fill="#8d8a86"/></pattern></defs><g stroke="#0e1230" stroke-width=".8" stroke-linejoin="round">${paths}</g></svg>`;
}
export const who = (c: Control) => (c.person ? person(c.person).name : undefined);
