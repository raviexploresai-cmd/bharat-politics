/**
 * The matcher behind the search box. It runs in the browser on a list of names, so it needs no server.
 * A word matches if it is the same, a beginning, another spelling (Vajpayee/Bajpai, Chaudhary/Chowdhury) or one slip away.
 */
import { bit, type KindId } from './kinds.ts';

export type Row = [title: string, url: string, kinds: number, alias: string, sub: string, rank: number, rel?: number[], img?: 0 | 1];
export interface Hit { i: number; row: Row; score: number }
export interface Found { hits: Hit[]; partial: boolean; words: string[] }
interface Word { t: string; p: string; k: string; at: [row: number, weight: number][] }
export interface Index { rows: Row[]; words: Word[]; exact: Map<string, number[]> }

/** Lower case, no accents, "&" and punctuation as spaces. Letters of every script are kept. */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`]/g, '').replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim();

const ORDINALS = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
/** Words of a text. Initials are joined, so "N. T. Rama Rao", "N.T. Rama Rao" and "NT Rama Rao" are alike; "42nd" is 42 and "tenth" is 10. */
export function words(s: string): string[] {
  const out: string[] = [];
  let run = '';
  for (const w of fold(s).split(' ')) {
    if (!w) continue;
    if (/^[a-z]$/.test(w)) { run += w; continue; }
    if (run) { out.push(run); run = ''; }
    const n = ORDINALS.indexOf(w) + 1;
    out.push(n ? String(n) : w.replace(/^(\d+)(st|nd|rd|th)$/, '$1'));
  }
  if (run) out.push(run);
  return out;
}

const cache = new Map<string, string>();
/** Spelling with the usual variants of Indian names in Latin letters evened out. */
export function sound(w: string): string {
  let s = cache.get(w);
  if (s != null) return s;
  s = w.replace(/w/g, 'v').replace(/ph/g, 'f').replace(/(ee|ii|ea)/g, 'i').replace(/oo/g, 'u').replace(/(au|ou|ow|ov(?=[dkt]))/g, 'o').replace(/aa/g, 'a').replace(/z/g, 'j').replace(/x/g, 'ks').replace(/q/g, 'k').replace(/ck/g, 'k').replace(/c(?!h)/g, 'k')
    .replace(/([bcdgjkpst])h/g, '$1').replace(/(ie|ey|ay|y)$/, 'i').replace(/y/g, 'i').replace(/(.)\1+/g, '$1').replace(/(?<=..)(es|s)$/, '');
  cache.set(w, s);
  return s;
}
/** Consonants only: the last resort for vowels heard differently (Chaudhary, Choudhury, Chowdhury). */
const bones = (p: string) => p[0] + p.slice(1).replace(/[aeiou]/g, '');

/** True if two words differ by at most `max` letters added, dropped, changed or swapped. */
export function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false;
  let p2: number[] = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      q.push(v);
      if (v < low) low = v;
    }
    if (low > max) return false;
    p2 = p; p = q;
  }
  return p[b.length] <= max;
}

const HINTS: [RegExp, KindId][] = [[/\b(chief ministers?|cms?)\b/, 'cm'], [/\b(prime ministers?|pms?)\b/, 'pm'], [/\bpresidents?\b(?! rule|s rule)/, 'president'], [/\b(election|elections|polls)\b/, 'election'], [/\b(part(y|ies))\b/, 'party'], [/\b(seat|constituency|constituencies)\b/, 'seat'], [/\b(case|judg(e)?ment|v|vs)\b/, 'case'], [/\bamendments?\b/, 'amendment'], [/\bgovernment\b/, 'government']];
const SEAT = bit('seat');
const LOOSE = new Set(['the', 'of', 'in', 'and', 'a', 'an', 'to', 'for', 'on', 'at', 'by', 'who', 'what', 'when', 'was', 'is', 'were', 'are', 'did', 'dr', 'shri', 'sri', 'smt', 'mr', 'mrs', 'ms', 'pandit', 'prof', 'justice', 'india', 'indian', 'indias', 'history', 'politics', 'political', 'list', 'about', 'all', 'year']);

export function build(rows: Row[], into?: Index): Index {
  const ix: Index = into ?? { rows: [], words: [], exact: new Map() };
  const byWord = new Map(ix.words.map((w) => [w.t, w]));
  for (const row of rows) {
    const i = ix.rows.push(row) - 1;
    const best = new Map<string, number>();
    const add = (s: string, weight: number) => words(s).forEach((w) => { if ((best.get(w) ?? 0) < weight) best.set(w, weight); });
    const whole = (s: string) => { const k = words(s).join(' '); if (k) ix.exact.set(k, [...(ix.exact.get(k) ?? []), i]); };
    add(row[0], 1); whole(row[0]);
    for (const a of row[3].split(';')) if (a.trim()) { add(a, 0.92); whole(a); }
    add(row[4], 0.45);
    for (const [w, weight] of best) {
      let x = byWord.get(w);
      if (!x) { const p = sound(w); byWord.set(w, (x = { t: w, p, k: bones(p), at: [] })); ix.words.push(x); }
      x.at.push([i, weight]);
    }
  }
  return ix;
}

/** How well a typed word fits a word of the index, from 0 to 1. The last word typed may be unfinished. */
export function fit(t: string, w: { t: string; p: string; k: string }, last: boolean): number {
  if (w.t === t) return 1;
  if (/^\d/.test(t)) return last && t.length >= 2 && w.t.startsWith(t) ? 0.7 : 0;
  if (w.t.startsWith(t) && (last || t.length > 2)) return 0.62 + (0.3 * t.length) / w.t.length;
  if (t.length < 3) return 0;
  const p = sound(t);
  if (p.length > 2 && w.p === p) return 0.8;
  if (p.length >= 3 && w.p.startsWith(p)) return 0.45 + (0.25 * p.length) / w.p.length;
  if (p.length < 4 || w.p.length < 4 || /^\d/.test(w.t) || p[0] !== w.p[0]) return 0;
  if (near(p, w.p, 1)) return 0.5;
  if (p.length >= 8 && near(p, w.p, 2)) return 0.42;
  const k = bones(p);
  return k.length >= 3 && k === w.k && Math.abs(p.length - w.p.length) <= 2 ? 0.4 : 0;
}

export function search(ix: Index, query: string, opts: { kinds?: number; limit?: number } = {}): Found {
  const ws = words(query).slice(0, 8);
  const none = { hits: [], partial: false, words: ws };
  if (!ws.length) return none;
  const n = ix.rows.length;
  const need = ws.map((w) => !LOOSE.has(w));
  if (!need.some(Boolean)) need.fill(true);
  const sum = new Float32Array(n), count = new Uint8Array(n);
  ws.forEach((w, q) => {
    const got = new Float32Array(n);
    for (const x of ix.words) {
      const f = fit(w, x, q === ws.length - 1);
      if (f) for (const [i, weight] of x.at) if (f * weight > got[i]) got[i] = f * weight;
    }
    for (let i = 0; i < n; i++) if (got[i]) { sum[i] += need[q] ? got[i] : got[i] * 0.4; if (need[q]) count[i]++; }
  });
  const must = need.filter(Boolean).length;
  const whole = ws.join(' ');
  const plain = (t: string) => words(t).join(' ').replace(/^the /, '');
  const same = new Set(ix.exact.get(whole) ?? []);
  // "Chief Minister of Kerala" asks for people, not for the state.
  let wants = HINTS.filter(([re]) => re.test(fold(query))).reduce((a, [, k]) => a | bit(k), 0);
  if (wants & bit('pm') && ws.some((w) => /^(19|20)\d\d$/.test(w))) wants |= bit('year');
  const titled = ix.rows.some((r) => ` ${plain(r[0])} `.includes(` ${whole} `));
  const rank = (min: number) => {
    const hits: (Hit & { q: number })[] = [];
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (count[i] < min) continue;
      const row = ix.rows[i], q = sum[i] / must;
      if (opts.kinds && !(row[2] & opts.kinds)) continue;
      const title = plain(row[0]);
      let s = q + row[5] * 0.045;
      if (title === whole) s += 1.1;
      else if (same.has(i)) s += titled ? 0.45 : 0.9;
      if (title !== whole) s += title.startsWith(whole) ? 0.35 : ` ${title}`.includes(` ${whole}`) ? 0.25 : 0;
      if (row[2] === SEAT && !(wants & SEAT) && !opts.kinds) s -= 0.3;
      if (wants & row[2]) s += 0.4;
      s -= Math.min(0.25, 0.012 * Math.max(0, title.length - whole.length));
      if (q > best) best = q;
      hits.push({ i, row, score: s, q });
    }
    // Next to a clear match, distant spellings and passing mentions are noise.
    const least = Math.max(must > 1 ? 0.3 : 0.41, best * (must > 1 ? 0.4 : 0.5));
    return hits.filter((h) => h.q >= least).sort((a, b) => b.score - a.score || a.row[0].localeCompare(b.row[0]));
  };
  let hits: Hit[] = rank(must), partial = false;
  if (!hits.length && must > 1) for (let m = must - 1; m >= Math.ceil(must / 2) && !hits.length; m--) { hits = rank(m); partial = hits.length > 0; }
  return { hits: opts.limit ? hits.slice(0, opts.limit) : hits, partial, words: ws };
}
