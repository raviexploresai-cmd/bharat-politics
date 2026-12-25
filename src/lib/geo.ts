/** Build-time drawing of the district map. The same files are fetched by the interactive maps in the browser. */
import fs from 'node:fs';
import { feature, merge, mesh } from 'topojson-client';
import { geoPath } from 'd3-geo';
import { unit, TODAY } from './data';

const topo = JSON.parse(fs.readFileSync('public/geo/districts.json', 'utf8'));
const adm = JSON.parse(fs.readFileSync('public/geo/administered.json', 'utf8'));
export const eras = JSON.parse(fs.readFileSync('public/geo/eras.json', 'utf8')) as { width: number; height: number; units: string[]; eras: { date: string; what: string; all?: number[]; set?: Record<string, number[]> }[]; capitals: [string, string, number, number, string, string][] };
const obj = topo.objects.d;
const path = geoPath(null).digits(1);

/** District index → unit id on a date. */
export function unitsOn(date: string): string[] {
  let t: number[] = [];
  for (const e of eras.eras) {
    if (e.date > date && t.length) break;
    if (e.all) t = [...e.all];
    for (const [u, ids] of Object.entries(e.set ?? {})) for (const i of ids) t[i] = Number(u);
  }
  return t.map((i) => eras.units[i]);
}
export type Shape = { d: string; box: [number, number, number, number] };
const shape = (g: any): Shape => { const [[a, b], [c, e]] = path.bounds(g); return { d: path(g) ?? '', box: [a, b, c - a, e - b] }; };

const cache = new Map<string, Map<string, Shape>>();
/** Outline of every unit on a date, dissolved from districts. */
export function outlines(date = TODAY): Map<string, Shape> {
  const era = eras.eras.filter((e) => e.date <= date).at(-1)!.date;
  let m = cache.get(era);
  if (!m) {
    const t = unitsOn(date); const by = new Map<string, any[]>();
    obj.geometries.forEach((g: any) => { const u = t[g.properties.i]; by.set(u, [...(by.get(u) ?? []), g]); });
    m = new Map([...by].map(([u, gs]) => [u, shape(merge(topo, gs))]));
    cache.set(era, m);
  }
  return m;
}
/** Date on which a unit's own outline should be drawn: today, or the last day it existed. */
export const drawDate = (id: string) => { const u = unit(id); return u.ended ? new Date(Date.parse(u.ended) - 864e5).toISOString().slice(0, 10) : TODAY; };

export const country = shape(merge(topo, obj.geometries));
export const borders = path(mesh(topo, obj, (a: any, b: any) => { const t = unitsNow(); return a !== b && t[a.properties.i] !== t[b.properties.i]; }) as any) ?? '';
let nowUnits: string[] | undefined;
function unitsNow() { return (nowUnits ??= unitsOn(TODAY)); }

export interface District { name: string; c: [number, number]; d: string; box: number[] }
export function districts(id: string, date = drawDate(id)): District[] {
  const t = unitsOn(date);
  return obj.geometries.filter((g: any) => t[g.properties.i] === id).map((g: any) => ({ name: g.properties.n as string, c: path.centroid(feature(topo, g) as any), ...shape(feature(topo, g)) }) as District);
}
export const administered: { k: 'pakistan' | 'china'; d: string; box: number[] }[] = (feature(adm, adm.objects.adm) as any).features.map((f: any) => ({ k: f.properties.k as 'pakistan' | 'china', ...shape(f) }));
export const capitalsOf = (id: string, date = drawDate(id)) => eras.capitals.filter((c) => c[0] === id && c[4] <= date && (!c[5] || c[5] > date)).map((c) => ({ name: c[1], x: c[2], y: c[3] }));
export const labelOf = (id: string, date = drawDate(id)) => { const s = outlines(date).get(id); return s; };
