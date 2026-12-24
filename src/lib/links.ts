import { getCollection, type CollectionKey } from 'astro:content';
import { people, parties, units } from './data';

export interface Link { id: string; href: string; title: string; kind: string; summary?: string }
const PATHS: [CollectionKey, string, string][] = [
  ['history', '/history/', 'History'], ['constitution', '/constitution/', 'Constitution'], ['parliament', '/parliament/', 'Parliament'], ['cases', '/judiciary/cases/', 'Judgment'], ['policies', '/policies/', 'Policy'],
  ['movements', '/movements/', 'Movement'], ['ideologies', '/ideologies/', 'Ideology'], ['centre-state', '/centre-state/', 'Centre–State'], ['contemporary', '/contemporary/', 'Contemporary'], ['elections', '/elections/general/', 'General election'], ['documents', '/archive/documents/', 'Document'],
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
    return m;
  })();
  return cache;
}

export async function resolve(ids: string[]): Promise<Link[]> {
  const m = await registry();
  return ids.map((i) => m.get(i)).filter((x): x is Link => !!x);
}
