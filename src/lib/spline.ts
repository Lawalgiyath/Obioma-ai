type P = [number, number];

/** Catmull-Rom spline through points, as SVG cubic path data. */
export function smooth(points: P[], closed = false, tension = 0.5): string {
  const n = points.length;
  if (n < 2) return "";
  const get = (i: number): P => {
    if (closed) return points[(i + n) % n];
    return points[Math.max(0, Math.min(n - 1, i))];
  };
  const f = (v: number) => Math.round(v * 1000) / 1000;
  let d = `M ${f(points[0][0])} ${f(points[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    const t = tension / 3;
    const c1: P = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t];
    const c2: P = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t];
    d += ` C ${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d} Z` : d;
}

export const mirror = (pts: P[]): P[] => pts.map(([x, y]) => [-x, y] as P).reverse();
