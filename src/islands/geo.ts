import { feature, merge } from 'topojson-client';
import { geoPath } from 'd3-geo';
import { loadJson } from './useJson';

/** Map files are already projected, so paths are drawn without a projection. */
export const path = geoPath(null).digits(1);
export interface Shape { i: number; d: string; box: [number, number, number, number]; c: [number, number]; p: Record<string, any> }

export async function loadLayer(name: string): Promise<Shape[]> {
  const t = await loadJson<any>(`/geo/${name}.json`);
  const o: any = Object.values(t.objects)[0];
  return o.geometries.map((g: any, i: number) => {
    const f = feature(t, g) as any;
    const [[a, b], [c, e]] = path.bounds(f);
    return { i, d: path(f) ?? '', box: [a, b, c - a, e - b], c: path.centroid(f) as [number, number], p: g.properties };
  });
}
export const union = (bs: Shape['box'][]): Shape['box'] => {
  const a = Math.min(...bs.map((b) => b[0])), b = Math.min(...bs.map((x) => x[1]));
  return [a, b, Math.max(...bs.map((x) => x[0] + x[2])) - a, Math.max(...bs.map((x) => x[1] + x[3])) - b];
};
export const pad = ([x, y, w, h]: Shape['box'], f = 0.03): Shape['box'] => { const m = Math.max(w, h) * f; return [x - m, y - m, w + 2 * m, h + 2 * m]; };
export { merge, feature };

/** Light to dark in one hue, for turnout and margins. */
export const RAMP = ['#efe6d2', '#d9d3da', '#b9b8d3', '#9496c3', '#6e72ae', '#4a4f94', '#2b3173'];
export const step = (v: number, cuts: number[]) => RAMP[cuts.filter((c) => v >= c).length];
