import { useEffect, useMemo, useRef, useState } from 'react';
import { loadAtlas, colour, abbr, pname, fmtDay, type Atlas as Model } from './atlas-core';
import { loadJson, pc, type PartyMap } from './useJson';
import { LineChart, type Series } from './LineChart';
import './parties.css';

type PR = [id: string, contested: number, won: number, share: number];
export interface Results { ge: [number, string, number, number, number | null, number, PR[]][]; gs: Record<string, Record<string, [number, number | null, PR[]]>>; ae: Record<string, [string, number, string, number, number | null, number | null, PR[]][]> }
type Measure = 'won' | 'seats' | 'votes';
const M: Record<Measure, [string, string]> = { votes: ['Share of votes', 'Share of valid votes in the whole country, as a percentage. “None of the Above” is left out.'], seats: ['Share of seats', 'Seats won as a percentage of all seats filled.'], won: ['Seats won', 'Seats won. The size of the house changed from 489 seats in 1951–52 to 543 today.'] };
const RAMP = ['#e9e4f0', '#cfc9e4', '#aeabd6', '#8a8cc6', '#666eb2', '#474f98', '#2d3379', '#191d55'];
const STEP = [5, 10, 20, 30, 40, 50, 60];
const shade = (v: number) => RAMP[STEP.filter((s) => v >= s).length];
const yrs = (a: string, b: string) => (Date.parse(b) - Date.parse(a.length === 10 ? a : a + '-01')) / 31557600000;
const yt = (n: number) => (n < 0.95 ? `${Math.max(1, Math.round(n * 12))} months` : `${n.toFixed(1)} years`);

export default function PartyExplorer({ start = ['inc', 'bjp'], options }: { start?: string[]; options: string[] }) {
  const [m, setM] = useState<{ A: Model; P: PartyMap; R: Results }>();
  const [err, setErr] = useState(false);
  const [ids, setIds] = useState<string[]>(start);
  useEffect(() => {
    Promise.all([loadAtlas(), loadJson<PartyMap>('/data/parties.json'), loadJson<Results>('/data/results.json')]).then(([A, P, R]) => {
      const q = (new URLSearchParams(location.search).get('party') ?? '').split(',').filter((x) => P[x]).slice(0, 4);
      if (q.length) setIds(q);
      setM({ A, P, R });
    }, () => setErr(true));
  }, []);
  useEffect(() => { if (m) history.replaceState(null, '', `${location.pathname}?party=${ids.join(',')}`); }, [ids, m]);
  if (err) return <p className="px-wait" role="alert">The results could not be loaded. Check your connection and try again.</p>;
  if (!m) return <p className="px-wait">Loading results since 1951…</p>;
  return <Loaded {...m} ids={ids} setIds={setIds} options={options} />;
}

function Loaded({ A, P, R, ids, setIds, options }: { A: Model; P: PartyMap; R: Results; ids: string[]; setIds: (x: string[]) => void; options: string[] }) {
  const [me, setMe] = useState<Measure>('votes');
  const id = ids[0], max = A.data.to;
  const series: Series[] = useMemo(() => ids.map((p) => ({ id: p, name: pname(P, p), short: abbr(P, p), color: colour(P, p), data: R.ge.flatMap((g) => { const r = g[6].find((x) => x[0] === p); return r ? [{ x: g[0], y: me === 'won' ? r[2] : me === 'seats' ? (100 * r[2]) / g[2] : r[3], note: `${r[2]} of ${g[2]} seats, ${pc(r[3])} of votes, contested ${r[1]}` }] : []; }) })), [ids, me, R, P]);
  const add = (p: string) => { if (p && !ids.includes(p)) setIds([p, ...ids].slice(0, 4)); };
  return (
    <div className="px">
      <div className="px-pick" role="group" aria-label="Parties shown">
        {ids.map((p, i) => <span key={p} className={i ? '' : 'on'}><button type="button" onClick={() => setIds([p, ...ids.filter((x) => x !== p)])} aria-pressed={!i}><i style={{ background: colour(P, p) }} />{pname(P, p)}</button>{ids.length > 1 && <button type="button" className="x" onClick={() => setIds(ids.filter((x) => x !== p))} aria-label={`Remove ${pname(P, p)}`}>×</button>}</span>)}
        <label>Add a party<select value="" onChange={(e) => add(e.target.value)}><option value="">Choose…</option>{options.filter((o) => !ids.includes(o)).map((o) => <option key={o} value={o}>{pname(P, o)}</option>)}</select></label>
      </div>
      <p className="px-hint">Up to four parties can be compared in the chart. The sections below follow the first one, <b>{pname(P, id)}</b>. Press another name to switch.</p>

      <section>
        <div className="px-h"><h2>In Lok Sabha elections</h2><div className="seg" role="radiogroup" aria-label="Measure">{(Object.keys(M) as Measure[]).map((k) => <label key={k}><input type="radio" name="px-m" checked={me === k} onChange={() => setMe(k)} /><span>{M[k][0]}</span></label>)}</div></div>
        <p className="def">{M[me][1]} A gap in a line means that the party did not contest or did not exist.</p>
        <LineChart series={series} xs={R.ge.map((g) => g[0])} label={(x) => R.ge.find((g) => g[0] === x)?.[1] ?? String(x)} unit={me === 'won' ? '' : '%'} title={`${M[me][0]} at each general election`} />
        <details className="tv"><summary>Show as a table</summary><div className="tbl-scroll"><table className="data"><thead><tr><th scope="col">Election</th>{ids.map((p) => <th key={p} scope="col" className="r">{abbr(P, p)} seats</th>)}{ids.map((p) => <th key={p + 'v'} scope="col" className="r">{abbr(P, p)} votes</th>)}</tr></thead><tbody>{R.ge.map((g) => <tr key={g[0]}><th scope="row"><a href={`/elections/general/${g[0]}/`}>{g[1]}</a></th>{ids.map((p) => <td key={p} className="r">{g[6].find((x) => x[0] === p)?.[2] ?? '–'}</td>)}{ids.map((p) => <td key={p + 'v'} className="r">{pc(g[6].find((x) => x[0] === p)?.[3])}</td>)}</tr>)}</tbody></table></div></details>
      </section>

      <Regions A={A} P={P} R={R} id={id} />
      <Power A={A} P={P} R={R} id={id} max={max} />
    </div>
  );
}

function Regions({ A, P, R, id }: { A: Model; P: PartyMap; R: Results; id: string }) {
  const [kind, setKind] = useState<'ls' | 'as'>('ls');
  const [w, setW] = useState(900);
  const [tip, setTip] = useState<{ x: number; y: number; t: string[] }>();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(700, Math.floor(e.contentRect.width)))); o.observe(box.current!); return () => o.disconnect(); }, []);
  const rows = useMemo(() => {
    const m = new Map<string, { y: number; k: string; l: string; seats: number; won: number; share: number; ran: boolean }[]>();
    const put = (u: string, y: number, k: string, l: string, seats: number, ps: PR[]) => { const p = ps.find((x) => x[0] === id); const a = m.get(u) ?? []; a.push({ y, k, l, seats, won: p?.[2] ?? 0, share: p?.[3] ?? 0, ran: !!p }); m.set(u, a); };
    if (kind === 'ls') for (const g of R.ge) for (const [u, s] of Object.entries(R.gs[g[0]])) put(u, g[0], String(g[0]), g[1], s[0], s[2]);
    else for (const [u, l] of Object.entries(R.ae)) for (const a of l) put(u, a[1], a[0], a[2], a[3], a[6]);
    return [...m].filter(([, l]) => l.some((x) => x.ran && x.share >= 1)).map(([u, l]) => ({ u, l, best: l.reduce((a, b) => (b.share > a.share ? b : a)), last: l.at(-1)! })).sort((a, b) => b.best.share - a.best.share);
  }, [R, id, kind]);
  const L = 186, RT = 196, X = (y: number) => L + ((w - L - RT) * (y - 1951)) / (2026 - 1951), cw = Math.max(8, (w - L - RT) / 76 - 1), H = 25;
  const h = rows.length * H + 30;
  return (
    <section>
      <div className="px-h"><h2>Where its votes came from</h2><div className="seg" role="radiogroup" aria-label="Kind of election">{([['ls', 'Lok Sabha'], ['as', 'State assembly']] as const).map(([k, t]) => <label key={k}><input type="radio" name="px-k" checked={kind === k} onChange={() => setKind(k)} /><span>{t}</span></label>)}</div></div>
      <p className="def">Share of valid votes in each state for {pname(P, id)}, at every {kind === 'ls' ? 'general' : 'assembly'} election. Darker means a larger share. A number in the last column is seats won out of all seats. States where it never reached 1% are left out.</p>
      <ul className="ramp" aria-label="Key">{RAMP.map((c, i) => <li key={c}><i style={{ background: c }} />{i === 0 ? 'under 5%' : i === RAMP.length - 1 ? '60% or more' : `${STEP[i - 1]}–${STEP[i]}%`}</li>)}<li><i className="no" />Did not contest</li></ul>
      <div className="px-heat" ref={box}>
        {rows.length ? <svg width={w} height={h} role="group" aria-label={`Vote share of ${pname(P, id)} by state and year. The table below has the numbers.`} onPointerLeave={() => setTip(undefined)}>
          {[1951, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map((y) => <text key={y} className="ax" x={X(y) + cw / 2} y={14}>{y}</text>)}
          <text className="ax e" x={w - RT + 22} y={14}>Best</text><text className="ax r" x={w - 2} y={14}>Latest</text>
          {rows.map((r, i) => { const y = 24 + i * H; return <g key={r.u}><text className="lb" x={L - 12} y={y + 15}>{A.data.units[r.u]?.n.replace('Dadra and Nagar Haveli and Daman and Diu', 'D. & N. Haveli').replace('Patiala and East Punjab States Union', 'PEPSU').replace('Andaman and Nicobar Islands', 'Andaman & Nicobar').replace('Jammu and Kashmir', 'Jammu & Kashmir') ?? r.u}</text>
            {r.l.map((c) => <a key={c.k} href={kind === 'ls' ? `/elections/general/${c.y}/` : `/elections/states/${r.u}/${c.k}/`} tabIndex={-1} aria-label={`${A.data.units[r.u]?.n}, ${c.l}: ${c.ran ? `${pc(c.share)} of votes, ${c.won} of ${c.seats} seats` : 'did not contest'}`}><rect x={X(c.y)} y={y} width={cw} height={H - 4} fill={c.ran ? shade(c.share) : 'transparent'} className={c.ran ? '' : 'no'}
              onPointerMove={(e) => { const b = box.current!.getBoundingClientRect(); setTip({ x: e.clientX - b.left + box.current!.scrollLeft, y: e.clientY - b.top, t: [`${A.data.units[r.u]?.n}, ${c.l}`, c.ran ? `${pc(c.share)} of votes` : 'Did not contest', c.ran ? `${c.won} of ${c.seats} seats` : ''] }); }} /></a>)}
            <text className="n" x={w - RT + 22} y={y + 15}>{pc(r.best.share, 0)} <tspan>in {r.best.y}</tspan></text><text className="n r" x={w - 2} y={y + 15}>{r.last.ran ? `${r.last.won} / ${r.last.seats}` : '–'}</text></g>; })}
        </svg> : <p>{pname(P, id)} has not reached 1% of the vote in any state in these elections.</p>}
        {tip && <div className="px-tip" style={{ left: Math.min(tip.x + 14, w - 200), top: tip.y + 16 }}><b>{tip.t[0]}</b>{tip.t.slice(1).filter(Boolean).map((t) => <span key={t}>{t}</span>)}</div>}
      </div>
      {rows.length > 0 && <details className="tv"><summary>Show as a table</summary><div className="tbl-scroll"><table className="data"><thead><tr><th scope="col">State</th><th scope="col">Elections contested</th><th scope="col" className="r">Best share</th><th scope="col">Year</th><th scope="col" className="r">Latest share</th><th scope="col">Latest election</th><th scope="col" className="r">Seats won</th></tr></thead><tbody>{rows.map((r) => <tr key={r.u}><th scope="row"><a href={`/states/${r.u}/`}>{A.data.units[r.u]?.n}</a></th><td>{r.l.filter((x) => x.ran).length} of {r.l.length}</td><td className="r">{pc(r.best.share)}</td><td>{r.best.l}</td><td className="r">{r.last.ran ? pc(r.last.share) : '–'}</td><td>{r.last.l}</td><td className="r">{r.last.ran ? `${r.last.won} of ${r.last.seats}` : '–'}</td></tr>)}</tbody></table></div></details>}
    </section>
  );
}

function Power({ A, P, R, id, max }: { A: Model; P: PartyMap; R: Results; id: string; max: string }) {
  const led = A.data.pm.filter((p) => p[3] === id).map((p) => ({ a: p[0], b: p[1] || max, who: p[2] }));
  const union = A.data.coalitions.india ?? [];
  const partner = union.filter((c) => c[3].includes(id) && !A.data.pm.some((p) => p[3] === id && p[0] < (c[1] || max) && (p[1] || max) > c[0]));
  const sum = (l: { a: string; b: string }[]) => l.reduce((t, x) => t + yrs(x.a, x.b), 0);
  const first = R.ge.find((g) => g[6].some((x) => x[0] === id && x[2] > 0));
  const last = R.ge.filter((g) => g[6].some((x) => x[0] === id && x[2] > 0)).at(-1);
  const ls = first && A.data.ls.find((l) => l[0] === first[0])![1];
  const inG = sum(led) + sum(partner.map((c) => ({ a: c[0], b: c[1] || max })));
  const gone = last && last !== R.ge.at(-1) ? A.data.ls[A.data.ls.findIndex((l) => l[0] === last[0]) + 1][1] : max;
  const inside = ls ? sum([...led.map((x) => ({ a: x.a < ls ? ls : x.a, b: x.b > gone ? gone : x.b })), ...partner.map((c) => ({ a: c[0] < ls ? ls : c[0], b: (c[1] || max) > gone ? gone : c[1] || max }))].filter((x) => x.b > x.a)) : 0;
  const out = ls ? Math.max(0, yrs(ls, gone) - inside) : 0;
  const st = Object.entries(A.data.cm).map(([u, l]) => { const s = l.filter((x) => x[3] === id).map((x) => ({ a: x[0] < '1947-08-15' ? '1947-08-15' : x[0], b: x[1] || max, who: x[2] })).filter((x) => x.b > x.a); return { u, s, t: sum(s), now: s.some((x) => x.b === max) }; }).filter((x) => x.t > 0).sort((a, b) => b.t - a.t);
  const co = Object.entries(A.data.coalitions).filter(([u]) => u !== 'india').flatMap(([u, l]) => l.filter((c) => c[3].includes(id)).map((c) => ({ u, c, lead: A.data.cm[u]?.some((x) => x[3] === id && x[0] < (c[1] || max) && (x[1] || max) > c[0]) }))).sort((a, b) => b.c[0].localeCompare(a.c[0]));
  const helped = co.filter((x) => !x.lead);
  const top = Math.max(1, ...st.map((x) => x.t));
  return (
    <section>
      <h2>In government</h2>
      <p className="def">Holding office is counted apart from winning votes. A party <b>leads</b> a government when the Prime Minister or Chief Minister belongs to it. It is a <b>partner</b> when it has ministers under another party’s leader. Support from outside is neither.</p>
      <dl className="px-stat">
        <div><dt>Led the Union government</dt><dd>{led.length ? yt(sum(led)) : 'Never'}</dd></div>
        <div><dt>Partner in the Union government</dt><dd>{partner.length ? yt(sum(partner.map((c) => ({ a: c[0], b: c[1] || max })))) : 'Never'}</dd></div>
        <div><dt>In the Lok Sabha but outside the government</dt><dd>{first ? yt(out) : 'No seats won'}</dd></div>
        <div><dt>States and territories it has led</dt><dd>{st.length || 'None'}</dd></div>
      </dl>
      {first && <p className="def">Years outside the government run from its first Lok Sabha seat in {first[1]}{gone !== max ? ` to ${gone.slice(0, 4)}, when it lost its last one` : ''}. Partner spells use the dates of the whole ministry, so a party that joined late or left early is counted for too long. {inG > 0 && partner.length > 0 ? 'The list below says when partners left.' : ''}</p>}
      <div className="px-two">
        <div><h3>State governments led</h3>{st.length ? <ol className="px-bars">{st.map((x) => <li key={x.u}><a href={`/states/${x.u}/`}>{A.data.units[x.u].n}</a><span><i style={{ width: `${(100 * x.t) / top}%`, background: colour(P, id) }} /></span><b>{x.t < 1 ? `${Math.max(1, Math.round(x.t * 12))} mo.` : `${x.t.toFixed(1)} yr`}{x.now ? ', now' : ''}</b></li>)}</ol> : <p>No Chief Minister has belonged to this party.</p>}</div>
        <div><h3>Alliances and coalitions</h3>{partner.length + co.length + union.filter((c) => c[3][0] === id).length ? <ul className="px-co">
          {union.filter((c) => c[3].includes(id) && c[3].length > 1).reverse().map((c) => <li key={c[0]}><b>Union: {c[2]}</b><small>{fmtDay(c[0], true)} to {fmtDay(c[1], true)}</small><span>With {c[3].filter((x) => x !== id).map((x) => abbr(P, x)).join(', ')}. {c[4]}</span></li>)}
          {co.slice(0, 14).map(({ u, c, lead }) => <li key={u + c[0]}><b>{A.data.units[u].n}: {c[2]}</b><small>{fmtDay(c[0], true)} to {fmtDay(c[1], true)}, {lead ? 'led' : 'partner'}</small>{c[3].length > 1 && <span>With {c[3].filter((x) => x !== id).map((x) => abbr(P, x)).join(', ')}.</span>}</li>)}
        </ul> : <p>No coalition with this party is in the register. The register covers the Union and {Object.keys(A.data.coalitions).length - 1} states.</p>}{co.length > 14 && <p>{co.length - 14} earlier state coalitions are not listed here. {helped.length} of all {co.length} were led by another party.</p>}</div>
      </div>
      <p><a className="btn ghost" href={`/parties/${id}/`}>Read about {pname(P, id)}</a></p>
    </section>
  );
}
