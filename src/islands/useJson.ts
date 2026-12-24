import { useEffect, useState } from 'react';

const cache = new Map<string, Promise<unknown>>();

/** Fetch a static JSON file once per page view. */
export function loadJson<T>(url: string): Promise<T> {
  let p = cache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${r.status} for ${url}`);
      return r.json();
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p as Promise<T>;
}

export function useJson<T>(url: string | null): { data?: T; error?: string } {
  const [s, set] = useState<{ url?: string; data?: T; error?: string }>({});
  useEffect(() => {
    if (!url) return;
    let live = true;
    loadJson<T>(url).then(
      (data) => live && set({ url, data }),
      () => live && set({ url, error: 'This table could not be loaded. Check your connection and try again.' }),
    );
    return () => {
      live = false;
    };
  }, [url]);
  return s.url === url ? s : {};
}

export type PartyMap = Record<string, [abbr: string, name: string, color: string, hasPage?: 1]>;
export const useParties = () => useJson<PartyMap>('/data/parties.json').data;
const IN = new Intl.NumberFormat('en-IN');
export const fmt = (n?: number | null) => (n == null ? '–' : IN.format(n));
export const pc = (n?: number | null, d = 1) => (n == null ? '–' : `${n.toFixed(d)}%`);
