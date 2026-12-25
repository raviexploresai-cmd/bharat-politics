/** Lok Sabha seats by name, across all general elections. Boundaries changed four times, so a shared name is not a shared area. */
import fs from 'node:fs';
import { general, unit, units } from './data';
import { seatKey } from './seat-key';

type W = [name: string, party: string, votes: number, share: number];
interface Raw { n: number; name: string; res: string; k: number; w: W[]; r?: W; m?: number; valid: number; unc?: 1 }
export interface Win { year: number; as?: string; res: string; w: W[]; m?: number; valid: number; unc?: 1 }
export interface Seat { slug: string; name: string; was: string[]; wins: Win[] }

const tidy = (s: string) => s.replace(/\((SC|ST|GEN|BL)\)/gi, '').replace(/\s*-\s*/g, '-').replace(/\bAnd\b/g, 'and').replace(/\bCum\b/g, 'cum').replace(/\bDis(tt|ctict|trict)\b/g, 'District').trim();

const canon = new Map<string, string>();
for (const line of fs.readFileSync('data/curated/seat-spellings.tsv', 'utf8').split('\n').slice(1)) {
  const [u, name, variants] = line.split('\t');
  if (variants) for (const v of variants.split(';')) canon.set(`${u}/${seatKey(v)}`, name);
}

const all = new Map<string, Map<string, Seat>>();
export const seatYears = general.map((g) => g.year);
for (const year of seatYears) {
  const file = JSON.parse(fs.readFileSync(`public/data/ge/${year}.json`, 'utf8')) as { pcs: [string, Raw][] };
  for (const [u, s] of file.pcs) {
    const name = canon.get(`${u}/${seatKey(s.name)}`) ?? tidy(s.name), key = seatKey(name);
    const m = all.get(u) ?? new Map<string, Seat>();
    all.set(u, m);
    const seat = m.get(key) ?? { slug: key.replaceAll(' ', '-'), name, was: [], wins: [] };
    m.set(key, seat);
    const as = tidy(s.name);
    if (seatKey(as) !== key && !seat.was.includes(as)) seat.was.push(as);
    seat.wins.push({ year, res: s.res, w: s.w, m: s.m, valid: s.valid, ...(seatKey(as) !== key && { as }), ...(s.unc && { unc: 1 as const }) });
  }
}

export const seatUnits = units.filter((u) => all.has(u.id)).map((u) => u.id);
export const seatsOf = (u: string): Seat[] => [...(all.get(unit(u).id)?.values() ?? [])].sort((a, b) => a.name.localeCompare(b.name));
export const seatsUrl = (u: string) => `/elections/constituencies/${u}/`;
/** Seats filled from one unit at one election; a seat with two or three members counts that many times. */
export const membersIn = (u: string, year: number) => seatsOf(u).reduce((n, s) => n + (s.wins.find((w) => w.year === year)?.w.length ?? 0), 0);
export const spanOf = (s: Seat) => { const a = s.wins[0].year, b = s.wins.at(-1)!.year; return a === b ? String(a) : `${a}–${b}`; };
