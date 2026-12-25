import { useEffect, useMemo, useRef, useState } from 'react';
import { fmt, pc, useJson, useParties } from './useJson';
import { loadLayer, pad, step, RAMP, union, type Shape } from './geo';
import './map.css';

type W = [name: string, party: string, votes: number, share: number];
interface Seat { n: number; name: string; res: string; k: number; to: number; valid: number; w: W[]; r?: W; m?: number; c: number; unc?: 1; g?: number }
interface File { map?: string[]; states?: { s: string; name: string; seats: number }[]; pcs?: [string, Seat][]; acs?: Seat[] }
const MODES = { party: 'Winning party', margin: 'Winning margin', turnout: 'Turnout' } as const;
/** Districts of Jammu and Kashmir and Ladakh that India claims and Pakistan administers. */
const beyond = (s: Shape) => /^Administered/.test(s.p.n);
const CUTS = { margin: [2, 5, 10, 15, 25, 40], turnout: [45, 52, 58, 64, 70, 78] };

/** Constituency map for one election. The table under it carries the same data for keyboard and screen-reader users. */
export default function ResultsMap({ src, title, unit = '' }: { src: string; title: string; unit?: string }) {
  const { data, error } = useJson<File>(src);
  const P = useParties();
  const [shapes, setShapes] = useState<Shape[][]>();
  const [adm, setAdm] = useState<Shape[]>([]);
  const [land, setLand] = useState<Shape[]>([]);
  const [mode, setMode] = useState<keyof typeof MODES>('party');
  const [state, setState] = useState(unit);
  const [on, setOn] = useState<number>();
  const [hot, setHot] = useState<{ i: number; x: number; y: number }>();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const n = data?.acs ? Number(new URLSearchParams(location.search).get('seat')) : 0;
    const s = n ? data!.acs!.find((x) => x.n === n) : undefined;
    if (s?.g != null) setOn(s.g);
  }, [data]);
  useEffect(() => { if (data?.map) Promise.all(data.map.map(loadLayer)).then(setShapes).catch(() => setShapes([])); }, [data]);
  const jk = !!data?.acs && !!data.map?.some((l) => l.includes('jammu-and-kashmir'));
  const north = !!data?.map && (data.pcs ? !state || state === 'jammu-and-kashmir' || state === 'ladakh' : jk);
  // The boundary file for Jammu and Kashmir before 2019 lacks 11 seats, so the land of the state is drawn behind them.
  const old = jk && !data?.map?.some((l) => l.includes('2022'));
  useEffect(() => {
    if (north && (!jk || old)) loadLayer('administered').then(setAdm, () => {});
    if (jk) loadLayer('districts').then((l) => {
      const own = l.filter((s) => s.p.s === 'jammu-and-kashmir' || (old && s.p.s === 'ladakh'));
      setLand(own); if (!old) setAdm(own.filter(beyond));
    }, () => {});
  }, [north, jk, old]);
  const seats = useMemo(() => (data?.pcs ? data.pcs.map(([u, s]) => ({ ...s, u })) : (data?.acs ?? []).map((s) => ({ ...s, u: '' }))), [data]);
  const byShape = useMemo(() => new Map(seats.filter((s) => s.g != null).map((s) => [s.g!, s])), [seats]);
  const all = useMemo(() => (shapes ?? []).flatMap((l, li) => l.map((s) => ({ ...s, id: li * 1000 + s.i }))), [shapes]);
  const view = useMemo(() => {
    if (!all.length) return undefined;
    const pick = state ? all.filter((s) => byShape.get(s.id)?.u === state) : all;
    return pad(union((land.length ? land : [...(pick.length ? pick : all), ...(north ? adm : [])]).map((s) => s.box)));
  }, [all, state, byShape, north, adm, land]);
  const legend = useMemo(() => {
    const c = new Map<string, number>();
    seats.filter((s) => !state || s.u === state).forEach((s) => s.w.forEach((w) => c.set(w[1], (c.get(w[1]) ?? 0) + 1)));
    return [...c].sort((a, b) => b[1] - a[1]);
  }, [seats, state]);

  if (error) return <p className="ex-msg" role="alert">{error}</p>;
  if (!data || !shapes || !P) return <div className="mapwait"><p className="ex-msg">Loading the map…</p></div>;
  if (!all.length || !view) return <p className="ex-msg">The map file could not be loaded. The table below has every result.</p>;

  const pick = (s?: (typeof seats)[number]) => {
    if (!s) return 'var(--parchment)';
    if (mode === 'party') return P[s.w[0][1]]?.[2] ?? '#8f8a80';
    const v = mode === 'margin' ? (s.m == null ? undefined : (100 * s.m) / (s.valid || 1)) : s.to || undefined;
    return v == null ? '#e8e0cd' : step(v, CUTS[mode]);
  };
  const cur = byShape.get(hot?.i ?? on ?? -1);
  const span = Math.max(view[2], view[3]), sw = span / 1500, hatch = span / 170;
  const missing = seats.filter((s) => s.g == null).length;
  const move = (e: React.PointerEvent) => {
    const t = (e.target as Element).getAttribute('data-i');
    const r = box.current!.getBoundingClientRect();
    setHot(t ? { i: Number(t), x: e.clientX - r.left, y: e.clientY - r.top } : undefined);
  };
  return (
    <div className="rmap">
      <div className="filters">
        {data.states && !unit && <label>Zoom to<select value={state} onChange={(e) => { setState(e.target.value); setOn(undefined); }}><option value="">All of India</option>{data.states.map((s) => <option key={s.s} value={s.s}>{s.name} ({s.seats})</option>)}</select></label>}
        <fieldset className="seg"><legend>Colour by</legend>{(Object.keys(MODES) as (keyof typeof MODES)[]).map((m) => <label key={m}><input type="radio" name={`mode-${src}`} checked={mode === m} onChange={() => setMode(m)} /><span>{MODES[m]}</span></label>)}</fieldset>
      </div>
      <div className="body">
        <div className="canvas" ref={box} onPointerMove={move} onPointerLeave={() => setHot(undefined)} onClick={(e) => { const t = (e.target as Element).getAttribute('data-i'); setOn(t ? Number(t) : undefined); }}>
          <svg viewBox={view.map((n) => n.toFixed(1)).join(' ')} role="img" aria-label={`${title}: map coloured by ${MODES[mode].toLowerCase()}. The table below lists every seat.`}>
            {land.map((s) => <path key={`l${s.i}`} d={s.d} fill="var(--parchment)" stroke="var(--ivory)" strokeWidth={sw} pointerEvents="none" />)}
            {all.map((s) => { const r = byShape.get(s.id); const dim = state && r?.u !== state; return <path key={s.id} d={s.d} data-i={s.id} fill={pick(r)} opacity={dim ? 0.16 : 1} stroke="var(--ivory)" strokeWidth={sw} />; })}
            {north && <g pointerEvents="none"><defs><pattern id="adm-h" width={hatch} height={hatch} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={hatch} height={hatch} fill="var(--ivory)" /><path d={`M0 0v${hatch}`} stroke="var(--ink-3)" strokeWidth={hatch * 0.25} /></pattern></defs>{adm.map((s) => <path key={s.i} d={s.d} fill="url(#adm-h)" stroke="var(--ivory)" strokeWidth={sw} />)}</g>}
            {(hot?.i ?? on) != null && <path d={all.find((s) => s.id === (hot?.i ?? on))?.d} fill="none" stroke="var(--ink)" strokeWidth={sw * 3.2} pointerEvents="none" />}
          </svg>
          {hot && byShape.get(hot.i) && <p className="tip" style={{ left: Math.min(hot.x + 14, (box.current?.clientWidth ?? 400) - 210), top: hot.y + 14 }}><b>{byShape.get(hot.i)!.name}</b>{P[byShape.get(hot.i)!.w[0][1]]?.[0]}, {byShape.get(hot.i)!.w[0][0]}</p>}
        </div>
        <div className="side">
          {mode === 'party' ? (
            <ul className="lg">{legend.slice(0, 14).map(([id, n]) => <li key={id}><i style={{ background: P[id]?.[2] ?? '#888' }} />{P[id]?.[1] ?? id}<b>{n}</b></li>)}{legend.length > 14 && <li className="more">and {legend.length - 14} others</li>}</ul>
          ) : (
            <div className="ramp"><p>{mode === 'margin' ? 'Margin over the runner-up, as a share of valid votes' : 'Votes cast as a share of electors'}</p><ol>{RAMP.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? `under ${CUTS[mode][0]}%` : i === RAMP.length - 1 ? `${CUTS[mode][i - 1]}% and over` : `${CUTS[mode][i - 1]}–${CUTS[mode][i]}%`}</li>)}</ol></div>
          )}
          <div className="seat" aria-live="polite">
            {cur ? (
              <>
                <p className="nm">{cur.name}{cur.res && <span className="res">{cur.res}</span>}</p>
                <p><b>{cur.w[0][0]}</b>, {P[cur.w[0][1]]?.[1]}, won with {pc(cur.w[0][3])}{cur.unc && ' (unopposed)'}.</p>
                {cur.r && <p>Runner-up: {cur.r[0]}, {P[cur.r[1]]?.[0]}, {pc(cur.r[3])}. Margin {fmt(cur.m)} votes.</p>}
                {cur.to ? <p>Turnout {pc(cur.to)}.</p> : null}
              </>
            ) : <p className="hint">Point at a seat, or tap it, to see the result.</p>}
          </div>
        </div>
      </div>
      <p className="label">Boundaries: DataMeet and india-constituency-maps, simplified and approximate, not for legal use. <a href="/about/licences/">Licences</a>.{north && ' Hatched areas are claimed by India and administered by Pakistan or China. No Indian election is held there.'}{missing ? ` ${missing} ${missing === 1 ? 'seat is' : 'seats are'} not drawn because no open boundary was found.` : ''}</p>
    </div>
  );
}
