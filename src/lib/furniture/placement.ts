import type { CatalogItem } from "../catalog/schema";
import {
  add,
  cross,
  normalizeAngle,
  perpendicular,
  pointAlongWall,
  projectOntoSegment,
  resolveWalls,
  scale,
  sub,
  wallDirection,
  wallLength,
} from "../plan/geometry";
import type { FurnitureItem, Plan, Vec2 } from "../plan/types";
import { canPlace, type CollisionWorld } from "./collision";

/** How close (beyond touching) a floor item's back must be to a wall before it snaps flush. */
export const WALL_SNAP_DISTANCE = 0.25;

export type Pose = Pick<FurnitureItem, "x" | "y" | "rotation">;

/**
 * Snaps an item so its back sits flush against the nearest wall and its front
 * faces into the room. Wall-mounted items always snap; floor items only snap
 * when their back edge is within `WALL_SNAP_DISTANCE` of a wall face.
 */
export function snapToWall(
  point: Vec2,
  entry: CatalogItem,
  plan: Pick<Plan, "vertices" | "walls">,
): (Pose & { wallId: string }) | null {
  const { width, depth } = entry.dimensions;
  const mounted = entry.placement === "wall";
  let best: { pose: Pose & { wallId: string }; distance: number } | null = null;
  const degree = new Map<string, number>();
  for (const w of plan.walls) for (const v of [w.a, w.b]) degree.set(v, (degree.get(v) ?? 0) + 1);

  for (const wall of resolveWalls(plan)) {
    const len = wallLength(wall);
    // Keep clear of the walls that meet this one at a corner.
    const insetStart = (degree.get(wall.a) ?? 0) > 1 ? wall.thickness / 2 : 0;
    const insetEnd = (degree.get(wall.b) ?? 0) > 1 ? wall.thickness / 2 : 0;
    if (len - insetStart - insetEnd < width) continue;
    const proj = projectOntoSegment(point, wall.start, wall.end);
    const faceDistance = proj.distance - wall.thickness / 2;
    const backGap = faceDistance - depth / 2;
    if (!mounted && Math.abs(backGap) > WALL_SNAP_DISTANCE) continue;
    if (best && proj.distance >= best.distance) continue;

    const dir = wallDirection(wall);
    // Face the item towards the side of the wall the pointer is on.
    const side = cross(dir, sub(point, wall.start)) >= 0 ? 1 : -1;
    const normal = scale(perpendicular(dir), side);
    const along = Math.min(Math.max(proj.offset, insetStart + width / 2), len - insetEnd - width / 2);
    const center = add(pointAlongWall(wall, along), scale(normal, wall.thickness / 2 + depth / 2));
    best = {
      distance: proj.distance,
      pose: { x: center.x, y: center.y, rotation: facingRotation(normal), wallId: wall.id },
    };
  }
  return best?.pose ?? null;
}

/** Rotation that makes an item's local front (+y) point along `normal`. */
export function facingRotation(normal: Vec2): number {
  return normalizeAngle(Math.atan2(-normal.x, normal.y));
}

export function rotateBy(rotation: number, stepDegrees: number): number {
  return normalizeAngle(rotation + (stepDegrees * Math.PI) / 180);
}

/**
 * Searches outwards from `start` in rings for the closest pose that doesn't
 * collide, so newly added items never land inside other furniture.
 */
export function findFreeSpot(
  start: Pose,
  entry: CatalogItem,
  world: CollisionWorld,
  options: { step?: number; maxRadius?: number } = {},
): Pose | null {
  const step = options.step ?? 0.1;
  const maxRadius = options.maxRadius ?? 6;
  const probe = (pose: Pose) => canPlace({ id: "probe", catalogId: entry.id, ...pose }, entry, world);
  if (probe(start)) return start;
  for (let radius = step; radius <= maxRadius + 1e-9; radius += step) {
    const samples = Math.max(8, Math.ceil((2 * Math.PI * radius) / step));
    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2;
      const pose = { ...start, x: start.x + Math.cos(angle) * radius, y: start.y + Math.sin(angle) * radius };
      if (probe(pose)) return pose;
    }
  }
  return null;
}
