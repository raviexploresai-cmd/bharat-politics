import { useEffect, useMemo, useRef, useState } from 'react';
import { seats as layout } from '@/lib/hemicycle';
import type { Chamber } from './ChamberScrubber';
import { fmt, loadJson, pc, useJson, useParties, type PartyMap } from './useJson';
import { loadAtlas, type Atlas } from './atlas-core';
import { loadLayer, pad, union, type Shape } from './geo';
import './comparege.css';

type Row = [id: string, contested: number, won: number, share: number];
type GEs = [year: number, label: string, seats: number, electors: number, turnout: number | null, candidates: number, rows: Row[]];
interface Results { ge: GEs[]; gs: Record<string, Record<string, [seats: number, turnout: number | null, rows: Row[]]>> }
interface Seat { n: number; name: string; w: [string, string, number, number][]; g?: number }
interface File { map?: string[]; pcs: [string, Seat][] }
type Year = Chamber & { first: string; polls: string; pm: [string, string][] };

const PRESETS: [number, number, string][] = [[1984, 1989, 'Landslide to minority'], [2004, 2014, 'Coalition to majority'], [2014, 2019, 'A government returned'], [2019, 2024, 'Majority to coalition'], [1971, 1977, 'Before and after the Emergency']];
const sign = (n: number, d = 0) => (Math.abs(n) < 0.05 && d ? '0' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(d)}`);
/** Same boundaries and numbers across the years listed together. */
const FAMILY = (m?: string) => (m === 'pc-pre2008' ? 1 : m ? 2 : 0);

export default function CompareGE({ years }: { years: Year[] }) {
  const [a, setA] = useState(2019), [b, setB] = useState(2024);
  const R = useJson<Results>('/data/results.json'), P = useParties();
  useEffect(() => { const q = new URLSearchParams(location.search), ok = (x: string | null) => years.some((y) => y.year === Number(x)); if (ok(q.get('a'))) setA(Number(q.get('a'))); if (ok(q.get('b'))) setB(Number(q.get('b'))); }, []);
  const put = (x: number, y: number) => { setA(x); setB(y); history.replaceState(null, '', `${location.pathname}?a=${x}&b=${y}${location.hash}`); };
  const [ya, yb] = [a, b].map((y) => years.find((x) => x.year === y)!);
  const pick = (v: number, set: (y: number) => void, name: string) => <label><span>{name}</span><select value={v} onChange={(e) => set(Number(e.target.value))}>{years.map((y) => <option key={y.year} value={y.year}>{y.label}</option>)}</select></label>;
  return (
    <div className="cge">
      <div className="ctl">
        {pick(a, (y) => put(y, b), 'First election')}{pick(b, (y) => put(a, y), 'Second election')}
        <button type="button" onClick={() => put(b, a)}>Swap</button>
      </div>
      <div className="pre" role="group" aria-label="Suggested pairs">{PRESETS.map(([x, y, t]) => <button key={t} type="button" className={x === a && y === b ? 'on' : ''} aria-pressed={x === a && y === b} onClick={() => put(x, y)}><b>{years.find((v) => v.year === x)!.label} and {years.find((v) => v.year === y)!.label}</b><span>{t}</span></button>)}</div>
      <div className="two">{[ya, yb].map((y, i) => <House key={i} y={y} />)}</div>
      {R.error ? <p role="alert">{R.error}</p> : !R.data || !P ? <p className="wait">Loading the figures…</p> : <><Parties R={R.data} P={P} a={a} b={b} /><States R={R.data} P={P} a={ya} b={yb} /><Seats P={P} a={ya} b={yb} /></>}
    </div>
  );
}

function House({ y }: { y: Year }) {
  const { pts, r } = useMemo(() => layout(y.seats), [y.seats]);
  const own = useMemo(() => y.groups.flatMap((g) => Array.from({ length: g.seats }, () => g)), [y]);
  const half = Math.floor(y.seats / 2) + 1, top = y.groups[0];
  return (
    <section className="hs">
      <h2><a href={`/elections/general/${y.year}/`}>{y.label}</a></h2>
      <p className="when">{y.polls}</p>
      <svg viewBox="-106 -106 212 112" role="img" aria-label={`Lok Sabha after the ${y.label} general election. ${y.groups.map((g) => `${g.name} ${g.seats}`).join(', ')}.`}>
        {pts.map((p, k) => <circle key={k} r={r} cx={p.x} cy={p.y} fill={own[k]?.color ?? '#777'} />)}
        <text x="0" y="-16" textAnchor="middle" className="n">{top.seats}</text><text x="0" y="-3" textAnchor="middle" className="s">{top.abbr}, {half} for a majority</text>
      </svg>
      <ul className="lg">{y.groups.map((g) => <li key={g.id}><i style={{ background: g.color }} />{g.abbr}<b>{g.seats}</b></li>)}</ul>
      <p>{y.note} Prime Minister{y.pm.length > 1 ? 's' : ''} in that Lok Sabha: {y.pm.map(([n, h], i) => <span key={h}>{i > 0 && ', '}<a href={h}>{n}</a></span>)}.</p>
    </section>
  );
}

function Parties({ R, P, a, b }: { R: Results; P: PartyMap; a: number; b: number }) {
  const [all, setAll] = useState(false);
  const [A, B] = [a, b].map((y) => R.ge.find((g) => g[0] === y)!);
  const rows = useMemo(() => {
    const m = new Map<string, [Row?, Row?]>();
    for (const r of A[6]) m.set(r[0], [r, undefined]); for (const r of B[6]) m.set(r[0], [m.get(r[0])?.[0], r]);
    return [...m].filter(([id]) => id !== 'ind').map(([id, [x, y]]) => ({ id, x, y, top: Math.max(x?.[2] ?? 0, y?.[2] ?? 0), sh: Math.max(x?.[3] ?? 0, y?.[3] ?? 0) })).sort((p, q) => q.top - p.top || q.sh - p.sh);
  }, [A, B]);
  const big = rows.filter((r) => r.sh >= 1.5 || r.top >= 8), list = all ? rows : big, max = Math.ceil(Math.max(...rows.map((r) => r.sh)) / 10) * 10;
  return (
    <section>
      <h2>Party by party</h2>
      <p className="def">Share of valid votes and seats won.<span className="wide-only"> The open ring is {A[1]} and the filled dot {B[1]}.</span> A party missing from one year did not contest it under that name, won no seat, or had less than 0.4% of the votes.</p>
      <div className="tbl-scroll"><table className="pt"><thead><tr><th scope="col">Party</th><th scope="col" className="plot"><span>0%</span><span>Share of votes</span><span>{max}%</span></th><th scope="col" className="r">Votes {A[1]}</th><th scope="col" className="r">Votes {B[1]}</th><th scope="col" className="r">Change, points</th><th scope="col" className="r">Seats {A[1]}</th><th scope="col" className="r">Seats {B[1]}</th><th scope="col" className="r">Change</th></tr></thead>
        <tbody>{list.map(({ id, x, y }) => { const c = P[id]?.[2] ?? '#888', X = (v: number) => 6 + (288 * v) / max; return (
          <tr key={id}><th scope="row">{P[id]?.[3] ? <a href={`/parties/${id}/`}>{P[id]?.[0] ?? id}</a> : P[id]?.[0] ?? id}<small>{P[id]?.[1]}</small></th>
            <td className="plot"><svg viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><line x1="6" x2="294" y1="11" y2="11" className="ax" />{x && y && <line x1={X(x[3])} x2={X(y[3])} y1="11" y2="11" stroke={c} strokeWidth="3" />}</svg>{x && <i className="ring" style={{ left: `${X(x[3]) / 3}%`, borderColor: c }} />}{y && <i className="dot" style={{ left: `${X(y[3]) / 3}%`, background: c }} />}</td>
            <td className="r">{pc(x?.[3])}</td><td className="r">{pc(y?.[3])}</td><td className="r">{x && y ? sign(y[3] - x[3], 1) : '–'}</td><td className="r">{x?.[2] ?? '–'}</td><td className="r">{y?.[2] ?? '–'}</td><td className="r">{x && y ? sign(y[2] - x[2]) : '–'}</td></tr>); })}</tbody></table></div>
      {rows.length > big.length && <button type="button" className="more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show the larger parties only' : `Show all ${rows.length} parties`}</button>}
    </section>
  );
}

function useAtlas(on: boolean) { const [A, set] = useState<Atlas>(); useEffect(() => { if (on && !A) loadAtlas().then(set, () => {}); }, [on]); return A; }
function useSeen<T extends Element>() { const r = useRef<T>(null), [s, set] = useState(false); useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); o.disconnect(); } }, { rootMargin: '600px' }); if (r.current) o.observe(r.current); return () => o.disconnect(); }, []); return [r, s] as const; }

function States({ R, P, a, b }: { R: Results; P: PartyMap; a: Year; b: Year }) {
  const [ref, seen] = useSeen<HTMLElement>();
  const A = useAtlas(seen);
  const [hot, setHot] = useState<{ side: number; u: string; x: number; y: number }>();
  const lead = (y: number, u: string) => { const s = R.gs[y][u]; if (!s) return undefined; const top = [...s[2]].sort((p, q) => q[2] - p[2] || q[3] - p[3])[0]; return top && top[2] ? top : undefined; };
  const ids = [...new Set([...Object.keys(R.gs[a.year]), ...Object.keys(R.gs[b.year])])];
  const name = (u: string) => A?.data.units[u]?.n ?? u.split('-').map((w) => (w === 'and' ? w : w[0].toUpperCase() + w.slice(1))).join(' ');
  ids.sort((p, q) => name(p).localeCompare(name(q)));
  const both = ids.filter((u) => R.gs[a.year][u] && R.gs[b.year][u]), flip = both.filter((u) => lead(a.year, u)?.[0] !== lead(b.year, u)?.[0]);
  const keys = [...new Set([a, b].flatMap((y) => ids.map((u) => lead(y.year, u)?.[0]).filter(Boolean) as string[]))].sort((p, q) => ids.filter((u) => lead(b.year, u)?.[0] === q || lead(a.year, u)?.[0] === q).length - ids.filter((u) => lead(b.year, u)?.[0] === p || lead(a.year, u)?.[0] === p).length);
  // results are filed under the unit's name of the time, and the outline is that of the first sitting of the house
  const map = (y: Year, side: number) => (
    <figure key={side}>
      <figcaption>{y.label}</figcaption>
      <div className="mp" onPointerLeave={() => setHot(undefined)}>
        {A ? <svg viewBox={`0 0 ${A.eras.width} ${A.eras.height}`} role="img" aria-label={`States by leading party in ${y.label}. The table below has the same facts.`}>
          {A.outlines(y.first).map((o) => { const l = R.gs[y.year][o.id] ? lead(y.year, o.id) : undefined; return <path key={o.id} d={o.d} fill={l ? P[l[0]]?.[2] ?? '#888' : 'var(--parchment-2, #e4dac4)'} stroke="var(--ivory)" strokeWidth="1.4" onPointerMove={(e) => { const q = e.currentTarget.ownerSVGElement!.parentElement!.getBoundingClientRect(); setHot({ side, u: o.id, x: e.clientX - q.left, y: e.clientY - q.top }); }} />; })}
          <defs><pattern id={`adm${side}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v6" stroke="var(--ivory)" strokeWidth="2.6" /></pattern></defs>
          <g pointerEvents="none">{A.hatch.map((h) => <path key={h.k} d={h.d} fill={`url(#adm${side})`} />)}</g>
          {hot && <path d={A.outlines(y.first).find((o) => o.id === hot.u)?.d} fill="none" stroke="var(--ink)" strokeWidth="2.6" pointerEvents="none" />}
        </svg> : <p className="wait">Drawing the map…</p>}
        {hot && hot.side === side && A && <div className="tp" style={{ left: Math.max(0, hot.x > 230 ? hot.x - 214 : hot.x + 14), top: hot.y + 14 }}><b>{A.name(hot.u, y.first)}</b>{R.gs[y.year][hot.u] ? <>{R.gs[y.year][hot.u][2].filter((r) => r[2]).slice(0, 5).map((r) => <span key={r[0]}><i style={{ background: P[r[0]]?.[2] }} />{P[r[0]]?.[0]}: {r[2]} of {R.gs[y.year][hot.u][0]}</span>)}</> : <span>No separate result on record</span>}</div>}
      </div>
    </figure>
  );
  return (
    <section ref={ref}>
      <h2>State by state</h2>
      <p className="def">Each state takes the colour of the party that won most of its seats. Where two parties won the same number, the one with more votes is shown. {flip.length ? `The leading party changed in ${flip.length} of the ${both.length} states and territories that voted in both years.` : `The leading party was the same in all ${both.length} states and territories that voted in both years.`}</p>
      <ul className="lg wide">{keys.map((k) => <li key={k}><i style={{ background: P[k]?.[2] }} />{P[k]?.[1]}</li>)}</ul>
      <div className="two maps">{map(a, 0)}{map(b, 1)}</div>
      <p className="nt">Hatched areas are claimed by India and administered by Pakistan or China. Not for legal use.</p>
      {flip.length > 0 && <ul className="flip">{flip.map((u) => { const x = lead(a.year, u), y = lead(b.year, u); return <li key={u}><b>{name(u)}</b><span>{x ? P[x[0]]?.[0] : 'none'} to {y ? P[y[0]]?.[0] : 'none'}</span></li>; })}</ul>}
      <details className="tv"><summary>Show every state as a table</summary><div className="tbl-scroll"><table className="data"><thead><tr><th scope="col">State</th>{[a, b].map((y) => [<th key={y.year + 's'} scope="col">{y.label}: most seats</th>, <th key={y.year + 't'} scope="col" className="r">Turnout</th>])}</tr></thead><tbody>{ids.map((u) => <tr key={u}><th scope="row">{name(u)}</th>{[a, b].map((y) => { const s = R.gs[y.year][u], l = lead(y.year, u); return [<td key={y.year + 's'}>{l ? `${P[l[0]]?.[0]}, ${l[2]} of ${s[0]}` : '–'}</td>, <td key={y.year + 't'} className="r">{pc(s?.[1])}</td>]; })}</tr>)}</tbody></table></div></details>
    </section>
  );
}

function Seats({ P, a, b }: { P: PartyMap; a: Year; b: Year }) {
  const [ref, seen] = useSeen<HTMLElement>();
  const [adm, setAdm] = useState<Shape[]>([]);
  const [d, setD] = useState<{ k: string; fa: File; fb: File; la: Shape[]; lb: Shape[] } | { k: string; no: true }>();
  const [hot, setHot] = useState<{ i: number; x: number; y: number }>();
  const key = `${a.year}-${b.year}`;
  useEffect(() => {
    if (!seen) return;
    let live = true;
    Promise.all([a, b].map((y) => loadJson<File>(`/data/ge/${y.year}.json`))).then(async ([fa, fb]) => {
      const [ma, mb] = [fa.map?.[0], fb.map?.[0]];
      if (!ma || !mb || FAMILY(ma) !== FAMILY(mb) || a.year === b.year) { if (live) setD({ k: key, no: true }); return; }
      const [la, lb, ad] = await Promise.all([loadLayer(ma), loadLayer(mb), loadLayer('administered')]);
      if (live) setAdm(ad);
      if (live) setD({ k: key, fa, fb, la, lb });
    }, () => {});
    return () => { live = false; };
  }, [seen, key]);
  const m = useMemo(() => {
    if (!d || d.k !== key || 'no' in d) return undefined;
    const redrawn = d.fa.map![0] !== d.fb.map![0], id = (s: Shape) => `${s.p.u}|${s.p.n}`, skip = (s: Shape) => redrawn && ['assam', 'jammu-and-kashmir', 'ladakh'].includes(s.p.u);
    const won = (f: File) => new Map(f.pcs.filter((x) => x[1].g != null && x[1].w[0]).map((x) => [x[1].g!, x[1]]));
    const wa = won(d.fa), wb = won(d.fb), was = new Map(d.la.filter((s) => !skip(s)).map((s) => [id(s), wa.get(s.i)]));
    const seats = d.lb.map((s) => { const y = wb.get(s.i), x = skip(s) ? undefined : was.get(id(s)); return { s, x, y, st: s.p.u as string, k: !x || !y ? 'na' : x.w[0][1] === y.w[0][1] ? 'same' : 'new' }; });
    const flows = new Map<string, number>(); for (const q of seats) if (q.k === 'new') { const f = `${q.x!.w[0][1]}>${q.y!.w[0][1]}`; flows.set(f, (flows.get(f) ?? 0) + 1); }
    return { seats, redrawn, same: seats.filter((q) => q.k === 'same').length, moved: seats.filter((q) => q.k === 'new'), flows: [...flows].sort((p, q) => q[1] - p[1]), view: pad(union([...d.lb, ...adm].map((s) => s.box))) };
  }, [d, key, adm]);
  const cur = hot && m?.seats.find((q) => q.s.i === hot.i);
  return (
    <section ref={ref}>
      <h2>Seats that changed hands</h2>
      {!d || d.k !== key ? <p className="wait">Loading the constituencies…</p> : !m ? (
        <p className="def">{a.year === b.year ? 'Choose two different elections to see which seats changed hands.' : 'These two elections were fought on different constituency boundaries, or no open map of the boundaries exists for one of them. Seats with the same name then cover different places, so this page does not match them. Pairs from 1977 to 2004, or from 2009 to 2024, can be compared.'}</p>
      ) : (
        <>
          <p className="def">Of {fmt(m.same + m.moved.length)} seats with the same boundaries in both elections, <b>{m.same}</b> were won by the same party and <b>{m.moved.length}</b> by a different one. Bright seats changed, in the colour of the new winner. Pale seats did not. {m.redrawn && 'Seats in Assam, Jammu and Kashmir and Ladakh were redrawn between the two and are left out. '}By-elections and changes of party between elections are not counted, and a party that split or was renamed counts as a different party.</p>
          <div className="sw">
            <div className="mp" onPointerLeave={() => setHot(undefined)} onPointerMove={(e) => { const i = (e.target as Element).getAttribute('data-i'), q = e.currentTarget.getBoundingClientRect(); setHot(i ? { i: Number(i), x: e.clientX - q.left, y: e.clientY - q.top } : undefined); }}>
              <svg viewBox={m.view.map((n) => n.toFixed(1)).join(' ')} role="img" aria-label={`Constituencies won by a different party in ${b.label} than in ${a.label}. The table below lists them.`}>
                {m.seats.map((q) => <path key={q.s.i} d={q.s.d} data-i={q.s.i} fill={q.k === 'na' ? 'url(#nx)' : P[q.y!.w[0][1]]?.[2] ?? '#888'} opacity={q.k === 'same' ? 0.2 : 1} stroke="var(--ivory)" strokeWidth=".8" />)}
                <g pointerEvents="none">{adm.map((s) => <path key={s.i} d={s.d} fill="url(#ah)" />)}</g>
                <defs><pattern id="ah" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--ivory)" /><path d="M0 0v5" stroke="var(--ink-3)" strokeWidth="1.5" /></pattern><pattern id="nx" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#ece3cf" /><circle cx="2.5" cy="2.5" r=".9" fill="var(--rule-strong)" /></pattern></defs>
              </svg>
              <p className="nt">{m.redrawn && 'Dotted seats were redrawn. '}Hatched areas are claimed by India and administered by Pakistan or China.</p>
              {cur && <div className="tp" style={{ left: Math.max(0, hot!.x > 260 ? hot!.x - 214 : hot!.x + 14), top: hot!.y + 14 }}><b>{cur.y?.name ?? cur.s.p.n}</b>{cur.k === 'na' ? <span>Redrawn, or no result in one year</span> : <><span>{a.label}: {P[cur.x!.w[0][1]]?.[0]}, {pc(cur.x!.w[0][3])}</span><span>{b.label}: {P[cur.y!.w[0][1]]?.[0]}, {pc(cur.y!.w[0][3])}</span></>}</div>}
            </div>
            <div>
              <h3>Largest movements</h3>
              <table className="fl"><thead><tr><th scope="col">{a.label}</th><th scope="col">{b.label}</th><th scope="col" className="r">Seats</th></tr></thead><tbody>{m.flows.slice(0, 14).map(([k, n]) => { const [x, y] = k.split('>'); return <tr key={k}><td><i style={{ background: P[x]?.[2] }} />{P[x]?.[0]}</td><td><i style={{ background: P[y]?.[2] }} />{P[y]?.[0]}</td><td className="r"><b>{n}</b></td></tr>; })}</tbody></table>
              {m.flows.length > 14 && <p className="def">and {m.flows.length - 14} smaller movements, covering {m.flows.slice(14).reduce((t, f) => t + f[1], 0)} seats.</p>}
            </div>
          </div>
          {m.moved.length > 0 && <details className="tv"><summary>List all {m.moved.length} seats that changed hands</summary><div className="tbl-scroll"><table className="data"><thead><tr><th scope="col">Seat</th><th scope="col">State</th><th scope="col">{a.label}</th><th scope="col">{b.label}</th></tr></thead><tbody>{m.moved.map((q) => <tr key={q.s.i}><th scope="row">{q.y!.name}</th><td>{q.st.split('-').map((w) => (w === 'and' ? w : w[0].toUpperCase() + w.slice(1))).join(' ')}</td><td>{q.x!.w[0][0]}, {P[q.x!.w[0][1]]?.[0]}</td><td>{q.y!.w[0][0]}, {P[q.y!.w[0][1]]?.[0]}</td></tr>)}</tbody></table></div></details>}
        </>
      )}
    </section>
  );
}
