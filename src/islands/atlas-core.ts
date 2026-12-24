import { feature, merge } from 'topojson-client';
import { geoPath } from 'd3-geo';
import { loadJson, type PartyMap } from './useJson';

type Span = [start: string, end: string | 0, person: string, party: string, termStart: string, acting: 0 | 1, title: string | 0];
type Head = [start: string, end: string | 0, person: string, party: string, acting: 0 | 1];
export type PartySeats = [party: string, seats: number, share: number];
export type Assembly = [date: string, year: number, key: string, seats: number, parties: PartySeats[]];
export type LS = [year: number, date: string, label: string, seats: number, drawn: 0 | 1, states: Record<string, [seats: number, parties: PartySeats[]]>, all: PartySeats[]];
export interface UnitInfo { n: string; v?: string; l?: string; st: [string, string][]; o?: [string, string][]; f: string; e?: string }
export interface AtlasData {
  to: string; units: Record<string, UnitInfo>; groups: Record<string, { name: string; joined: string; note: string }>; renames: [string, string, string][]; people: Record<string, [string, 0 | 1]>;
  cm: Record<string, Span[]>; pr: Record<string, [string, string | 0, string][]>; as: Record<string, Assembly[]>; ls: LS[]; pm: Head[]; president: Head[]; gg: Head[];
  coalitions: Record<string, [start: string, end: string | 0, name: string, parties: string[], note: string][]>; events: [date: string, title: string, type: string, href: string, units: string[]][];
}
interface Eras { width: number; height: number; units: string[]; eras: { date: string; what: string; all?: number[]; set?: Record<string, number[]> }[]; capitals: [unit: string, name: string, x: number, y: number, from: string, to: string][] }
export interface Outline { id: string; d: string; box: [number, number, number, number]; c: [number, number]; area: number }

const gp = geoPath(null).digits(1);
export const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDay = (s: string | 0 | undefined, short = false) => {
  if (!s) return 'today';
  const [y, m, d] = s.split('-').map(Number);
  return m ? `${d ? d + ' ' : ''}${short ? MON[m - 1].slice(0, 3) : MON[m - 1]} ${y}` : String(y);
};
export const inSpan = (d: string, a: string, b: string | 0) => a <= d && (!b || d < b);

export async function loadAtlas() {
  const [data, topo, eras, adm] = await Promise.all([loadJson<AtlasData>('/data/atlas.json'), loadJson<any>('/geo/districts.json'), loadJson<Eras>('/geo/eras.json'), loadJson<any>('/geo/administered.json')]);
  return new Atlas(data, topo, eras, adm);
}

/** What the political map looked like on any date. Outlines are dissolved from districts and kept per era. */
export class Atlas {
  hatch: { k: string; d: string }[];
  private shapes = new Map<string, Outline[]>();
  private owner = new Map<string, string[]>();
  flips: { date: string; unit: string; from: string; to: string }[] = [];
  constructor(public data: AtlasData, private topo: any, public eras: Eras, adm: any) {
    const o: any = Object.values(adm.objects)[0];
    this.hatch = o.geometries.map((g: any) => ({ k: g.properties.k, d: gp(feature(adm, g) as any) ?? '' }));
    this.flips = this.findFlips();
  }
  era(date: string) { return this.eras.eras.filter((e) => e.date <= date).at(-1) ?? this.eras.eras[0]; }
  private owners(date: string): string[] {
    const era = this.era(date).date;
    let r = this.owner.get(era);
    if (!r) {
      let t: number[] = [];
      for (const e of this.eras.eras) { if (e.date > era) break; if (e.all) t = [...e.all]; for (const [u, ids] of Object.entries(e.set ?? {})) for (const i of ids) t[i] = Number(u); }
      r = t.map((i) => this.eras.units[i]);
      this.owner.set(era, r);
    }
    return r;
  }
  outlines(date: string): Outline[] {
    const era = this.era(date).date;
    let r = this.shapes.get(era);
    if (!r) {
      const own = this.owners(date), by = new Map<string, any[]>(), o: any = Object.values(this.topo.objects)[0];
      for (const g of o.geometries) { const u = own[g.properties.i]; const a = by.get(u); if (a) a.push(g); else by.set(u, [g]); }
      r = [...by].map(([id, gs]) => {
        const m = merge(this.topo, gs) as any, [[a, b], [c, e]] = gp.bounds(m);
        const parts = m.coordinates.map((p: any) => ({ type: 'Polygon', coordinates: p })), big = parts.reduce((x: any, p: any) => (gp.area(p) > gp.area(x) ? p : x), parts[0]);
        return { id, d: gp(m) ?? '', box: [a, b, c - a, e - b] as Outline['box'], c: gp.centroid(big) as [number, number], area: gp.area(m) };
      });
      this.shapes.set(era, r);
    }
    return r;
  }
  /** Units whose land changed hands at the start of the era that holds on the date. */
  changedAt(date: string): string[] {
    const i = this.eras.eras.indexOf(this.era(date));
    if (!i) return [];
    const now = this.owners(date), was = this.owners(this.eras.eras[i - 1].date);
    return [...new Set(now.filter((u, k) => u !== was[k]))];
  }
  name(id: string, date: string) {
    if (this.data.groups[id]) return this.data.groups[id].name;
    for (const [until, n] of this.data.units[id]?.o ?? []) if (date < until) return n;
    return this.data.units[id]?.n ?? id;
  }
  standing(id: string, date: string) {
    if (id === 'x-france' || id === 'x-portugal') return 'foreign';
    if (id === 'x-sikkim') return 'protectorate';
    if (id.startsWith('x-')) return 'princely';
    return this.data.units[id].st.filter((s) => s[0] <= date).at(-1)?.[1] ?? 'province';
  }
  capitals(date: string) { return this.eras.capitals.filter((c) => inSpan(date, c[4], c[5] || 0)); }
  /** Who held power in a unit: a Chief Minister, the President, or nobody on record. */
  rule(id: string, date: string): { kind: 'cm'; s: Span } | { kind: 'pr'; from: string; to: string | 0; why: string } | { kind: 'none' } {
    const p = this.data.pr[id]?.find((x) => inSpan(date, x[0], x[1]));
    if (p) return { kind: 'pr', from: p[0], to: p[1], why: p[2] };
    const s = this.data.cm[id]?.filter((x) => inSpan(date, x[0], x[1])).at(-1);
    return s ? { kind: 'cm', s } : { kind: 'none' };
  }
  label(id: string, date: string) { const r = this.rule(id, date); return r.kind === 'cm' ? r.s[3] || '?' : r.kind === 'pr' ? 'PR' : ''; }
  coalition(id: string, date: string) { return this.data.coalitions[id]?.find((c) => inSpan(date, c[0], c[1])); }
  private findFlips() {
    const out: typeof this.flips = [];
    for (const u of Object.keys(this.data.cm)) {
      const days = [...new Set([...this.data.cm[u].flatMap((s) => [s[0], s[1]]), ...(this.data.pr[u] ?? []).flatMap((s) => [s[0], s[1]])])].filter((d): d is string => !!d && d.length === 10).sort();
      let last = '';
      for (const d of days) { const l = this.label(u, d); if (l && l !== last) { if (last || d > '1947-08-15') out.push({ date: d, unit: u, from: last, to: l }); last = l; } }
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  ls(date: string) { return this.data.ls.filter((e) => e[1] <= date).at(-1); }
  /** The last assembly election before a date. Undated elections are placed by the first ministry that follows. */
  assembly(id: string, date: string) { return this.data.as[id]?.filter((a) => this.aeDate(id, a) <= date).at(-1); }
  aeDate(id: string, a: Assembly) {
    if (a[0]) return a[0].length === 7 ? a[0] + '-28' : a[0];
    return this.data.cm[id]?.find((s) => s[0].startsWith(a[2].slice(0, 4)))?.[0] ?? `${a[1]}-03-31`;
  }
  head(list: Head[], date: string) { return list.filter((h) => inSpan(date, h[0], h[1])).at(-1); }
}
export const colour = (P: PartyMap, id?: string) => (id && P[id]?.[2]) || '#8f8a80';
export const abbr = (P: PartyMap, id: string) => (id === 'PR' ? 'President’s Rule' : id === '?' || !id ? 'not recorded' : (P[id]?.[0] ?? id));
export const pname = (P: PartyMap, id: string) => (id === 'PR' ? 'President’s Rule' : id === '?' || !id ? 'Party not recorded' : (P[id]?.[1] ?? id));

export const toMonth = (d: string) => (Number(d.slice(0, 4)) - 1947) * 12 + Number(d.slice(5, 7)) - 8;
export function monthEnd(m: number, max: string) {
  const y = 1947 + Math.floor((m + 7) / 12), k = ((m + 7) % 12) + 1;
  const d = `${y}-${String(k).padStart(2, '0')}-${String(new Date(Date.UTC(y, k, 0)).getUTCDate()).padStart(2, '0')}`;
  return d > max ? max : d;
}
