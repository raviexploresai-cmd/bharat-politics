import { getCollection, type CollectionKey } from 'astro:content';
import { people, parties, units } from './data';

export interface Link { id: string; href: string; title: string; kind: string; summary?: string }
const PATHS: [CollectionKey, string, string][] = [
  ['history', '/history/', 'History'], ['constitution', '/constitution/', 'Constitution'], ['parliament', '/parliament/', 'Parliament'], ['cases', '/judiciary/cases/', 'Judgment'], ['policies', '/policies/', 'Policy'],
  ['movements', '/movements/', 'Movement'], ['ideologies', '/ideologies/', 'Ideology'], ['centre-state', '/centre-state/', 'Centre–State'], ['contemporary', '/contemporary/', 'Contemporary'], ['elections', '/elections/general/', 'General election'], ['documents', '/archive/documents/', 'Document'],
];
/** Pages that are not collection entries but can be named in "related" lists and events. */
const PAGES: [string, string, string, string, string][] = [
  ['centre-state/presidents-rule', '/centre-state/presidents-rule/', 'President’s Rule', 'Register', 'Every spell of central rule since 1951, with dates, length and the reason recorded for it.'],
  ['constitution/amendments', '/constitution/amendments/', 'Constitutional amendments', 'Register', 'Every amendment to the Constitution since 1951, what it changed and why.'],
  ['constitution/election-commission', '/constitution/election-commission/', 'Election Commission of India', 'Constitution', 'The body that runs national and state elections, and everyone who has headed it.'],
  ['parliament/officers', '/parliament/officers/', 'Speakers, ministers and leaders of the opposition', 'Register', 'Who held the main offices of Parliament and government, and when.'],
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
      for (const e of await getCollection(c as 'history')) m.set(`${c}/${e.id}`, { id: `${c}/${e.id}`, href: `${path}${e.id}/`, title: e.data.title, kind, summary: e.data.summary });
    for (const [id, href, title, kind, summary] of PAGES) m.set(id, { id, href, title, kind, summary });
    return m;
  })();
  return cache;
}

export async function resolve(ids: string[]): Promise<Link[]> {
  const m = await registry();
  return ids.map((i) => m.get(i)).filter((x): x is Link => !!x);
}
