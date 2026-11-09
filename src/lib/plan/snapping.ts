import { distance, pointAlongWall, projectOntoSegment, resolveWalls, wallLength, type ResolvedWall } from "./geometry";
import type { Plan, Vec2 } from "./types";

export type SnapSettings = {
  /** Grid spacing in metres; 0 disables grid snapping. */
  grid: number;
  /** Angle increment in degrees; 0 disables angle snapping. */
  angleStep: number;
  /** Capture radius for vertices and walls, in metres. */
  radius: number;
};

export const DEFAULT_SNAP: SnapSettings = { grid: 0.1, angleStep: 15, radius: 0.25 };

export type SnapResult =
  | { kind: "vertex"; point: Vec2; vertexId: string }
  | { kind: "wall"; point: Vec2; wallId: string }
  | { kind: "angle" | "grid" | "free"; point: Vec2 };

export function snapToGrid(p: Vec2, grid: number): Vec2 {
  if (grid <= 0) return p;
  return { x: roundTo(p.x, grid), y: roundTo(p.y, grid) };
}

/** Keeps the distance from `from` but rounds the direction to the nearest `stepDeg`. */
export function snapAngle(from: Vec2, p: Vec2, stepDeg: number): Vec2 {
  if (stepDeg <= 0) return p;
  const step = (stepDeg * Math.PI) / 180;
  const angle = Math.round(Math.atan2(p.y - from.y, p.x - from.x) / step) * step;
  const len = distance(from, p);
  return { x: from.x + Math.cos(angle) * len, y: from.y + Math.sin(angle) * len };
}

export function nearestVertex(
  p: Vec2,
  plan: Pick<Plan, "vertices">,
  radius: number,
  exclude?: ReadonlySet<string>,
) {
  let best: { id: string; point: Vec2; distance: number } | null = null;
  for (const v of plan.vertices) {
    if (exclude?.has(v.id)) continue;
    const d = distance(p, v);
    if (d <= radius && (!best || d < best.distance)) best = { id: v.id, point: { x: v.x, y: v.y }, distance: d };
  }
  return best;
}

export function nearestWall(
  p: Vec2,
  plan: Pick<Plan, "vertices" | "walls">,
  radius: number,
  excludeVertices?: ReadonlySet<string>,
) {
  let best: { id: string; wall: ResolvedWall; point: Vec2; offset: number; distance: number } | null = null;
  for (const wall of resolveWalls(plan)) {
    if (excludeVertices?.has(wall.a) || excludeVertices?.has(wall.b)) continue;
    const proj = projectOntoSegment(p, wall.start, wall.end);
    if (proj.distance <= radius && (!best || proj.distance < best.distance)) {
      best = { id: wall.id, wall, point: proj.point, offset: proj.offset, distance: proj.distance };
    }
  }
  return best;
}

/**
 * Resolves the point a wall-drawing click should land on. Existing vertices win,
 * then existing walls (creating a T-junction), then angle + length snapping
 * relative to the previous point, then the plain grid.
 */
export function snapDrawPoint(
  raw: Vec2,
  plan: Pick<Plan, "vertices" | "walls">,
  settings: SnapSettings,
  from?: Vec2,
  exclude?: ReadonlySet<string>,
): SnapResult {
  const vertex = nearestVertex(raw, plan, settings.radius, exclude);
  if (vertex) return { kind: "vertex", point: vertex.point, vertexId: vertex.id };

  const wall = nearestWall(raw, plan, settings.radius, exclude);
  if (wall) {
    const offset = settings.grid > 0 ? roundTo(wall.offset, settings.grid) : wall.offset;
    const clamped = Math.min(Math.max(offset, 0), wallLength(wall.wall));
    return { kind: "wall", point: pointAlongWall(wall.wall, clamped), wallId: wall.id };
  }

  if (from && settings.angleStep > 0) {
    const angled = snapAngle(from, raw, settings.angleStep);
    if (settings.grid <= 0) return { kind: "angle", point: angled };
    const len = roundTo(distance(from, raw), settings.grid);
    const dir = { x: angled.x - from.x, y: angled.y - from.y };
    const dirLen = Math.hypot(dir.x, dir.y) || 1;
    return {
      kind: "angle",
      point: { x: from.x + (dir.x / dirLen) * len, y: from.y + (dir.y / dirLen) * len },
    };
  }

  if (settings.grid > 0) return { kind: "grid", point: snapToGrid(raw, settings.grid) };
  return { kind: "free", point: raw };
}

function roundTo(value: number, step: number) {
  // Rounding through a fixed number of decimals avoids results like 0.30000000000000004.
  return Number((Math.round(value / step) * step).toFixed(6));
}
