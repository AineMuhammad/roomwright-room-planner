import type { Opening } from "./types";

/** Minimum solid wall kept between an opening and a wall end or another opening. */
export const OPENING_MARGIN = 0.05;

type Span = Pick<Opening, "offset" | "width">;

export function clampOpeningOffset(wallLength: number, width: number, offset: number): number {
  const min = width / 2 + OPENING_MARGIN;
  const max = wallLength - width / 2 - OPENING_MARGIN;
  if (max < min) return wallLength / 2;
  return Math.min(Math.max(offset, min), max);
}

export function openingFits(
  wall: { length: number; height: number },
  opening: Pick<Opening, "id" | "offset" | "width" | "height" | "sill">,
  others: readonly Opening[],
): boolean {
  const start = opening.offset - opening.width / 2;
  const end = opening.offset + opening.width / 2;
  if (start < OPENING_MARGIN - 1e-9 || end > wall.length - OPENING_MARGIN + 1e-9) return false;
  if (opening.sill < 0 || opening.sill + opening.height > wall.height + 1e-9) return false;
  return others.every((other) => other.id === opening.id || !spansOverlap(opening, other));
}

function spansOverlap(a: Span, b: Span): boolean {
  const gap = Math.abs(a.offset - b.offset) - (a.width + b.width) / 2;
  return gap < OPENING_MARGIN - 1e-9;
}

export type WallPiece = {
  /** Start and end along the wall, measured from its `a` vertex. */
  u0: number;
  u1: number;
  /** Bottom and top height. */
  v0: number;
  v1: number;
};

/**
 * Splits a wall face into solid rectangles around its openings, so the 3D wall
 * can be built from boxes instead of boolean geometry. `extendStart` and
 * `extendEnd` lengthen the wall past its vertices to close corner joints.
 */
export function wallPieces(
  length: number,
  height: number,
  openings: readonly Pick<Opening, "offset" | "width" | "height" | "sill">[],
  extendStart = 0,
  extendEnd = 0,
): WallPiece[] {
  const sorted = [...openings].sort((p, q) => p.offset - q.offset);
  const pieces: WallPiece[] = [];
  let cursor = 0 - extendStart;
  for (const o of sorted) {
    const left = o.offset - o.width / 2;
    const right = o.offset + o.width / 2;
    if (left > cursor) pieces.push({ u0: cursor, u1: left, v0: 0, v1: height });
    if (o.sill > 0) pieces.push({ u0: left, u1: right, v0: 0, v1: o.sill });
    const top = o.sill + o.height;
    if (top < height) pieces.push({ u0: left, u1: right, v0: top, v1: height });
    cursor = Math.max(cursor, right);
  }
  const end = length + extendEnd;
  if (end > cursor) pieces.push({ u0: cursor, u1: end, v0: 0, v1: height });
  return pieces;
}
