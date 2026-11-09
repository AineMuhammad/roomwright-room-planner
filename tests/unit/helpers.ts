import { emptyPlan } from "@/lib/plan/defaults";
import { addWall } from "@/lib/plan/mutations";
import type { Plan, Vec2 } from "@/lib/plan/types";

/** Deterministic ids: v1, v2, … so assertions can name things. */
export function sequentialIds(prefix = "id") {
  let n = 0;
  return () => `${prefix}${++n}`;
}

/** Draws a closed loop of walls through the given corners. */
export function drawLoop(corners: Vec2[], plan: Plan = emptyPlan(), ids = sequentialIds()): Plan {
  return drawPath([...corners, corners[0]!], plan, ids);
}

/** Draws connected walls through the points without closing the loop. */
export function drawPath(points: Vec2[], plan: Plan = emptyPlan(), ids = sequentialIds()): Plan {
  let current = plan;
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i]!;
    const to = points[i + 1]!;
    const result = addWall(current, { point: from }, { point: to }, {}, ids);
    if (!result) throw new Error(`Could not draw wall ${i}`);
    current = result.plan;
  }
  return current;
}

export const square = (size: number, origin: Vec2 = { x: 0, y: 0 }): Vec2[] => [
  origin,
  { x: origin.x + size, y: origin.y },
  { x: origin.x + size, y: origin.y + size },
  { x: origin.x, y: origin.y + size },
];
