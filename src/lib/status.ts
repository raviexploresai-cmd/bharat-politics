import { nameOn, units, TODAY } from './data';

/** Parts of the First Schedule of the Constitution, 26 January 1950 to 31 October 1956. */
const A = ['assam', 'bihar', 'bombay-state', 'madhya-pradesh', 'madras-state', 'odisha', 'punjab', 'uttar-pradesh', 'west-bengal', 'andhra-state'];
const B = ['hyderabad-state', 'jammu-and-kashmir', 'madhya-bharat', 'mysore-state', 'pepsu', 'rajasthan', 'saurashtra', 'travancore-cochin'];
const C = ['ajmer', 'bhopal', 'bilaspur', 'coorg', 'delhi', 'himachal-pradesh', 'kutch', 'manipur', 'tripura', 'vindhya-pradesh'];
const COMMISSIONER = ['ajmer', 'coorg', 'delhi', 'andaman-and-nicobar-islands'];
/** Union Territories and the date each became a state (or stopped being one). */
const UT: Record<string, [from: string, to?: string]> = {
  'andaman-and-nicobar-islands': ['1956-11-01'], lakshadweep: ['1956-11-01'], delhi: ['1956-11-01'], chandigarh: ['1966-11-01'], puducherry: ['1962-08-16'], 'dadra-and-nagar-haveli': ['1961-08-11'], 'goa-daman-and-diu': ['1961-12-20'], 'daman-and-diu': ['1987-05-30'],
  'dadra-and-nagar-haveli-and-daman-and-diu': ['2020-01-26'], ladakh: ['2019-10-31'], 'jammu-and-kashmir': ['2019-10-31'],
  'himachal-pradesh': ['1956-11-01', '1971-01-25'], manipur: ['1956-11-01', '1972-01-21'], tripura: ['1956-11-01', '1972-01-21'], mizoram: ['1972-01-21', '1987-02-20'], 'arunachal-pradesh': ['1972-01-21', '1987-02-20'],
};
export type Standing = 'agency' | 'held' | 'state' | 'ut' | 'a' | 'b' | 'c' | 'd' | 'province' | 'commissioner' | 'princely' | 'foreign' | 'protectorate';
export const STANDING: Record<Standing, string> = {
  agency: 'Frontier tract under the Governor of Assam', held: 'Run by the Union, not yet a Union Territory',
  state: 'State', ut: 'Union Territory', a: 'Part A state', b: 'Part B state', c: 'Part C state', d: 'Part D territory', province: 'Province', commissioner: 'Chief Commissioner’s province', princely: 'Princely state', foreign: 'Foreign possession', protectorate: 'Protectorate',
};
export function standing(id: string, date: string): Standing {
  if (id === 'x-france' || id === 'x-portugal') return 'foreign';
  if (id === 'x-sikkim') return 'protectorate';
  if (id.startsWith('x-')) return 'princely';
  if (id === 'arunachal-pradesh' && date < '1972-01-21') return 'agency';
  if (id === 'puducherry' && date < '1962-08-16') return 'held';
  if (date < '1950-01-26') return COMMISSIONER.includes(id) ? 'commissioner' : 'province';
  if (date < '1956-11-01') { if (A.includes(id)) return 'a'; if (B.includes(id)) return 'b'; if (C.includes(id)) return 'c'; if (id === 'andaman-and-nicobar-islands') return 'd'; }
  const u = UT[id];
  return u && date >= u[0] && (!u[1] || date < u[1]) ? 'ut' : 'state';
}

/** Groups of princely states and foreign settlements drawn on the map of 1947: name, date of joining, how. */
export const GROUPS: Record<string, { name: string; joined: string; note: string }> = {
  'x-hyderabad': { name: 'Hyderabad', joined: '1948-09-18', note: 'The Nizam wanted to stay independent. Indian troops entered in September 1948 and the state joined the Union.' },
  'x-kashmir': { name: 'Jammu and Kashmir', joined: '1947-10-26', note: 'The Maharaja acceded to India after an armed invasion from Pakistan. Part of the state has been under Pakistan’s control since the war that followed.' },
  'x-kathiawar': { name: 'Kathiawar states', joined: '1947-08-15', note: 'More than two hundred small states formed the United State of Kathiawar, later Saurashtra, in February 1948. Junagadh, whose ruler had acceded to Pakistan, was taken over by India in November 1947.' },
  'x-mysore': { name: 'Mysore', joined: '1947-08-15', note: 'Mysore acceded to India in August 1947 and an elected ministry took office in October.' },
  'x-travancore-cochin': { name: 'Travancore and Cochin', joined: '1947-08-15', note: 'The two states were joined on 1 July 1949.' },
  'x-rajputana': { name: 'Rajputana states', joined: '1947-08-15', note: 'The states were united in stages between 1948 and 1950 to form Rajasthan.' },
  'x-central-india': { name: 'Central India states', joined: '1947-08-15', note: 'Gwalior, Indore and their neighbours formed Madhya Bharat in May 1948. The states to the east formed Vindhya Pradesh, and Bhopal was governed separately from June 1949.' },
  'x-baroda': { name: 'Baroda', joined: '1947-08-15', note: 'Baroda was merged with Bombay in 1949.' },
  'x-gujarat': { name: 'Gujarat states', joined: '1947-08-15', note: 'These states were merged with Bombay in 1948.' },
  'x-deccan': { name: 'Deccan states and Kolhapur', joined: '1947-08-15', note: 'Most of the Deccan states were merged with Bombay in 1948, and Kolhapur in 1949.' },
  'x-eastern': { name: 'Eastern States', joined: '1947-08-15', note: 'These states were merged with Orissa and with the Central Provinces and Berar early in 1948.' },
  'x-kutch': { name: 'Kutch', joined: '1947-08-15', note: 'Kutch came under a Chief Commissioner on 1 June 1948.' },
  'x-punjab-states': { name: 'Patiala and the East Punjab states', joined: '1947-08-15', note: 'Eight states formed the Patiala and East Punjab States Union on 15 July 1948.' },
  'x-hill-states': { name: 'Punjab Hill States', joined: '1947-08-15', note: 'Thirty hill states were joined on 15 April 1948 to form Himachal Pradesh. Bilaspur stayed separate until 1954.' },
  'x-up-states': { name: 'Rampur, Benares and Tehri Garhwal', joined: '1947-08-15', note: 'The three states were merged with the United Provinces in 1949, Rampur on 1 July.' },
  'x-cooch-behar': { name: 'Cooch Behar', joined: '1947-08-15', note: 'Cooch Behar was handed over in September 1949 and became part of West Bengal in January 1950.' },
  'x-tripura': { name: 'Tripura', joined: '1947-08-15', note: 'Tripura acceded in August 1947. The merger took effect on 15 October 1949.' },
  'x-manipur': { name: 'Manipur', joined: '1947-08-15', note: 'The Maharaja acceded in 1947 and signed a merger agreement in September 1949. The merger took effect on 15 October 1949.' },
  'x-khasi': { name: 'Khasi states', joined: '1947-08-15', note: 'The Khasi chiefs signed instruments of accession in 1947 and 1948, and their lands were placed in Assam.' },
  'x-pudukkottai': { name: 'Pudukkottai', joined: '1947-08-15', note: 'Pudukkottai was merged with Madras in March 1948.' },
  'x-france': { name: 'French settlements', joined: '1954-11-01', note: 'Pondicherry, Karaikal, Mahe and Yanam were handed over on 1 November 1954. The treaty of cession took effect on 16 August 1962.' },
  'x-portugal': { name: 'Portuguese territories', joined: '1961-12-19', note: 'Dadra and Nagar Haveli threw off Portuguese rule in 1954. Goa, Daman and Diu were taken by Indian forces in December 1961.' },
  'x-sikkim': { name: 'Sikkim', joined: '1975-05-16', note: 'Sikkim was a protectorate of India under a treaty of 1950 until it became a state on 16 May 1975.' },
};
export const nameAt = (id: string, date = TODAY) => GROUPS[id]?.name ?? nameOn(id, date);
/** Dates on which a unit was renamed, for the map's list of changes. */
export const RENAMES: [string, string, string][] = [
  ['1950-01-24', 'uttar-pradesh', 'The United Provinces were renamed Uttar Pradesh.'], ['1969-01-14', 'tamil-nadu', 'Madras State was renamed Tamil Nadu.'], ['1973-11-01', 'karnataka', 'Mysore State was renamed Karnataka.'],
  ['1973-11-01', 'lakshadweep', 'The Laccadive, Minicoy and Amindivi Islands were renamed Lakshadweep.'], ['2006-10-01', 'puducherry', 'Pondicherry was renamed Puducherry.'], ['2007-01-01', 'uttarakhand', 'Uttaranchal was renamed Uttarakhand.'],
  ['2011-11-04', 'odisha', 'Orissa was renamed Odisha.'], ['2026-08-25', 'kerala', 'Kerala was renamed Keralam.'],
];
export const ids = units.map((u) => u.id);
