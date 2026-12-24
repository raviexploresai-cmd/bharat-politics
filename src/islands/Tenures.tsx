import { useEffect, useMemo, useRef, useState } from 'react';
import { loadAtlas, colour, abbr, pname, fmtDay, monthEnd, toMonth, type Atlas as Model } from './atlas-core';
import { loadJson, type PartyMap } from './useJson';
import './tenures.css';

export interface Row { id: string; group: string }
const H = 17, GAP = 26, LAB = 178, T0 = Date.UTC(1947, 7, 15);
const ms = (d: string) => Date.UTC(+d.slice(0, 4), (+d.slice(5, 7) || 7) - 1, +d.slice(8, 10) || 1);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Every state government since 1947 on one time scale, with the map, the Union and a table for the chosen day. */
export default function Tenures({ rows }: { rows: Row[] }) {
  const [m, setM] = useState<{ A: Model; P: PartyMap }>();
  const [err, setErr] = useState(false);
  const [date, setDate] = useState('');
  const [hi, setHi] = useState('');
  useEffect(() => {
    Promise.all([loadAtlas(), loadJson<PartyMap>('/data/parties.json')]).then(([A, P]) => {
      const q = new URLSearchParams(location.search), d = q.get('date') ?? '';
      setDate(/^\d{4}-\d\d-\d\d$/.test(d) && d >= '1947-08-15' && d <= A.data.to ? d : A.data.to);
      if (q.get('party')) setHi(q.get('party')!);
      setM({ A, P });
    }, () => setErr(true));
  }, []);
  useEffect(() => {
    if (!m || !date) return;
    const t = setTimeout(() => { const q = new URLSearchParams(); if (date !== m.A.data.to) q.set('date', date); if (hi) q.set('party', hi); history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}`); }, 250);
    return () => clearTimeout(t);
  }, [date, hi, m]);
  if (err) return <p className="tn-wait" role="alert">The data for this page could not be loaded. Check your connection and try again. The <a href="/chief-ministers/">Chief Ministers page</a> has the same facts as a list.</p>;
  if (!m || !date) return <p className="tn-wait">Loading eighty years of governments…</p>;
  return <Loaded {...m} rows={rows} date={date} setDate={setDate} hi={hi} setHi={setHi} />;
}

function Loaded({ A, P, rows, date, setDate, hi, setHi }: { A: Model; P: PartyMap; rows: Row[]; date: string; setDate: (d: string) => void; hi: string; setHi: (p: string) => void }) {
  const max = A.data.to;
  const stops = useMemo(() => [...new Set([...A.flips.map((f) => f.date), ...A.data.pm.map((p) => p[0])])].filter((d) => d >= '1947-08-15').sort(), [A]);
  const step = (dir: 1 | -1) => { const n = dir > 0 ? stops.find((s) => s > date) : stops.filter((s) => s < date).at(-1); if (n) setDate(n); };
  const pm = A.head(A.data.pm, date), pres = A.head(A.data.president, date) ?? A.head(A.data.gg, date), union = A.coalition('india', date);
  const year = date.slice(0, 4);
  const list = useMemo(() => rows.map((r) => ({ id: r.id, r: A.rule(r.id, date), c: A.coalition(r.id, date) })).filter((x) => x.r.kind !== 'none' && A.standing(x.id, date)), [A, rows, date]);
  const count = useMemo(() => { const c = new Map<string, number>(); for (const x of list) { const k = x.r.kind === 'cm' ? x.r.s[3] : 'PR'; c.set(k, (c.get(k) ?? 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]); }, [list]);
  const parties = useMemo(() => { const c = new Map<string, number>(); for (const l of Object.values(A.data.cm)) for (const s of l) if (s[3]) c.set(s[3], (c.get(s[3]) ?? 0) + ms(s[1] || max) - ms(s[0])); return [...c].sort((a, b) => b[1] - a[1]).map((x) => x[0]); }, [A, max]);
  const evs = A.data.events.filter((e) => e[0].startsWith(year));
  const who = (id: string) => A.data.people[id]?.[0] ?? id;

  return (
    <div className="tn">
      <div className="tn-bar">
        <label>Day<input type="date" min="1947-08-15" max={max} value={date} onChange={(e) => { const v = e.target.value; if (v >= '1947-08-15' && v <= max) setDate(v); }} /></label>
        <div className="st"><button type="button" onClick={() => step(-1)} disabled={!stops.some((s) => s < date)}>Previous change</button><button type="button" onClick={() => step(1)} disabled={!stops.some((s) => s > date)}>Next change</button><button type="button" onClick={() => setDate(max)} disabled={date === max}>Today</button></div>
        <label>Follow one party<select value={hi} onChange={(e) => setHi(e.target.value)}><option value="">All parties</option>{parties.map((p) => <option key={p} value={p}>{pname(P, p)}</option>)}</select></label>
      </div>
      <div className="tn-g">
        <Tapestry A={A} P={P} rows={rows} date={date} setDate={setDate} hi={hi} />
        <aside className="tn-side" aria-live="polite">
          <p className="d">{fmtDay(date)}</p>
          <MiniMap A={A} P={P} date={date} hi={hi} />
          <dl>
            {pm && <div><dt>Prime Minister</dt><dd><a href={`/people/${pm[2]}/`}>{who(pm[2])}</a><small><i style={{ background: colour(P, pm[3]) }} />{abbr(P, pm[3])}{pm[4] ? ', acting' : ''}</small></dd></div>}
            {pres && <div><dt>{date < '1950-01-26' ? 'Governor-General' : 'President'}</dt><dd><a href={`/people/${pres[2]}/`}>{who(pres[2])}</a>{pres[4] ? <small>acting</small> : null}</dd></div>}
            <div className="w"><dt>Union government</dt><dd>{union ? <><b>{union[2]}</b>{union[3].length > 1 && <span> {union[3].map((x) => abbr(P, x)).join(', ')}.</span>} {union[4]}</> : 'One party governed with a majority of its own.'}</dd></div>
          </dl>
          <p className="lh">Governments in the states and territories</p>
          <ul className="lg">{count.map(([p, n]) => <li key={p}><button type="button" disabled={p === 'PR'} onClick={() => setHi(hi === p ? '' : p)} aria-pressed={hi === p}><i className={p === 'PR' ? 'hatch' : ''} style={p === 'PR' ? undefined : { background: colour(P, p) }} />{pname(P, p)}</button><b>{n}</b></li>)}</ul>
        </aside>
      </div>
      <div className="tn-low">
        <section>
          <h2>Who governed each state on {fmtDay(date)}</h2>
          <div className="tbl-scroll"><table className="data"><thead><tr><th scope="col">State or territory</th><th scope="col">Head of government</th><th scope="col">Party</th><th scope="col">Since</th><th scope="col">Coalition or support</th></tr></thead><tbody>
            {[...list].sort((a, b) => A.name(a.id, date).localeCompare(A.name(b.id, date))).map(({ id, r, c }) => r.kind === 'cm'
              ? <tr key={id}><th scope="row"><a href={`/states/${id}/`}>{A.name(id, date)}</a></th><td><a href={`/people/${r.s[2]}/`}>{who(r.s[2])}</a>{r.s[5] ? ' (acting)' : ''}</td><td><i className="swatch" style={{ background: colour(P, r.s[3]) }} />{abbr(P, r.s[3])}</td><td>{fmtDay(r.s[4], true)}</td><td>{c ? `${c[2]}${c[3].length > 1 ? `: ${c[3].map((x) => abbr(P, x)).join(', ')}` : ''}` : ''}</td></tr>
              : r.kind === 'pr' ? <tr key={id} className="pr"><th scope="row"><a href={`/states/${id}/`}>{A.name(id, date)}</a></th><td colSpan={2}>{r.why === 'governor' ? 'Governor’s Rule' : 'President’s Rule'}</td><td>{fmtDay(r.from, true)}</td><td /></tr> : null)}
          </tbody></table></div>
        </section>
        <section className="ev"><h2>National events of {year}</h2>{evs.length ? <ul>{evs.map((e) => <li key={e[0] + e[1]}><button type="button" onClick={() => setDate(e[0].length === 10 ? (e[0] > max ? max : e[0]) : date)} title="Show this day">{fmtDay(e[0], true).replace(/ \d{4}$/, '')}</button>{e[3] ? <a href={e[3]}>{e[1]}</a> : <span>{e[1]}</span>}</li>)}</ul> : <p>No national event is recorded for this year.</p>}<p><a href={`/atlas/?date=${date}`}>Open this day in the political atlas</a></p></section>
      </div>
    </div>
  );
}

function Tapestry({ A, P, rows, date, setDate, hi }: { A: Model; P: PartyMap; rows: Row[]; date: string; setDate: (d: string) => void; hi: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [tip, setTip] = useState<{ x: number; y: number; id: string; d: string }>();
  const drag = useRef(false);
  const max = A.data.to, T1 = ms(max);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(640, Math.floor(e.contentRect.width)))); o.observe(box.current!); return () => o.disconnect(); }, []);
  const lay = useMemo(() => {
    let y = 86, g = ''; const pos: { id: string; y: number }[] = [], heads: { t: string; y: number }[] = [];
    for (const r of rows) { if (r.group !== g) { g = r.group; y += GAP - 6; heads.push({ t: g, y: y - 6 }); } pos.push({ id: r.id, y }); y += H; }
    return { pos, heads, h: y + 24 };
  }, [rows]);
  const X = (t: number) => LAB + ((w - LAB - 6) * (t - T0)) / (T1 - T0);
  const at = (d: string) => X(ms(d));
  const bars = useMemo(() => (
    <>
      {[1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => <g key={y} className="ax"><line x1={X(Date.UTC(y, 0, 1))} x2={X(Date.UTC(y, 0, 1))} y1={20} y2={lay.h - 20} /><text x={X(Date.UTC(y, 0, 1))} y={13}>{y}</text><text x={X(Date.UTC(y, 0, 1))} y={lay.h - 5}>{y}</text></g>)}
      <text className="lb" x={LAB - 10} y={39}>Prime Minister</text>
      {A.data.pm.map((p) => { const a = at(p[0]), b = at(p[1] || max); return <g key={p[0]}><rect x={a} y={24} width={Math.max(1, b - a - 1)} height={22} fill={colour(P, p[3])} className={hi && hi !== p[3] ? 'dim' : ''} />{b - a > 58 && <text className="in" x={(a + b) / 2} y={39}>{A.data.people[p[2]][0].split(' ').at(-1)}</text>}</g>; })}
      <text className="lb" x={LAB - 10} y={66}>General elections</text>
      {A.data.ls.map((e) => <g key={e[0]} className="ge"><path d={`M${at(e[1])} 54l5 6-5 6-5-6z`} /></g>)}
      {lay.heads.map((g) => <text key={g.t} className="hd" x={0} y={g.y}>{g.t}</text>)}
      {lay.pos.map(({ id, y }) => (
        <g key={id}>
          <text className="lb" x={LAB - 10} y={y + 11.5}>{A.data.units[id].n.replace('Dadra and Nagar Haveli and Daman and Diu', 'D. & N. Haveli').replace('Jammu and Kashmir', 'Jammu & Kashmir').replace('Patiala and East Punjab States Union', 'PEPSU')}</text>
          <line className="base" x1={LAB} x2={w - 6} y1={y + H - 1} y2={y + H - 1} />
          {(A.data.cm[id] ?? []).map((s, i) => { const a = at(s[0] < '1947-08-15' ? '1947-08-15' : s[0]), b = at(s[1] || max); return b > a ? <rect key={i} x={a} y={y + 1} width={Math.max(0.8, b - a - 0.7)} height={H - 4} fill={colour(P, s[3])} className={hi && hi !== s[3] ? 'dim' : ''} /> : null; })}
          {(A.data.pr[id] ?? []).map((s, i) => <rect key={`p${i}`} x={at(s[0])} y={y + 1} width={Math.max(1.2, at(s[1] || max) - at(s[0]) - 0.7)} height={H - 4} fill="url(#tn-h)" className={hi ? 'dim' : ''} />)}
        </g>
      ))}
    </>
  ), [A, P, lay, w, hi]);

  const where = (e: React.PointerEvent) => {
    const r = box.current!.querySelector('svg')!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const t = Math.min(T1, Math.max(T0, T0 + ((x - LAB) / (w - LAB - 6)) * (T1 - T0)));
    return { x, y, d: iso(t), id: lay.pos.find((p) => y >= p.y && y < p.y + H)?.id ?? '' };
  };
  const cx = at(date);
  const text = (() => {
    if (!tip?.id) return null;
    const r = A.rule(tip.id, tip.d);
    if (r.kind === 'cm') return <><b>{A.data.people[r.s[2]][0]}</b><br />{A.name(tip.id, tip.d)}, {abbr(P, r.s[3])}<br />{fmtDay(r.s[0], true)} to {fmtDay(r.s[1], true)}</>;
    if (r.kind === 'pr') return <><b>{r.why === 'governor' ? 'Governor’s Rule' : 'President’s Rule'}</b><br />{A.name(tip.id, tip.d)}<br />{fmtDay(r.from, true)} to {fmtDay(r.to, true)}</>;
    return null;
  })();
  return (
    <div className="tn-tap" ref={box}>
      <svg width={w} height={lay.h} role="img" aria-label="Bars show who governed each state from 1947 to today, coloured by the party of the Chief Minister. The table below lists the same facts for the chosen day."
        onPointerDown={(e) => { const q = where(e); if (q.x < LAB) return; drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); setDate(q.d); }}
        onPointerMove={(e) => { const q = where(e); if (drag.current) setDate(q.d); setTip(q.x >= LAB && q.id ? q : undefined); }}
        onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }} onPointerLeave={() => setTip(undefined)}>
        <defs><pattern id="tn-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#d8cfba" /><rect width="2.4" height="5" fill="#77746f" /></pattern></defs>
        {bars}
        <g className="cur"><line x1={cx} x2={cx} y1={18} y2={lay.h - 18} /><path d={`M${cx - 6} 14h12l-6 8z`} /></g>
      </svg>
      <label className="rg" style={{ marginLeft: LAB - 9 }}><span className="sr">Day shown</span><input type="range" min={0} max={toMonth(max)} value={toMonth(date)} onChange={(e) => setDate(monthEnd(+e.target.value, max))} aria-valuetext={fmtDay(date)} /></label>
      {tip && text && <div className="tn-tip" style={{ left: Math.min(tip.x + 14, w - 230), top: tip.y + 16 }}>{text}</div>}
    </div>
  );
}

function MiniMap({ A, P, date, hi }: { A: Model; P: PartyMap; date: string; hi: string }) {
  const O = A.outlines(date);
  return (
    <a className="tn-map" href={`/atlas/?date=${date}`} title="Open in the political atlas">
      <svg viewBox={`0 0 ${A.eras.width} ${A.eras.height}`} role="img" aria-label={`Map of India on ${fmtDay(date)}, coloured by ruling party`}>
        <defs><pattern id="tn-m" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="16" height="16" fill="#d8cfba" /><rect width="7" height="16" fill="#77746f" /></pattern></defs>
        {O.map((o) => { const l = A.label(o.id, date); return <path key={o.id} d={o.d} fill={l === 'PR' ? 'url(#tn-m)' : l ? colour(P, l) : '#ddd0b6'} opacity={hi && l !== hi ? 0.22 : 1} />; })}
      </svg>
    </a>
  );
}
