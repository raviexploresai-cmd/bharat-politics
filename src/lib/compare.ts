import { getCollection } from 'astro:content';
import aeDates from '@/data/elections/assembly-dates.json';
import amendments from '@/data/amendments.json';
import { assembly, current, former, general, holder, parties, party, person, rules, rulesIn, tenures, terms, termsOf, unit, units, TODAY, type AE, type GE, type PartyRow, type Term } from './data';
import { GE_META, effective, primeMinisters } from './ge';
import { aeHref, aeKey, aeLabel } from './ae';
import { chiefs, chiefStates, lsRecord, pms as pmsOf, stateRecord, FAMILY } from './party';
import { chiefAfter } from './states';
import { career, officeOf, partyOf } from './people';
import { resolve } from './links';
import { facts, governments, fullYears, indicators } from './governments';
import { national } from './events';
import { days, fmtDate, geLabel, yearOf } from './format';

export type Value = number | string | null | [text: string, href?: string][];
/** n whole number, x one decimal, p per cent, d days shown as years and days, t text or list */
export type Format = 'n' | 'x' | 'p' | 'd' | 't';
export interface Metric { t: string; d?: string; f: Format }
export interface Item { id: string; n: string; s?: string; g?: string; h: string; c?: string; i?: string; v: Value[] }
export interface Kind { label: string; one: string; note: string; metrics: Metric[]; items: Item[]; start: [string, string] }

type Def<T> = [t: string, f: Format, fn: (x: T) => Value, d?: string];
const build = <T>(defs: Def<T>[], list: { x: T; id: string; n: string; s?: string; g?: string; h: string; c?: string; i?: string }[]) => ({
  metrics: defs.map(([t, f, , d]) => ({ t, f, ...(d && { d }) })),
  items: list.map(({ x, ...r }) => ({ ...r, v: defs.map(([, , fn]) => { const v = fn(x); return typeof v === 'number' ? Math.round(v * 100) / 100 : v; }) })),
});
const pname = (id: string): [string, string] => [party(id).name, `/parties/${id}/`];
const who = (id: string): [string, string] => [person(id).name, `/people/${id}/`];
const img = (id: string) => (person(id).img ? `/img/people/${id}.webp` : undefined);
const real = (ps: PartyRow[]) => [...ps].filter((p) => !['ind', 'oth', 'nota'].includes(p[0])).sort((a, b) => b[2] - a[2] || b[4] - a[4]);
const span = (ts: { start: string; end?: string }[]) => ts.reduce((a, t) => { const s = t.start < '1947-08-15' ? '1947-08-15' : t.start.padEnd(10, '-01'); const e = (t.end ?? TODAY).padEnd(10, '-01'); return a + (e > s ? days(s, e) : 0); }, 0);
const age = (id: string, d: string) => { const b = person(id).born; if (!b || b.length < 10 || d.length < 10) return null; return yearOf(d) - yearOf(b) - (d.slice(5) < b.slice(5) ? 1 : 0); };
const enp = (a: AE) => { const s = a.parties.filter((p) => !['ind', 'oth'].includes(p[0])).reduce((t, p) => t + (p[4] / 100) ** 2, 0); return s ? 1 / s : null; };

function generalElections(): Omit<Kind, 'label' | 'one' | 'note'> {
  const top = (g: GE, i: number) => real(g.parties)[i];
  return { start: ['2019', '2024'], ...build<GE>([
    ['Polling', 't', (g) => GE_META[g.year].polls],
    ['Registered voters', 'n', (g) => g.electors],
    ['Turnout', 'p', (g) => g.turnout, 'Votes cast as a share of registered voters. It cannot be worked out for 1951–52 and 1957 from the published tables, because some seats elected two or three members.'],
    ['Candidates', 'n', (g) => g.candidates],
    ['Seats filled', 'n', (g) => g.seats],
    ['Parties that won a seat', 'n', (g) => real(g.parties).filter((p) => p[2] > 0).length, 'Independents are not counted as a party.'],
    ['Largest party', 't', (g) => [pname(top(g, 0)[0])]],
    ['Seats of the largest party', 'n', (g) => top(g, 0)[2]],
    ['Its share of seats', 'p', (g) => (100 * top(g, 0)[2]) / g.seats],
    ['Its share of votes', 'p', (g) => top(g, 0)[4], 'Share of valid votes for candidates. “None of the Above” is left out.'],
    ['Second party', 't', (g) => [pname(top(g, 1)[0])]],
    ['Seats of the second party', 'n', (g) => top(g, 1)[2]],
    ['Effective number of parties, by votes', 'x', (g) => effective(g, 'votes'), 'Laakso–Taagepera index. It rises when votes are spread over more parties.'],
    ['Effective number of parties, by seats', 'x', (g) => effective(g, 'seats')],
    ['Prime Ministers during that Lok Sabha', 't', (g) => primeMinisters(g.year).map((t) => who(t.person))],
  ], [...general].reverse().map((g) => ({ x: g, id: String(g.year), n: `General election ${geLabel(g.year)}`, h: `/elections/general/${g.year}/`, c: party(real(g.parties)[0][0]).color }))) };
}

function stateElections() {
  const d = aeDates as unknown as Record<string, [string]>;
  const list = [...assembly].sort((a, b) => unit(a.u).name.localeCompare(unit(b.u).name) || b.year - a.year);
  return { start: ['kerala-2021', 'kerala-2026'] as [string, string], ...build<AE>([
    ['State', 't', (a) => [[unit(a.u).name, `/states/${a.u}/`]]],
    ['Last day of polling', 't', (a) => { const x = d[`${a.u}-${aeKey(a)}`]?.[0]; return x ? fmtDate(x) : String(a.year); }],
    ['Registered voters', 'n', (a) => a.electors ?? null],
    ['Turnout', 'p', (a) => a.turnout ?? null, 'Votes cast as a share of registered voters.'],
    ['Candidates', 'n', (a) => a.candidates ?? null],
    ['Seats filled', 'n', (a) => a.seats],
    ['Parties that won a seat', 'n', (a) => real(a.parties).filter((p) => p[2] > 0).length],
    ['Largest party', 't', (a) => (real(a.parties)[0] ? [pname(real(a.parties)[0][0])] : null)],
    ['Seats of the largest party', 'n', (a) => real(a.parties)[0]?.[2] ?? null],
    ['Its share of seats', 'p', (a) => { const p = real(a.parties)[0]; return p ? (100 * p[2]) / a.seats : null; }],
    ['Its share of votes', 'p', (a) => real(a.parties)[0]?.[4] || null],
    ['Second party', 't', (a) => (real(a.parties)[1] ? [pname(real(a.parties)[1][0])] : null)],
    ['Seats of the second party', 'n', (a) => real(a.parties)[1]?.[2] ?? null],
    ['Effective number of parties, by votes', 'x', enp, 'Laakso–Taagepera index. It rises when votes are spread over more parties.'],
    ['Chief Minister after the election', 't', (a) => { const t = chiefAfter(a); return t ? [who(t.person)] : null; }],
  ], list.map((a) => ({ x: a, id: `${a.u}-${aeKey(a)}`, n: `${a.name || unit(a.u).name} ${aeLabel(a)}`, g: unit(a.u).name, h: aeHref(a), c: party(real(a.parties)[0]?.[0] ?? 'ind').color }))) };
}

function statesKind() {
  type U = (typeof units)[number];
  const cms = (u: U) => terms('chief-minister', u.id);
  const total = (u: U) => { const m = new Map<string, number>(); for (const t of cms(u)) m.set(t.person, (m.get(t.person) ?? 0) + span([t])); return [...m].sort((a, b) => b[1] - a[1]); };
  const last = (u: U) => assembly.filter((a) => a.u === u.id).sort((a, b) => a.year - b.year || aeKey(a).localeCompare(aeKey(b))).at(-1);
  return { start: ['kerala', 'tamil-nadu'] as [string, string], ...build<U>([
    ['Status', 't', (u) => (u.kind === 'state' ? 'State' : u.kind === 'ut' ? 'Union Territory' : `Ended ${fmtDate(u.ended!)}`)],
    ['Formed', 't', (u) => fmtDate(u.formed)],
    ['Capital', 't', (u) => u.capital ?? null],
    ['Languages', 't', (u) => u.languages ?? null],
    ['Population, 2011 census', 'n', (u) => u.pop ?? null, 'The latest published census. The next one is under way.'],
    ['Area, square kilometres', 'n', (u) => u.area ?? null],
    ['Lok Sabha seats', 'n', (u) => u.ls ?? null],
    ['Rajya Sabha seats', 'n', (u) => u.rs ?? null],
    ['Assembly seats', 'n', (u) => u.assembly || null],
    ['Assembly elections on record', 'n', (u) => assembly.filter((a) => a.u === u.id).length || null, 'Elections held since the unit took its present form.'],
    ['Turnout at the latest assembly election', 'p', (u) => last(u)?.turnout ?? null],
    ['Chief Ministers', 'n', (u) => new Set(cms(u).map((t) => t.person)).size || null, 'Different people, counted once each.'],
    ['Longest in office', 't', (u) => { const x = total(u)[0]; return x ? [[`${person(x[0]).name}, ${(x[1] / 365.25).toFixed(1)} years`, `/people/${x[0]}/`]] : null; }],
    ['Parties that have led the government', 'n', (u) => new Set(cms(u).flatMap((t) => t.party ?? [])).size || null],
    ['Spells of central rule', 'n', (u) => (cms(u).length ? rulesIn(u.id).length : null), 'President’s Rule, Governor’s Rule in Jammu and Kashmir, and central rule in Union Territories with an assembly.'],
    ['Time under central rule', 'd', (u) => (cms(u).length ? rulesIn(u.id).reduce((a, r) => a + r.days, 0) : null)],
    ['Chief Minister today', 't', (u) => { const t = holder('chief-minister', u.id); return t ? [who(t.person)] : null; }],
  ], [...[...current].sort((a, b) => a.name.localeCompare(b.name)), ...[...former].sort((a, b) => a.name.localeCompare(b.name))].map((u) => ({ x: u, id: u.id, n: u.name, g: u.kind === 'state' ? 'States' : u.kind === 'ut' ? 'Union Territories' : 'No longer exist', h: `/states/${u.id}/`, s: u.lang !== 'en' ? u.native : undefined }))) };
}

function partiesKind() {
  type P = (typeof parties)[number];
  const list = parties.filter((p) => !p.auto && !['ind', 'oth', 'nota'].includes(p.id)).sort((a, b) => a.name.localeCompare(b.name));
  const best = (id: string) => lsRecord(id).filter((r) => r.won > 0).sort((a, b) => b.won - a.won)[0];
  return { start: ['inc', 'bjp'] as [string, string], ...build<P>([
    ['Founded', 't', (p) => (p.founded ? fmtDate(p.founded) : null)],
    ['Ended or merged', 't', (p) => (p.ended ? fmtDate(p.ended) : p.gone ? 'No longer exists' : null)],
    ['Political family', 't', (p) => (p.family ? FAMILY[p.family] ?? null : null), 'A broad grouping by origin, used on the family tree. It is not a judgement about policy.'],
    ['General elections contested', 'n', (p) => lsRecord(p.id).length],
    ['Best Lok Sabha result', 't', (p) => { const b = best(p.id); return b ? [[`${b.won} of ${b.seats} seats in ${geLabel(b.year)}`, `/elections/general/${b.year}/`]] : 'No seat won'; }],
    ['Most Lok Sabha seats', 'n', (p) => best(p.id)?.won ?? 0],
    ['Highest share of votes in a general election', 'p', (p) => { const s = lsRecord(p.id).map((r) => r.share); return s.length ? Math.max(...s) : null; }],
    ['Lok Sabha seats in 2024', 'n', (p) => lsRecord(p.id).find((r) => r.year === 2024)?.won ?? null],
    ['Share of votes in 2024', 'p', (p) => lsRecord(p.id).find((r) => r.year === 2024)?.share ?? null],
    ['Time leading the Union government', 'd', (p) => span(pmsOf(p.id)), 'Days with a Prime Minister from the party.'],
    ['Prime Ministers', 'n', (p) => new Set(pmsOf(p.id).map((t) => t.person)).size],
    ['States and territories it has led', 'n', (p) => chiefStates(p.id).length, 'Counted by Chief Minister. Junior partners in a coalition are not counted.'],
    ['Time leading state governments', 'd', (p) => span(chiefs(p.id)), 'Added over all states, so ten states led for one year count as ten years.'],
    ['Chief Ministers', 'n', (p) => new Set(chiefs(p.id).map((t) => t.person)).size],
    ['Assembly majorities won alone', 'n', (p) => stateRecord(p.id).reduce((a, r) => a + r.majorities, 0)],
  ], list.map((p) => ({ x: p, id: p.id, n: p.name, s: p.abbr, h: `/parties/${p.id}/`, c: p.color }))) };
}

function primeMinistersKind() {
  const ids = [...new Set(terms('prime-minister').map((t) => t.person))];
  const T = (id: string) => terms('prime-minister').filter((t) => t.person === id);
  const inOffice = (id: string, d: string) => T(id).some((t) => d >= t.start && d < (t.end ?? '9999'));
  return { start: ['jawaharlal-nehru', 'indira-gandhi'] as [string, string], ...build<string>([
    ['Terms', 't', (id) => T(id).map((t) => [`${fmtDate(t.start)} to ${t.end ? fmtDate(t.end) : 'today'}${t.acting ? ' (acting)' : ''}`] as [string])],
    ['Time in office', 'd', (id) => span(T(id))],
    ['Age on first taking office', 'n', (id) => age(id, T(id)[0].start)],
    ['Party', 't', (id) => [...new Set(T(id).flatMap((t) => t.party ?? []))].map(pname)],
    ['General elections held while in office', 'n', (id) => general.filter((g) => inOffice(id, new Date(Date.parse(GE_META[g.year].first) - 45 * 864e5).toISOString().slice(0, 10))).length, 'Counted by who was Prime Minister about six weeks before the new house met.'],
    ['Constitutional amendments', 'n', (id) => (amendments as { date: string }[]).filter((a) => inOffice(id, a.date)).length, 'Amendments that became law during the term. Parliament passes them, not the Prime Minister.'],
    ['Spells of central rule begun in states', 'n', (id) => rules.filter((r) => inOffice(id, r.start)).length],
    ['Had been a Chief Minister', 't', (id) => { const c = termsOf(id).filter((t) => t.office === 'chief-minister' && t.start < T(id)[0].start); return c.length ? [...new Set(c.map((t) => t.unit!))].map((u) => [unit(u).name, `/states/${u}/`] as [string, string]) : 'No'; }],
    ['Other Union offices held', 't', (id) => { const o = [...new Set(termsOf(id).filter((t) => !['prime-minister', 'chief-minister', 'governor'].includes(t.office)).map(officeOf))]; return o.length ? o.join(', ') : 'None on record'; }],
  ], ids.map((id) => ({ x: id, id, n: person(id).name, s: T(id).map((t) => `${yearOf(t.start)}–${t.end ? yearOf(t.end) : ''}`).join(', '), h: `/people/${id}/`, c: party(partyOf(T(id).at(-1)!)!).color, i: img(id) }))) };
}

function chiefMinistersKind() {
  const by = new Map<string, Term[]>(); for (const t of terms('chief-minister')) by.set(t.person, [...(by.get(t.person) ?? []), t]);
  const T = (id: string) => by.get(id)!.sort((a, b) => a.start.localeCompare(b.start));
  const list = [...by.keys()].sort((a, b) => person(a).name.localeCompare(person(b).name));
  return { start: ['jyoti-basu', 'naveen-patnaik'] as [string, string], ...build<string>([
    ['States and territories', 't', (id) => [...new Set(T(id).map((t) => t.unit!))].map((u) => [unit(u).name, `/states/${u}/`] as [string, string])],
    ['First took office', 't', (id) => fmtDate(T(id)[0].start)],
    ['Last left office', 't', (id) => (T(id).at(-1)!.end ? fmtDate(T(id).at(-1)!.end!) : 'In office')],
    ['Time in office', 'd', (id) => span(T(id)), 'All terms added. Time before 15 August 1947 is not counted.'],
    ['Terms', 'n', (id) => T(id).length],
    ['Longest single term', 'd', (id) => Math.max(...T(id).map((t) => span([t])))],
    ['Age on first taking office', 'n', (id) => age(id, T(id)[0].start)],
    ['Parties while in office', 't', (id) => [...new Set(T(id).flatMap((t) => t.party ?? []))].map(pname)],
    ['Other high offices held', 't', (id) => { const o = [...new Set(career(id).filter((t) => t.office !== 'chief-minister').map(officeOf))]; return o.length ? o.slice(0, 6).join('; ') : 'None on record'; }],
  ], list.map((id) => ({ x: id, id, n: person(id).name, s: [...new Set(T(id).map((t) => unit(t.unit!).name))].join(', '), h: `/people/${id}/`, c: party(partyOf(T(id).at(-1)!) ?? 'ind').color, i: img(id) }))) };
}

async function governmentsKind() {
  type G = (typeof governments)[number];
  const F = new Map(governments.map((g) => [g.id, facts(g)]));
  const L = new Map<string, [string, string?][]>();
  for (const g of governments) L.set(g.id, await Promise.all(g.laws.map(async ([t, p]) => (p ? [t, (await resolve([p]))[0].href] : [t]) as [string, string?])));
  const years = (g: G) => F.get(g.id)!.years;
  return { start: ['upa-1', 'modi-1'] as [string, string], ...build<G>([
    ['Period', 't', (g) => `${fmtDate(g.start)} to ${g.end ? fmtDate(g.end) : 'today'}`],
    ['Length', 'd', (g) => F.get(g.id)!.days],
    ['Prime Minister', 't', (g) => F.get(g.id)!.pms.map((p) => who(p.id))],
    ['Kind of government', 't', (g) => g.type],
    ['Partners in office', 't', (g) => { const p = F.get(g.id)!.partners; return p.length ? p.map((x) => [party(x).abbr, `/parties/${x}/`] as [string, string]) : 'None'; }, 'Parties with ministers at any time in the term. Support from outside is described above, not listed here.'],
    ['Seats of the leading party', 't', (g) => F.get(g.id)!.houses.map((h) => [h.seats == null ? `${geLabel(h.year)}: not on the ballot under this name` : `${geLabel(h.year)}: ${h.seats} of ${h.of}${h.note && `, ${h.note}`}`, `/elections/general/${h.year}/`] as [string, string]), 'As elected, before defections and by-elections, for each Lok Sabha of the term.'],
    ['Stated priorities', 't', (g) => g.priorities],
    ['Main laws and decisions', 't', (g) => L.get(g.id)!],
    ['Institutions', 't', (g) => g.institutions],
    ['Main challenges', 't', (g) => g.challenges],
    ['How it ended', 't', (g) => g.outcome],
    ['Constitutional amendments', 'n', (g) => F.get(g.id)!.amendments, 'Number that became law during the term.'],
    ['Spells of central rule begun in states', 'n', (g) => F.get(g.id)!.rule],
    ['Economic growth, yearly average', 'p', (g) => F.get(g.id)!.growth, 'Growth of real GDP, from IMF tables that begin in 1980. A calendar year counts for the government in office on 1 July. Many causes lie outside any government’s control.'],
    ['Consumer price inflation, yearly average', 'p', (g) => F.get(g.id)!.inflation, 'Same source and rule.'],
    ['Life expectancy, first to last year', 't', (g) => { const [a, b] = F.get(g.id)!.life; return a && b ? `${a.toFixed(1)} to ${b.toFixed(1)} years` : null; }, 'United Nations estimates, to 2023. They change slowly and reflect earlier decades as much as the present one. Covid-19 lowered the figures for 2020 to 2022.'],
    ['Infant deaths per 1,000 births, first to last year', 't', (g) => { const [a, b] = F.get(g.id)!.infant; return a && b ? `${a.toFixed(0)} to ${b.toFixed(0)}` : null; }],
    ['Calendar years counted', 't', (g) => { const y = years(g); return y.length ? (y.length > 1 ? `${y[0]} to ${y.at(-1)}` : String(y[0])) : 'None'; }, 'Years used for the averages above.'],
  ], governments.map((g) => ({ x: g, id: g.id, n: g.name, s: `${yearOf(g.start)}–${g.end ? yearOf(g.end) : ''}`, h: '/data/governments/', c: F.get(g.id)!.color, i: img(F.get(g.id)!.pms[0].id) }))) };
}

async function policiesKind() {
  const all = (await getCollection('policies')).sort((a, b) => a.data.title.localeCompare(b.data.title));
  type P = (typeof all)[number];
  const d = (x?: string) => (x ? fmtDate(x) : null);
  return { start: ['right-to-information', 'right-to-education'] as [string, string], ...build<P>([
    ['What it is', 't', (p) => p.data.summary],
    ['Subject', 't', (p) => p.data.category],
    ['Government', 't', (p) => p.data.government ?? null],
    ['Announced', 't', (p) => d(p.data.announced)],
    ['Became law', 't', (p) => d(p.data.enacted)],
    ['In force from', 't', (p) => d(p.data.inForce)],
    ['Ended', 't', (p) => d(p.data.ended)],
    ['Law', 't', (p) => p.data.law ?? null],
    ['Ministry', 't', (p) => p.data.ministry ?? null],
    ['Position today', 't', (p) => p.data.status ?? null],
  ], all.map((p) => ({ x: p, id: p.id, n: p.data.title, g: p.data.category, h: `/policies/${p.id}/` }))) };
}

async function periodsKind() {
  const eras = (await getCollection('history')).filter((e) => e.data.kind === 'era').sort((a, b) => a.data.order! - b.data.order!);
  type E = { a: string; b: string; id?: string };
  const list = [
    ...eras.map((e) => ({ x: { a: e.data.start!, b: e.data.end ?? TODAY, id: e.id }, id: e.id, n: `${e.data.title}, ${yearOf(e.data.start!)}–${e.data.end ? yearOf(e.data.end) : ''}`, g: 'Chapters of the national history', h: `/history/${e.id}/` })),
    ...[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => ({ x: { a: `${y}-01-01`, b: y === 2020 ? TODAY : `${y + 10}-01-01` }, id: `${y}s`, n: `The ${y}s`, g: 'Decades', h: `/timeline/#y${y}` })),
  ];
  const inn = (d: string | undefined, x: E) => !!d && d >= x.a && d < x.b;
  const avg = (s: [number, number][], x: E) => { const ys = fullYears(x.a, x.b), v = s.filter((p) => ys.includes(p[0])).map((p) => p[1]); return v.length === ys.length && v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; };
  return { start: ['1950s', '1990s'] as [string, string], ...build<E>([
    ['Length', 'd', (x) => days(x.a, x.b)],
    ['Prime Ministers', 't', (x) => [...new Set(terms('prime-minister').filter((t) => t.start < x.b && (t.end ?? '9999') > x.a).map((t) => t.person))].map(who)],
    ['General elections', 't', (x) => { const g = general.filter((e) => inn(GE_META[e.year].first, x)); return g.length ? g.map((e) => [geLabel(e.year), `/elections/general/${e.year}/`] as [string, string]) : 'None'; }, 'Placed by the day the new house first met.'],
    ['State elections on record', 'n', (x) => assembly.filter((a) => inn((aeDates as any)[`${a.u}-${aeKey(a)}`]?.[0] ?? `${a.year}-06-30`, x)).length],
    ['Constitutional amendments', 'n', (x) => (amendments as { date: string }[]).filter((a) => inn(a.date, x)).length],
    ['Spells of central rule begun in states', 'n', (x) => rules.filter((r) => inn(r.start, x)).length],
    ['States and territories formed', 't', (x) => { const u = units.filter((y) => inn(y.formed, x) && y.formed > '1950-01-26'); return u.length ? u.map((y) => [y.name, `/states/${y.id}/`] as [string, string]) : 'None'; }, 'Units formed after 26 January 1950.'],
    ['Chief Ministers who took office', 'n', (x) => tenures.filter((t) => t.office === 'chief-minister' && inn(t.start, x)).length, 'Terms begun, not people.'],
    ['National events on the timeline', 'n', (x) => national.filter((e) => inn(e.date.padEnd(10, '-01'), x)).length],
    ['Economic growth, yearly average', 'p', (x) => avg(indicators.growth, x), 'Growth of real GDP, from IMF tables that begin in 1980.'],
    ['Life expectancy, first to last year', 't', (x) => { const f = (y: number) => indicators.life.find((p) => p[0] === Math.min(2023, Math.max(1950, y)))?.[1]; return `${f(yearOf(x.a))!.toFixed(1)} to ${f(yearOf(x.b))!.toFixed(1)} years`; }, 'United Nations estimates from 1950 to 2023.'],
  ], list) };
}

const META: Record<string, [label: string, one: string, note: string, make: () => any]> = {
  'general-elections': ['General elections', 'general election', 'Figures are added up from constituency results.', generalElections],
  'state-elections': ['State elections', 'state election', 'Compare two elections in one state, or the same year in two states.', stateElections],
  states: ['States', 'state or territory', 'Histories begin on the day a unit took its present form.', statesKind],
  parties: ['Parties', 'party', 'Results follow the party that kept the name or was recognised after a split.', partiesKind],
  'prime-ministers': ['Prime Ministers', 'Prime Minister', 'Counts say what happened during a term, not who caused it.', primeMinistersKind],
  'chief-ministers': ['Chief Ministers', 'Chief Minister', 'Counts say what happened during a term, not who caused it.', chiefMinistersKind],
  governments: ['Governments', 'Union government', 'This is a description, not a ranking. Every government inherits the results of earlier ones.', governmentsKind],
  policies: ['Policies', 'policy', 'Dates are those given on the policy’s own page.', policiesKind],
  periods: ['Periods', 'period', 'Chapters differ in length, so check the first row before comparing counts.', periodsKind],
};
export const KINDS = Object.entries(META).map(([id, [label, one]]) => ({ id, label, one }));
export async function kind(id: string): Promise<Kind> { const [label, one, note, make] = META[id]; return { label, one, note, ...(await make()) }; }
