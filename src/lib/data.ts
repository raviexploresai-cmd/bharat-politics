/** Typed access to the JSON records in src/data. Everything here runs at build time only. */
import unitsJson from '@/data/units.json';
import partiesJson from '@/data/parties.json';
import peopleJson from '@/data/people.json';
import tenuresJson from '@/data/tenures.json';
import prJson from '@/data/presidents-rule.json';
import imagesJson from '@/data/images.json';
import generalJson from '@/data/elections/general.json';
import assemblyJson from '@/data/elections/assembly.json';
import meta from '@/data/meta.json';

export const TODAY = meta.dataTo;
export const VERIFIED = meta.verified;

export interface Unit {
  id: string; name: string; native?: string; lang?: string; kind: 'state' | 'ut' | 'former'; code: string; region: string; capital: string; formed: string; formedNote: string;
  ls?: number; rs?: number; assembly?: number; council?: number; districts?: number; area?: number; pop?: number; languages?: string; highCourt?: string; from: string[]; into?: string[]; ended?: string; alias: string[]; cites: string[];
}
/** `gone`: the party no longer exists, but no source used here says when it ended. `note` and `cites`: a short sourced text for parties without a written profile. */
export interface Party { id: string; abbr: string; name: string; color: string; founded?: string; ended?: string; gone?: boolean; note?: string; cites?: string[]; family?: string; auto?: boolean }
export interface Person { id: string; name: string; born?: string; birthPlace?: string; died?: string; deathPlace?: string; edu?: string; awards?: string; desc?: string; article?: string; rev?: number; asof?: string; partyText?: string[]; img?: string; note?: string;
  /** One line on why a person without a tabulated office is here. */ known?: string }
export interface Term {
  office: string; unit?: string; person: string; title?: string; start: string; end?: string; party?: string[]; asm?: number[]; con?: string[]; home?: string; by?: string; acting?: boolean; exit?: string; note?: string;
  /** Sources of `exit` and `note`. */ cites?: string[];
  /** Changes of party during the term: [date, party]. */ shift?: [string, string][];
}
export interface Rule { id: string; unit: string; start: string; end: string; days: number; kind: string; reason: string }
export type PartyRow = [id: string, contested: number, won: number, votes: number, share: number];
export interface GE { year: number; ls: number; seats: number; constituencies: number; candidates: number; electors: number; valid: number; turnout: number | null; parties: PartyRow[]; others?: any; source: string }
export interface AE { u: string; name: string; year: number; key?: string; seats: number; wiki?: string; extra?: 1; note?: string; candidates?: number; electors?: number; valid?: number; turnout?: number | null; parties: PartyRow[]; source?: string; notes?: string[] | string; label?: string }

export const units = unitsJson as unknown as Unit[];
export const parties = (Array.isArray(partiesJson) ? partiesJson : Object.values(partiesJson as any)) as Party[];
export const people = peopleJson as unknown as Person[];
export const tenures = tenuresJson as unknown as Term[];
export const rules = prJson as unknown as Rule[];
export const images = imagesJson as unknown as any[];
export const general = generalJson as unknown as GE[];
export const assembly = assemblyJson as unknown as AE[];

const index = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
const U = index(units), P = index(parties), H = index(people), I = index(images as { id: string }[]);

function need<T>(m: Map<string, T>, id: string, what: string): T {
  const v = m.get(id);
  if (!v) throw new Error(`Unknown ${what} "${id}"`);
  return v;
}
export const unit = (id: string) => need(U, id, 'state or territory');
export const party = (id: string) => need(P, id, 'party');
export const person = (id: string) => need(H, id, 'person');
export const image = (id: string) => need(I, id, 'image') as any;
export const hasPerson = (id: string) => H.has(id);
export const hasParty = (id: string) => P.has(id);
export const hasImage = (id: string) => I.has(id);

export const states = units.filter((u) => u.kind === 'state');
export const uts = units.filter((u) => u.kind === 'ut');
export const former = units.filter((u) => u.kind === 'former');
export const current = [...states, ...uts];

export const terms = (office: string, u?: string) => tenures.filter((t) => t.office === office && (!u || t.unit === u));
export const holder = (office: string, u?: string) => terms(office, u).find((t) => !t.end);
export const termsOf = (id: string) => tenures.filter((t) => t.person === id);
export const rulesIn = (u: string) => rules.filter((r) => r.unit === u);
export const electionsIn = (u: string) => assembly.filter((a) => a.u === u).sort((a, b) => a.year - b.year || (a.key ?? '~').localeCompare(b.key ?? '~'));
export const ge = (y: number) => general.find((g) => g.year === y)!;

export const OFFICE: Record<string, string> = {
  'prime-minister': 'Prime Minister', president: 'President', 'vice-president': 'Vice-President', 'deputy-prime-minister': 'Deputy Prime Minister', home: 'Union Home Minister', finance: 'Union Finance Minister', 'external-affairs': 'Union External Affairs Minister',
  defence: 'Union Defence Minister', speaker: 'Speaker of the Lok Sabha', 'deputy-speaker': 'Deputy Speaker of the Lok Sabha', 'lop-lok-sabha': 'Leader of the Opposition, Lok Sabha', 'lop-rajya-sabha': 'Leader of the Opposition, Rajya Sabha',
  'deputy-chairman-rajya-sabha': 'Deputy Chairman of the Rajya Sabha', cec: 'Chief Election Commissioner', 'chief-justice': 'Chief Justice of India', 'attorney-general': 'Attorney General for India', 'governor-general': 'Governor-General', 'chief-minister': 'Chief Minister', governor: 'Governor',
};

/** The name a unit carried on a date (Orissa, Madras State, Mysore, Pondicherry, Kerala ...). */
export const OLD_NAMES: Record<string, [until: string, name: string][]> = {
    odisha: [['2011-11-04', 'Orissa']], 'tamil-nadu': [['1969-01-14', 'Madras State']], karnataka: [['1973-11-01', 'Mysore State']], uttarakhand: [['2007-01-01', 'Uttaranchal']], puducherry: [['2006-10-01', 'Pondicherry']],
    'arunachal-pradesh': [['1954-01-26', 'North-East Frontier Tracts'], ['1972-01-20', 'North-East Frontier Agency']], kerala: [['2026-08-25', 'Kerala']], lakshadweep: [['1973-11-01', 'Laccadive, Minicoy and Amindivi Islands']], punjab: [['1950-01-26', 'East Punjab']], 'uttar-pradesh': [['1950-01-24', 'United Provinces']], 'madhya-pradesh': [['1950-01-26', 'Central Provinces and Berar']], 'bombay-state': [['1950-01-26', 'Bombay Province']], 'madras-state': [['1950-01-26', 'Madras Province']], ajmer: [['1950-01-26', 'Ajmer-Merwara']],
};
export function nameOn(id: string, date: string): string {
  for (const [until, nm] of OLD_NAMES[id] ?? []) if (date < until) return nm;
  return unit(id).name;
}

export function officeName(t: Term): string {
  if (t.title) return t.title;
  if (t.office === 'chief-minister') {
    if (t.unit === 'jammu-and-kashmir' && t.start < '1965-03-30') return 'Prime Minister';
    if (t.start < '1950-01-26' && t.end && t.end <= '1950-01-26') return 'Premier';
  }
  return OFFICE[t.office] ?? t.office;
}

export const personUrl = (id: string) => `/people/${id}/`;
export const partyUrl = (id: string) => `/parties/${id}/`;
export const unitUrl = (id: string) => `/states/${id}/`;
export const geUrl = (y: number) => `/elections/general/${y}/`;
export const aeUrl = (u: string, y: number) => `/elections/states/${u}/${y}/`;
export const label = (p: Party) => p.abbr || p.name;

/** What central rule was called: J&K had its own Governor's Rule until 2019, and Article 356 does not cover Union Territories. */
export function ruleName(r: Rule): string {
  if (r.unit === 'jammu-and-kashmir' && r.start < '2019-10-31') return /then President|followed by President|and President/.test(r.reason) ? 'Governor’s Rule, then President’s Rule' : 'Governor’s Rule';
  return /Union Territor/.test(r.reason) && r.start !== '1969-10-16' ? 'Central rule' : 'President’s Rule';
}
export const RULE_KIND: Record<string, string> = {
  majority: 'Majority lost or none found', 'centre-change': 'After a change of government at the Centre', 'law-order': 'Law and order', defections: 'Defections', instability: 'Party factions', reorganisation: 'Reorganisation of the state', ayodhya: 'After the Babri Masjid demolition', administrative: 'Administrative', 'new-state': 'New state or territory', dismissal: 'Ministry dismissed on the Governor’s report', vacancy: 'No Chief Minister in office',
};
/** The assembly election that produced a house, given the year printed in a list of ministries. */
export const electionFor = (u: string, y: number): AE | undefined => {
  const line = [u, ...unit(u).from];
  for (const x of line) {
    const held = assembly.filter((e) => e.u === x && (e.year === y || (y === 1952 && e.year === 1951)));
    // Bihar voted twice in 2005; the house of February never met, so a ministry of that year belongs to the second election
    if (held.length) return held.find((e) => !e.key) ?? held[0];
  }
  return undefined;
};
