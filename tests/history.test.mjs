// Facts that must hold whatever is changed: results, office holders and borders checked against published records.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { json, has } from './read.mjs';

const general = json('src/data/elections/general.json'), assembly = json('src/data/elections/assembly.json');
const tenures = json('src/data/tenures.json'), units = json('src/data/units.json'), rules = json('src/data/presidents-rule.json');
const people = new Map(json('src/data/people.json').map((p) => [p.id, p]));
const last = (s) => (s.length === 10 ? s : s.length === 7 ? `${s}-31` : `${s}-12-31`);
/** Everybody who held an office on a day. */
const holder = (office, date, unit) => tenures.filter((t) => t.office === office && t.unit === unit && last(t.start) <= date && (!t.end || last(t.end) > date)).map((t) => t.person);

test('general elections have the official winner and seats', () => {
  const WON = { 1951: ['inc', 364], 1957: ['inc', 371], 1962: ['inc', 361], 1967: ['inc', 283], 1971: ['inc', 352], 1977: ['bld', 295], 1980: ['inc', 353], 1984: ['inc', 414], 1989: ['inc', 197], 1991: ['inc', 244], 1996: ['bjp', 161], 1998: ['bjp', 182], 1999: ['bjp', 182], 2004: ['inc', 145], 2009: ['inc', 206], 2014: ['bjp', 282], 2019: ['bjp', 303], 2024: ['bjp', 240] };
  assert.equal(general.length, Object.keys(WON).length);
  for (const g of general) assert.deepEqual([g.parties[0][0], g.parties[0][2]], WON[g.year], `${g.year}`);
});

test('Prime Ministers on given days', () => {
  for (const [day, who] of [['1947-08-15', 'jawaharlal-nehru'], ['1964-06-01', 'gulzarilal-nanda'], ['1965-09-06', 'lal-bahadur-shastri'], ['1966-01-15', 'gulzarilal-nanda'], ['1975-06-25', 'indira-gandhi'], ['1977-04-01', 'morarji-desai'], ['1979-08-15', 'charan-singh'], ['1984-12-03', 'rajiv-gandhi'], ['1990-08-07', 'v-p-singh'], ['1991-01-01', 'chandra-shekhar'], ['1992-12-06', 'p-v-narasimha-rao'], ['1996-05-20', 'atal-bihari-vajpayee'], ['1996-08-15', 'h-d-deve-gowda'], ['1997-08-15', 'inder-kumar-gujral'], ['1999-07-01', 'atal-bihari-vajpayee'], ['2008-07-22', 'manmohan-singh'], ['2016-11-08', 'narendra-modi'], ['2026-12-01', 'narendra-modi']])
    assert.deepEqual(holder('prime-minister', day), [who], day);
});

test('Presidents on given days', () => {
  for (const [day, who] of [['1950-01-26', 'rajendra-prasad'], ['1962-11-20', 'sarvepalli-radhakrishnan'], ['1969-06-01', 'v-v-giri'], ['1975-06-25', 'fakhruddin-ali-ahmed'], ['1977-03-24', 'b-d-jatti'], ['1987-06-01', 'zail-singh'], ['2002-08-01', 'a-p-j-abdul-kalam'], ['2023-01-01', 'droupadi-murmu']])
    assert.ok(holder('president', day).includes(who), `${day}: ${holder('president', day)}`);
});

test('Chief Ministers on given days', () => {
  for (const [unit, day, who] of [['kerala', '1957-10-01', 'e-m-s-namboodiripad'], ['tamil-nadu', '1967-04-01', 'c-n-annadurai'], ['gujarat', '1975-09-01', 'babubhai-j-patel'], ['west-bengal', '1977-07-01', 'jyoti-basu'], ['andhra-pradesh', '1983-06-01', 'n-t-rama-rao'], ['haryana', '1990-09-01', 'hukam-singh-haryana-politician'], ['uttar-pradesh', '1992-12-01', 'kalyan-singh'], ['uttar-pradesh', '2008-01-01', 'mayawati'], ['bihar', '1997-08-15', 'rabri-devi'], ['sikkim', '1975-06-01', 'kazi-lhendup-dorjee'], ['telangana', '2014-06-02', 'k-chandrashekar-rao'], ['gujarat', '2002-02-27', 'narendra-modi']])
    assert.deepEqual(holder('chief-minister', day, unit), [who], `${unit} ${day}`);
});

test('heads of Union ministries on given days', () => {
  const heads = json('src/data/ministers.json').terms;
  for (const [m, day, who] of [['railways', '1956-11-23', 'lal-bahadur-shastri'], ['law', '1950-01-26', 'b-r-ambedkar'], ['agriculture', '1965-06-01', 'chidambaram-subramaniam'], ['railways', '1974-05-08', 'lalit-narayan-mishra'], ['information', '1975-07-01', 'vidya-charan-shukla'], ['commerce', '1991-07-24', 'p-chidambaram'],
    ['communications', '2008-01-10', 'a-raja'], ['railways', '2010-01-01', 'mamata-banerjee'], ['education', '2026-06-01', 'dharmendra-pradhan'], ['education', '2026-08-01', 'pralhad-joshi'], ['youth-sports', '2013-01-01', 'bhanwar-jitendra-singh'], ['rural-development', '2015-01-01', 'chaudhary-birender-singh']])
    assert.deepEqual(heads.filter((h) => h.ministry === m && h.start <= day && (h.end ?? '9999') > day).map((h) => h.person), [who], `${m} ${day}`);
});

test('people of a similar name are kept apart', () => {
  for (const [unit, day, who] of [['kerala', '2016-01-01', 'p-sathasivam'], ['kerala', '1998-01-01', 'sukhdev-singh-kang'], ['odisha', '1953-01-01', 'fazl-ali'], ['rajasthan', '2000-01-01', 'anshuman-singh'], ['himachal-pradesh', '2005-01-01', 'vishnu-sadashiv-kokje'], ['jharkhand', '2003-01-01', 'rama-jois'], ['andhra-pradesh', '2024-01-01', 'syed-abdul-nazeer'], ['delhi', '1991-06-01', 'markandey-singh']])
    assert.deepEqual(holder('governor', day, unit), [who], `Governor of ${unit}, ${day}`);
  assert.equal(people.get('babubhai-j-patel').born.slice(0, 4), '1911');
  assert.equal(people.get('mata-prasad').img, undefined, 'the picture of an official of the same name must not be used');
});

test('no State appears before it existed', () => {
  const first = { 'andhra-pradesh': 1957, gujarat: 1962, maharashtra: 1962, nagaland: 1964, haryana: 1967, meghalaya: 1972, chhattisgarh: 2003, uttarakhand: 2002, jharkhand: 2005, telangana: 2014 };
  for (const [u, y] of Object.entries(first)) assert.equal(Math.min(...assembly.filter((a) => a.u === u).map((a) => a.year)), y, u);
  for (const [u, end] of [['bombay-state', 1957], ['madras-state', 1951], ['hyderabad-state', 1951], ['pepsu', 1954]]) assert.equal(Math.max(...assembly.filter((a) => a.u === u).map((a) => a.year)), end, u);
  assert.ok(!general.find((g) => g.year === 1998).parties.some((p) => p[0] === 'ysrcp'));
});

test('States and Union Territories of today', () => {
  const now = units.filter((u) => u.kind !== 'former');
  assert.equal(now.filter((u) => u.kind === 'state').length, 28); assert.equal(now.filter((u) => u.kind === 'ut').length, 8);
  const S = (id) => units.find((u) => u.id === id).formed;
  assert.equal(S('telangana'), '2014-06-02'); assert.equal(S('ladakh'), '2019-10-31'); assert.equal(S('jharkhand'), '2000-11-15'); assert.equal(S('haryana'), '1966-11-01');
});

test('central rule: the first spell and Punjab at its longest', () => {
  assert.equal(rules.map((r) => [r.start, r.unit]).sort()[0].join(' '), '1951-06-20 punjab');
  assert.ok(rules.some((r) => r.unit === 'punjab' && r.start === '1987-05-11'), 'Punjab 1987');
  assert.ok(rules.every((r) => r.start < r.end));
});

test('two-member seats name the member elected to the reserved seat', () => {
  const winners = (file, n) => json(`public/data/ae/${file}.json`).acs.find((s) => s.n === n).w.map((w) => `${w[0]} ${w[1]}`);
  // Perambur 1957: Sathiavani Muthu came third and won the reserved seat
  assert.ok(winners('tamil-nadu-1957', 4).some((w) => /^Sath.*muthu ind$/i.test(w)), winners('tamil-nadu-1957', 4).join('; '));
  assert.ok(winners('bihar-1951', 55).some((w) => /^Devi ?dayal Ram socialist$/i.test(w)), winners('bihar-1951', 55).join('; '));
  for (const [u, y, seats] of [['uttar-pradesh', 1951, 430], ['bihar', 1951, 330], ['punjab', 1951, 126], ['madhya-pradesh', 1957, 288], ['bombay-state', 1951, 317]]) {
    const f = json(`public/data/ae/${u}-${y}.json`); assert.equal(f.acs.reduce((s, c) => s + c.w.length, 0), seats, `${u} ${y}`);
  }
});

test('constitutional amendments run from 1 to 107 without a gap', () => {
  const a = json('src/data/amendments.json'); assert.deepEqual(a.map((x) => x.no), Array.from({ length: 107 }, (_, i) => i + 1));
});

test('a portrait is shown only with a recorded licence', () => {
  const images = new Set(json('src/data/images.json').map((i) => i.src));
  for (const p of people.values()) if (p.img) { assert.ok(images.has(p.img), `${p.id}: ${p.img} has no licence record`); assert.ok(has(`public${p.img}`), `${p.id}: file missing`); }
});
