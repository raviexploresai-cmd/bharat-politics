import { assembly, type AE } from './data';
export const aeKey = (a: AE) => a.key ?? String(a.year);
export const aeHref = (a: AE) => `/elections/states/${a.u}/${aeKey(a)}/`;
export const aeLabel = (a: AE) => a.label ?? String(a.year);
/** Largest party by seats. In a house with no parties (Nagaland, 1964) this is the row for independents. */
export const leader = (a: AE) => [...a.parties].filter((p) => p[0] !== 'ind' && p[0] !== 'oth').sort((x, y) => y[2] - x[2])[0] ?? a.parties[0];
export const majority = (n: number) => Math.floor(n / 2) + 1;
export const series = (u: string) => assembly.filter((a) => a.u === u);
