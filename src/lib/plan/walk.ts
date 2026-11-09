import { projectOntoSegment, resolveWalls, wallLength } from "./geometry";
import type { Plan, Vec2 } from "./types";

/** Radius of the walking viewer's body, in metres. */
export const WALKER_RADIUS = 0.25;

/**
 * Whether a first-person viewer can stand at `point`: not inside or too close
 * to any wall, except where the wall has a door wide enough to pass through.
 */
export function canStandAt(plan: Pick<Plan, "vertices" | "walls" | "openings">, point: Vec2, radius = WALKER_RADIUS) {
  for (const wall of resolveWalls(plan)) {
    const proj = projectOntoSegment(point, wall.start, wall.end);
    if (proj.distance >= wall.thickness / 2 + radius) continue;
    const length = wallLength(wall);
    const throughDoor = plan.openings.some(
      (o) =>
        o.wallId === wall.id &&
        o.kind === "door" &&
        o.width > radius * 2 &&
        proj.offset > o.offset - o.width / 2 + radius &&
        proj.offset < o.offset + o.width / 2 - radius &&
        proj.offset > 0 &&
        proj.offset < length,
    );
    if (!throughDoor) return false;
  }
  return true;
}

/** Moves from `from` by `delta`, sliding along walls when the direct move is blocked. */
export function walk(plan: Pick<Plan, "vertices" | "walls" | "openings">, from: Vec2, delta: Vec2): Vec2 {
  const candidates = [
    { x: from.x + delta.x, y: from.y + delta.y },
    { x: from.x + delta.x, y: from.y },
    { x: from.x, y: from.y + delta.y },
  ];
  return candidates.find((p) => canStandAt(plan, p)) ?? from;
}
