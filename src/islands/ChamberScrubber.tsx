import { useEffect, useMemo, useRef, useState } from 'react';
import { seats as layout } from '@/lib/hemicycle';
import './chamber.css';

export interface Chamber { year: number; label: string; seats: number; note: string; groups: { id: string; abbr: string; name: string; color: string; seats: number }[] }

/** The Lok Sabha after each general election, one dot per seat, with a slider through the years. */
export default function ChamberScrubber({ data, start, compact = false }: { data: Chamber[]; start?: number; compact?: boolean }) {
  const [i, setI] = useState(() => Math.max(0, data.findIndex((d) => d.year === (start ?? data[data.length - 1].year))));
  const [play, setPlay] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const cur = data[i];

  useEffect(() => {
    if (!play) return;
    timer.current = window.setInterval(() => setI((v) => { if (v >= data.length - 1) { setPlay(false); return v; } return v + 1; }), 1400);
    return () => clearInterval(timer.current);
  }, [play, data.length]);

  const { pts, r } = useMemo(() => layout(cur.seats), [cur.seats]);
  const owner = useMemo(() => cur.groups.flatMap((g) => Array.from({ length: g.seats }, () => g)), [cur]);
  const top = cur.groups[0];
  const half = Math.floor(cur.seats / 2) + 1;

  return (
    <div className={`chamber ${compact ? 'compact' : ''}`}>
      <div className="stage">
        <svg viewBox="-106 -106 212 118" role="img" aria-label={`Lok Sabha after the ${cur.label} general election. ${cur.groups.map((g) => `${g.name} ${g.seats}`).join(', ')}.`}>
          {pts.map((p, k) => {
            const g = owner[k];
            return <circle key={k} r={r} cx={0} cy={0} style={{ transform: `translate(${p.x}px,${p.y}px)`, fill: g?.color ?? '#777', opacity: hot && hot !== g?.id ? 0.18 : 1, transitionDelay: `${Math.round((k / pts.length) * 260)}ms` }} />;
          })}
          <text x="0" y="-14" textAnchor="middle" className="yr">{cur.label}</text>
          <text x="0" y="-1" textAnchor="middle" className="sub">{cur.seats} seats, {half} for a majority</text>
        </svg>
      </div>
      <div className="ctl">
        <button type="button" onClick={() => { if (!play && i === data.length - 1) setI(0); setPlay(!play); }} aria-label={play ? 'Pause' : 'Play through the elections'}>
          <svg viewBox="0 0 20 20" aria-hidden="true">{play ? <path d="M5 3h4v14H5zM11 3h4v14h-4z" /> : <path d="M5 2.5v15l12-7.5z" />}</svg>
        </button>
        <div className="track">
          <input type="range" min={0} max={data.length - 1} value={i} onChange={(e) => { setPlay(false); setI(+e.target.value); }} aria-label="General election" aria-valuetext={`${cur.label}: ${top.name}, ${top.seats} of ${cur.seats} seats`} />
          <div className="ticks" aria-hidden="true">{data.map((d, k) => <button key={d.year} type="button" tabIndex={-1} className={k === i ? 'on' : ''} onClick={() => { setPlay(false); setI(k); }}>{`’${String(d.year).slice(2)}`}</button>)}</div>
        </div>
      </div>
      <ul className="leg">
        {cur.groups.map((g) => (
          <li key={g.id} onPointerEnter={() => setHot(g.id)} onPointerLeave={() => setHot(null)}><i style={{ background: g.color }} />{compact ? g.abbr : g.name}<b>{g.seats}</b></li>
        ))}
      </ul>
      <p className="say" aria-live="polite">{cur.note} <a href={`/elections/general/${cur.year}/`}>See the {cur.label} election</a></p>
    </div>
  );
}
