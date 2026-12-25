import { OFFICE, officeName, nameOn, party, person, terms, termsOf, unit, current, former, TODAY, type Term } from './data';
import { fmtDate, duration, yearOf, days } from './format';

const RANK = ['prime-minister', 'president', 'vice-president', 'governor-general', 'deputy-prime-minister', 'chief-minister', 'speaker', 'chief-justice', 'home', 'finance', 'defence', 'external-affairs', 'cec', 'lop-lok-sabha', 'lop-rajya-sabha', 'attorney-general', 'deputy-chairman-rajya-sabha', 'deputy-speaker', 'governor'];
export const rank = (t: Term) => RANK.indexOf(t.office);

/** "Chief Minister of Bihar", "Governor of Madras State", "Union Home Minister". */
export function officeOf(t: Term): string {
  const n = officeName(t);
  return t.unit ? `${n} of ${nameOn(t.unit, t.start)}` : n;
}
export const officeUrl = (t: Term) =>
  t.unit ? `/states/${t.unit}/` : ({ 'prime-minister': '/prime-ministers/', president: '/presidents/', 'vice-president': '/parliament/officers/', speaker: '/parliament/officers/', 'chief-justice': '/judiciary/', cec: '/constitution/election-commission/' } as Record<string, string>)[t.office];

export const span = (t: Term) => duration(t.start, t.end ?? TODAY);
export const range = (t: Term) => `${fmtDate(t.start)} – ${t.end ? fmtDate(t.end) : 'present'}`;

/** Terms in time order, with back-to-back spells of one office under one party kept apart. */
export const career = (id: string) => [...termsOf(id)].sort((a, b) => a.start.localeCompare(b.start) || rank(a) - rank(b));

/** The offices that define a person, most senior first, e.g. "Prime Minister (1996, 1998–2004)". */
export function headline(id: string, max = 3): string {
  if (!termsOf(id).length) return person(id).known ?? person(id).desc ?? '';
  const by = new Map<string, Term[]>();
  for (const t of [...termsOf(id)].sort((a, b) => rank(a) - rank(b) || a.start.localeCompare(b.start))) {
    const k = t.office + (t.unit ?? '');
    by.set(k, [...(by.get(k) ?? []), t]);
  }
  // A state is given the name it had when the last of the terms ended: Madras State for Kamaraj, Kerala for Namboodiripad.
  return [...by.values()].slice(0, max).map((ts) => { const t = ts.at(-1)!; return `${ts.every((x) => x.acting) && t.office !== 'governor' ? 'Acting ' : ''}${OFFICE[t.office]}${t.unit ? ` of ${nameOn(t.unit, t.end ? dayBefore(t.end) : TODAY)}` : ''} (${years(ts)})`; }).join('; ');
}
const dayBefore = (d: string) => { const x = new Date(`${d.padEnd(10, '-01')}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
function years(ts: Term[]): string {
  const out: [number, number | null][] = [];
  for (const t of ts) {
    const a = yearOf(t.start), b = t.end ? yearOf(t.end) : null;
    const last = out[out.length - 1];
    if (last && last[1] != null && a <= last[1]) last[1] = b == null ? null : Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out.map(([a, b]) => (b == null ? `since ${a}` : a === b ? String(a) : `${a}–${String(b).slice(0, 2) === String(a).slice(0, 2) ? String(b).slice(2) : b}`)).join(', ');
}

export function lifespan(id: string): string {
  const p = person(id);
  if (p.born && p.died) return `${fmtDate(p.born)} – ${fmtDate(p.died)}`;
  if (p.born) return `born ${fmtDate(p.born)}`;
  if (p.died) return `died ${fmtDate(p.died)}`;
  return '';
}

/** A short factual account made only from the records, for people without a written article. */
export function record(id: string): string[] {
  const p = person(id), ts = career(id);
  const out: string[] = [];
  const past = !ts.some((t) => !t.end);
  const by = new Map<string, Term[]>();
  for (const t of ts) { const k = officeOf(t); by.set(k, [...(by.get(k) ?? []), t]); }
  const parts = [...by].map(([k, v]) => {
    const total = v.reduce((a, t) => a + days(t.start.padEnd(10, '-01'), (t.end ?? TODAY).padEnd(10, '-01')), 0);
    if (v.length === 1) return v[0].end ? `${v[0].acting ? 'acting ' : ''}${k} from ${fmtDate(v[0].start)} to ${fmtDate(v[0].end)}` : `${k} since ${fmtDate(v[0].start)}`;
    return `${k} ${v.length === 2 ? 'twice' : `${['', '', '', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][v.length] ?? v.length} times`} between ${fmtDate(v[0].start)} and ${v[v.length - 1].end ? fmtDate(v[v.length - 1].end) : 'the present'}, for about ${Math.max(1, Math.round(total / 30.4)) >= 24 ? `${(total / 365.25).toFixed(1)} years` : `${Math.max(1, Math.round(total / 30.4))} months`} in all`;
  });
  if (parts.length) out.push(`${p.name} ${past ? 'was' : 'has been'} ${parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join('; ')}; and ${parts[parts.length - 1]}`}.`);
  else if (p.known) out.push(`${p.known}.`.replace('..', '.'));
  const born = p.born || p.birthPlace;
  if (born) out.push(`Born ${p.born ? (p.born.length > 4 ? `on ${fmtDate(p.born)}`.replace('on ' + p.born.slice(0, 4), 'in ' + p.born.slice(0, 4)) : `in ${p.born}`) : ''}${p.birthPlace ? ` ${p.born ? 'in' : 'in'} ${p.birthPlace}` : ''}.${p.died ? ` Died ${p.died.length > 7 ? 'on' : 'in'} ${fmtDate(p.died)}${p.deathPlace ? ` in ${p.deathPlace}` : ''}.` : ''}`.replace(/\s+/g, ' '));
  return out;
}

/** Who came before and after in the same office and place. */
export function neighbours(t: Term) {
  const line = terms(t.office, t.unit).filter((x) => x.unit === t.unit).sort((a, b) => a.start.localeCompare(b.start));
  const i = line.indexOf(t);
  return { prev: line[i - 1], next: line[i + 1] };
}

/** The party to show for a term: the present one while it lasts, otherwise the one it began under. */
export const partyOf = (t: Term) => (t.party?.length ? t.party[t.end ? 0 : t.party.length - 1] : undefined);
export const partyColor = (t: Term) => (partyOf(t) ? party(partyOf(t)!).color : '#7b7a86');
export interface Segment { start: string; end?: string; party?: string }
/** A term cut where the holder changed party, so that a bar never shows one party for a time spent in another. */
export function segments(t: Term): Segment[] {
  const s = t.start < '1947-08-15' ? '1947-08-15' : t.start;
  if (!t.shift?.length) return [{ start: s, end: t.end, party: t.party?.[0] }];
  const out: Segment[] = [{ start: s, end: t.shift[0][0], party: t.party![0] }];
  t.shift.forEach(([d, p], i) => out.push({ start: d, end: t.shift![i + 1]?.[0] ?? t.end, party: p }));
  return out;
}
export const segColor = (s: Segment) => (s.party ? party(s.party).color : '#7b7a86');
export const allUnits = [...current, ...former];
