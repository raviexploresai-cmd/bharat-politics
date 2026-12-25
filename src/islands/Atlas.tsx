import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadJson, useParties, type PartyMap } from './useJson';
import { loadLayer, pad, step, RAMP, type Shape } from './geo';
import { Atlas as Model, abbr, colour, fmtDay, inSpan, loadAtlas, monthEnd, pname, toMonth, type Outline, type PartySeats } from './atlas-core';
import './map.css';
import './atlas.css';

const LAYERS = { control: 'Who governed', map: 'Boundaries', ls: 'Lok Sabha results', as: 'Assembly results' } as const;
type Layer = keyof typeof LAYERS;
const STAND: Record<string, [string, string]> = {
  state: ['State', '#c3b2d3'], a: ['Part A state', '#b49cc9'], b: ['Part B state', '#d6a89a'], c: ['Part C state', '#e3cf96'], d: ['Part D territory', '#a9c1ad'], ut: ['Union Territory', '#dcb565'],
  agency: ['Frontier tract under the Governor of Assam', '#cbbfa6'], held: ['Run by the Union, not yet a Union Territory', '#e8c98a'],
  province: ['Province', '#b49cc9'], commissioner: ['Chief Commissioner’s province', '#e3cf96'], princely: ['Princely states', '#d6a89a'], foreign: ['French or Portuguese territory', '#8d9bb0'], protectorate: ['Protectorate', '#a9c1ad'],
};
const CUTS = [0.1, 20, 40, 60, 80];
interface Seat { n: number; name: string; w: [string, string, number, number][]; g?: number; u?: string }
interface SeatFile { map?: string[]; pcs?: [string, Seat][]; acs?: Seat[] }

const Paths = memo(function Paths({ shapes, fill, sw }: { shapes: (Outline | Shape)[]; fill: (i: string) => string; sw: number }) {
  return <>{shapes.map((s) => { const k = 'id' in s ? s.id : `s${s.i}`; return <path key={k} d={s.d} data-k={k} fill={fill(k)} strokeWidth={sw} />; })}</>;
});

export default function Atlas() {
  const [A, setA] = useState<Model>();
  const [bad, setBad] = useState(false);
  const P = useParties();
  const q = useMemo(() => new URLSearchParams(typeof location === 'undefined' ? '' : location.search), []);
  useEffect(() => { loadAtlas().then(setA, () => setBad(true)); }, []);
  if (bad) return <p className="ex-msg wrapx" role="alert">The map files could not be loaded. The lists on the <a href="/chief-ministers/">Chief Ministers</a> and <a href="/states/">states</a> pages hold the same records.</p>;
  if (!A || !P) return <div className="at-wait"><p>Drawing the map…</p></div>;
  return <Ready A={A} P={P} q={q} />;
}

function Ready({ A, P, q }: { A: Model; P: PartyMap; q: URLSearchParams }) {
  const max = A.data.to;
  const okDate = (d: string | null) => (d && /^\d{4}(-\d\d(-\d\d)?)?$/.test(d) ? (d.length === 4 ? `${d}-12-31` : d.length === 7 ? monthEnd(toMonth(d + '-01'), max) : d) : max);
  const clamp = (d: string) => (d < '1947-08-15' ? '1947-08-15' : d > max ? max : d);
  const [date, setDate] = useState(clamp(okDate(q.get('date'))));
  const [layer, setLayer] = useState<Layer>((q.get('layer') as Layer) in LAYERS ? (q.get('layer') as Layer) : 'control');
  const [unit, setUnit] = useState(q.get('state') ?? '');
  const [focus, setFocus] = useState(q.get('party') ?? '');
  const [names, setNames] = useState(true);
  const [caps, setCaps] = useState(false);
  const [bySeat, setBySeat] = useState(q.get('seats') === '1');
  const [zoom, setZoom] = useState<[number, number, number, number] | null>(null);
  const [hot, setHot] = useState<{ k: string; x: number; y: number }>();
  const [play, setPlay] = useState(false);
  const [seatFile, setSeatFile] = useState<{ key: string; shapes: Shape[]; rows: Map<string, Seat>; title: string } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; v: [number, number, number, number]; moved: boolean }>(undefined);

  const outlines = useMemo(() => A.outlines(date), [A, date]);
  const here = outlines.some((o) => o.id === unit) ? unit : '';
  const era = A.era(date);
  const ls = A.ls(date);
  const seatMode = (layer === 'ls' && bySeat && !!ls?.[4]) || (layer === 'as' && !!here && bySeat);
  const asm = here ? A.assembly(here, date) : undefined;

  useEffect(() => {
    const u = new URL(location.href); const s = u.searchParams;
    const put = (k: string, v: string) => (v ? s.set(k, v) : s.delete(k));
    put('date', date === max ? '' : date); put('layer', layer === 'control' ? '' : layer); put('state', here); put('party', focus); put('seats', bySeat ? '1' : '');
    const t = setTimeout(() => history.replaceState(null, '', u), 250);
    return () => clearTimeout(t);
  }, [date, layer, here, focus, bySeat]);

  const stops = useMemo(() => {
    let s: string[];
    if (layer === 'map') s = [...A.eras.eras.map((e) => e.date), ...A.data.renames.map((r) => r[0])];
    else if (layer === 'ls') s = A.data.ls.map((e) => e[1]);
    else if (layer === 'as') s = Object.entries(A.data.as).filter(([u]) => !here || u === here).flatMap(([u, l]) => l.map((a) => A.aeDate(u, a)));
    else s = here ? [...(A.data.cm[here] ?? []).map((x) => x[0]), ...(A.data.pr[here] ?? []).map((x) => x[0])] : A.flips.map((f) => f.date);
    return [...new Set(s)].filter((d) => d.length === 10 && d <= max).sort();
  }, [A, layer, here]);
  const go = (dir: 1 | -1) => { const d = dir > 0 ? stops.find((s) => s > date) : stops.filter((s) => s < date).at(-1); if (d) setDate(d); };
  const stopName = { map: 'change to the map', ls: 'general election', as: here ? 'election here' : 'assembly election', control: here ? 'change here' : 'change of ruling party' }[layer];

  useEffect(() => {
    if (!play) return;
    const slow = layer === 'map' || layer === 'ls';
    const t = setInterval(() => setDate((d) => {
      if (d >= max) { setPlay(false); return d; }
      if (slow) return stops.find((s) => s > d) ?? max;
      return monthEnd(toMonth(d) + 2, max);
    }), slow ? 1700 : 130);
    return () => clearInterval(t);
  }, [play, layer, stops]);

  // seat-by-seat results, only when asked for
  useEffect(() => {
    if (!seatMode) { setSeatFile(null); return; }
    const key = layer === 'ls' ? `ge/${ls![0]}` : `ae/${here}-${asm?.[2]}`;
    if (layer === 'as' && !asm) { setSeatFile(null); return; }
    let live = true;
    loadJson<SeatFile>(`/data/${key}.json`).then(async (f) => {
      if (!f.map) { if (live) setSeatFile({ key, shapes: [], rows: new Map(), title: '' }); return; }
      const layers = await Promise.all(f.map.map(loadLayer));
      const shapes = layers.flatMap((l, li) => l.map((s) => ({ ...s, i: li * 1000 + s.i })));
      const rows = new Map((f.pcs ? f.pcs.map(([u, s]) => ({ ...s, u })) : f.acs ?? []).filter((s) => s.g != null).map((s) => [`s${s.g}`, s as Seat]));
      if (live) setSeatFile({ key, shapes, rows, title: layer === 'ls' ? ls![2] : String(asm![1]) });
    }).catch(() => live && setSeatFile({ key, shapes: [], rows: new Map(), title: '' }));
    return () => { live = false; };
  }, [seatMode, layer, ls?.[0], here, asm?.[2]]);

  const results = useCallback((id: string): { rows: PartySeats[]; seats: number; label: string } | undefined => {
    if (layer === 'ls') { const r = ls?.[5][id]; return r && { rows: r[1], seats: r[0], label: ls![2] }; }
    const a = A.assembly(id, date); return a && { rows: a[4], seats: a[3], label: String(a[1]) };
  }, [A, layer, ls, date]);

  const fill = useCallback((id: string): string => {
    if (id === 'x-france' || id === 'x-portugal') return layer === 'map' ? STAND.foreign[1] : '#c9cbd2';
    if (layer === 'map') return STAND[A.standing(id, date)][1];
    if (layer === 'control') {
      const r = A.rule(id, date);
      if (r.kind === 'pr') return focus && focus !== 'PR' ? '#eee6d6' : 'url(#pr)';
      if (r.kind === 'none') return id.startsWith('x-') ? 'url(#dots)' : '#e6dcc7';
      return focus && r.s[3] !== focus ? '#eee6d6' : colour(P, r.s[3]);
    }
    const r = results(id);
    if (!r) return id.startsWith('x-') ? 'url(#dots)' : '#e6dcc7';
    if (focus) { const p = r.rows.find((x) => x[0] === focus); return step((100 * (p?.[1] ?? 0)) / r.seats, [0.1, 15, 30, 45, 60, 80]); }
    return r.rows[0]?.[1] ? colour(P, r.rows[0][0]) : '#e6dcc7';
  }, [A, P, layer, date, focus, results]);
  const seatFill = useCallback((k: string) => { const s = seatFile?.rows.get(k); return !s ? '#e6dcc7' : focus && s.w[0][1] !== focus ? '#eee6d6' : colour(P, s.w[0][1]); }, [seatFile, focus, P]);

  const legend = useMemo(() => {
    const c = new Map<string, number>(); let none = 0;
    if (layer === 'map') { for (const o of outlines) { const s = A.standing(o.id, date); c.set(s, (c.get(s) ?? 0) + 1); } return { list: [...c], none }; }
    if (layer === 'ls' && ls) return { list: (seatMode ? ls[6] : ls[6]).map((p) => [p[0], p[1]] as [string, number]), none };
    for (const o of outlines) {
      if (layer === 'control') { const l = A.label(o.id, date); if (l) c.set(l, (c.get(l) ?? 0) + 1); else none++; }
      else { const a = A.assembly(o.id, date); const p = a?.[4][0]; if (p) c.set(p[0], (c.get(p[0]) ?? 0) + 1); else none++; }
    }
    return { list: [...c].sort((a, b) => (a[0] === 'PR' ? 1 : b[0] === 'PR' ? -1 : b[1] - a[1])), none };
  }, [A, layer, outlines, date, ls, seatMode]);

  const view = zoom ?? [-8, -6, A.eras.width + 16, A.eras.height + 12];
  const zoomTo = (id: string) => { const o = outlines.find((x) => x.id === id); if (o) setZoom(pad(o.box, 0.12)); };
  const scale = (f: number) => { const [x, y, w, h] = view; const nw = Math.min(A.eras.width + 16, w * f), nh = h * (nw / w); if (nw >= A.eras.width + 15) setZoom(null); else setZoom([x + (w - nw) / 2, y + (h - nh) / 2, nw, nh]); };
  const choose = (id: string) => { setUnit(id); setZoom(null); setBySeat(layer === 'ls' ? bySeat : false); };
  const k = Math.max(view[2] / 1016, view[3] / 1153);
  const small = outlines.filter((o) => o.area < 420);
  const pm = A.head(A.data.pm, date), pres = A.head(A.data.president, date) ?? A.head(A.data.gg, date);
  const year = Number(date.slice(0, 4));
  const near = A.data.events.filter((e) => e[0].slice(0, 4) === String(year) && (!here || !e[4].length || e[4].includes(here)));
  const yearFlips = A.flips.filter((f) => f.date.slice(0, 4) === String(year) && (!here || f.unit === here));
  const changed = era.date === '1947-08-15' ? [] : A.changedAt(date);
  const partyList = useMemo(() => { const s = new Map<string, number>(); for (const l of Object.values(A.data.cm)) for (const x of l) if (x[3] && x[3] !== 'ind') s.set(x[3], (s.get(x[3]) ?? 0) + 1); for (const e of A.data.ls) for (const p of e[6]) s.set(p[0], (s.get(p[0]) ?? 0) + p[1] / 20); s.delete('ind'); s.delete('oth'); return [...s.keys()].sort((a, b) => pname(P, a).localeCompare(pname(P, b))); }, [A, P]);

  const tip = hot && (hot.k.startsWith('s') && seatFile?.rows.get(hot.k)
    ? { t: seatFile.rows.get(hot.k)!.name, s: `${abbr(P, seatFile.rows.get(hot.k)!.w[0][1])}, ${seatFile.rows.get(hot.k)!.w[0][0]}` }
    : outlines.some((o) => o.id === hot.k) ? { t: A.name(hot.k, date), s: line(hot.k) } : undefined);
  function line(id: string) {
    if (id.startsWith('x-')) { const g = A.data.groups[id]; return g.joined > date ? 'Not part of India on this date' : A.standing(id, date) === 'princely' ? 'Princely states' : g.name; }
    if (layer === 'map') return STAND[A.standing(id, date)][0];
    if (layer === 'control') { const r = A.rule(id, date); return r.kind === 'cm' ? `${A.data.people[r.s[2]][0]}, ${abbr(P, r.s[3])}` : r.kind === 'pr' ? 'President’s Rule' : ['ut', 'd', 'agency', 'held', 'commissioner'].includes(A.standing(id, date)) ? 'Run by the Union government' : 'No ministry on record'; }
    const r = results(id); if (!r) return 'No election on record';
    if (focus) { const p = r.rows.find((x) => x[0] === focus); return `${abbr(P, focus)}: ${p?.[1] ?? 0} of ${r.seats} seats, ${r.label}`; }
    return `${abbr(P, r.rows[0][0])} won ${r.rows[0][1]} of ${r.seats}, ${r.label}`;
  }

  return (
    <div className="at">
      <div className="at-bar">
        <fieldset className="seg"><legend className="sr">What the map shows</legend>{(Object.keys(LAYERS) as Layer[]).map((l) => <label key={l}><input type="radio" name="layer" checked={layer === l} onChange={() => { setLayer(l); setPlay(false); }} /><span>{LAYERS[l]}</span></label>)}</fieldset>
        <label>State or territory<select value={here} onChange={(e) => { choose(e.target.value); if (e.target.value) { const o = outlines.find((x) => x.id === e.target.value); if (o && o.area < 1500) zoomTo(o.id); } }}><option value="">All of India</option>{[...outlines].sort((a, b) => A.name(a.id, date).localeCompare(A.name(b.id, date))).map((o) => <option key={o.id} value={o.id}>{A.name(o.id, date)}</option>)}</select></label>
        {layer !== 'map' && <label>Party<select value={focus} onChange={(e) => setFocus(e.target.value)}><option value="">All parties</option>{layer === 'control' && <option value="PR">President’s Rule</option>}{partyList.map((p) => <option key={p} value={p}>{pname(P, p)}</option>)}</select></label>}
        <div className="chk"><label><input type="checkbox" checked={names} onChange={(e) => setNames(e.target.checked)} />Names</label><label><input type="checkbox" checked={caps} onChange={(e) => setCaps(e.target.checked)} />Capitals</label>
          {(layer === 'ls' || (layer === 'as' && here)) && <label><input type="checkbox" checked={bySeat && (layer !== 'ls' || !!ls?.[4])} disabled={layer === 'ls' && !ls?.[4]} onChange={(e) => { setBySeat(e.target.checked); if (e.target.checked && layer === 'as') zoomTo(here); }} />Constituencies</label>}</div>
      </div>


      <div className="at-stage">
        <div className="at-map" ref={box}
          onPointerMove={(e) => {
            if (drag.current && zoom) { const r = box.current!.getBoundingClientRect(), s = drag.current.v[2] / r.width; const dx = (e.clientX - drag.current.x) * s, dy = (e.clientY - drag.current.y) * s; if (Math.abs(dx) + Math.abs(dy) > 4 * s) drag.current.moved = true; setZoom([drag.current.v[0] - dx, drag.current.v[1] - dy, drag.current.v[2], drag.current.v[3]]); return; }
            const t = (e.target as Element).getAttribute('data-k'); const r = box.current!.getBoundingClientRect(); setHot(t ? { k: t, x: e.clientX - r.left, y: e.clientY - r.top } : undefined);
          }}
          onPointerDown={(e) => { if (zoom && e.pointerType === 'mouse') drag.current = { x: e.clientX, y: e.clientY, v: zoom, moved: false }; }}
          onPointerUp={() => setTimeout(() => (drag.current = undefined))} onPointerLeave={() => { setHot(undefined); drag.current = undefined; }}
          onClick={(e) => { if (drag.current?.moved) return; const t = (e.target as Element).getAttribute('data-k'); if (!t || t.startsWith('s')) return; if (outlines.some((o) => o.id === t)) setUnit(t === here ? '' : t); }}>
          <svg viewBox={view.map((n) => n.toFixed(1)).join(' ')} role="img" aria-label={`Map of India on ${fmtDay(date)}: ${LAYERS[layer].toLowerCase()}. The table below lists the same facts.`} className={zoom ? 'z' : ''}>
            <defs>
              <pattern id="pr" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f3ead8" /><rect width="4" height="9" fill="#5b5566" /></pattern>
              <pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#ece3d0" /><circle cx="2.5" cy="2.5" r="1.1" fill="#a8987a" /><circle cx="7" cy="7" r="1.1" fill="#a8987a" /></pattern>
              <pattern id="adm" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2.1" height="7" fill="#fffdf7" opacity=".85" /></pattern>
            </defs>
            <g className="u"><Paths shapes={outlines} fill={fill} sw={1.15 * k} /></g>
            {seatMode && seatFile && seatFile.shapes.length > 0 && <g className="s"><Paths shapes={seatFile.shapes} fill={seatFill} sw={0.45 * k} /></g>}
            {seatMode && <g className="o" pointerEvents="none">{outlines.map((o) => <path key={o.id} d={o.d} strokeWidth={1.3 * k} />)}</g>}
            <g pointerEvents="none">{A.hatch.map((h) => <path key={h.k} d={h.d} fill="url(#adm)" stroke="none" />)}</g>
            {!seatMode && small.map((o) => <circle key={o.id} data-k={o.id} cx={o.c[0]} cy={o.c[1]} r={8.5 * k} fill={fill(o.id)} stroke="#fffdf7" strokeWidth={2 * k} className="dot" />)}
            {layer === 'map' && changed.map((id) => <path key={id} d={outlines.find((o) => o.id === id)?.d} className="chg" strokeWidth={3 * k} />)}
            {layer === 'control' && outlines.filter((o) => A.rule(o.id, date).kind === 'cm' && A.coalition(o.id, date)).map((o) => <path key={o.id} className="co" d={`M${o.c[0]} ${o.c[1] - 19 * k}l${6 * k} ${6 * k}l${-6 * k} ${6 * k}l${-6 * k} ${-6 * k}z`} strokeWidth={1.6 * k} />)}
            {(hot && !hot.k.startsWith('s') ? [hot.k, here] : [here]).map((id, i) => { const o = id && outlines.find((x) => x.id === id); return o ? <path key={i} d={o.d} className="sel" strokeWidth={(id === here ? 3.4 : 2) * k} /> : null; })}
            {names && !seatMode && <g className="lab" style={{ fontSize: 15.5 * k, strokeWidth: 3.6 * k }}>{outlines.filter((o) => o.area > 900 * k * k && A.name(o.id, date).length * 7.6 * k < o.box[2] * 1.12).map((o) => <text key={o.id} x={o.c[0]} y={o.c[1] + 5 * k}>{A.name(o.id, date)}</text>)}</g>}
            {caps && <g className="cap" style={{ fontSize: 13.5 * k, strokeWidth: 3.2 * k }}>{A.capitals(date).map((c) => <g key={c[0] + c[1]}><circle cx={c[2]} cy={c[3]} r={3.6 * k} strokeWidth={1.4 * k} /><text x={c[2] + 6 * k} y={c[3] + 4.5 * k}>{c[1]}</text></g>)}</g>}
          </svg>
          <p className="yr" aria-hidden="true">{year}</p>
          <div className="zm"><button type="button" onClick={() => scale(0.65)} aria-label="Zoom in">+</button><button type="button" onClick={() => scale(1.55)} aria-label="Zoom out" disabled={!zoom}>−</button>{here && !zoom && <button type="button" className="w" onClick={() => zoomTo(here)}>Zoom to {A.name(here, date)}</button>}{zoom && <button type="button" className="w" onClick={() => setZoom(null)}>Whole map</button>}</div>
          {tip && <p className="tip" style={{ left: Math.min(hot!.x + 14, (box.current?.clientWidth ?? 400) - 220), top: hot!.y + 16 }}><b>{tip.t}</b>{tip.s}</p>}
        </div>

        <div className="at-side">
          <p className="dt">{fmtDay(date)}</p>
          {here ? <UnitCard A={A} P={P} id={here} date={date} close={() => choose('')} go={setDate} /> : (
            <>
              <div className="top">
                {pm && <Person A={A} id={pm[2]} role={pm[4] ? 'Acting Prime Minister' : 'Prime Minister'} sub={pm[3] ? pname(P, pm[3]) : ''} />}
                {pres && <Person A={A} id={pres[2]} role={date < '1950-01-26' ? 'Governor-General' : pres[4] ? 'Acting President' : 'President'} />}
              </div>
              <Legend />
            </>
          )}
        </div>
      </div>

      <Time A={A} P={P} date={date} set={(d) => { setDate(clamp(d)); }} play={play} setPlay={(v) => { if (v && date >= max) setDate('1947-08-15'); setPlay(v); }} go={go} stops={stops} stopName={stopName} />

      <p className="at-key"><span><i className="pmk" />Party of the Prime Minister</span><span><i className="ge" />General election</span><span><i className="er" />Change to the map</span><span>The arrows move to the previous or next {stopName}.</span></p>
      <div className="at-below">
        {layer === 'map' || changed.length > 0 && year === Number(era.date.slice(0, 4)) ? <section><h2>The map since {fmtDay(era.date)}</h2><p>{era.what}</p>{A.data.renames.filter((r) => r[0].slice(0, 4) === String(year)).map((r) => <p key={r[1]}><b>{fmtDay(r[0])}.</b> {r[2]}</p>)}{changed.length > 0 && <p className="ch">Drawn differently from before: {changed.map((c, i) => <span key={c}>{i > 0 && ', '}<button type="button" onClick={() => setUnit(c)}>{A.name(c, date)}</button></span>)}.</p>}</section> : null}
        {layer === 'control' && <section><h2>{here ? `Changes in ${A.name(here, date)}, ${year}` : `Changes of ruling party in ${year}`}</h2>{yearFlips.length ? <ul className="fl">{yearFlips.map((f) => <li key={f.date + f.unit}><button type="button" onClick={() => { setDate(f.date); setUnit(f.unit); }}><span>{fmtDay(f.date, true).replace(` ${year}`, '')}</span><b>{A.name(f.unit, f.date)}</b> {f.from ? `${abbr(P, f.from)} to ${abbr(P, f.to)}` : abbr(P, f.to)}</button></li>)}</ul> : <p>The ruling party did not change {here ? 'here' : 'in any state'} that year.</p>}</section>}
        {(layer === 'ls' || layer === 'as') && <section><h2>{layer === 'ls' ? `General election of ${ls?.[2] ?? '1951–52'}` : here && asm ? `${A.name(here, date)}, ${asm[1]}` : 'Assembly elections'}</h2><p>{layer === 'ls' ? (ls ? <>The map shows the last general election before the date. {ls[4] ? 'Tick “Constituencies” to see every seat.' : 'No open file of constituency boundaries exists for elections before 1977, so results are shown by state.'} <a href={`/elections/general/${ls[0]}/`}>All results of {ls[2]}</a></> : 'No general election had been held yet.') : here && asm ? <><a href={`/elections/states/${here}/${asm[2]}/`}>Every seat in this election</a></> : 'Each state shows its own most recent election before the date, so neighbouring states may be several years apart. Choose a state to see its constituencies.'}</p></section>}
        <section><h2>Events of {year}</h2>{near.length ? <ul className="evs">{near.slice(0, 9).map((e) => <li key={e[0] + e[1]}><button type="button" onClick={() => setDate(clamp(e[0].length === 10 ? e[0] : okDate(e[0])))} title={`Move the map to ${fmtDay(e[0])}`}>{fmtDay(e[0], true).replace(` ${year}`, '')}</button>{e[3] ? <a href={e[3]}>{e[1]}</a> : <span>{e[1]}</span>}</li>)}</ul> : <p>No national event is listed for this year.</p>}<p><a href={`/timeline/#y${year}`}>Timeline for {year}</a></p></section>
      </div>

      <details className="at-tab" onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setHot(undefined)}>
        <summary>Show this map as a table</summary>
        <Table />
      </details>
    </div>
  );

  function Legend() {
    if (layer !== 'map' && focus && (layer === 'ls' || layer === 'as') && !seatMode) return <div className="ramp"><p>Share of a state’s seats won by {pname(P, focus)}{layer === 'ls' && ls ? `, ${ls[2]}` : ', last assembly election'}</p><ol>{RAMP.map((c, i) => <li key={c}><i style={{ background: c }} />{['None', 'Under 15%', '15–30%', '30–45%', '45–60%', '60–80%', '80% and over'][i]}</li>)}</ol><button type="button" className="clr" onClick={() => setFocus('')}>Show all parties</button></div>;
    return (
      <div>
        <p className="lh">{layer === 'map' ? 'Kinds of unit on this date' : layer === 'control' ? 'States and territories by party of the Chief Minister' : layer === 'ls' ? `Seats won nationally, ${ls?.[2] ?? ''}` : 'States by largest party in the assembly'}</p>
        <ul className="lg">{legend.list.slice(0, 11).map(([id, n]) => <li key={id}><i style={{ background: layer === 'map' ? STAND[id][1] : id === 'PR' ? 'repeating-linear-gradient(135deg,#5b5566 0 2px,#f3ead8 2px 5px)' : colour(P, id) }} />{layer === 'map' ? STAND[id][0] : <button type="button" aria-pressed={focus === id} onClick={() => setFocus(focus === id ? '' : id)}>{pname(P, id)}</button>}<b>{n}</b></li>)}{legend.list.length > 11 && <li className="more">and {legend.list.length - 11} more</li>}</ul>
        <p className="nt">{layer === 'control' ? <>The colour is the party of the Chief Minister, or Premier before 1950. A <i className="dia" /> marks a coalition or a government that needed outside support. Hatching marks President’s Rule. {legend.none > 0 && 'Pale areas had no elected ministry, or none is on record.'}</> : layer === 'map' ? 'Areas with pale stripes in the north are claimed by India and administered by Pakistan or China.' : 'The colour is the party that won the most seats, which may be fewer than half.'}</p>
        {focus && <button type="button" className="clr" onClick={() => setFocus('')}>Show all parties</button>}
      </div>
    );
  }
  function Table() {
    const rows = [...outlines].sort((a, b) => A.name(a.id, date).localeCompare(A.name(b.id, date)));
    return <div className="tw" tabIndex={0}><table><caption>{fmtDay(date)}. Results are from the last election before this date.</caption><thead><tr><th scope="col">Unit</th><th scope="col">Status</th><th scope="col">Capital</th><th scope="col">Government</th><th scope="col">Since</th><th scope="col">Lok Sabha, {ls?.[2] ?? '–'}</th><th scope="col">Assembly</th></tr></thead><tbody>{rows.map((o) => { const r = A.rule(o.id, date); const e = ls?.[5][o.id]; const a = A.assembly(o.id, date); return <tr key={o.id}><th scope="row">{A.name(o.id, date)}</th><td>{STAND[A.standing(o.id, date)][0]}</td><td>{A.capitals(date).filter((c) => c[0] === o.id).map((c) => c[1]).join(', ') || '–'}</td><td>{r.kind === 'cm' ? `${A.data.people[r.s[2]][0]} (${abbr(P, r.s[3])})` : r.kind === 'pr' ? 'President’s Rule' : '–'}</td><td>{r.kind === 'cm' ? fmtDay(r.s[4], true) : r.kind === 'pr' ? fmtDay(r.from, true) : '–'}</td><td>{e ? e[1].filter((p) => p[1]).slice(0, 3).map((p) => `${abbr(P, p[0])} ${p[1]}`).join(', ') : '–'}</td><td>{a ? `${a[1]}: ${a[4].slice(0, 2).map((p) => `${abbr(P, p[0])} ${p[1]}`).join(', ')}` : '–'}</td></tr>; })}</tbody></table></div>;
  }
}

function Person({ A, id, role, sub }: { A: Model; id: string; role: string; sub?: string }) {
  const [n, img] = A.data.people[id];
  return <div className="pp">{img ? <img src={`/img/people/${id}.webp`} alt="" width="56" height="70" loading="lazy" /> : <span className="mg" aria-hidden="true">{n.split(/[\s.]+/).map((w) => w[0]).slice(0, 2).join('')}</span>}<div><p className="rl">{role}</p><p className="nm"><a href={`/people/${id}/`}>{n}</a>{sub && <span>{sub}</span>}</p></div></div>;
}

function UnitCard({ A, P, id, date, close, go }: { A: Model; P: PartyMap; id: string; date: string; close: () => void; go: (d: string) => void }) {
  const g = A.data.groups[id], u = A.data.units[id];
  const top = <div className="uh"><h2>{A.name(id, date)}</h2>{u?.v && !g && <p lang={u.l} className="nv">{u.v}</p>}<button type="button" onClick={close}>Close</button></div>;
  if (g) return <div className="uc">{top}<p>{g.joined > date ? 'Not part of India on this date.' : STAND[A.standing(id, date)][0] + '.'}</p><p>{g.note}</p></div>;
  const r = A.rule(id, date), co = A.coalition(id, date), cap = A.capitals(date).filter((c) => c[0] === id), a = A.assembly(id, date), l = A.ls(date), e = l?.[5][id];
  const line = [...(A.data.cm[id] ?? []).filter((s, i, all) => i === 0 || all[i - 1][4] !== s[4]).map((s) => ({ d: s[4], t: A.data.people[s[2]][0] })), ...(A.data.pr[id] ?? []).map((s) => ({ d: s[0], t: 'President’s Rule' }))].sort((x, y) => x.d.localeCompare(y.d));
  const cur = r.kind === 'cm' ? r.s[4] : r.kind === 'pr' ? r.from : date;
  const prev = line.filter((x) => x.d < cur).at(-1), next = line.find((x) => x.d > cur);
  return (
    <div className="uc">
      {top}
      <p className="st">{STAND[A.standing(id, date)][0]}{cap.length > 0 && <>. Capital: {cap.map((c) => c[1]).join(' and ')}</>}</p>
      {r.kind === 'cm' && <div className="top"><Person A={A} id={r.s[2]} role={`${r.s[5] ? 'Acting ' : ''}${r.s[6] || 'Chief Minister'}`} sub={pname(P, r.s[3])} /></div>}
      {r.kind === 'cm' && <p className="sp"><i style={{ background: colour(P, r.s[3]) }} />In office from {fmtDay(r.s[4])}{(() => { const x = A.data.cm[id].filter((s) => s[4] === r.s[4]).at(-1)![1]; return x ? ` to ${fmtDay(x)}` : ''; })()}.</p>}
      {co && r.kind === 'cm' && <p className="cn"><b>{co[2]}.</b> {co[3].some((x) => x !== r.s[3]) && <>With {co[3].filter((x) => x !== r.s[3]).map((x) => abbr(P, x)).join(', ')}. </>}{co[4]}</p>}
      {r.kind === 'pr' && <p className="sp"><i className="h" /><b>President’s Rule</b> from {fmtDay(r.from)}{r.to ? ` to ${fmtDay(r.to)}` : ''}. The Governor ran the state for the Union government. <a href={`/centre-state/presidents-rule/#pr-${id}-${r.from}`}>Reason</a></p>}
      {r.kind === 'none' && <p className="sp">{['ut', 'c', 'd', 'agency', 'held', 'commissioner'].includes(A.standing(id, date)) ? 'It had no ministry of its own on this date and was run by the Union government.' : 'No ministry is on record for this date.'}</p>}
      {(prev || next) && <p className="pn">{prev && <button type="button" onClick={() => go(prev.d)}><span>Before</span>{prev.t}</button>}{next && <button type="button" onClick={() => go(next.d)}><span>After</span>{next.t}</button>}</p>}
      {a && <Mini P={P} title={`Assembly, ${a[1]}`} seats={a[3]} rows={a[4]} href={`/elections/states/${id}/${a[2]}/`} />}
      {e && <Mini P={P} title={`Lok Sabha, ${l![2]}`} seats={e[0]} rows={e[1].filter((x) => x[1])} href={`/elections/general/${l![0]}/`} />}
      <p className="lk"><a href={`/states/${id}/`}>History of {A.data.units[id].n}</a><a href={`/timeline/?state=${id}`}>Timeline</a></p>
    </div>
  );
}
function Mini({ P, title, seats, rows, href }: { P: PartyMap; title: string; seats: number; rows: PartySeats[]; href: string }) {
  const top = rows.slice(0, 4), rest = seats - top.reduce((n, r) => n + r[1], 0);
  return <div className="mn"><p><a href={href}>{title}</a></p><div className="bar" role="img" aria-label={top.map((r) => `${pname(P, r[0])} ${r[1]}`).join(', ')}>{top.map((r) => <i key={r[0]} style={{ flexGrow: r[1], background: colour(P, r[0]) }} />)}{rest > 0 && <i style={{ flexGrow: rest, background: '#cfc5af' }} />}</div><p className="t">{top.map((r) => <span key={r[0]}><i style={{ background: colour(P, r[0]) }} />{abbr(P, r[0])} {r[1]}</span>)}{rest > 0 && <span>others {rest}</span>}</p></div>;
}

export function Time({ A, P, date, set, play, setPlay, go, stops, stopName }: { A: Model; P: PartyMap; date: string; set: (d: string) => void; play: boolean; setPlay: (v: boolean) => void; go: (d: 1 | -1) => void; stops: string[]; stopName: string }) {
  const max = A.data.to, last = toMonth(max), X = (d: string) => (100 * (toMonth(d) + (Number(d.slice(8, 10) || 15) - 1) / 31)) / (last + 1);
  const years = Array.from({ length: Number(max.slice(0, 4)) - 1947 + 1 }, (_, i) => 1947 + i);
  return (
    <div className="at-time">
      <button type="button" className="pl" onClick={() => setPlay(!play)}>{play ? 'Pause' : 'Play'}</button>
      <button type="button" className="st" onClick={() => go(-1)} disabled={!stops.some((s) => s < date)} aria-label={`Previous ${stopName}`} title={`Previous ${stopName}`}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1 3 6l5 5" /></svg></button>
      <button type="button" className="st" onClick={() => go(1)} disabled={!stops.some((s) => s > date)} aria-label={`Next ${stopName}`} title={`Next ${stopName}`}><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m4 1 5 5-5 5" /></svg></button>
      <div className="tr">
        <div className="pmr" aria-hidden="true">{A.data.pm.map((p) => { const a = X(p[0]), b = X(p[1] || max); return <i key={p[0]} style={{ left: `${a}%`, width: `calc(${b - a}% - 1px)`, background: colour(P, p[3]) }} title={`${A.data.people[p[2]][0]}, ${pname(P, p[3])}`}>{b - a > 7 && <span>{A.data.people[p[2]][0].split(' ').at(-1)}</span>}</i>; })}</div>
        <input type="range" min={0} max={last} value={toMonth(date)} onChange={(e) => { setPlay(false); set(monthEnd(Number(e.target.value), max)); }} aria-label="Date shown on the map" aria-valuetext={fmtDay(date)} />
        <div className="tk" aria-hidden="true">{A.data.ls.map((e) => <i key={e[0]} className="ge" style={{ left: `${X(e[1])}%` }} title={`General election, ${e[2]}`} />)}{A.eras.eras.slice(1).map((e) => <i key={e.date} className="er" style={{ left: `${X(e.date)}%` }} title={e.what} />)}{years.filter((y) => y % 10 === 0).map((y) => <b key={y} style={{ left: `${X(`${y}-01-01`)}%` }}>{y}</b>)}</div>
      </div>
      <label><span className="sr">Year</span><select value={date.slice(0, 4)} onChange={(e) => set(monthEnd(toMonth(`${e.target.value}-${e.target.value === '1947' && date.slice(5, 7) < '08' ? '08' : date.slice(5, 7)}-01`), max))}>{years.map((y) => <option key={y}>{y}</option>)}</select></label>
    </div>
  );
}
