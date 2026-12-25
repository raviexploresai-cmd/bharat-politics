import type { APIRoute } from 'astro';
import fs from 'node:fs';
import { current, electionsIn, unit } from '@/lib/data';
import { aeKey, aeLabel } from '@/lib/ae';
import { seatsOf, seatUnits, spanOf } from '@/lib/seats';

/** Names of Lok Sabha seats since 1951, and of Assembly seats at each state's latest election, for the search box. */
export const GET: APIRoute = () => {
  const ls = seatUnits.map((u) => [u, unit(u).name, seatsOf(u).map((s) => [s.name, spanOf(s), ...(s.was.length ? [s.was.join('; ')] : [])])]);
  const ae = current.flatMap((u) => {
    const a = electionsIn(u.id).findLast((x) => fs.existsSync(`public/data/ae/${u.id}-${aeKey(x)}.json`));
    if (!a) return [];
    const f = JSON.parse(fs.readFileSync(`public/data/ae/${u.id}-${aeKey(a)}.json`, 'utf8')) as { acs?: { n: number; name: string }[] };
    return f.acs?.length ? [[u.id, u.name, aeKey(a), aeLabel(a), f.acs.map((s) => [s.n, s.name.replace(/\s*\((SC|ST)\)\s*$/i, '')])]] : [];
  });
  return new Response(JSON.stringify({ ls, ae }), { headers: { 'Content-Type': 'application/json' } });
};
