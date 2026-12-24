import json from '@/data/sources.json';

export interface Source {
  id: string; kind: string; title: string; author?: string; publisher?: string; date?: string; url?: string; accessed?: string; note?: string; checked?: boolean;
}
const S = new Map((json as Source[]).map((s) => [s.id, s]));
export const sources = json as Source[];

export function source(id: string): Source {
  const s = S.get(id);
  if (!s) throw new Error(`Citation of an unknown source: "${id}". Add it to data/curated/sources.tsv, or run scripts/pipeline/build_sources.py for w: ids.`);
  return s;
}

export const KIND: Record<string, string> = {
  constitution: 'Constitution and Acts', law: 'Constitution and Acts', court: 'Court judgment', parliament: 'Parliamentary record', eci: 'Election Commission of India', official: 'Government publication', archive: 'Archive', data: 'Dataset',
  book: 'Book', paper: 'Academic paper', news: 'News report', encyclopedia: 'Encyclopaedia',
};
