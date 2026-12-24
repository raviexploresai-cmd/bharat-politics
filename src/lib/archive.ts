import { images } from './data';
import { registry, type Link } from './links';
import { maker } from './credit';

export interface Photo {
  id: string; src: string; small: string; kind: 'archive'; subject: string; alt: string; caption: string; context: string; note?: string; date: string; place?: string; theme: string; related?: string;
  w: number; h: number; file: string; page: string; licence: string; licenceUrl?: string; artist?: string; credit?: string; original: { w: number; h: number; date?: string; desc?: string }; status: string;
}
export const photos = (images.filter((i) => i.kind === 'archive') as Photo[]).sort((a, b) => a.date.localeCompare(b.date));

/** First sentence of a caption. A full stop after an initial does not end a sentence. */
export const firstLine = (s: string) => `${s.split(/(?<=[\p{Ll}\d)’”])\. /u)[0].replace(/\.$/, '')}.`;

export const creditLine = (p: Photo) => `${maker(p.artist) || 'Photographer not recorded'}, ${/^public domain$/i.test(p.licence) ? 'public domain' : p.licence}, via Wikimedia Commons`;

let byPage: Promise<Map<string, Photo[]>> | undefined;
/** Archive pictures that belong with a page, keyed by its address. */
export function photosFor(path: string): Promise<Photo[]> {
  byPage ??= registry().then((reg) => {
    const m = new Map<string, Photo[]>();
    for (const p of photos) {
      const l: Link | undefined = p.related ? reg.get(p.related) : undefined;
      if (p.related && !l) throw new Error(`Archive picture ${p.id}: unknown related page "${p.related}"`);
      if (l) m.set(l.href, [...(m.get(l.href) ?? []), p]);
    }
    return m;
  });
  return byPage.then((m) => m.get(path) ?? []);
}
