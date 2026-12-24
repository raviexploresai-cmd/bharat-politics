import { general, party, terms, person, type GE } from './data';
import { geLabel } from './format';

/** Polling months, first sitting and dissolution of each Lok Sabha (from the list in Wikipedia, "Lok Sabha"). */
export const GE_META: Record<number, { polls: string; first: string; dissolved?: string }> = {
  1951: { polls: 'October 1951 – February 1952', first: '1952-05-13', dissolved: '1957-04-04' },
  1957: { polls: 'February – March 1957', first: '1957-05-10', dissolved: '1962-03-31' },
  1962: { polls: 'February 1962', first: '1962-04-16', dissolved: '1967-03-03' },
  1967: { polls: 'February 1967', first: '1967-03-16', dissolved: '1970-12-27' },
  1971: { polls: 'March 1971', first: '1971-03-19', dissolved: '1977-01-18' },
  1977: { polls: 'March 1977', first: '1977-03-25', dissolved: '1979-08-22' },
  1980: { polls: 'January 1980', first: '1980-01-21', dissolved: '1984-12-31' },
  1984: { polls: 'December 1984', first: '1985-01-15', dissolved: '1989-11-27' },
  1989: { polls: 'November 1989', first: '1989-12-18', dissolved: '1991-03-13' },
  1991: { polls: 'May – June 1991', first: '1991-07-09', dissolved: '1996-05-10' },
  1996: { polls: 'April – May 1996', first: '1996-05-22', dissolved: '1997-12-04' },
  1998: { polls: 'February 1998', first: '1998-03-23', dissolved: '1999-04-26' },
  1999: { polls: 'September – October 1999', first: '1999-10-20', dissolved: '2004-02-06' },
  2004: { polls: 'April – May 2004', first: '2004-06-02', dissolved: '2009-05-18' },
  2009: { polls: 'April – May 2009', first: '2009-06-01', dissolved: '2014-05-18' },
  2014: { polls: 'April – May 2014', first: '2014-06-04', dissolved: '2019-05-24' },
  2019: { polls: 'April – May 2019', first: '2019-06-17', dissolved: '2024-06-05' },
  2024: { polls: 'April – June 2024', first: '2024-06-24' },
};

/** Published alliance totals. `when` says whether the parties agreed before or after voting. */
export const ALLIANCES: Record<number, { name: string; seats: number; when: 'before' | 'after'; lead: string; note?: string }[]> = {
  1977: [{ name: 'Janata Party and allies', seats: 295, when: 'before', lead: 'janata', note: 'seats won on the Bharatiya Lok Dal symbol' }],
  1989: [{ name: 'National Front', seats: 146, when: 'before', lead: 'janata-dal', note: 'supported from outside by the BJP and the Left' }],
  2004: [{ name: 'Congress and allies (later the UPA)', seats: 218, when: 'before', lead: 'inc' }, { name: 'National Democratic Alliance', seats: 181, when: 'before', lead: 'bjp' }, { name: 'Left Front', seats: 59, when: 'after', lead: 'cpim', note: 'outside support to the UPA' }],
  2009: [{ name: 'United Progressive Alliance', seats: 262, when: 'before', lead: 'inc' }, { name: 'National Democratic Alliance', seats: 159, when: 'before', lead: 'bjp' }, { name: 'Third Front', seats: 79, when: 'before', lead: 'cpim' }],
  2014: [{ name: 'National Democratic Alliance', seats: 336, when: 'before', lead: 'bjp' }, { name: 'United Progressive Alliance', seats: 60, when: 'before', lead: 'inc' }],
  2019: [{ name: 'National Democratic Alliance', seats: 353, when: 'before', lead: 'bjp' }, { name: 'United Progressive Alliance', seats: 91, when: 'before', lead: 'inc' }],
  2024: [{ name: 'National Democratic Alliance', seats: 293, when: 'before', lead: 'bjp' }, { name: 'INDIA', seats: 234, when: 'before', lead: 'inc' }],
};

/** Largest parties as chart groups, with everything else folded into two lines. */
export function groups(g: GE, top = 7) {
  const real = g.parties.filter((p) => p[2] > 0 && p[0] !== 'ind');
  const ind = g.parties.find((p) => p[0] === 'ind');
  const head = real.slice(0, top).map((p) => ({ id: p[0], abbr: party(p[0]).abbr || party(p[0]).name, name: party(p[0]).name, color: party(p[0]).color, seats: p[2] }));
  const rest = real.slice(top).reduce((a, p) => a + p[2], 0);
  if (rest) head.push({ id: '_rest', abbr: 'Others', name: 'Other parties', color: '#8f8a80', seats: rest });
  if (ind && ind[2]) head.push({ id: 'ind', abbr: 'Independents', name: 'Independents', color: '#cfc6b2', seats: ind[2] });
  return head;
}

/** Prime Ministers who held office during a given Lok Sabha, in order, each once. */
export function primeMinisters(year: number) {
  const { first, dissolved = '9999' } = GE_META[year];
  const seen = new Set<string>();
  return terms('prime-minister')
    .filter((t) => t.start < dissolved && (t.end ?? '9999') > first && !(seen.has(t.person) || !seen.add(t.person)))
    .map((t) => ({ ...t, name: person(t.person).name }));
}

/** Laakso–Taagepera effective number of parties, by seats or by votes. */
export function effective(g: GE, by: 'seats' | 'votes') {
  const k = by === 'seats' ? 2 : 3;
  const tot = by === 'seats' ? g.seats : g.valid;
  const s = g.parties.filter((p) => p[0] !== 'ind').reduce((a, p) => a + ((p[k] as number) / tot) ** 2, 0);
  return 1 / s;
}

export const chamber = (g: GE, top = 7) => {
  const lead = g.parties.find((p) => p[0] !== 'ind')!;
  const half = Math.floor(g.seats / 2) + 1;
  const pms = primeMinisters(g.year).map((t) => t.name + (t.acting ? ' (acting)' : ''));
  const nm = party(lead[0]).name;
  return {
    year: g.year, label: geLabel(g.year), seats: g.seats, groups: groups(g, top),
    note: `${nm} won ${lead[2]} seats, ${lead[2] >= half ? 'a majority on its own' : `${half - lead[2]} short of a majority`}. ${pms.length > 1 ? 'Prime Ministers during this Lok Sabha' : 'Prime Minister'}: ${pms.join(', ')}.`,
  };
};
