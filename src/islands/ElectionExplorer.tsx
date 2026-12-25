import { useEffect, useMemo, useState } from 'react';
import { fmt, pc, useJson, useParties, type PartyMap } from './useJson';
import './explorer.css';

type PartyRow = [string, number, number, number, number];
type Winner = [name: string, party: string, votes: number, share: number];
interface Seat { n: number; name: string; res: string; k: number; el: number; to: number; valid: number; w: Winner[]; r?: Winner; m?: number; c: number; unc?: 1 }
interface StateRow { s: string; name: string; seats: number; el: number; valid: number; to: number; p: PartyRow[] }
interface GEFile { year: number; states: StateRow[]; pcs: [string, Seat][] }
interface AEFile { year: number; acs: Seat[] }

function Tag({ id, P }: { id: string; P?: PartyMap }) {
  const p = P?.[id];
  return <span className="tag"><i style={{ background: p?.[2] ?? '#888' }} /><span title={p?.[1]}>{p?.[0] ?? id.replace(/^x-/, '').toUpperCase()}</span></span>;
}

const RES: Record<string, string> = { SC: 'SC', ST: 'ST' };

/** State tables and a searchable constituency list for one election. */
export default function ElectionExplorer({ src, kind, title }: { src: string; kind: 'ge' | 'ae'; title: string }) {
  const { data, error } = useJson<GEFile | AEFile>(src);
  const P = useParties();
  const [state, setState] = useState('');
  const [q, setQ] = useState('');
  const [party, setParty] = useState('');
  const [sort, setSort] = useState<'n' | 'm' | 'mp' | 'to'>('n');
  const [more, setMore] = useState(60);

  // A link from the search box names one seat: ?seat=112
  useEffect(() => {
    const n = kind === 'ae' && data ? Number(new URLSearchParams(location.search).get('seat')) : 0;
    const s = n && (data as AEFile).acs.find((x) => x.n === n);
    if (s) setQ(s.name);
  }, [data, kind]);

  const states = kind === 'ge' && data ? (data as GEFile).states : [];
  const rows = useMemo(() => {
    if (!data) return [];
    const all: [string, Seat][] = kind === 'ge' ? (data as GEFile).pcs : (data as AEFile).acs.map((s) => ['', s]);
    const needle = q.trim().toLowerCase();
    const f = all.filter(([u, s]) => (!state || u === state) && (!party || s.w.some((w) => w[1] === party)) && (!needle || s.name.toLowerCase().includes(needle) || s.w.some((w) => w[0].toLowerCase().includes(needle)) || (s.r && s.r[0].toLowerCase().includes(needle))));
    const share = (s: Seat) => (s.m == null ? 1e9 : s.m / (s.valid || 1));
    if (sort === 'm') f.sort((a, b) => (a[1].m ?? 1e12) - (b[1].m ?? 1e12));
    if (sort === 'mp') f.sort((a, b) => (share(b[1]) === 1e9 ? -1 : share(b[1])) - (share(a[1]) === 1e9 ? -1 : share(a[1])));
    if (sort === 'to') f.sort((a, b) => (b[1].to ?? 0) - (a[1].to ?? 0));
    return f;
  }, [data, state, q, party, sort, kind]);

  const winners = useMemo(() => {
    const c = new Map<string, number>();
    if (data) (kind === 'ge' ? (data as GEFile).pcs.map((x) => x[1]) : (data as AEFile).acs).forEach((s) => s.w.forEach((w) => c.set(w[1], (c.get(w[1]) ?? 0) + 1)));
    return [...c].sort((a, b) => b[1] - a[1]);
  }, [data, kind]);

  if (error) return <p className="ex-msg" role="alert">{error}</p>;
  if (!data) return <p className="ex-msg">Loading constituency results…</p>;
  const st = states.find((s) => s.s === state);
  const name = (u: string) => states.find((s) => s.s === u)?.name ?? '';

  return (
    <div className="ex">
      <div className="filters" role="group" aria-label="Filter results">
        {kind === 'ge' && <label>State<select value={state} onChange={(e) => { setState(e.target.value); setMore(60); }}><option value="">All of India</option>{states.map((s) => <option key={s.s} value={s.s}>{s.name} ({s.seats})</option>)}</select></label>}
        <label>Winning party<select value={party} onChange={(e) => { setParty(e.target.value); setMore(60); }}><option value="">Any party</option>{winners.map(([id, n]) => <option key={id} value={id}>{P?.[id]?.[0] ?? id} ({n})</option>)}</select></label>
        <label className="grow">Constituency or candidate<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMore(60); }} placeholder="Type a name" /></label>
        <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value as 'n')}><option value="n">Seat number</option><option value="m">Closest result</option><option value="mp">Largest margin (%)</option><option value="to">Highest turnout</option></select></label>
      </div>

      {st && (
        <div className="tbl-scroll"><table className="data"><caption>{st.name}: party totals. Turnout {pc(st.to)}, {fmt(st.el)} electors</caption>
          <thead><tr><th scope="col">Party</th><th scope="col" className="r">Contested</th><th scope="col" className="r">Won</th><th scope="col" className="r">Votes</th><th scope="col" className="r">Vote share</th></tr></thead>
          <tbody>{st.p.map((p) => <tr key={p[0]}><td><Tag id={p[0]} P={P} /></td><td className="r">{p[1]}</td><td className="r">{p[2]}</td><td className="r">{fmt(p[3])}</td><td className="r">{pc(p[4])}</td></tr>)}</tbody></table></div>
      )}

      <p className="count" aria-live="polite">{rows.length} {rows.length === 1 ? 'constituency' : 'constituencies'}{state ? ` in ${name(state)}` : ''}</p>
      <div className="tbl-scroll">
        <table className="data seats">
          <caption className="sr">{title}: constituency results</caption>
          <thead><tr><th scope="col">Constituency</th>{kind === 'ge' && !state && <th scope="col">State</th>}<th scope="col">Winner</th><th scope="col">Runner-up</th><th scope="col" className="r">Margin</th><th scope="col" className="r">Turnout</th></tr></thead>
          <tbody>
            {rows.slice(0, more).map(([u, s]) => (
              <tr key={u + s.n + s.name}>
                <th scope="row">{kind === 'ge' ? <a href={`/elections/constituencies/${u}/?find=${encodeURIComponent(s.name)}`} title="Every winner of this seat">{s.name}</a> : s.name}{RES[s.res] && <span className="res" title={s.res === 'SC' ? 'Reserved for Scheduled Castes' : 'Reserved for Scheduled Tribes'}>{s.res}</span>}{s.k > 1 && <span className="res">{s.k} members</span>}</th>
                {kind === 'ge' && !state && <td>{name(u)}</td>}
                <td>{s.w.map((w, k) => <div key={k}>{w[0]} <Tag id={w[1]} P={P} />{w[3] ? <span className="sh">{pc(w[3])}</span> : null}</div>)}</td>
                <td>{s.unc ? 'Elected unopposed' : s.r ? <>{s.r[0]} <Tag id={s.r[1]} P={P} /><span className="sh">{pc(s.r[3])}</span></> : s.k > 1 ? 'Several candidates' : '–'}</td>
                <td className="r">{s.m == null ? '–' : <>{fmt(s.m)}<span className="sh">{pc((100 * s.m) / s.valid)}</span></>}</td>
                <td className="r">{pc(s.to)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="ex-msg">No constituency matches these filters. Clear the name or choose another party.</p>}
      {rows.length > more && <button type="button" className="btn ghost" onClick={() => setMore(more + 200)}>Show more ({rows.length - more} left)</button>}
    </div>
  );
}
