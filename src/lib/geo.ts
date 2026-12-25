import type { Point } from './types';

export type Box = { x0: number; y0: number; x1: number; y1: number };

export function inPolygon(p: Point, polygon: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    )
      inside = !inside;
  }
  return inside;
}

export const inBox = (p: Point, b: Box) =>
  p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;

export function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(
      1,
      ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)
    )
  );
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

export function distanceToLine(p: Point, line: readonly Point[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++)
    best = Math.min(best, distanceToSegment(p, line[i - 1]!, line[i]!));
  return best;
}

/** Ramer–Douglas–Peucker, so a hand-drawn loop fits in a URL. */
export function simplify(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  let far = 0;
  let index = 0;
  const a = points[0]!;
  const b = points[points.length - 1]!;
  for (let i = 1; i < points.length - 1; i++) {
    const d = distanceToSegment(points[i]!, a, b);
    if (d > far) {
      far = d;
      index = i;
    }
  }
  if (far <= tolerance) return [a, b];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance)
  ];
}

export const MAX_LOOP_POINTS = 60;

/** Turns a drawn trail into a closed loop of at most 60 whole-number points. */
export function toLoop(trail: Point[]): Point[] | null {
  let tolerance = 1.5;
  let out = simplify(trail, tolerance);
  while (out.length > MAX_LOOP_POINTS) {
    tolerance *= 1.5;
    out = simplify(trail, tolerance);
  }
  out = out.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
  return out.length >= 3 && Math.abs(area(out)) > 60 ? out : null;
}

export function area(polygon: Point[]): number {
  let sum = 0;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    sum += a.x * b.y - b.x * a.y;
  });
  return sum / 2;
}

export const loopToString = (loop: Point[]) =>
  loop.map((p) => `${p.x}.${p.y}`).join('_');

export function loopFromString(value: string): Point[] | null {
  const points = value.split('_').map((pair) => {
    const m = /^(-?\d{1,4})\.(-?\d{1,4})$/.exec(pair);
    return m ? { x: Number(m[1]), y: Number(m[2]) } : null;
  });
  if (points.length < 3 || points.length > MAX_LOOP_POINTS) return null;
  return points.every((p) => p !== null) ? (points as Point[]) : null;
}

/** A smooth closed curve through the middles of a polygon's sides. */
export function smooth(points: readonly Point[]): string {
  const mid = (a: Point, b: Point) => [(a.x + b.x) / 2, (a.y + b.y) / 2];
  const n = points.length;
  const r = (v: number) => Math.round(v * 10) / 10;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = points[i]!;
    const [x, y] = mid(p, points[(i + 1) % n]!);
    if (i === 0) {
      const [sx, sy] = mid(points[n - 1]!, p);
      d = `M${r(sx!)} ${r(sy!)}`;
    }
    d += `Q${r(p.x)} ${r(p.y)} ${r(x!)} ${r(y!)}`;
  }
  return `${d}Z`;
}
