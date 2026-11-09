import { createId, type IdFactory } from "../ids";
import { DEFAULT_WALL_HEIGHT, DEFAULT_WALL_THICKNESS, OPENING_PRESETS } from "./defaults";
import {
  add,
  distance,
  pointAlongWall,
  projectOntoSegment,
  resolveWalls,
  scale,
  wallDirection,
  wallLength,
} from "./geometry";
import { clampOpeningOffset, openingFits, OPENING_MARGIN } from "./openings";
import type { Opening, OpeningKind, Plan, Vec2, Wall } from "./types";

/** A point picked in the editor, optionally resolved to an existing vertex or wall by snapping. */
export type PointTarget = { point: Vec2; vertexId?: string; wallId?: string };

const SAME_POINT = 1e-4;
const MIN_WALL_LENGTH = 0.05;

export function ensureVertex(
  plan: Plan,
  target: PointTarget,
  ids: IdFactory = createId,
): { plan: Plan; vertexId: string } {
  if (target.vertexId && plan.vertices.some((v) => v.id === target.vertexId)) {
    return { plan, vertexId: target.vertexId };
  }
  const existing = plan.vertices.find((v) => distance(v, target.point) < SAME_POINT);
  if (existing) return { plan, vertexId: existing.id };

  if (target.wallId) {
    // Earlier splits may have shortened the referenced wall, so look up whichever wall now holds the point.
    const host = resolveWalls(plan).find(
      (w) => projectOntoSegment(target.point, w.start, w.end).distance < 1e-3,
    );
    if (host) return splitWall(plan, host.id, target.point, ids);
  }

  const vertexId = ids();
  return { plan: { ...plan, vertices: [...plan.vertices, { id: vertexId, ...target.point }] }, vertexId };
}

/** Inserts a vertex on a wall, keeping the original id for the first half. */
export function splitWall(
  plan: Plan,
  wallId: string,
  point: Vec2,
  ids: IdFactory = createId,
): { plan: Plan; vertexId: string } {
  const wall = resolveWalls(plan).find((w) => w.id === wallId);
  if (!wall) throw new Error(`Unknown wall ${wallId}`);
  const { offset } = projectOntoSegment(point, wall.start, wall.end);
  const total = wallLength(wall);
  if (offset < SAME_POINT) return { plan, vertexId: wall.a };
  if (total - offset < SAME_POINT) return { plan, vertexId: wall.b };

  const vertexId = ids();
  const secondId = ids();
  const splitPoint = pointAlongWall(wall, offset);
  const first: Wall = { id: wall.id, a: wall.a, b: vertexId, thickness: wall.thickness, height: wall.height };
  const second: Wall = { id: secondId, a: vertexId, b: wall.b, thickness: wall.thickness, height: wall.height };

  const openings = plan.openings.map((o) => {
    if (o.wallId !== wall.id || o.offset < offset) return o;
    return { ...o, wallId: secondId, offset: o.offset - offset };
  });

  const next: Plan = {
    ...plan,
    vertices: [...plan.vertices, { id: vertexId, ...splitPoint }],
    walls: plan.walls.flatMap((w) => (w.id === wall.id ? [first, second] : [w])),
    openings,
  };
  return { plan: fitOpenings(next, [first.id, second.id]), vertexId };
}

export type WallOptions = { thickness?: number; height?: number };

export function addWall(
  plan: Plan,
  from: PointTarget,
  to: PointTarget,
  options: WallOptions = {},
  ids: IdFactory = createId,
): { plan: Plan; wallId: string; endVertexId: string } | null {
  if (distance(from.point, to.point) < MIN_WALL_LENGTH) return null;
  const start = ensureVertex(plan, from, ids);
  const end = ensureVertex(start.plan, to, ids);
  if (start.vertexId === end.vertexId) return null;
  const duplicate = end.plan.walls.some(
    (w) =>
      (w.a === start.vertexId && w.b === end.vertexId) || (w.a === end.vertexId && w.b === start.vertexId),
  );
  if (duplicate) return null;

  const wall: Wall = {
    id: ids(),
    a: start.vertexId,
    b: end.vertexId,
    thickness: options.thickness ?? DEFAULT_WALL_THICKNESS,
    height: options.height ?? DEFAULT_WALL_HEIGHT,
  };
  return { plan: { ...end.plan, walls: [...end.plan.walls, wall] }, wallId: wall.id, endVertexId: end.vertexId };
}

export function moveVertex(plan: Plan, vertexId: string, point: Vec2): Plan {
  const next: Plan = {
    ...plan,
    vertices: plan.vertices.map((v) => (v.id === vertexId ? { ...v, ...point } : v)),
  };
  const touched = plan.walls.filter((w) => w.a === vertexId || w.b === vertexId).map((w) => w.id);
  return fitOpenings(next, touched);
}

/** Moves the wall's `b` vertex so the wall has the given length, keeping its direction. */
export function setWallLength(plan: Plan, wallId: string, newLength: number): Plan {
  const wall = resolveWalls(plan).find((w) => w.id === wallId);
  if (!wall || newLength < MIN_WALL_LENGTH) return plan;
  return moveVertex(plan, wall.b, add(wall.start, scale(wallDirection(wall), newLength)));
}

export function updateWall(plan: Plan, wallId: string, patch: Partial<Pick<Wall, "thickness" | "height">>): Plan {
  const next: Plan = { ...plan, walls: plan.walls.map((w) => (w.id === wallId ? { ...w, ...patch } : w)) };
  return fitOpenings(next, [wallId]);
}

export function deleteWall(plan: Plan, wallId: string): Plan {
  const walls = plan.walls.filter((w) => w.id !== wallId);
  const used = new Set(walls.flatMap((w) => [w.a, w.b]));
  return {
    ...plan,
    walls,
    vertices: plan.vertices.filter((v) => used.has(v.id)),
    openings: plan.openings.filter((o) => o.wallId !== wallId),
  };
}

/**
 * Re-validates openings on walls whose shape changed: offsets are clamped to the
 * new length, heights to the wall height, and openings that no longer fit are removed.
 */
function fitOpenings(plan: Plan, wallIds: readonly string[]): Plan {
  if (wallIds.length === 0) return plan;
  const walls = new Map(resolveWalls(plan).map((w) => [w.id, w]));
  const kept: Opening[] = [];
  for (const o of plan.openings) {
    const wall = walls.get(o.wallId);
    if (!wallIds.includes(o.wallId) || !wall) {
      kept.push(o);
      continue;
    }
    const len = wallLength(wall);
    const height = Math.min(o.height, wall.height - o.sill - OPENING_MARGIN);
    const candidate = { ...o, height, offset: clampOpeningOffset(len, o.width, o.offset) };
    const siblings = kept.filter((k) => k.wallId === o.wallId);
    if (height > 0.3 && openingFits({ length: len, height: wall.height }, candidate, siblings)) kept.push(candidate);
  }
  return { ...plan, openings: kept };
}

export function addOpening(
  plan: Plan,
  wallId: string,
  kind: OpeningKind,
  offset: number,
  ids: IdFactory = createId,
): { plan: Plan; openingId: string } | null {
  const wall = resolveWalls(plan).find((w) => w.id === wallId);
  if (!wall) return null;
  const preset = OPENING_PRESETS[kind];
  const len = wallLength(wall);
  const opening: Opening = {
    id: ids(),
    wallId,
    kind,
    ...preset,
    height: Math.min(preset.height, wall.height - preset.sill - OPENING_MARGIN),
    offset: clampOpeningOffset(len, preset.width, offset),
  };
  const siblings = plan.openings.filter((o) => o.wallId === wallId);
  if (!openingFits({ length: len, height: wall.height }, opening, siblings)) return null;
  return { plan: { ...plan, openings: [...plan.openings, opening] }, openingId: opening.id };
}

/** Applies a change to an opening if the result still fits on its wall; otherwise returns null. */
export function updateOpening(
  plan: Plan,
  openingId: string,
  patch: Partial<Pick<Opening, "offset" | "width" | "height" | "sill">>,
): Plan | null {
  const opening = plan.openings.find((o) => o.id === openingId);
  const wall = opening && resolveWalls(plan).find((w) => w.id === opening.wallId);
  if (!opening || !wall) return null;
  const len = wallLength(wall);
  const width = patch.width ?? opening.width;
  const candidate: Opening = {
    ...opening,
    ...patch,
    offset: clampOpeningOffset(len, width, patch.offset ?? opening.offset),
  };
  const siblings = plan.openings.filter((o) => o.wallId === opening.wallId);
  if (!openingFits({ length: len, height: wall.height }, candidate, siblings)) return null;
  return { ...plan, openings: plan.openings.map((o) => (o.id === openingId ? candidate : o)) };
}

export function deleteOpening(plan: Plan, openingId: string): Plan {
  return { ...plan, openings: plan.openings.filter((o) => o.id !== openingId) };
}

/**
 * Adds a closed rectangular room. It is placed at `origin`, or to the right of
 * existing walls when no origin is given, so it never lands on top of them.
 */
export function addRectangularRoom(
  plan: Plan,
  width: number,
  depth: number,
  origin?: Vec2,
  ids: IdFactory = createId,
): Plan | null {
  if (width < 0.5 || depth < 0.5) return null;
  const walls = resolveWalls(plan);
  const start =
    origin ??
    (walls.length
      ? {
          x: Math.max(...walls.flatMap((w) => [w.start.x, w.end.x])) + 1,
          y: Math.min(...walls.flatMap((w) => [w.start.y, w.end.y])),
        }
      : { x: 0, y: 0 });
  const corners = [start, { x: start.x + width, y: start.y }, { x: start.x + width, y: start.y + depth }, { x: start.x, y: start.y + depth }];
  let next = plan;
  for (let i = 0; i < 4; i++) {
    const result = addWall(next, { point: corners[i]! }, { point: corners[(i + 1) % 4]! }, {}, ids);
    if (!result) return null;
    next = result.plan;
  }
  return next;
}
