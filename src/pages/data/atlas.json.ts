import type { APIRoute } from 'astro';
import fs from 'node:fs';
import { units, general, rules, tenures, person, terms, officeName, assembly, OLD_NAMES, TODAY } from '@/lib/data';
import { segments } from '@/lib/people';
import { national } from '@/lib/events';
import { registry } from '@/lib/links';
import { aeKey } from '@/lib/ae';
import { geLabel } from '@/lib/format';
import { standing, GROUPS, RENAMES } from '@/lib/status';
import { getCollection } from 'astro:content';
import aeDates from '@/data/elections/assembly-dates.json';
import coalitions from '@/data/coalitions.json';
import { lastDay } from '@/lib/polls';

/** Everything the atlas and the tenure explorer need, apart from shapes and seat-by-seat results. */
export const GET: APIRoute = async () => {
  const reg = await registry();
  const U: Record<string, unknown> = {}, cm: Record<string, unknown[]> = {}, pr: Record<string, unknown[]> = {}, as: Record<string, unknown[]> = {};
  const people: Record<string, [string, 0 | 1]> = {};
  const who = (id: string) => { people[id] ??= [person(id).name, person(id).img ? 1 : 0]; return id; };
  const cuts = ['1947-08-15', '1950-01-26', '1956-11-01', '1961-08-11', '1961-12-20', '1962-08-16', '1966-11-01', '1971-01-25', '1972-01-21', '1987-02-20', '1987-05-30', '2019-10-31', '2020-01-26'];
  for (const u of units) {
    const st: [string, string][] = [];
    for (const c of cuts) { const s = standing(u.id, c); if (st.at(-1)?.[1] !== s) st.push([c, s]); }
    U[u.id] = { n: u.name, v: u.native, l: u.lang, st, ...(OLD_NAMES[u.id] && { o: OLD_NAMES[u.id] }), f: u.formed, ...(u.ended && { e: u.ended }) };
    const t = terms('chief-minister', u.id);
    if (t.length) cm[u.id] = t.flatMap((x) => segments(x).map((s) => [s.start, s.end ?? 0, who(x.person), s.party ?? '', x.start, x.acting ? 1 : 0, officeName(x) === 'Chief Minister' ? 0 : officeName(x)]));
    const r = rules.filter((x) => x.unit === u.id);
    if (r.length) pr[u.id] = r.map((x) => [x.start, x.end || 0, x.kind]);
  }
  for (const a of assembly) {
    const d = (aeDates as unknown as Record<string, [string, string, string]>)[`${a.u}-${aeKey(a)}`];
    const parties = a.parties.filter((p) => p[2] > 0).sort((x, y) => y[2] - x[2]).slice(0, 7).map((p) => [p[0], p[2], Math.round(p[4] * 10) / 10]);
    (as[a.u] ??= []).push([d?.[0] ?? '', a.year, aeKey(a), a.seats, parties]);
  }
  for (const l of Object.values(as)) l.sort((x: any, y: any) => String(x[2]).localeCompare(String(y[2])));
  const docs = new Map((await getCollection('elections')).map((e) => [e.id, e.data]));
  const ls = general.map((g) => {
    const f = JSON.parse(fs.readFileSync(`public/data/ge/${g.year}.json`, 'utf8'));
    return [g.year, (g.year === 1991 ? '1991-06-15' : lastDay((docs.get(String(g.year)) as any)?.polled ?? '')) ?? `${g.year}-12-31`, geLabel(g.year), g.seats, f.map ? 1 : 0, Object.fromEntries(f.states.map((s: any) => [s.s, [s.seats, s.p.filter((p: any) => p[2] > 0 || p[4] >= 4).sort((x: any, y: any) => y[2] - x[2] || y[4] - x[4]).map((p: any) => [p[0], p[2], Math.round(p[4] * 10) / 10])]])), g.parties.filter((p) => p[2] > 0).sort((x, y) => y[2] - x[2]).slice(0, 8).map((p) => [p[0], p[2], p[4]])];
  });
  const spell = (o: string) => tenures.filter((t) => t.office === o).sort((a, b) => a.start.localeCompare(b.start)).map((t) => [t.start, t.end ?? 0, who(t.person), t.party?.[0] ?? '', t.acting ? 1 : 0]);
  const body = { to: TODAY, units: U, groups: GROUPS, renames: RENAMES, people, cm, pr, as, ls, pm: spell('prime-minister'), president: spell('president'), gg: spell('governor-general'), coalitions,
    events: national.map((e) => [e.date, e.title, e.type, (e.link && reg.get(e.link)?.href) || '', e.units ?? []]) };
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
};
