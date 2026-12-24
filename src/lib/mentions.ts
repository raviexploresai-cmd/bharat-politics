import { getCollection } from 'astro:content';
import { registry, type Link } from './links';

const COLS = ['history', 'elections', 'policies', 'movements', 'constitution', 'parliament', 'cases', 'centre-state', 'contemporary', 'ideologies', 'documents'] as const;
type Field = 'people' | 'parties' | 'units';
let cache: Promise<Map<string, Link[]>> | undefined;

/** Articles whose front matter names a person, party or state. */
export async function mentions(field: Field, id: string): Promise<Link[]> {
  cache ??= (async () => {
    const m = new Map<string, Link[]>();
    const reg = await registry();
    for (const c of COLS)
      for (const e of await getCollection(c as 'history')) {
        const l = reg.get(`${c}/${e.id}`);
        if (!l) continue;
        for (const f of ['people', 'parties', 'units'] as Field[])
          for (const x of e.data[f]) m.set(`${f}/${x}`, [...(m.get(`${f}/${x}`) ?? []), l]);
      }
    return m;
  })();
  return (await cache).get(`${field}/${id}`) ?? [];
}
