// Checks every data file and article: shape, dates, sources, links between records, duplicates, election sums,
// succession in office, image credits and the limits of the free hosting plan.
// Usage: node scripts/validate.mjs [--notes]   Errors end with exit code 1. --notes lists the accepted oddities too.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';

const ROOT = new URL('..', import.meta.url).pathname;
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const walk = (dir) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));

const errors = [], notes = [], counts = [];
let section = '', n = 0;
const begin = (name) => { if (section) counts.push([section, n]); section = name; n = 0; };
/** One check. A message is recorded only when it fails. */
const ok = (pass, msg) => { n++; if (!pass) { const why = ACCEPTED.find(([start]) => msg.startsWith(start)); if (why) notes.push(`${section}: ${msg}. ${why[1]}`); else errors.push(`${section}: ${msg}`); } return pass; };
const note = (msg) => notes.push(`${section}: ${msg}`);
/** Findings that were looked into and are right as they stand, each with its reason. */
const ACCEPTED = [
  ['governor jammu-and-kashmir karan-singh: took office at under 24', 'Karan Singh was elected Sadar-i-Riyasat at 21; the age of 35 for Governors did not apply to that office'],
  ['p-h-d-deve-gowda: licence', 'The GNU Free Documentation License is a free licence; its text is linked from the page of the picture'],
  ['p-salman-khurshid: licence', 'The GNU Free Documentation License is a free licence; its text is linked from the page of the picture'],
];

/* ---------------------------------------------------------------- data */
const D = 'src/data/';
const [amendments, coalitions, events, governments, headElections, images, lineage, people, rules, sources, economy, tenures, units, general, assembly, aeDates, meta] =
  ['amendments', 'coalitions', 'events', 'governments', 'head-of-state-elections', 'images', 'party-lineage', 'people', 'presidents-rule', 'sources', 'state-economy', 'tenures', 'units', 'elections/general', 'elections/assembly', 'elections/assembly-dates', 'meta'].map((f) => json(`${D}${f}.json`));
const partyMap = json(`${D}parties.json`);
const ministers = json(`${D}ministers.json`), heads = ministers.terms;
const curated = Object.values(partyMap).filter((p) => !p.auto);
const personIds = new Set(people.map((p) => p.id)), unitIds = new Set(units.map((u) => u.id)), sourceIds = new Set(sources.map((s) => s.id));
const TODAY = meta.dataTo;

/* ------------------------------------------------------------- articles */
const articles = walk('src/content').filter((f) => f.endsWith('.md')).map((file) => {
  const text = readFileSync(join(ROOT, file), 'utf8'); const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const [, collection, id] = file.match(/^src\/content\/([^/]+)\/(.+)\.md$/);
  return { file, collection, id, data: m ? parse(m[1]) : null, body: m ? m[2] : '' };
});
const articleIds = new Set(articles.map((a) => `${a.collection}/${a.id}`));

/* -------------------------------------------------------------- 1 shape */
begin('Shape of the data');
const day = z.string().regex(/^\d{4}(-\d\d(-\d\d)?)?$/); const fullDay = z.string().regex(/^\d{4}-\d\d-\d\d$/);
// party, contested, won, votes, share: only the seats won are always known
const count = z.number().int().nonnegative();
const row = z.tuple([z.string(), count.nullable(), count, count.nullable(), z.number().min(0).max(100).nullable()]);
const election = z.object({ year: z.number().int().min(1951).max(2100), seats: z.number().int().positive(), constituencies: z.number().int().positive(), candidates: z.number().int().positive(), electors: z.number().int().positive(), valid: z.number().int().positive(), turnout: z.number().min(5).max(100).nullable(), parties: z.array(row).min(1), source: z.string().url() });
// Elections missing from the data set are entered by hand as party totals and carry `extra: 1`.
const totals = election.partial({ constituencies: true, candidates: true, electors: true, valid: true, source: true }).extend({ extra: z.literal(1), wiki: z.string().min(5) });
const state = { u: z.string(), name: z.string().regex(/^[A-Z]/) };
const SHAPES = [
  ['tenures', tenures, z.object({ office: z.string(), person: z.string(), start: day, end: day.optional(), unit: z.string().optional(), party: z.array(z.string()).optional(), cites: z.array(z.string()).optional() })],
  ['people', people, z.object({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(2), born: z.string().optional(), died: z.string().optional() })],
  ['parties', curated, z.object({ id: z.string().regex(/^[a-z0-9-]+$/), abbr: z.string(), name: z.string().min(2), color: z.string().regex(/^#[0-9a-f]{6}$/i), founded: z.string().nullable(), ended: z.string().nullable(), family: z.string() })],
  ['units', units, z.object({ id: z.string(), name: z.string(), kind: z.enum(['state', 'ut', 'former']), formed: day, formedNote: z.string().min(10), cites: z.array(z.string()).min(1) })],
  ['events', events, z.object({ id: z.string(), date: day, title: z.string().min(5), type: z.enum(['government', 'election', 'law', 'constitution', 'reorganisation', 'movement', 'conflict', 'economy', 'foreign', 'court', 'crisis', 'party', 'society']), text: z.string().min(20), units: z.array(z.string()).optional(), cites: z.array(z.string()).min(1) })],
  ['amendments', amendments, z.object({ no: z.number().int(), year: z.number().int(), date: fullDay, theme: z.string(), changed: z.string().min(3), what: z.string().min(15) })],
  ['central rule', rules, z.object({ id: z.string(), unit: z.string(), start: fullDay, end: fullDay, days: z.number().int().positive(), kind: z.string(), reason: z.string().min(10) })],
  ['sources', sources, z.object({ id: z.string(), kind: z.enum(['analysis', 'book', 'data', 'document', 'eci', 'encyclopedia', 'judgment', 'law', 'law-report', 'magazine', 'news', 'official', 'paper', 'report']), title: z.string().min(3), publisher: z.string(), url: z.string(), accessed: fullDay })],
  ['images', images, z.object({ id: z.string(), src: z.string(), subject: z.string().min(2), kind: z.enum(['portrait', 'archive']), file: z.string().min(3), page: z.string().url(), licence: z.string().min(2) })],
  ['general elections', general, election], ['assembly elections', assembly.filter((a) => !a.extra), election.extend({ ...state, electors: z.number().int().positive().nullable() })], ['assembly elections (totals)', assembly.filter((a) => a.extra), totals.extend(state)],
  ['ministries', ministers.ministries, z.object({ id: z.string(), name: z.string().min(3), post: z.string().startsWith('Minister of '), group: z.string().min(3), note: z.string().min(20), cites: z.array(z.string()).min(1) })],
  ['heads of ministries', heads, z.object({ ministry: z.string(), person: z.string(), start: fullDay, end: fullDay.optional(), party: z.string().optional(), part: z.string().optional(), rank: z.enum(['cabinet', 'independent', 'state', 'below-cabinet', 'state-then-cabinet']), cites: z.array(z.string()).optional() })],
  ['governments', governments, z.object({ id: z.string(), name: z.string(), start: fullDay, end: z.union([fullDay, z.literal('')]), outcome: z.string().min(10), cites: z.array(z.string()).min(1) })],
];
for (const [name, list, shape] of SHAPES) list.forEach((r, i) => { const v = shape.safeParse(r); ok(v.success, `${name} ${r.id ?? r.no ?? r.year ?? i}: ${v.success ? '' : v.error.issues.map((e) => `${e.path.join('.')} ${e.message}`).join('; ')}`); });

/* -------------------------------------------------------------- 2 dates */
begin('Dates');
const real = (s) => { const [y, m = 1, d = 1] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };
const pad = (s, end) => (s.length === 10 ? s : s.length === 7 ? `${s}-${end ? '31' : '01'}` : `${s}-${end ? '12-31' : '01-01'}`);
const dated = (what, s, { from = '1946-01-01', to = TODAY } = {}) => { if (s == null) return; ok(real(s), `${what}: ${s} is not a date`); ok(pad(s, true) >= from && pad(s) <= to, `${what}: ${s} is outside ${from} to ${to}`); };
for (const t of tenures) { const w = `${t.office} ${t.unit ?? ''} ${t.person}`; dated(w, t.start); dated(w, t.end); if (t.end) ok(pad(t.start) <= pad(t.end, true), `${w}: ends ${t.end} before it starts ${t.start}`); }
for (const h of heads) { const w = `ministry ${h.ministry} ${h.person}`; dated(w, h.start); dated(w, h.end); if (h.end) ok(h.start < h.end, `${w}: ends ${h.end} before it starts ${h.start}`); }
for (const e of events) dated(`event ${e.id}`, e.date);
for (const a of amendments) { dated(`amendment ${a.no}`, a.date); const later = Number(a.date.slice(0, 4)) - a.year; ok(later >= -7 && later <= 8, `amendment ${a.no}: year ${a.year}, date ${a.date}`); if (later < 0 || later > 1) note(`amendment ${a.no} was passed in ${a.year} and took effect ${later < 0 ? 'backwards, from' : 'on'} ${a.date}`); }
amendments.forEach((a, i) => ok(a.no === i + 1, `amendment ${a.no} is out of order`));
const span = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
for (const r of rules) { dated(r.id, r.start); dated(r.id, r.end); ok(r.start < r.end, `${r.id}: ends before it starts`); ok(Math.abs(span(r.start, r.end) - r.days) <= 1, `${r.id}: says ${r.days} days, the dates give ${span(r.start, r.end)}`); }
for (const p of people) { if (p.born) dated(`${p.id} born`, p.born, { from: '1820-01-01' }); if (p.died) { dated(`${p.id} died`, p.died, { from: '1900-01-01' }); if (p.born) { const age = Number(p.died.slice(0, 4)) - Number(p.born.slice(0, 4)); ok(age >= 18 && age <= 112, `${p.id}: lived ${age} years`); } } }
const personOf = new Map(people.map((p) => [p.id, p]));
for (const t of tenures) { const p = personOf.get(t.person); if (!p) continue; if (p.born?.length >= 4) ok(Number(t.start.slice(0, 4)) - Number(p.born.slice(0, 4)) >= 24, `${t.office} ${t.unit ?? ''} ${t.person}: took office at under 24`); if (p.died) ok(pad(t.start) <= pad(p.died, true) && (!t.end || pad(t.end) <= `${Number(p.died.slice(0, 4)) + (p.died.length < 10 ? 1 : 0)}${pad(p.died, true).slice(4)}` || span(pad(p.died), pad(t.end)) <= 3), `${t.office} ${t.unit ?? ''} ${t.person}: in office to ${t.end} but died ${p.died}`); }
for (const h of heads) { const p = personOf.get(h.person); if (!p) continue; if (p.born?.length >= 4) ok(Number(h.start.slice(0, 4)) - Number(p.born.slice(0, 4)) >= 25, `ministry ${h.ministry} ${h.person}: took office at under 25`); if (p.died) ok(h.end && h.end <= `${Number(p.died.slice(0, 4))}-12-31` && (p.died.length < 10 || span(p.died, h.end) <= 45), `ministry ${h.ministry} ${h.person}: in office until ${h.end}, died ${p.died}`); }
for (const u of units) { dated(`unit ${u.id}`, u.formed); if (u.ended) { dated(`unit ${u.id}`, u.ended); ok(u.formed < u.ended, `unit ${u.id}: ended before it was formed`); } }
for (const [k, [d]] of Object.entries(aeDates)) { dated(`polling ${k}`, d); ok(Math.abs(Number(d.slice(0, 4)) - Number(k.match(/-(\d{4})(-\d\d)?$/)[1])) <= 1, `polling day ${d} does not fit ${k}`); }
// A ministry takes office some days after the last vote. A polling day equal to the oath, or later than it, is a slip in the source.
const oaths = tenures.filter((t) => t.office === 'chief-minister' && t.start.length === 10);
for (const [k, [d]] of Object.entries(aeDates)) if (d.length === 10) { const u = k.replace(/-\d{4}(-\d\d)?$/, ''); for (const t of oaths) if (t.unit === u) ok(span(d, t.start) !== 0 && span(d, t.start) !== 1, `polling day ${d} in ${u} is also the day ${t.person} took office`); }

/* ------------------------------------------------------------ 3 sources */
begin('Sources');
const used = new Map(); const use = (id, where) => { if (!used.has(id)) used.set(id, []); used.get(id).push(where); };
// "w:Article title" names the Wikipedia article; build_sources.py gives it an id. Both forms must be in the register.
const titles = new Map(sources.filter((s) => s.kind === 'encyclopedia').map((s) => [s.title.toLowerCase(), s.id]));
const resolves = (c) => (c.startsWith('w:') ? titles.has(c.slice(2).toLowerCase()) : sourceIds.has(c));
for (const [name, list] of [['tenure', tenures], ['ministry', heads], ['ministry', ministers.ministries], ['event', events], ['unit', units], ['government', governments]]) for (const r of list) for (const c of r.cites ?? []) { use(c, `${name} ${r.id ?? r.person}`); ok(resolves(c), `${name} ${r.id ?? r.person}: unknown source "${c}"`); }
for (const c of economy.cites) ok(resolves(c), `state income: unknown source "${c}"`);
for (const s of sources) { ok(/^https?:\/\/\S+$/.test(s.url) || s.kind === 'book', `${s.id}: no web address`); ok(!/[?&](utm_|fbclid|gclid)/.test(s.url), `${s.id}: tracking code in the address`); ok(s.accessed <= '2099' && real(s.accessed), `${s.id}: read on ${s.accessed}`); if (s.date) ok(/^\d{4}/.test(s.date) && s.date.slice(0, 10) <= s.accessed, `${s.id}: dated ${s.date}, read ${s.accessed}`); }
for (const a of articles) {
  const cites = [...a.body.matchAll(/\[@([^\]]+)\]/g)].flatMap((m) => m[1].split(/;\s*@?/)).map((c) => c.trim().replace(/^@/, ''));
  ok(cites.length > 0, `${a.file}: no source is cited`);
  for (const c of cites) { use(c, a.file); ok(resolves(c), `${a.file}: unknown source "${c}"`); }
}

/* -------------------------------------------------------- 4 connections */
begin('Links between records');
const FAMILY = new Set([...readFileSync(join(ROOT, 'src/lib/party.ts'), 'utf8').match(/export const FAMILY[^{]*\{([\s\S]*?)\n\};/)[1].matchAll(/(\w+): ['"‘]/g)].map((m) => m[1]));
for (const t of tenures) { ok(personIds.has(t.person), `${t.office}: unknown person ${t.person}`); if (t.unit) ok(unitIds.has(t.unit), `${t.office} ${t.person}: unknown unit ${t.unit}`); for (const p of t.party ?? []) ok(partyMap[p], `${t.office} ${t.person}: unknown party ${p}`); }
for (const h of heads) { ok(personIds.has(h.person), `ministry ${h.ministry}: unknown person ${h.person}`); ok(!h.party || partyMap[h.party], `ministry ${h.ministry} ${h.person}: unknown party ${h.party}`); ok(ministers.ministries.some((m) => m.id === h.ministry), `unknown ministry ${h.ministry}`); }
for (const e of events) for (const u of e.units ?? []) ok(unitIds.has(u), `event ${e.id}: unknown unit ${u}`);
for (const r of rules) ok(unitIds.has(r.unit), `${r.id}: unknown unit`);
for (const p of curated) ok(FAMILY.has(p.family), `party ${p.id}: unknown family ${p.family}`);
for (const e of lineage.events) for (const p of [...e.from, ...e.to]) ok(lineage.parties.some((x) => x.id === p), `family tree ${e.year}: unknown party ${p}`);
for (const [u, list] of Object.entries(coalitions)) { ok(u === 'india' || unitIds.has(u), `coalitions: unknown unit ${u}`); for (const c of list) for (const p of c[3]) ok(partyMap[p], `coalition ${u} ${c[0]}: unknown party ${p}`); }
for (const h of headElections) { ok(personIds.has(h.winner), `${h.office} election ${h.date}: unknown person ${h.winner}`); if (h.wshare && h.oshare) ok(Number(h.wvotes) >= Number(h.ovotes) && Number(h.wshare) + Number(h.oshare) <= 100.1, `${h.office} election ${h.date}: votes do not add up`); }
for (const g of [...general, ...assembly]) for (const p of g.parties) ok(partyMap[p[0]], `election ${g.u ?? ''} ${g.year}: unknown party ${p[0]}`);
for (const im of images) if (im.kind === 'portrait') ok(personIds.has(im.id.slice(2)), `picture ${im.id}: no such person`);
const isPage = (r) => existsSync(join(ROOT, `src/pages/${r}.astro`)) || existsSync(join(ROOT, `src/pages/${r}/index.astro`));
for (const a of articles) {
  for (const r of a.data?.related ?? []) { const [c, ...rest] = r.split('/'); const id = rest.join('/'); ok(articleIds.has(r) || (c === 'people' && personIds.has(id)) || (c === 'parties' && partyMap[id] && !partyMap[id].auto) || (c === 'states' && (unitIds.has(id) || id === 'keralam')) || (c === 'elections' && general.some((g) => String(g.year) === id)) || isPage(r), `${a.file}: related page "${r}" does not exist`); }
  for (const p of a.data?.people ?? []) ok(personIds.has(p), `${a.file}: unknown person ${p}`);
  for (const p of a.data?.parties ?? []) ok(partyMap[p], `${a.file}: unknown party ${p}`);
  for (const u of a.data?.units ?? []) ok(unitIds.has(u), `${a.file}: unknown unit ${u}`);
}

/* --------------------------------------------------------- 5 duplicates */
begin('Duplicates');
const unique = (name, list, key) => { const seen = new Map(); for (const r of list) { const k = key(r); ok(!seen.has(k), `${name}: "${k}" appears twice`); seen.set(k, r); } };
unique('people', people, (p) => p.id); unique('events', events, (e) => e.id); unique('events', events, (e) => `${e.date} ${e.title.toLowerCase()}`); unique('sources', sources, (s) => s.id); unique('images', images, (i) => i.id); unique('images', images, (i) => i.src);
unique('parties', curated, (p) => p.name.toLowerCase()); unique('assembly elections', assembly, (a) => `${a.u} ${a.key ?? a.year} ${a.label ?? ''}`); unique('general elections', general, (g) => g.year); unique('amendments', amendments, (a) => a.no); unique('central rule', rules, (r) => r.id);
unique('ministries', ministers.ministries, (m) => m.id); unique('heads of ministries', heads, (h) => `${h.ministry} ${h.person} ${h.start}`);
unique('terms', tenures, (t) => `${t.office} ${t.unit ?? ''} ${t.person} ${t.start}`);
{ const seen = new Map(); for (const p of people) { if (!p.article) continue; ok(!seen.has(p.article), `people: ${p.id} and ${seen.get(p.article)} share the article "${p.article}"`); seen.set(p.article, p.id); } }
{ const seen = new Map(); for (const s of sources) { const u = s.url.replace(/\/$/, ''); if (s.url && seen.has(u)) note(`${s.id} and ${seen.get(u)} have the same address`); else seen.set(u, s.id); } }

/* ---------------------------------------------------------- 6 elections */
begin('Election results');
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const FILES = [];
for (const [list, dir, where] of [[general, 'ge', (g) => `${g.year}`], [assembly, 'ae', (a) => `${a.u}-${a.key ?? a.year}`]]) for (const g of list) {
  const w = `${dir} ${where(g)}`; const won = g.parties.reduce((s, p) => s + p[2], 0), votes = g.parties.reduce((s, p) => s + p[3], 0), share = g.parties.reduce((s, p) => s + p[4], 0);
  const file = `public/data/${dir}/${where(g)}.json`; if (existsSync(join(ROOT, file))) FILES.push([w, file, g]); else if (dir === 'ge') ok(false, `${file} is missing`); else note(`${w}: only totals, no table of seats`);
  ok(won <= g.seats, `${w}: parties won ${won} of ${g.seats} seats`); ok(new Set(g.parties.map((p) => p[0])).size === g.parties.length, `${w}: a party is listed twice`);
  for (const p of g.parties) if (p[1]) ok(p[2] <= p[1], `${w}: ${p[0]} won ${p[2]} seats and contested ${p[1]}`);
  if (g.extra) { ok(share <= 100.6, `${w}: shares add up to ${share.toFixed(2)}`); continue; }
  if (!g.electors) note(`${w}: the source gives no number of electors`);
  // until 1957 (1960 in Kerala) voters in seats with two or three members had as many votes as there were members
  ok(g.constituencies <= g.seats, `${w}: more constituencies than seats`); if (g.electors) ok(g.valid <= g.electors * (g.year < 1962 ? 3 : 1), `${w}: more votes than electors`);
  ok(votes <= g.valid * 1.0005, `${w}: party votes ${votes} are more than the valid votes ${g.valid}`); ok(share <= 100.6, `${w}: shares add up to ${share.toFixed(2)}`);
  if (won < g.seats) note(`${w}: ${g.seats - won} of ${g.seats} seats have no result in the source`);
  for (const p of g.parties) { if (p[4] == null) { ok(g.note && p[3] === 0, `${w}: ${p[0]} has votes and no share`); continue; } ok(near(p[4], (100 * p[3]) / g.valid, 0.06), `${w}: ${p[0]} share ${p[4]}, votes give ${((100 * p[3]) / g.valid).toFixed(2)}`); }
}
for (const [w, file, g] of FILES) {
  const f = json(file); const seats = (f.pcs ? f.pcs.map((x) => ({ s: x[0], ...x[1] })) : f.acs) ?? []; if (!seats.length) continue;
  const by = new Map(); let contests = 0;
  for (const c of seats) {
    const at = `${w} ${c.s ?? ''} ${c.n} ${c.name}`; contests++;
    ok(c.w.length === (c.k ?? 1), `${at}: ${c.k} seats and ${c.w.length} winners`);
    for (const x of c.w) by.set(x[1], (by.get(x[1]) ?? 0) + 1);
    if (c.r) ok(Math.min(...c.w.map((x) => x[2])) >= c.r[2], `${at}: the runner-up has more votes than the winner`);
    ok(c.w.reduce((s, x) => s + x[2], 0) + (c.r?.[2] ?? 0) <= c.valid + 1, `${at}: more votes than were cast`);
    if (c.r && c.w.length === 1 && c.m != null) ok(c.w[0][2] - c.r[2] === c.m, `${at}: margin ${c.m}, votes give ${c.w[0][2] - c.r[2]}`);
    if (c.k === 1 && c.el) ok(c.valid <= c.el, `${at}: more votes than electors`);
    if (c.to != null) ok(c.to > 0 && c.to <= 100, `${at}: turnout ${c.to}`);
    ok(!/number|seats? ?of|of ?seats/i.test(c.name), `${at}: leftover text in the name`);
    ok(new Set([...c.w, ...(c.r ? [c.r] : [])].map((x) => `${x[0]} ${x[1]} ${x[2]}`)).size === c.w.length + (c.r ? 1 : 0), `${at}: the same candidate is listed twice`);
  }
  unique(`${w} seats`, seats, (c) => `${c.s ?? ''} ${c.n} ${c.name}`);
  ok(contests === g.constituencies, `${w}: ${contests} constituencies in the table, ${g.constituencies} in the summary`);
  // Where the two differ, the page of the election must print the reason (data/curated/assembly-fixes.json).
  const differ = g.parties.filter((p) => (by.get(p[0]) ?? 0) !== p[2]); n += g.parties.length;
  if (differ.length) (g.note ? note : (m) => ok(false, m))(`${w}: party totals and seat table differ for ${differ.map((p) => `${p[0]} (${p[2]}, ${by.get(p[0]) ?? 0})`).join(', ')}${g.note ? '; the page says why' : ''}`);
}

/* --------------------------------------------------------- 7 succession */
begin('Succession in office');
const SINGLE = ['president', 'vice-president', 'prime-minister', 'speaker', 'chief-minister', 'chief-justice', 'attorney-general', 'finance', 'home', 'defence', 'external-affairs', 'lop-lok-sabha', 'lop-rajya-sabha', 'governor'];
const byPost = Map.groupBy(tenures.filter((t) => SINGLE.includes(t.office)), (t) => `${t.office} ${t.unit ?? ''}`.trim());
for (const [post, list] of byPost) {
  const L = list.slice().sort((a, b) => (pad(a.start) < pad(b.start) ? -1 : 1));
  L.forEach((t, i) => {
    const next = L[i + 1]; if (!next) return;
    if (!ok(t.end, `${post}: ${t.person} (${t.start}) has no end date but ${next.person} follows`)) return;
    const over = span(pad(next.start), pad(t.end)); const exact = t.end.length === 10 && next.start.length === 10;
    if (exact && over > 1) (over <= 45 || t.acting || next.acting ? note : (m) => ok(false, m))(`${post}: ${t.person} (to ${t.end}) overlaps ${next.person} (from ${next.start}) by ${over} days`);
  });
}
// One head at a time, except where a ministry was divided into two (part) and for Raj Bahadur, who ran shipping beside a transport minister from 1962 to 1963.
for (const [post, list] of Map.groupBy(heads, (h) => `${h.ministry} ${h.part ?? ''}`.trim())) {
  const L = list.slice().sort((a, b) => (a.start < b.start ? -1 : 1));
  L.forEach((h, i) => { const next = L[i + 1]; if (!next) return; ok(h.end, `ministry ${post}: ${h.person} has no end date but ${next.person} follows`); if (post === 'transport' && next.person === 'raj-bahadur' && next.start === '1962-04-10') return; const over = span(next.start, h.end); ok(over <= 1, `ministry ${post}: ${h.person} (to ${h.end}) overlaps ${next.person} (from ${next.start}) by ${over} days`); });
}
const cms = Map.groupBy(tenures.filter((t) => t.office === 'chief-minister'), (t) => t.unit);
for (const r of rules) for (const t of cms.get(r.unit) ?? []) { const a = pad(t.start) > r.start ? pad(t.start) : r.start, b = pad(t.end ?? TODAY, true) < r.end ? pad(t.end ?? TODAY, true) : r.end; const d = span(a, b); if (d > 1) ok(false, `${r.unit}: ${t.person} (${t.start} to ${t.end}) overlaps central rule (${r.start} to ${r.end}) by ${d} days`); else n++; }
for (const [u, list] of cms) { const L = list.slice().sort((a, b) => (pad(a.start) < pad(b.start) ? -1 : 1)); L.forEach((t, i) => { const nx = L[i + 1]; if (!nx || !t.end || t.end.length < 10 || nx.start.length < 10) return; const gap = span(t.end, nx.start); if (gap <= 7) { n++; return; } const covered = rules.filter((r) => r.unit === u).reduce((s, r) => s + Math.max(0, span(r.start > t.end ? r.start : t.end, r.end < nx.start ? r.end : nx.start)), 0); if (gap - covered > 14) note(`${u}: ${gap - covered} days between ${t.person} (${t.end}) and ${nx.person} (${nx.start}) are not explained by central rule`); else n++; }); }
ok(!tenures.some((t) => ['president', 'prime-minister', 'chief-minister'].includes(t.office) && !t.end && t.unit && units.find((u) => u.id === t.unit).ended), 'a unit that no longer exists has a serving Chief Minister');
for (const u of units.filter((x) => x.assembly && !x.ended)) if (!rules.some((r) => r.unit === u.id && r.end >= TODAY)) ok((cms.get(u.id) ?? []).some((t) => !t.end), `${u.id}: nobody is Chief Minister today`);

/* ------------------------------------------------------------ 8 parties */
begin('Parties');
const runs = new Map(); for (const g of [...general, ...assembly]) for (const p of g.parties) { const r = runs.get(p[0]) ?? [9999, 0]; runs.set(p[0], [Math.min(r[0], g.year), Math.max(r[1], g.year)]); }
for (const p of curated.filter((x) => !['ind', 'oth'].includes(x.id))) {
  for (const k of ['founded', 'ended']) ok(!p[k] || /^\d{4}(-\d\d){0,2}$/.test(p[k]), `${p.id}: ${k} "${p[k]}" is not a date`);
  ok(articleIds.has(`parties/${p.id}`) || (p.note && p.cites?.length), `${p.id}: neither a profile nor a note with a source`);
}
for (const p of curated) { if (['ind', 'oth'].includes(p.id)) continue; const r = runs.get(p.id); if (r && p.founded) ok(r[0] >= Number(p.founded.slice(0, 4)), `${p.id}: contested in ${r[0]}, founded ${p.founded}`); if (r && p.ended) ok(r[1] <= Number(p.ended.slice(0, 4)) + 1, `${p.id}: contested in ${r[1]}, ended ${p.ended}`); if (p.founded && p.ended) ok(p.founded.slice(0, 4) <= p.ended.slice(0, 4), `${p.id}: ended before it was founded`); }
for (const a of articles.filter((x) => x.collection === 'parties')) { ok(/^## How the party describe[sd] itself|^## How (it|they) describe/m.test(a.body), `${a.id}: does not say how the party describes itself`); ok(/^## How others describe/m.test(a.body), `${a.id}: does not say how others describe it`); }

/* ------------------------------------------------------------- 9 images */
begin('Pictures');
const FREE = /^(CC0|CC BY|Public domain|GODL|PD|Attribution|Copyrighted free use|FAL|OGL)/i;
for (const im of images) { const file = join(ROOT, 'public', im.src); if (ok(existsSync(file), `${im.id}: ${im.src} is missing`)) ok(statSync(file).size < 1.5e6, `${im.id}: file is ${(statSync(file).size / 1e6).toFixed(1)} MB`); ok(FREE.test(im.licence), `${im.id}: licence "${im.licence}" is not on the list of free licences`); ok(im.page.startsWith('https://commons.wikimedia.org/'), `${im.id}: no page at Wikimedia Commons`); if (/^CC BY/.test(im.licence)) ok(im.artist?.trim() || im.credit?.trim(), `${im.id}: licence asks for a credit and none is recorded`); if (im.kind === 'archive') { ok(im.alt?.length > 15, `${im.id}: no alternative text`); ok(im.caption?.length > 10, `${im.id}: no caption`); } }
const known = new Set(images.flatMap((i) => [i.src, i.small].filter(Boolean)));
for (const f of [...walk('public/img/people'), ...walk('public/img/archive')]) ok(known.has(f.replace(/^public/, '')), `${f}: picture on disk with no record of its licence`);

/* ----------------------------------------------------------- 10 articles */
begin('Articles');
const LISTS = ['aliases', 'people', 'parties', 'units', 'related', 'further', 'founders', 'leaders', 'known'];
for (const a of articles) {
  if (!ok(a.data, `${a.file}: no front matter`)) continue;
  const account = a.collection === 'state-elections';
  for (const k of account ? ['title', 'verified'] : ['title', 'summary', 'verified']) ok(a.data[k], `${a.file}: no ${k}`);
  for (const k of LISTS) if (a.data[k] != null) ok(Array.isArray(a.data[k]), `${a.file}: ${k} must be a list`);
  const words = a.body.replace(/\[@[^\]]+\]/g, '').split(/\s+/).filter(Boolean).length;
  ok(words >= (account ? 45 : 60), `${a.file}: only ${words} words`);
  if (account) ok(assembly.some((x) => `${x.u}/${x.key ?? x.year}` === a.id), `${a.file}: no such State election in the data`);
  ok(!/\b(lorem ipsum|TODO|TBD|FIXME|coming soon|placeholder|to be added)\b/i.test(a.body), `${a.file}: unfinished text`);
  ok(!/\[\[(?!fact|official|allegation|court|scholarly|described|analysis|position|disputed)/.test(a.body), `${a.file}: unknown evidence label`);
  ok(!/  \n|\t/.test(a.body), `${a.file}: stray spaces`);
}
const need = { states: units.filter((u) => u.kind !== 'former').map((u) => u.id), elections: general.map((g) => String(g.year)), people: [...new Set(tenures.filter((t) => t.office === 'prime-minister').map((t) => t.person)), ...new Set(tenures.filter((t) => t.office === 'president').map((t) => t.person))] };
for (const [c, ids] of Object.entries(need)) for (const id of new Set(ids)) ok(articleIds.has(`${c}/${id}`) || articleIds.has(`${c}/${id === 'kerala' ? 'keralam' : id}`), `${c}/${id}: no article`);

/* ------------------------------------------------------------ 11 hosting */
begin('Hosting limits');
{ const h = readFileSync(join(ROOT, 'public/_headers'), 'utf8').split('\n'); ok(h.filter((l) => /^(\/|https:)/.test(l)).length <= 100, '_headers has more than 100 rules'); ok(h.every((l) => l.length <= 2000), '_headers has a line over 2,000 characters');
  const r = readFileSync(join(ROOT, 'public/_redirects'), 'utf8').split('\n').filter((l) => l.startsWith('/')); ok(r.length <= 2100 && r.every((l) => l.length <= 1000), '_redirects is over the limit'); }
if (existsSync(join(ROOT, 'dist'))) { const files = walk('dist'); const big = files.map((f) => [f, statSync(join(ROOT, f)).size]).sort((a, b) => b[1] - a[1]); ok(files.length <= 20000, `dist has ${files.length} files; the free plan allows 20,000`); ok(big[0][1] <= 25 * 1024 * 1024, `${big[0][0]} is over 25 MiB`); note(`dist has ${files.length} files, ${(big.reduce((s, b) => s + b[1], 0) / 1e6).toFixed(0)} MB; the largest is ${big[0][0]} (${(big[0][1] / 1e6).toFixed(1)} MB)`); }
counts.push([section, n]);

/* -------------------------------------------------------------- report */
for (const [s, c] of counts) { const e = errors.filter((x) => x.startsWith(`${s}:`)).length; console.log(`${e ? '✗' : '✓'} ${s}: ${c.toLocaleString('en-IN')} checks${e ? `, ${e} failed` : ''}`); }
if (process.argv.includes('--notes')) { console.log(`\n${notes.length} notes`); for (const x of notes) console.log(`  · ${x}`); } else console.log(`${notes.length} notes (run with --notes to list them)`);
if (errors.length) { console.log(`\n${errors.length} errors`); for (const x of errors) console.log(`  ✗ ${x}`); process.exitCode = 1; } else console.log('No errors.');
