/** What the front page shows. Only ids and dates live here: every title, summary and figure comes from the page or table it points to. */
export const HERO = ['mountbatten-swears-nehru', 'nehru-signs-constitution', 'surrender-1971', 'old-parliament', 'farmers-2020', 'new-parliament'];

export const MAP_DATES = [
  { date: '1957-06-01', text: 'Congress led almost every state. Kerala had just elected a Communist government.' },
  { date: '1977-08-01', text: 'After the Emergency, the Janata Party and its allies governed most of the north.' },
  { date: '1997-06-01', text: 'Regional parties and coalitions had spread across the country.' },
  { date: '2026-12-24', text: 'The BJP leads more than half of the governments. Congress, with four, is next.' },
];

export const TURNING: [number, string][] = [
  [1947, 'history/partition-and-integration'], [1956, 'history/states-reorganisation'], [1967, 'history/fourth-general-elections-1967'], [1969, 'history/congress-split'], [1975, 'history/emergency'],
  [1984, 'history/assassination-of-indira-gandhi'], [1990, 'history/mandal-commission'], [1991, 'history/economic-liberalisation'], [1992, 'history/babri-demolition'], [2019, 'history/article-370'],
];

export const LAWS = [
  'policies/reservations', 'policies/hindu-code-bills', 'policies/citizenship', 'policies/environment-protection', 'policies/atrocities-act', 'policies/right-to-information',
  'policies/mgnrega', 'policies/forest-rights', 'policies/right-to-education', 'policies/gst', 'policies/labour-codes', 'policies/criminal-law-2023',
];

export const MOVEMENTS = [
  { photo: 'vinoba-bhave-1951', page: 'movements/land-and-tenancy' }, { photo: 'hutatma-chowk', page: 'movements/statehood-movements' }, { photo: 'assam-students', page: 'movements/student-movements' },
  { photo: 'chipko-2004', page: 'movements/environmental-movements' }, { photo: 'hazare-2011', page: 'movements/anti-corruption' }, { photo: 'farmers-2020', page: 'movements/farmers-movements' },
];

export const PHOTOGRAPHS = ['refugee-train', 'ambedkar-presents-draft', 'gandhi-funeral', 'bandung-1955', 'indira-johnson-1966', 'aryabhata-1975', 'amul-trinity', 'chandigarh-assembly', 'evm-vvpat', 'shaheen-bagh-2020', 'chandrayaan-3'];

export const PAIRS: [number, number, string][] = [
  [1984, 1989, 'The largest majority, then a hung house'], [2004, 2014, 'From coalition to a single-party majority'], [2014, 2019, 'A majority repeated'], [2019, 2024, 'A majority lost'],
];

export const STATES = ['kerala', 'tamil-nadu', 'west-bengal', 'uttar-pradesh', 'jammu-and-kashmir', 'nagaland', 'maharashtra', 'punjab'];
