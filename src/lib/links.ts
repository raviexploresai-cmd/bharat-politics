import { getCollection, type CollectionKey } from 'astro:content';
import { people, parties, units } from './data';
import { ministries, ministryUrl, plural } from './ministers';

export interface Link { id: string; href: string; title: string; kind: string; summary?: string }
const PATHS: [CollectionKey, string, string][] = [
  ['history', '/history/', 'History'], ['constitution', '/constitution/', 'Constitution'], ['parliament', '/parliament/', 'Parliament'], ['cases', '/judiciary/cases/', 'Judgment'], ['policies', '/policies/', 'Policy'],
  ['movements', '/movements/', 'Movement'], ['ideologies', '/ideologies/', 'Ideology'], ['centre-state', '/centre-state/', 'Centre–State'], ['contemporary', '/contemporary/', 'Contemporary'], ['elections', '/elections/general/', 'General election'], ['documents', '/archive/documents/', 'Document'],
];
/** Pages that are not collection entries but can be named in "related" lists and events. */
const PAGES: [string, string, string, string, string][] = [
  ['timeline', '/timeline/', 'India’s political timeline', 'Timeline', 'Hundreds of dated events from 1947 to today, year by year.'],
  ['elections/general', '/elections/general/', 'General elections', 'Elections', 'Every Lok Sabha election since 1951, with results by party and by seat.'],
  ['elections/states', '/elections/states/', 'State elections', 'Elections', 'Assembly elections in every state and Union Territory with a legislature.'],
  ['prime-ministers', '/prime-ministers/', 'Prime Ministers', 'People', 'Everyone who has led the Union government, with dates and biographies.'],
  ['presidents', '/presidents/', 'Presidents and Vice-Presidents', 'People', 'The heads of state since 1950 and the elections that chose them.'],
  ['chief-ministers', '/chief-ministers/', 'Chief Ministers', 'People', 'Every Chief Minister of every state, with terms and parties.'],
  ['judiciary', '/judiciary/', 'Judiciary', 'Constitution', 'The courts, the Chief Justices and the judgments that shaped politics.'],
  ['atlas', '/atlas/', 'Political atlas', 'Atlas', 'Who governed where, and which party won which seat, on maps for any date since 1947.'],
  ['centre-state/presidents-rule', '/centre-state/presidents-rule/', 'President’s Rule', 'Register', 'Every spell of central rule since 1951, with dates, length and the reason recorded for it.'],
  ['constitution/amendments', '/constitution/amendments/', 'Constitutional amendments', 'Register', 'Every amendment to the Constitution since 1951, what it changed and why.'],
  ['constitution/election-commission', '/constitution/election-commission/', 'Election Commission of India', 'Constitution', 'The body that runs national and state elections, and everyone who has headed it.'],
  ['parliament/officers', '/parliament/officers/', 'Speakers, ministers and leaders of the opposition', 'Register', 'Who held the main offices of Parliament and government, and when.'],
  ['parliament/ministers', '/parliament/ministers/', 'Union ministers since 1947', 'Register', 'Who headed each major ministry on any day since independence.'],
  ['data', '/data/', 'National dashboard', 'Data', 'Charts of elections, governments, votes, seats, states and constitutional change since 1947.'],
  ['data/compare', '/data/compare/', 'Compare', 'Data', 'Two elections, states, parties, leaders, governments, policies or periods, side by side.'],
  ['data/governments', '/data/governments/', 'Union governments compared', 'Data', 'Eighteen Union governments since 1947: priorities, laws, economy, society and how each one ended.'],
  ['data/parties', '/data/parties/', 'Party performance', 'Data', 'Seats and votes of any party in national and state elections since 1951.'],
  ['data/tenures', '/data/tenures/', 'Who governed when', 'Data', 'Every Prime Minister and Chief Minister on one time chart, with central rule marked.'],
  ['elections/compare', '/elections/compare/', 'Compare two general elections', 'Elections', 'Any two Lok Sabha elections side by side: seats, votes, turnout and maps.'],
];
let cache: Promise<Map<string, Link>> | undefined;

/** Every linkable record, keyed "collection/id". */
export function registry() {
  cache ??= (async () => {
    const m = new Map<string, Link>();
    for (const u of units) m.set(`states/${u.id}`, { id: `states/${u.id}`, href: `/states/${u.id}/`, title: u.name, kind: 'State' });
    for (const p of people) m.set(`people/${p.id}`, { id: `people/${p.id}`, href: `/people/${p.id}/`, title: p.name, kind: 'Person' });
    for (const p of parties) if (!p.auto) m.set(`parties/${p.id}`, { id: `parties/${p.id}`, href: `/parties/${p.id}/`, title: p.name, kind: 'Party' });
    for (const [c, path, kind] of PATHS)
      for (const e of await getCollection(c as 'history')) m.set(`${c}/${e.id}`, { id: `${c}/${e.id}`, href: `${path}${e.id === 'election-commission-of-india' ? 'election-commission' : e.id}/`, title: e.data.title, kind, summary: e.data.summary });
    for (const x of ministries) m.set(`parliament/ministers/${x.id}`, { id: `parliament/ministers/${x.id}`, href: ministryUrl(x.id), title: plural(x), kind: 'Register', summary: x.note });
    for (const [id, href, title, kind, summary] of PAGES) m.set(id, { id, href, title, kind, summary });
    return m;
  })();
  return cache;
}

export async function resolve(ids: string[]): Promise<Link[]> {
  const m = await registry();
  return ids.map((i) => m.get(i)).filter((x): x is Link => !!x);
}
