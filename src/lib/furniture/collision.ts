import type { CatalogItem } from "../catalog/schema";
import { dot, resolveWalls, rotateLocal, sub, wallAngle, wallLength } from "../plan/geometry";
import type { FurnitureItem, Plan, Vec2 } from "../plan/types";

/** An oriented rectangle footprint plus the vertical range it occupies. */
export type Body = {
  id: string;
  center: Vec2;
  halfWidth: number;
  halfDepth: number;
  rotation: number;
  bottom: number;
  top: number;
};

/** Bodies may touch or overlap by up to this much (metres) without counting as a collision. */
export const COLLISION_TOLERANCE = 0.002;

export function bodyCorners(body: Body): Vec2[] {
  const { halfWidth: w, halfDepth: d } = body;
  return [
    { x: -w, y: -d },
    { x: w, y: -d },
    { x: w, y: d },
    { x: -w, y: d },
  ].map((p) => {
    const r = rotateLocal(p, body.rotation);
    return { x: r.x + body.center.x, y: r.y + body.center.y };
  });
}

function axes(body: Body): Vec2[] {
  return [rotateLocal({ x: 1, y: 0 }, body.rotation), rotateLocal({ x: 0, y: 1 }, body.rotation)];
}

function projectedHalfExtent(body: Body, axis: Vec2): number {
  const [ax, ay] = axes(body) as [Vec2, Vec2];
  return body.halfWidth * Math.abs(dot(ax, axis)) + body.halfDepth * Math.abs(dot(ay, axis));
}

/** Separating-axis test for two oriented rectangles. */
export function footprintsOverlap(a: Body, b: Body, tolerance = COLLISION_TOLERANCE): boolean {
  const offset = sub(b.center, a.center);
  for (const axis of [...axes(a), ...axes(b)]) {
    const distanceOnAxis = Math.abs(dot(offset, axis));
    if (distanceOnAxis >= projectedHalfExtent(a, axis) + projectedHalfExtent(b, axis) - tolerance) return false;
  }
  return true;
}

export function bodiesCollide(a: Body, b: Body, tolerance = COLLISION_TOLERANCE): boolean {
  const verticalOverlap = Math.min(a.top, b.top) - Math.max(a.bottom, b.bottom);
  if (verticalOverlap <= tolerance) return false;
  if (!roughlyNear(a, b)) return false;
  return footprintsOverlap(a, b, tolerance);
}

function roughlyNear(a: Body, b: Body): boolean {
  const reach = Math.hypot(a.halfWidth, a.halfDepth) + Math.hypot(b.halfWidth, b.halfDepth);
  return Math.abs(a.center.x - b.center.x) <= reach && Math.abs(a.center.y - b.center.y) <= reach;
}

export function itemBody(item: FurnitureItem, entry: CatalogItem): Body {
  return {
    id: item.id,
    center: { x: item.x, y: item.y },
    halfWidth: entry.dimensions.width / 2,
    halfDepth: entry.dimensions.depth / 2,
    rotation: item.rotation,
    bottom: entry.elevation,
    top: entry.elevation + entry.dimensions.height,
  };
}

export function wallBodies(plan: Pick<Plan, "vertices" | "walls">): Body[] {
  return resolveWalls(plan).map((wall) => ({
    id: wall.id,
    center: { x: (wall.start.x + wall.end.x) / 2, y: (wall.start.y + wall.end.y) / 2 },
    halfWidth: wallLength(wall) / 2,
    halfDepth: wall.thickness / 2,
    rotation: wallAngle(wall),
    bottom: 0,
    top: wall.height,
  }));
}

export type CollisionWorld = { walls: Body[]; items: Body[] };

/** Precomputes bodies once so dragging an item only tests against cached shapes. */
export function buildCollisionWorld(
  plan: Plan,
  lookup: (id: string) => CatalogItem | undefined,
  ignoreItemId?: string,
): CollisionWorld {
  const items: Body[] = [];
  for (const item of plan.items) {
    if (item.id === ignoreItemId) continue;
    const entry = lookup(item.catalogId);
    if (entry?.collides) items.push(itemBody(item, entry));
  }
  return { walls: wallBodies(plan), items };
}

/** Returns the ids of every wall and item the body would overlap. */
export function findCollisions(body: Body, world: CollisionWorld): string[] {
  const hits: string[] = [];
  for (const other of world.walls) if (bodiesCollide(body, other)) hits.push(other.id);
  for (const other of world.items) if (other.id !== body.id && bodiesCollide(body, other)) hits.push(other.id);
  return hits;
}

export function canPlace(item: FurnitureItem, entry: CatalogItem, world: CollisionWorld): boolean {
  if (!entry.collides) return true;
  return findCollisions(itemBody(item, entry), world).length === 0;
}
