import { useEffect, useMemo, useState } from 'react';
import { loadJson } from './useJson';
import type { Item, Kind, Value, Format } from '@/lib/compare';
import './compare.css';

const IN = new Intl.NumberFormat('en-IN');
const span = (d: number) => { const y = Math.floor((d + 1) / 365.25), r = Math.max(0, Math.round(d - y * 365.25)); return y ? `${y} year${y > 1 ? 's' : ''}${r ? `, ${r} day${r > 1 ? 's' : ''}` : ''}` : `${r} days`; };
function show(v: Value, f: Format) {
  if (v == null) return <span className="na">Not recorded</span>;
  if (typeof v === 'number') return f === 'p' ? `${v.toFixed(1)}%` : f === 'x' ? v.toFixed(1) : f === 'd' ? (v ? span(v) : 'None') : IN.format(v);
  if (typeof v === 'string') return v;
  return <>{v.map(([t, h], i) => <span key={t + i}>{i > 0 && (v.length > 3 || v.some((x) => x[0].length < 24) ? ', ' : <br />)}{h ? <a href={h}>{t}</a> : t}</span>)}</>;
}

/** Two things of one kind, side by side, always with the same rows and the same definitions. */
export default function Compare({ kinds, fixed }: { kinds: { id: string; label: string; one: string }[]; fixed?: string }) {
  const [id, setId] = useState(fixed ?? '');
  const [k, setK] = useState<{ id: string; d: Kind }>();
  const [pair, setPair] = useState<[string, string]>(['', '']);
  const [err, setErr] = useState(false);
  useEffect(() => { if (!fixed) { const t = new URLSearchParams(location.search).get('type') ?? ''; setId(kinds.some((x) => x.id === t) ? t : kinds[0].id); } }, []);
  useEffect(() => {
    if (!id) return;
    loadJson<Kind>(`/data/compare/${id}.json`).then((d) => {
      const q = new URLSearchParams(location.search), has = (x: string | null) => (d.items.some((i) => i.id === x) ? x! : '');
      const first = fixed || q.get('type') === id;
      setPair([(first && has(q.get('a'))) || d.start[0], (first && has(q.get('b'))) || d.start[1]]);
      setK({ id, d }); setErr(false);
    }, () => setErr(true));
  }, [id]);
  useEffect(() => {
    if (!k || k.id !== id || !pair[0]) return;
    const q = new URLSearchParams(); if (!fixed) q.set('type', id); q.set('a', pair[0]); q.set('b', pair[1]);
    history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`);
  }, [pair, k, id]);
  const ready = k && k.id === id;
  return (
    <div className="cmp">
      {!fixed && <div className="kinds" role="radiogroup" aria-label="What to compare">{kinds.map((x) => <label key={x.id}><input type="radio" name="cmp-k" checked={id === x.id} onChange={() => setId(x.id)} /><span>{x.label}</span></label>)}</div>}
      {err ? <p role="alert">The figures could not be loaded. Check your connection and try again.</p> : !ready ? <p className="wait">Loading…</p> : <Table k={k.d} pair={pair} setPair={setPair} />}
    </div>
  );
}

function Pick({ k, value, set, name }: { k: Kind; value: string; set: (v: string) => void; name: string }) {
  const groups = useMemo(() => { const m = new Map<string, Item[]>(); for (const i of k.items) m.set(i.g ?? '', [...(m.get(i.g ?? '') ?? []), i]); return [...m]; }, [k]);
  const o = (i: Item) => <option key={i.id} value={i.id}>{i.n}</option>;
  return <label><span className="sr">{name} {k.one}</span><select value={value} onChange={(e) => set(e.target.value)}>{groups.length > 1 ? groups.map(([g, l]) => <optgroup key={g} label={g}>{l.map(o)}</optgroup>) : k.items.map(o)}</select></label>;
}

function Table({ k, pair, setPair }: { k: Kind; pair: [string, string]; setPair: (p: [string, string]) => void }) {
  const [a, b] = pair.map((id) => k.items.find((i) => i.id === id) ?? k.items[0]);
  const head = (i: Item, n: 0 | 1) => (
    <th scope="col" key={n}>
      <Pick k={k} value={i.id} set={(v) => setPair(n ? [pair[0], v] : [v, pair[1]])} name={n ? 'Second' : 'First'} />
      <a className="nm" href={i.h}>{i.i && <img src={i.i} alt="" width="96" height="120" loading="lazy" />}<span><b>{i.n}</b>{i.s && <small>{i.s}</small>}{i.c && <i style={{ background: i.c }} />}</span></a>
    </th>
  );
  return (
    <>
      <table className="cmp-t">
        <caption>{k.note} <button type="button" onClick={() => setPair([pair[1], pair[0]])}>Swap sides</button></caption>
        <thead><tr><td />{head(a, 0)}{head(b, 1)}</tr></thead>
        <tbody>{k.metrics.map((m, r) => {
          const x = a.v[r], y = b.v[r];
          if (x == null && y == null) return null;
          const top = typeof x === 'number' && typeof y === 'number' ? Math.max(Math.abs(x), Math.abs(y)) : 0;
          return <tr key={m.t}><th scope="row">{m.t}{m.d && <small>{m.d}</small>}</th>{[x, y].map((v, n) => <td key={n} data-n={(n ? b : a).n}>{typeof v === 'number' ? <><b>{show(v, m.f)}</b>{top > 0 && <i className={n ? 'q' : ''} style={{ width: `${Math.max(0, (100 * v) / top)}%` }} />}</> : show(v, m.f)}</td>)}</tr>;
        })}</tbody>
      </table>
    </>
  );
}
