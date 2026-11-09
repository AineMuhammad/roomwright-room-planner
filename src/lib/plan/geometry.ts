import type { Plan, Vec2, Vertex, Wall } from "./types";

export const EPSILON = 1e-6;

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s });
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const cross = (a: Vec2, b: Vec2): number => a.x * b.y - a.y * b.x;
export const length = (a: Vec2): number => Math.hypot(a.x, a.y);
export const distance = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

export function normalize(a: Vec2): Vec2 {
  const len = length(a);
  return len < EPSILON ? { x: 0, y: 0 } : { x: a.x / len, y: a.y / len };
}

/** Left-hand perpendicular in plan space. */
export const perpendicular = (a: Vec2): Vec2 => ({ x: -a.y, y: a.x });

/** Rotates a local offset into plan space by `angle` radians. */
export function rotateLocal(p: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

export function normalizeAngle(angle: number): number {
  const full = Math.PI * 2;
  return ((angle % full) + full) % full;
}

export type ResolvedWall = Wall & { start: Vec2; end: Vec2 };

export function vertexMap(plan: Pick<Plan, "vertices">): Map<string, Vertex> {
  return new Map(plan.vertices.map((v) => [v.id, v]));
}

/** Joins each wall with its endpoint coordinates, skipping walls with missing vertices. */
export function resolveWalls(plan: Pick<Plan, "vertices" | "walls">): ResolvedWall[] {
  const vertices = vertexMap(plan);
  const resolved: ResolvedWall[] = [];
  for (const wall of plan.walls) {
    const start = vertices.get(wall.a);
    const end = vertices.get(wall.b);
    if (start && end) resolved.push({ ...wall, start, end });
  }
  return resolved;
}

export const wallLength = (wall: { start: Vec2; end: Vec2 }): number => distance(wall.start, wall.end);

export const wallDirection = (wall: { start: Vec2; end: Vec2 }): Vec2 => normalize(sub(wall.end, wall.start));

/** Angle of the wall in radians, measured from +x towards +y. */
export const wallAngle = (wall: { start: Vec2; end: Vec2 }): number =>
  Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);

export function pointAlongWall(wall: { start: Vec2; end: Vec2 }, offset: number): Vec2 {
  return add(wall.start, scale(wallDirection(wall), offset));
}

export type SegmentProjection = {
  point: Vec2;
  /** Distance from the segment start along the segment. */
  offset: number;
  /** Clamped parameter in [0, 1]. */
  t: number;
  distance: number;
};

export function projectOntoSegment(p: Vec2, a: Vec2, b: Vec2): SegmentProjection {
  const ab = sub(b, a);
  const lenSq = dot(ab, ab);
  const t = lenSq < EPSILON ? 0 : Math.min(1, Math.max(0, dot(sub(p, a), ab) / lenSq));
  const point = add(a, scale(ab, t));
  return { point, t, offset: t * Math.sqrt(lenSq), distance: distance(p, point) };
}

/** Signed polygon area; positive when vertices wind counter-clockwise in a y-up frame. */
export function polygonArea(points: Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

export function polygonCentroid(points: Vec2[]): Vec2 {
  const area = polygonArea(points);
  if (Math.abs(area) < EPSILON) {
    const n = points.length || 1;
    return points.reduce((acc, p) => ({ x: acc.x + p.x / n, y: acc.y + p.y / n }), { x: 0, y: 0 });
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    const f = a.x * b.y - b.x * a.y;
    cx += (a.x + b.x) * f;
    cy += (a.y + b.y) * f;
  }
  return { x: cx / (6 * area), y: cy / (6 * area) };
}

export function pointInPolygon(p: Vec2, polygon: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]!;
    const b = polygon[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

export type Bounds = { minX: number; minY: number; maxX: number; maxY: number };

export function boundsOf(points: Vec2[]): Bounds | null {
  if (points.length === 0) return null;
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const p of points) {
    bounds.minX = Math.min(bounds.minX, p.x);
    bounds.minY = Math.min(bounds.minY, p.y);
    bounds.maxX = Math.max(bounds.maxX, p.x);
    bounds.maxY = Math.max(bounds.maxY, p.y);
  }
  return bounds;
}

/** Corner points of a wall's footprint rectangle (start-left, end-left, end-right, start-right). */
export function wallFootprint(wall: ResolvedWall): Vec2[] {
  const n = scale(perpendicular(wallDirection(wall)), wall.thickness / 2);
  return [add(wall.start, n), add(wall.end, n), sub(wall.end, n), sub(wall.start, n)];
}
