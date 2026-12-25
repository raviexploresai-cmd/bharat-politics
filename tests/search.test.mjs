// The search list the browser downloads: common questions must lead to the right page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build, search } from '../src/lib/search-core.ts';
import { json, needsBuild } from './read.mjs';

const WANT = {
  'emergency': '/history/emergency/', '1975 emergency': '/history/emergency/', 'indira gandhi': '/people/indira-gandhi/', 'nehru': '/people/jawaharlal-nehru/', 'ntr': '/people/n-t-rama-rao/', 'vajpayee': '/people/atal-bihari-vajpayee/',
  'kesavananda': '/judiciary/cases/kesavananda-bharati/', 'basic structure': '/constitution/basic-structure/', '42nd amendment': '/constitution/amendments/#a42', 'article 370': '/history/article-370/', 'anti defection': '/history/anti-defection-law/',
  'bjp': '/parties/bjp/', 'congress party': '/parties/inc/', 'trinamool': '/parties/aitc/', 'dmk': '/parties/dmk/', 'cpim': '/parties/cpim/', 'aam aadmi party': '/parties/aap/',
  'keralam': '/states/kerala/', 'orissa': '/states/odisha/', 'pondicherry': '/states/puducherry/', 'uttar pradesh': '/states/uttar-pradesh/', 'mandal': '/history/mandal-commission/', 'gst': '/policies/gst/', 'aadhaar': '/policies/aadhaar/',
  'bangladesh war': '/history/bangladesh-war/', 'naxalites': '/movements/naxalism/', 'kargil': '/history/kargil-war/', 'demonetization': '/history/demonetisation/', 'babri masjid': '/history/babri-demolition/', '1977 election': '/elections/general/1977/', '2024 lok sabha': '/elections/general/2024/',
  'manmohan sing': '/people/manmohan-singh/', 'ambedkar': '/people/b-r-ambedkar/', 'governor': '/constitution/governor/', 'atlas': '/atlas/', 'sources': '/about/sources/',
};
test('search finds the expected page among the first three results', { skip: needsBuild }, () => {
  const ix = build(json('dist/data/search.json')); const bad = [];
  for (const [q, url] of Object.entries(WANT)) { const got = search(ix, q, { limit: 3 }).hits.map((h) => h.row[1]); if (!got.includes(url)) bad.push(`"${q}" → ${got.join(', ') || 'nothing'} (wanted ${url})`); }
  assert.deepEqual(bad, []);
});
test('every address in the search list is a page of the site', { skip: needsBuild }, async () => {
  const { has } = await import('./read.mjs');
  const bad = json('dist/data/search.json').map((r) => r[1].split('#')[0].split('?')[0]).filter((u) => !has(`dist${u}index.html`));
  assert.deepEqual([...new Set(bad)].slice(0, 5), []);
});
