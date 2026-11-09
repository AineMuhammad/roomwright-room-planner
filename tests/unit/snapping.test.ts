import { describe, expect, it } from "vitest";
import { emptyPlan } from "@/lib/plan/defaults";
import { snapAngle, snapDrawPoint, snapToGrid, DEFAULT_SNAP } from "@/lib/plan/snapping";
import { drawLoop, square } from "./helpers";

describe("grid snapping", () => {
  it("rounds to the grid without float noise", () => {
    expect(snapToGrid({ x: 0.29, y: 1.04 }, 0.1)).toEqual({ x: 0.3, y: 1 });
    expect(snapToGrid({ x: 0.13, y: 0.38 }, 0.25)).toEqual({ x: 0.25, y: 0.5 });
  });

  it("is a no-op when the grid is disabled", () => {
    expect(snapToGrid({ x: 0.123, y: 0.456 }, 0)).toEqual({ x: 0.123, y: 0.456 });
  });
});

describe("angle snapping", () => {
  it("keeps the length and rounds the angle", () => {
    const p = snapAngle({ x: 0, y: 0 }, { x: 3, y: 0.2 }, 15);
    expect(p.y).toBeCloseTo(0);
    expect(p.x).toBeCloseTo(Math.hypot(3, 0.2));
  });

  it("snaps to 45 degrees", () => {
    const p = snapAngle({ x: 0, y: 0 }, { x: 2, y: 1.8 }, 45);
    expect(p.x).toBeCloseTo(p.y);
  });
});

describe("snapDrawPoint", () => {
  const plan = drawLoop(square(4));

  it("prefers existing vertices within the radius", () => {
    const result = snapDrawPoint({ x: 3.9, y: 0.1 }, plan, DEFAULT_SNAP);
    expect(result.kind).toBe("vertex");
    expect(result.point).toEqual({ x: 4, y: 0 });
  });

  it("snaps onto walls and rounds the offset to the grid", () => {
    const result = snapDrawPoint({ x: 2.04, y: 0.12 }, plan, DEFAULT_SNAP);
    expect(result).toMatchObject({ kind: "wall", point: { x: 2, y: 0 } });
  });

  it("combines angle and length snapping relative to the previous point", () => {
    const result = snapDrawPoint({ x: 7.03, y: 10.37 }, emptyPlan(), DEFAULT_SNAP, { x: 7, y: 7 });
    expect(result.kind).toBe("angle");
    expect(result.point.x).toBeCloseTo(7);
    expect(result.point.y).toBeCloseTo(10.4);
  });

  it("falls back to the grid for the first point", () => {
    expect(snapDrawPoint({ x: 1.26, y: 2.71 }, emptyPlan(), DEFAULT_SNAP)).toEqual({
      kind: "grid",
      point: { x: 1.3, y: 2.7 },
    });
  });

  it("returns the raw point when everything is disabled", () => {
    const off = { grid: 0, angleStep: 0, radius: 0 };
    expect(snapDrawPoint({ x: 1.23, y: 4.56 }, emptyPlan(), off)).toEqual({ kind: "free", point: { x: 1.23, y: 4.56 } });
  });

  it("can exclude a vertex being dragged from snapping to itself", () => {
    const vertex = plan.vertices[0]!;
    const result = snapDrawPoint({ x: 0.05, y: 0.05 }, plan, DEFAULT_SNAP, undefined, new Set([vertex.id]));
    expect(result.kind).not.toBe("vertex");
  });
});
