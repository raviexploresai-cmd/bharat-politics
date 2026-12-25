/** The twenty sections of the site, grouped for the menu, the footer and breadcrumbs. */
export interface Section { title: string; href: string; about: string }
export interface Group { id: string; title: string; items: Section[] }

export const groups: Group[] = [
  {
    id: 'history', title: 'History',
    items: [
      { title: "India's Political Timeline", href: '/timeline/', about: 'Every major event since 1947, by year, state and theme' },
      { title: 'Eras of national politics', href: '/history/', about: 'Nine chapters, from Partition to the present' },
      { title: 'Contemporary Developments', href: '/contemporary/', about: 'Events since 2024, each with its source and date' },
      { title: 'Historical Documents', href: '/archive/', about: 'Archival photographs, texts and official records' },
    ],
  },
  {
    id: 'elections', title: 'Elections',
    items: [
      { title: 'General Elections', href: '/elections/general/', about: 'All 18 Lok Sabha elections, seat by seat' },
      { title: 'State Assembly elections', href: '/elections/states/', about: 'More than 400 elections since 1951' },
      { title: 'Constituencies', href: '/elections/constituencies/', about: 'Every winner of every Lok Sabha seat' },
      { title: 'Compare elections', href: '/elections/compare/', about: 'Seats, votes and swings between two years' },
      { title: 'Party performance', href: '/data/parties/', about: 'How any party has fared over time' },
    ],
  },
  {
    id: 'states', title: 'States',
    items: [
      { title: 'State Politics', href: '/states/', about: 'Portals for 28 states and 8 Union Territories' },
      { title: 'Chief Ministers', href: '/chief-ministers/', about: 'Everyone who has led a state government' },
      { title: 'Centre-State Relations', href: '/centre-state/', about: 'Federalism, Governors, finance and disputes' },
      { title: "President's Rule", href: '/centre-state/presidents-rule/', about: 'Every proclamation, with dates and grounds' },
    ],
  },
  {
    id: 'people', title: 'People and parties',
    items: [
      { title: 'Prime Ministers', href: '/prime-ministers/', about: 'Everyone who has led the Union government since 1947' },
      { title: 'Presidents', href: '/presidents/', about: 'Heads of state from 1950' },
      { title: 'Political Parties', href: '/parties/', about: 'National, state and vanished parties' },
      { title: 'Political Personalities', href: '/people/', about: 'Ministers, Governors, Speakers, judges and campaigners' },
    ],
  },
  {
    id: 'institutions', title: 'Institutions',
    items: [
      { title: 'Constitution', href: '/constitution/', about: 'How it was made, what it says, how it has changed' },
      { title: 'Constitutional amendments', href: '/constitution/amendments/', about: 'Every amendment since 1951' },
      { title: 'Parliament', href: '/parliament/', about: 'Lok Sabhas, sessions, motions and officers' },
      { title: 'Judiciary', href: '/judiciary/', about: 'Landmark judgments and the courts' },
    ],
  },
  {
    id: 'policy', title: 'Policy and movements',
    items: [
      { title: 'Government Policies', href: '/policies/', about: 'What was announced, enacted and carried out' },
      { title: 'Political Movements', href: '/movements/', about: 'Language, land, caste, labour and rights' },
      { title: 'Political ideologies', href: '/ideologies/', about: 'Currents of political thought, their claims and their critics' },
      { title: 'Compare governments', href: '/data/governments/', about: 'Terms, majorities, laws and economy side by side' },
    ],
  },
  {
    id: 'atlas', title: 'Atlas and data',
    items: [
      { title: 'Political Atlas', href: '/atlas/', about: 'The map of India in any year since 1947' },
      { title: 'Political Data Explorer', href: '/data/', about: 'National dashboard and downloadable tables' },
      { title: 'Government tenures', href: '/data/tenures/', about: 'Who governed where, on one timeline' },
      { title: 'Comparison tool', href: '/data/compare/', about: 'States, parties and leaders side by side' },
    ],
  },
];

export const about: Section[] = [
  { title: 'About and Research Methodology', href: '/about/', about: 'What this is, how it is researched, what is missing' },
  { title: 'Sources', href: '/about/sources/', about: 'Every source used, with the date it was read' },
  { title: 'Neutrality and labels', href: '/about/neutrality/', about: 'How disputed matters are handled' },
  { title: 'Data and image licences', href: '/about/licences/', about: 'Who made the maps, data and photographs' },
  { title: 'Coverage and gaps', href: '/about/coverage/', about: 'What is complete, partial and planned' },
];

export const allSections = [...groups.flatMap((g) => g.items), ...about];
export const sectionFor = (path: string) =>
  allSections.filter((s) => s.href !== '/' && path.startsWith(s.href)).sort((a, b) => b.href.length - a.href.length)[0];
