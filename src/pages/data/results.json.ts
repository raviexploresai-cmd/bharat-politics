import type { APIRoute } from 'astro';
import fs from 'node:fs';
import { general, assembly, type PartyRow } from '@/lib/data';
import { aeKey, aeLabel } from '@/lib/ae';
import { geLabel } from '@/lib/format';

/** Party totals of every election: contested, won and share of valid votes. Seat-by-seat files are separate. */
const r2 = (n: number) => Math.round(n * 100) / 100;
const rows = (ps: PartyRow[], min: number) => ps.filter((p) => p[2] > 0 || p[4] >= min).sort((a, b) => b[2] - a[2] || b[4] - a[4]).map((p) => [p[0], p[1], p[2], r2(p[4])]);
export const GET: APIRoute = () => {
  const ge = general.map((g) => [g.year, geLabel(g.year), g.seats, g.electors, g.turnout, g.candidates, rows(g.parties, 0.4)]);
  const gs = Object.fromEntries(general.map((g) => {
    const f = JSON.parse(fs.readFileSync(`public/data/ge/${g.year}.json`, 'utf8'));
    return [g.year, Object.fromEntries(f.states.map((s: any) => [s.s, [s.seats, s.to ?? null, rows(s.p, 1)]]))];
  }));
  const ae: Record<string, unknown[]> = {};
  for (const a of [...assembly].sort((x, y) => x.year - y.year || aeKey(x).localeCompare(aeKey(y)))) (ae[a.u] ??= []).push([aeKey(a), a.year, aeLabel(a), a.seats, a.turnout ?? null, a.electors ?? null, rows(a.parties, 1)]);
  return new Response(JSON.stringify({ ge, gs, ae }), { headers: { 'content-type': 'application/json' } });
};
