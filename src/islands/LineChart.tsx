import { useEffect, useRef, useState } from 'react';

export interface Pt { x: number; y: number; note?: string }
export interface Series { id: string; name: string; short: string; color: string; data: Pt[]; dash?: boolean }
interface Band { a: number; b: number; color: string; label: string }

/** Lines over years with a crosshair. Series are named at their ends and in a key, and every caller also offers a table. */
export function LineChart({ series, xs, label = String, unit = '', title, height = 340, bands = [], digits = 1, max, breaks = true }: { series: Series[]; xs: number[]; label?: (x: number) => string; unit?: string; title: string; height?: number; bands?: Band[]; digits?: number; max?: number; breaks?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [hot, setHot] = useState<number>();
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(300, Math.floor(e.contentRect.width)))); o.observe(box.current!); return () => o.disconnect(); }, []);
  const small = w < 620, L = 42, R = small ? 14 : 116, T = 14, B = 30, H = height;
  const x0 = Math.min(...xs), x1 = Math.max(...xs), X = (x: number) => L + ((w - L - R) * (x - x0)) / (x1 - x0 || 1);
  const all = series.flatMap((s) => s.data.map((d) => d.y)), hi = max ?? Math.max(1, ...all), lo = Math.min(0, ...all);
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw)!;
  const top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step, Y = (y: number) => H - B - ((H - B - T) * (y - bot)) / (top - bot);
  const ticks = Array.from({ length: Math.round((top - bot) / step) + 1 }, (_, i) => bot + i * step);
  const f = (n: number) => (unit === '%' ? `${n.toFixed(digits)}%` : new Intl.NumberFormat('en-IN', { maximumFractionDigits: digits }).format(n) + (unit ? ` ${unit}` : ''));
  const path = (s: Series) => { let d = '', prev = -1; for (const p of s.data) { const i = xs.indexOf(p.x); d += `${breaks && i !== prev + 1 ? 'M' : d ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`; prev = i; } return d; };
  const ends = series.flatMap((s) => { const p = s.data.at(-1); return p ? [{ s, x: X(p.x), y: Y(p.y) }] : []; }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 17) ends[i].y = ends[i - 1].y + 17;
  const pick = (clientX: number) => { const r = box.current!.getBoundingClientRect(), x = clientX - r.left; setHot(xs.reduce((a, b) => (Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a))); };
  const xt: number[] = []; for (const x of xs) if (!xt.length || X(x) - X(xt.at(-1)!) > (small ? 52 : 50)) xt.push(x);
  const rows = hot == null ? [] : series.flatMap((s) => { const p = s.data.find((d) => d.x === hot); return p ? [{ s, p }] : []; }).sort((a, b) => b.p.y - a.p.y);
  return (
    <figure className="lc">
      {(series.length > 1 || small) && <ul className="lc-key">{series.map((s) => <li key={s.id}><i style={{ background: s.dash ? undefined : s.color, borderTop: s.dash ? `2.5px dashed ${s.color}` : undefined }} />{s.name}</li>)}</ul>}
      <div ref={box} className="lc-box" onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHot(undefined)}>
        <svg width={w} height={H} role="img" aria-label={`${title}. ${series.map((s) => s.name).join(', ')}. The same numbers are in the table.`}>
          {bands.map((b) => <g key={b.a + b.label}><rect x={X(b.a)} y={T} width={Math.max(0, X(b.b) - X(b.a) - 1)} height={H - B - T} fill={b.color} opacity=".09" /><rect x={X(b.a)} y={H - B} width={Math.max(0, X(b.b) - X(b.a) - 1)} height="4" fill={b.color} /></g>)}
          {ticks.map((t) => <g key={t}><line x1={L} x2={w - R} y1={Y(t)} y2={Y(t)} className={t === 0 ? 'z' : 'g'} /><text x={L - 8} y={Y(t) + 4} textAnchor="end">{+t.toFixed(2)}{unit === '%' ? '%' : ''}</text></g>)}
          {xt.map((x) => <text key={x} x={X(x)} y={H - 8} textAnchor="middle">{label(x)}</text>)}
          {series.map((s) => <g key={s.id}><path d={path(s)} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinejoin="round" strokeDasharray={s.dash ? '6 5' : undefined} />{s.data.length <= 30 && s.data.map((p) => <circle key={p.x} cx={X(p.x)} cy={Y(p.y)} r={hot === p.x ? 5.5 : 4} fill={s.color} stroke="var(--ivory)" strokeWidth="1.8" />)}</g>)}
          {!small && ends.map(({ s, x, y }) => <text key={s.id} x={x + 11} y={y + 4} className="e">{s.short}</text>)}
          {hot != null && <line x1={X(hot)} x2={X(hot)} y1={T} y2={H - B} className="h" />}
        </svg>
        {hot != null && rows.length > 0 && <div className="lc-tip" style={{ left: Math.min(Math.max(0, X(hot) + (X(hot) > w * 0.62 ? -260 : 14)), Math.max(0, w - 246)), top: 8 }}><b>{label(hot)}{bands.length > 0 && bands.find((b) => hot >= b.a && hot < b.b) ? `, ${bands.find((b) => hot >= b.a && hot < b.b)!.label}` : ''}</b>{rows.map(({ s, p }) => <span key={s.id}><i style={{ background: s.color }} /><em>{f(p.y)}</em> {s.short}{p.note && <small>{p.note}</small>}</span>)}</div>}
      </div>
    </figure>
  );
}
