export interface Seat { x: number; y: number; a: number }

/**
 * Seat positions for a half-circle chamber, ordered from the left horn to the right.
 * Coordinates are in units where the outer radius is 100 and the floor is y = 0.
 */
export function seats(n: number, inner = 0.42): { pts: Seat[]; r: number } {
  if (n <= 0) return { pts: [], r: 0 };
  let rows = n < 9 ? 1 : 2;
  const total = (k: number) => {
    let s = 0;
    for (let i = 0; i < k; i++) s += Math.floor((Math.PI * rad(i, k)) / gap(k));
    return s;
  };
  const rad = (i: number, k: number) => (k === 1 ? 100 : 100 * (inner + ((1 - inner) * i) / (k - 1)));
  const gap = (k: number) => (k === 1 ? (Math.PI * 100) / n : (100 * (1 - inner)) / (k - 1));
  while (total(rows) < n && rows < 40) rows++;
  const g = gap(rows);
  const cap = Array.from({ length: rows }, (_, i) => Math.floor((Math.PI * rad(i, rows)) / g));
  const sum = cap.reduce((a, b) => a + b, 0);
  const per = cap.map((c) => Math.floor((c * n) / sum));
  let left = n - per.reduce((a, b) => a + b, 0);
  for (let i = rows - 1; left > 0; i = i ? i - 1 : rows - 1) {
    per[i]++;
    left--;
  }
  const pts: Seat[] = [];
  per.forEach((m, i) => {
    const R = rad(i, rows);
    for (let j = 0; j < m; j++) {
      const a = m === 1 ? Math.PI / 2 : Math.PI - (Math.PI * j) / (m - 1);
      pts.push({ x: R * Math.cos(a), y: -R * Math.sin(a), a });
    }
  });
  pts.sort((p, q) => q.a - p.a || p.x * p.x + p.y * p.y - (q.x * q.x + q.y * q.y));
  return { pts, r: Math.min(g * 0.42, 9) };
}
