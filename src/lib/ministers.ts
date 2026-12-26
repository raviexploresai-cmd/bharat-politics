/** Who headed the major Union ministries: data/curated/ministries.tsv and the lists made by build_ministers.py. */
import json from '@/data/ministers.json';
import { terms, party, person, TODAY, type Term } from './data';
import { days } from './format';

export interface Ministry { id: string; name: string; post: string; group: string; note: string; cites: string[]; /** [first day, title]: what the post was called. */ names: [string, string][] }
export type Rank = 'cabinet' | 'independent' | 'state' | 'below-cabinet' | 'state-then-cabinet';
export interface Head { ministry: string; person: string; start: string; end?: string; party?: string; /** Which half of a divided ministry. */ part?: string; rank: Rank; cites?: string[] }

export const ministries = json.ministries as unknown as Ministry[];
export const heads = json.terms as unknown as Head[];
export const groups = [...new Set(ministries.map((m) => m.group))];
const M = new Map(ministries.map((m) => [m.id, m]));
export const ministry = (id: string) => { const m = M.get(id); if (!m) throw new Error(`Unknown ministry "${id}"`); return m; };
export const headsOf = (id: string) => heads.filter((h) => h.ministry === id);
export const headNow = (id: string) => headsOf(id).find((h) => !h.end);
const byPerson = Map.groupBy(heads, (h) => h.person);
export const ministriesOf = (id: string): Head[] => [...(byPerson.get(id) ?? [])].sort((a, b) => a.start.localeCompare(b.start) || a.ministry.localeCompare(b.ministry));
export const ministryUrl = (id: string) => `/parliament/ministers/${id}/`;
/** "Ministers of Railways" */
export const plural = (m: Ministry) => m.post.replace(/^Minister /, 'Ministers ');

const pms = terms('prime-minister');
/** The Prime Ministers of the time, in order, each named once. */
export const pmsDuring = (h: { start: string; end?: string }): Term[] => pms.filter((p) => p.start < (h.end ?? '9999') && (p.end ?? '9999') > h.start).filter((p, i, a) => a.findIndex((x) => x.person === p.person) === i);
const wasPm = (h: Head) => pms.some((p) => p.person === h.person && p.start <= h.start && (p.end ?? '9999') > h.start);
export const RANK: Record<Rank, string> = { cabinet: '', independent: 'Minister of State, independent charge', state: 'Minister of State', 'below-cabinet': 'Minister outside the cabinet', 'state-then-cabinet': 'Minister of State for part of the time' };
export const rankOf = (h: Head) => (wasPm(h) ? 'Prime Minister' : RANK[h.rank]);
export const headDays = (h: { start: string; end?: string }) => days(h.start, h.end ?? TODAY);
export const headColor = (h: { party?: string }) => (h.party ? party(h.party).color : '#7b7a86');
export const surname = (id: string) => { const w = person(id).name.replace(/ \(.*\)$/, '').split(' '); return w[w.length - 1]; };

/** The four great offices, kept with the terms of office, in the shape used here. */
export const GREAT: [id: string, name: string][] = [['prime-minister', 'Prime Minister'], ['home', 'Home'], ['finance', 'Finance'], ['defence', 'Defence'], ['external-affairs', 'External affairs']];
export const greatHeads = (o: string): Head[] => terms(o).map((t) => ({ ministry: o, person: t.person, start: t.start, end: t.end, party: t.party?.[0], rank: 'cabinet' as Rank }));
