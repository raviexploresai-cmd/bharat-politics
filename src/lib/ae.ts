import { assembly, type AE } from './data';
export const aeKey = (a: AE) => a.key ?? String(a.year);
export const aeHref = (a: AE) => `/elections/states/${a.u}/${aeKey(a)}/`;
/** "1951–52" for the first elections, which ran from October to February, and a fuller label where one year had two. */
export const aeLabel = (a: AE) => (a.label ? (/\d{4}/.test(a.label) ? a.label : `${a.year}, ${a.label}`) : a.year === 1951 ? '1951–52' : String(a.year));
/** Largest party by seats. In a house with no parties (Nagaland, 1964) this is the row for independents. */
export const leader = (a: AE) => [...a.parties].filter((p) => p[0] !== 'ind' && p[0] !== 'oth').sort((x, y) => y[2] - x[2])[0] ?? a.parties[0];
export const majority = (n: number) => Math.floor(n / 2) + 1;
export const series = (u: string) => assembly.filter((a) => a.u === u);
