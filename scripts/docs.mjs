// Writes the three registers that are lists of what is in the data, and the block of counts in README.md and PROJECT_STATUS.md.
//   node scripts/docs.mjs           writes the files
//   node scripts/docs.mjs --check   only compares, and fails if one of them is out of date (npm test runs this)
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { maker } from '../src/lib/credit.ts';

const check = process.argv.includes('--check');
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const data = (f) => JSON.parse(read(`src/data/${f}.json`));
const list = (dir) => (existsSync(new URL(`../${dir}`, import.meta.url)) ? readdirSync(new URL(`../${dir}`, import.meta.url)) : []);
const n = (x) => x.toLocaleString('en-IN');
const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/([|<>[\]_*`])/g, '\\$1').trim();
const table = (head, rows, right = []) => [`| ${head.join(' | ')} |`, `|${head.map((_, i) => (right.includes(i) ? '--:' : '---')).join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const count = (l, key) => Object.entries(l.reduce((m, x) => ({ ...m, [key(x)]: (m[key(x)] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
const by = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const made = '<!-- Written by scripts/docs.mjs from the data. Do not edit by hand: change the data and run "npm run docs". -->';

const images = data('images'), sources = data('sources'), units = data('units'), assembly = data('elections/assembly'), general = data('elections/general'), dates = data('elections/assembly-dates');
const tenures = data('tenures'), events = data('events'), rules = data('presidents-rule'), coalitions = data('coalitions'), income = data('state-economy').units, parties = data('parties'), people = data('people'), meta = data('meta');
const articles = (c) => list(`src/content/${c}`).filter((f) => f.endsWith('.md')).length;
/** State elections whose page has a written account: src/content/state-elections/<unit>/<key>.md */
const accounts = list('src/content/state-elections').flatMap((u) => list(`src/content/state-elections/${u}`)).filter((f) => f.endsWith('.md')).length;
const key = (a) => `${a.u}-${a.key ?? a.year}`;
const seats = Object.fromEntries(list('public/data/ae').map((f) => [f.slice(0, -5), JSON.parse(read(`public/data/ae/${f}`))]));

/* ---------- pictures ---------- */
const licence = (i) => (i.licenceUrl ? `[${cell(i.licence)}](${i.licenceUrl})` : cell(i.licence));
const original = (i) => `[${cell(i.file)}](${i.page.replace(/\(/g, '%28').replace(/\)/g, '%29')})`;
const archive = images.filter((i) => i.kind === 'archive').sort((a, b) => by(a.date, b.date)), portraits = images.filter((i) => i.kind !== 'archive').sort((a, b) => by(a.subject, b.subject));
const IMAGES = `# Image attribution

${made}

All ${n(images.length)} pictures on the site come from Wikimedia Commons. This list gives the maker, the licence and the original of each. The same list, with a search box, is on the site at \`/about/licences/\`.

## Rules followed

* The licence of each picture was read from its own page on Commons on 24 December 2026. A photograph was not taken to be free because it was on a government website or on the web.
* Pictures of the Government of India are used under the Government Open Data Licence only where Commons records that the release covers them.
* Pictures were made smaller and saved as WebP. ${images.filter((i) => i.cropped).length} portraits were also cropped to one person and are marked "cropped". Nothing else was changed. Copies of pictures under a share-alike licence carry the licence of the original.
* No picture was made or altered by an image generator. A person with no freely licensed photograph is shown by initials.
* Two portraits are under the GNU Free Documentation Licence 1.2 only, which asks anyone who reuses them to pass on the text of that licence.
* The licence of a photograph covers copyright. It does not cover the personality rights of the person shown, so check those before any commercial use.

If you hold the rights to a picture here and think that its licence on Commons is wrong, please open an issue and it will be taken down while the matter is checked.

## By licence

${table(['Licence', 'Pictures'], count(images, (i) => i.licence).map(([k, v]) => [cell(k), n(v)]), [1])}

## Historical photographs (${archive.length})

${table(['Date', 'Photograph', 'Made by', 'Licence', 'Original'], archive.map((i) => [cell(i.date), `${cell(i.caption)}${i.cropped ? ' (cropped)' : ''}`, cell(maker(i.artist) || 'Not recorded'), licence(i), original(i)]))}

## Portraits (${portraits.length})

${table(['Person', 'Made by', 'Licence', 'Original'], portraits.map((i) => [`${cell(i.subject)}${i.cropped ? ' (cropped)' : ''}`, cell(maker(i.artist) || 'Not recorded'), licence(i), original(i)]))}
`;

/* ---------- sources ---------- */
const KIND = {
  law: 'Constitution and Acts', judgment: 'Judgments', document: 'Historical documents', official: 'Official statements and publications', report: 'Reports', data: 'Open data', paper: 'Academic papers', book: 'Books',
  'law-report': 'Law reports', analysis: 'Analysis', magazine: 'Magazines', news: 'News',
};
const listed = sources.filter((s) => !['eci', 'encyclopedia'].includes(s.kind)), wiki = sources.filter((s) => s.kind === 'encyclopedia').sort((a, b) => by(a.title, b.title)), eci = sources.filter((s) => s.kind === 'eci');
const missing = [...new Set(listed.map((s) => s.kind))].filter((k) => !KIND[k]);
if (missing.length) throw new Error(`Give these kinds of source a heading in scripts/docs.mjs: ${missing}`);
const line = (s) => `* ${s.url ? `[${cell(s.title)}](${s.url.replace(/\(/g, '%28').replace(/\)/g, '%29')})` : cell(s.title)}. ${[s.author, s.publisher, s.date].filter(Boolean).map(cell).join(', ')}. Read ${s.accessed}.${s.note ? ` ${cell(s.note)}` : ''} \`${s.id}\``;
const states = Object.fromEntries(units.map((u) => [u.id, u.name]));
const reports = count(assembly.filter((a) => a.source), (a) => a.u).map(([u]) => u).sort((a, b) => by(states[a], states[b])).map((u) => [cell(states[u]), assembly.filter((a) => a.u === u && a.source).map((a) => `[${a.label ?? a.year}](${a.source.replace(/ /g, '%20')})`).join(', ')]);
const SOURCES = `# Source register

${made}

The site cites ${n(sources.length)} sources. Each numbered reference on a page leads to one of them. The same register, with a search box, is on the site at \`/about/sources/\`, and in machine-readable form in [src/data/sources.json](src/data/sources.json). [POLITICAL_RESEARCH_STANDARDS.md](POLITICAL_RESEARCH_STANDARDS.md) explains how sources were ranked and what is still weak.

${table(['Kind', 'Sources'], [...Object.entries(KIND).map(([k, t]) => [t, n(sources.filter((s) => s.kind === k).length)]), ['Election Commission reports', n(eci.length)], ['Encyclopaedia articles', n(wiki.length)], ['**All**', `**${n(sources.length)}**`]], [1])}

The code at the end of an entry is the one used in the text, as in \`[@constitution-text]\`.

${Object.entries(KIND).map(([k, t]) => `## ${t}\n\n${listed.filter((s) => s.kind === k).sort((a, b) => by(a.title, b.title)).map(line).join('\n')}`).join('\n\n')}

## Election Commission reports

The Commission's website could not be opened from the machine on which the site was built. Its statistical reports were read in open transcriptions, listed under "Open data" above. Each link below is the address of the report that the transcription gives as its source.

**General elections:** ${general.map((g) => `[${g.year === 1951 ? '1951–52' : g.year}](${g.source.replace(/ /g, '%20')})`).join(', ')}.

${table(['State', 'Assembly elections'], reports)}

## Encyclopaedia articles

These ${n(wiki.length)} articles of English Wikipedia were read in a copy of ${n(358230)} articles about India, dated 13 May 2026, unless a note says otherwise. The number is the revision that was read: open \`https://en.wikipedia.org/w/index.php?oldid=NUMBER\` to see the same text.

${wiki.map((s) => `${cell(s.title)} ${/oldid=(\d+)/.exec(s.url)?.[1] ?? `([read on the web](${s.url}), ${s.accessed})`}`).join('; ')}.
`;

/* ---------- states ---------- */
const years = (l) => l.map((a) => a.label ?? (a.year === 1951 ? '1951–52' : a.year)).join(', ');
const words = (id) => { const f = `src/content/states/${id}.md`; return existsSync(new URL(`../${f}`, import.meta.url)) ? read(f).split('---').slice(2).join('---').replace(/\[@[^\]]*\]/g, '').split(/\s+/).filter(Boolean).length : 0; };
const row = (u) => {
  const ae = assembly.filter((a) => a.u === u.id), f = ae.map((a) => seats[key(a)]);
  return { u, ae, full: f.filter((x) => x?.acs?.length).length, map: f.filter((x) => x?.map).length, dated: ae.filter((a) => dates[key(a)]).length, cm: tenures.filter((t) => t.office === 'chief-minister' && t.unit === u.id), gov: tenures.filter((t) => t.office === 'governor' && t.unit === u.id), pr: rules.filter((r) => r.unit === u.id).length, ev: events.filter((e) => e.units?.includes(u.id)).length, co: (coalitions[u.id] ?? []).length, inc: u.id in income };
};
const now = units.filter((u) => u.kind !== 'former').map(row), then = units.filter((u) => u.kind === 'former').map(row);
const dash = (x) => (x ? n(x) : '–');
const sum = (l, f) => n(l.reduce((a, r) => a + f(r), 0));
const gaps = now.concat(then).map((r) => {
  const g = [], raw = r.ae.filter((a) => !seats[key(a)]?.acs?.length), nomap = r.ae.filter((a) => a.year >= 1977 && seats[key(a)]?.acs?.length && !seats[key(a)]?.map), nodate = r.ae.filter((a) => !dates[key(a)]);
  if (raw.length) g.push(`party totals only: ${years(raw)}`);
  if (nomap.length) g.push(`no map: ${years(nomap)}`);
  if (nodate.length) g.push(`no polling date: ${years(nodate)}`);
  if (r.u.kind !== 'former' && !r.inc) g.push('no income series');
  return g.length ? `* **${r.u.name}**: ${g.join('; ')}.` : '';
}).filter(Boolean);
const STATES = `# State coverage matrix

${made}

What the site holds for each of the 28 states, 8 Union Territories and ${then.length} former units, counted from the data on ${meta.verified}. A dash means that there is nothing to record or that nothing was found; the list of gaps under the tables says which.

* **Article**: words in the written political history.
* **Elections**: Assembly elections with party totals. **Seat by seat**: those with every candidate or the winner and runner-up in each seat. **Mapped**: those that can be shown on a map of constituencies. **Dated**: those with a polling date.
* **Chief Ministers**, **Governors**: terms of office, including Lieutenant Governors and Administrators. **Central rule**: spells of President's Rule or its equivalent. The Chief Ministers and Governors of Madras State are listed with those of Tamil Nadu.
* **Events**: entries on the timeline. **Coalitions**: ministries with more than one party, or outside support.

## States and Union Territories today

${table(['State or territory', 'Formed', 'Article', 'Elections', 'First', 'Seat by seat', 'Mapped', 'Dated', 'Chief Ministers', 'Governors', 'Central rule', 'Events', 'Coalitions', 'Income since 1960'],
    now.map((r) => [cell(r.u.name) + (r.u.kind === 'ut' ? ' (UT)' : ''), r.u.formed, dash(words(r.u.id)), dash(r.ae.length), r.ae.length ? Math.min(...r.ae.map((a) => a.year)) : '–', dash(r.full), dash(r.map), dash(r.dated), dash(r.cm.length), dash(r.gov.length), dash(r.pr), dash(r.ev), dash(r.co), r.inc ? 'yes' : 'no'])
      .concat([['**All**', '', `**${sum(now, (r) => words(r.u.id))}**`, `**${sum(now, (r) => r.ae.length)}**`, '', `**${sum(now, (r) => r.full)}**`, `**${sum(now, (r) => r.map)}**`, `**${sum(now, (r) => r.dated)}**`, `**${sum(now, (r) => r.cm.length)}**`, `**${sum(now, (r) => r.gov.length)}**`, `**${sum(now, (r) => r.pr)}**`, '', `**${sum(now, (r) => r.co)}**`, `**${now.filter((r) => r.inc).length}**`]]), [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])}

An event can belong to more than one state, so events are not added up.

## Former states and territories

These have a page with their dates, successors, elections and heads of government. Their history is told in the articles of the states that took their place.

${table(['Former unit', 'From', 'To', 'Became part of', 'Elections', 'Seat by seat', 'Chief Ministers', 'Governors', 'Central rule'],
    then.map((r) => [cell(r.u.name), r.u.formed, r.u.ended, (r.u.into ?? []).map((i) => cell(states[i])).join(', '), r.ae.length ? years(r.ae) : '–', dash(r.full), dash(r.cm.length), dash(r.gov.length), dash(r.pr)]), [5, 6, 7, 8])}

## Gaps by state

Maps cannot be drawn for any election before 1977, because no open file has the older boundaries. The gaps below are in addition to that.

${gaps.join('\n')}

## Not covered for any state

* Ministers other than Chief Ministers, and members of the Assemblies after they were elected.
* By-elections.
* Municipal and panchayat elections, which are described in the articles but have no tables.
* District-level political history as a table. Some articles tell it in the text.
* The Rajpramukhs and Chief Commissioners of most former units.
`;

/* ---------- counts ---------- */
const named = Object.entries(parties).filter(([id, p]) => !p.auto && !['ind', 'oth'].includes(id));
const COUNTS = [
  ['General elections, 1951–52 to 2024', `${general.length}, with the winner and runner-up in every seat`],
  ['State elections, 1951–52 to 2026', `${assembly.length}, of which ${Object.values(seats).filter((s) => s.acs?.length).length} seat by seat and ${accounts === assembly.length ? 'all' : accounts} with a written account of what happened`],
  ['States and Union Territories', `${now.length} with a written history, and ${then.length} former units with their dates, elections and governments`],
  ['Terms of office since 1947', `${n(tenures.length)}, of which ${n(tenures.filter((t) => t.office === 'chief-minister').length)} of Chief Ministers and ${n(tenures.filter((t) => t.office === 'governor').length)} of Governors`],
  ['Heads of other Union ministries', `${n(data('ministers').terms.length)} terms in ${data('ministers').ministries.length} ministries, from railways to culture`],
  ['People', `${n(people.length)} with offices and dates, of whom ${n(articles('people'))} have a written biography`],
  ['Parties', `${named.length} with a page: ${articles('parties')} written profiles and ${named.length - articles('parties')} short notes`],
  ['Timeline', `${n(events.length)} events, ${events.filter((e) => e.local).length} of them in the states`],
  ['Constitution', `${articles('constitution')} topics, all ${data('amendments').length} amendments and ${articles('cases')} judgments`],
  ['Articles on history, policy, movements and ideas', `${articles('history')} on national history, ${articles('policies')} on policies and laws, ${articles('movements')} on movements, ${articles('ideologies')} on ideologies`],
  ['Parliament, Centre–state relations, developments since 2024', `${articles('parliament')}, ${articles('centre-state')} and ${articles('contemporary')} articles`],
  ['Archive', `${articles('documents')} documents and ${archive.length} photographs`],
  ['Pictures', `${n(images.length)}, each with its maker and licence`],
  ['Sources', n(sources.length)],
];
const block = `<!-- counts:start -->\n${table(['', 'On the site'], COUNTS.map(([a, b]) => [a, b]))}\n<!-- counts:end -->`;

const files = { 'IMAGE_ATTRIBUTION.md': IMAGES, 'SOURCE_REGISTER.md': SOURCES, 'STATE_COVERAGE_MATRIX.md': STATES };
for (const f of ['README.md', 'PROJECT_STATUS.md']) if (existsSync(new URL(`../${f}`, import.meta.url)) && read(f).includes('<!-- counts:start -->')) files[f] = read(f).replace(/<!-- counts:start -->[\s\S]*?<!-- counts:end -->/, () => block);
const stale = Object.entries(files).filter(([f, t]) => !existsSync(new URL(`../${f}`, import.meta.url)) || read(f) !== t);
if (check) {
  if (stale.length) { console.error(`Out of date: ${stale.map(([f]) => f).join(', ')}. Run "npm run docs".`); process.exit(1); }
  console.log('The registers match the data.');
} else for (const [f, t] of Object.entries(files)) { writeFileSync(new URL(`../${f}`, import.meta.url), t); console.log(f, `${Math.round(Buffer.byteLength(t) / 1024)} KB`); }
