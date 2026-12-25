const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "1957-04-05" -> "5 April 1957"; also accepts YYYY-MM and YYYY. */
export function fmtDate(s?: string | null, short = false): string {
  if (!s) return '';
  const [y, m, d] = s.split('-').map(Number);
  if (!m) return String(y);
  const mon = short ? MONTHS[m - 1].slice(0, 3) : MONTHS[m - 1];
  return d ? `${d} ${mon} ${y}` : `${mon} ${y}`;
}

/** WCAG relative luminance of a #rrggbb colour, from 0 (black) to 1 (white). */
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}

/** White or near-black text, whichever can be read on the colour: the contrast is never below 4.5 to 1. */
export const inkOn = (hex: string) => (1.05 / (luminance(hex) + 0.05) >= 4.5 ? '#fff' : '#050508');

export const yearOf = (s: string) => Number(s.slice(0, 4));

/** Decimal year, for placing a date on an axis. */
export function decYear(s: string): number {
  const [y, m = 7, d = 1] = s.split('-').map(Number);
  return y + (m - 1) / 12 + (d - 1) / 365;
}

export function toDate(s: string): Date {
  const [y, m = 7, d = 1] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export const days = (a: string, b: string) => Math.round((toDate(b).getTime() - toDate(a).getTime()) / 864e5);

/** Whole years and remaining days between two dates. */
export function duration(a: string, b: string): string {
  if (a.length < 10 || b.length < 10) {
    const y = Math.max(0, Math.round(decYear(b) - decYear(a)));
    return y ? `about ${y} year${y > 1 ? 's' : ''}` : 'under a year';
  }
  const A = toDate(a);
  const B = toDate(b);
  let y = B.getUTCFullYear() - A.getUTCFullYear();
  let mark = Date.UTC(A.getUTCFullYear() + y, A.getUTCMonth(), A.getUTCDate());
  if (mark > B.getTime()) {
    y--;
    mark = Date.UTC(A.getUTCFullYear() + y, A.getUTCMonth(), A.getUTCDate());
  }
  const d = Math.round((B.getTime() - mark) / 864e5);
  const p = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  return y ? (d ? `${p(y, 'year')}, ${p(d, 'day')}` : p(y, 'year')) : p(d, 'day');
}

const IN = new Intl.NumberFormat('en-IN');
export const num = (n?: number | null) => (n == null ? '–' : IN.format(n));
export const pct = (n?: number | null, dp = 1) => (n == null ? '–' : `${n.toFixed(dp)}%`);

/** 235973935 -> "23.6 crore" */
export function crore(n: number): string {
  if (n >= 1e7) return `${(n / 1e7).toFixed(n >= 1e8 ? 1 : 2)} crore`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(1)} lakh`;
  return IN.format(n);
}

/** General election label: 1951 -> "1951–52". */
export const geLabel = (y: number) => (y === 1951 ? '1951–52' : String(y));

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export const slug = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Shortens a text to at most `max` characters: after a full sentence if that keeps more than half of it, otherwise after a word. */
export function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.” '));
  return end > max / 2 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:–]$/, '')}…`;
}
