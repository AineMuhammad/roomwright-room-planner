import { describe, expect, it } from "vitest";
import {
  polygonArea,
  polygonCentroid,
  pointInPolygon,
  projectOntoSegment,
  resolveWalls,
  rotateLocal,
  wallFootprint,
  wallLength,
} from "@/lib/plan/geometry";
import { addWall } from "@/lib/plan/mutations";
import { wallPieces } from "@/lib/plan/openings";
import { detectRooms } from "@/lib/plan/rooms";
import { drawLoop, square } from "./helpers";

describe("geometry primitives", () => {
  it("projects points onto segments and clamps to the ends", () => {
    const a = { x: 0, y: 0 };
    const b = { x: 4, y: 0 };
    expect(projectOntoSegment({ x: 1, y: 2 }, a, b)).toMatchObject({ point: { x: 1, y: 0 }, offset: 1, distance: 2 });
    expect(projectOntoSegment({ x: 9, y: 0 }, a, b)).toMatchObject({ point: { x: 4, y: 0 }, t: 1 });
  });

  it("computes signed area and centroid", () => {
    const pts = square(2);
    expect(polygonArea(pts)).toBe(4);
    expect(polygonArea([...pts].reverse())).toBe(-4);
    expect(polygonCentroid(pts)).toEqual({ x: 1, y: 1 });
    expect(pointInPolygon({ x: 1, y: 1 }, pts)).toBe(true);
    expect(pointInPolygon({ x: 3, y: 1 }, pts)).toBe(false);
  });

  it("rotates local offsets counter-clockwise", () => {
    const r = rotateLocal({ x: 1, y: 0 }, Math.PI / 2);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(1);
  });

  it("builds wall footprints with the wall thickness", () => {
    const plan = drawLoop(square(3));
    const wall = resolveWalls(plan)[0]!;
    expect(wallLength(wall)).toBe(3);
    const corners = wallFootprint(wall);
    expect(corners.map((c) => c.y)).toEqual([0.075, 0.075, -0.075, -0.075]);
  });
});

describe("room detection", () => {
  it("finds one room in a closed rectangle", () => {
    const rooms = detectRooms(drawLoop([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 4 }, { x: 0, y: 4 }]));
    expect(rooms).toHaveLength(1);
    expect(rooms[0]!.area).toBeCloseTo(20);
    expect(rooms[0]!.centroid).toEqual({ x: 2.5, y: 2 });
  });

  it("finds two rooms when a dividing wall creates T-junctions", () => {
    const plan = drawLoop(square(4));
    const [bottom, , top] = plan.walls;
    const divided = addWall(
      plan,
      { point: { x: 2, y: 0 }, wallId: bottom!.id },
      { point: { x: 2, y: 4 }, wallId: top!.id },
    )!;
    const rooms = detectRooms(divided.plan).sort((a, b) => a.centroid.x - b.centroid.x);
    expect(rooms.map((r) => r.area)).toEqual([8, 8]);
  });

  it("ignores open chains and dangling walls", () => {
    const plan = drawLoop(square(3));
    const open = { ...plan, walls: plan.walls.slice(0, 3) };
    expect(detectRooms(open)).toHaveLength(0);
  });
});

describe("wall pieces around openings", () => {
  it("returns the full wall when there are no openings", () => {
    expect(wallPieces(4, 2.7, [])).toEqual([{ u0: 0, u1: 4, v0: 0, v1: 2.7 }]);
  });

  it("leaves a hole for a door and a window", () => {
    const pieces = wallPieces(5, 2.5, [
      { offset: 1, width: 1, height: 2, sill: 0 },
      { offset: 3.5, width: 1, height: 1, sill: 1 },
    ]);
    expect(pieces).toEqual([
      { u0: 0, u1: 0.5, v0: 0, v1: 2.5 },
      { u0: 0.5, u1: 1.5, v0: 2, v1: 2.5 },
      { u0: 1.5, u1: 3, v0: 0, v1: 2.5 },
      { u0: 3, u1: 4, v0: 0, v1: 1 },
      { u0: 3, u1: 4, v0: 2, v1: 2.5 },
      { u0: 4, u1: 5, v0: 0, v1: 2.5 },
    ]);
  });

  it("extends the wall past its ends to close corners", () => {
    expect(wallPieces(3, 2, [], 0.1, 0.2)).toEqual([{ u0: -0.1, u1: 3.2, v0: 0, v1: 2 }]);
  });
});
