import { describe, expect, it } from "vitest";
import { emptyPlan } from "@/lib/plan/defaults";
import { resolveWalls, wallLength } from "@/lib/plan/geometry";
import {
  addOpening,
  addRectangularRoom,
  addWall,
  deleteWall,
  moveVertex,
  setWallLength,
  splitWall,
  updateOpening,
  updateWall,
} from "@/lib/plan/mutations";
import { clampOpeningOffset, openingFits } from "@/lib/plan/openings";
import { drawLoop, drawPath, sequentialIds, square } from "./helpers";

describe("drawing walls", () => {
  it("shares vertices between connected walls", () => {
    const plan = drawLoop(square(4));
    expect(plan.walls).toHaveLength(4);
    expect(plan.vertices).toHaveLength(4);
  });

  it("rejects zero-length and duplicate walls", () => {
    const plan = drawLoop(square(4));
    expect(addWall(plan, { point: { x: 1, y: 1 } }, { point: { x: 1.01, y: 1 } })).toBeNull();
    expect(addWall(plan, { point: { x: 0, y: 0 } }, { point: { x: 4, y: 0 } })).toBeNull();
  });

  it("splits a wall when a new wall starts on it", () => {
    const plan = drawLoop(square(4));
    const result = addWall(plan, { point: { x: 1, y: 0 }, wallId: plan.walls[0]!.id }, { point: { x: 1, y: -2 } })!;
    expect(result.plan.walls).toHaveLength(6);
    const lengths = resolveWalls(result.plan).map(wallLength).sort();
    expect(lengths).toEqual([1, 2, 3, 4, 4, 4]);
  });

  it("moves openings to the second half when splitting", () => {
    const ids = sequentialIds("x");
    const plan = drawLoop(square(6));
    const withDoor = addOpening(plan, plan.walls[0]!.id, "door", 4.5, ids)!.plan;
    const { plan: split } = splitWall(withDoor, plan.walls[0]!.id, { x: 3, y: 0 }, ids);
    const door = split.openings[0]!;
    expect(door.wallId).not.toBe(plan.walls[0]!.id);
    expect(door.offset).toBeCloseTo(1.5);
  });

  it("removes orphaned vertices and the wall's openings on delete", () => {
    const plan = drawLoop(square(4));
    const withWindow = addOpening(plan, plan.walls[0]!.id, "window", 2)!.plan;
    const open = deleteWall(withWindow, plan.walls[0]!.id);
    expect(open.walls).toHaveLength(3);
    expect(open.vertices).toHaveLength(4);
    expect(open.openings).toHaveLength(0);
    const single = deleteWall(deleteWall(open, plan.walls[1]!.id), plan.walls[2]!.id);
    expect(single.vertices).toHaveLength(2);
  });
});

describe("editing walls", () => {
  it("moves a shared vertex for every connected wall", () => {
    const plan = drawLoop(square(4));
    const corner = plan.vertices.find((v) => v.x === 4 && v.y === 4)!;
    const moved = moveVertex(plan, corner.id, { x: 5, y: 4 });
    const lengths = resolveWalls(moved).map(wallLength);
    expect(lengths[1]).toBeCloseTo(Math.hypot(1, 4));
    expect(lengths[2]).toBeCloseTo(5);
  });

  it("sets a wall length along its direction", () => {
    const plan = drawPath([{ x: 0, y: 0 }, { x: 3, y: 0 }]);
    const longer = setWallLength(plan, plan.walls[0]!.id, 4.5);
    expect(wallLength(resolveWalls(longer)[0]!)).toBeCloseTo(4.5);
  });

  it("drops openings that no longer fit after shortening a wall", () => {
    const plan = drawPath([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    const withDoor = addOpening(plan, plan.walls[0]!.id, "door", 2)!.plan;
    expect(setWallLength(withDoor, plan.walls[0]!.id, 2).openings[0]!.offset).toBeCloseTo(2 - 0.45 - 0.05);
    expect(setWallLength(withDoor, plan.walls[0]!.id, 0.6).openings).toHaveLength(0);
  });

  it("clamps opening heights when the wall is lowered", () => {
    const plan = drawPath([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    const withDoor = addOpening(plan, plan.walls[0]!.id, "door", 2)!.plan;
    const lowered = updateWall(withDoor, plan.walls[0]!.id, { height: 2 });
    expect(lowered.openings[0]!.height).toBeCloseTo(1.95);
  });
});

describe("openings", () => {
  it("clamps the offset inside the wall", () => {
    expect(clampOpeningOffset(4, 1, 0)).toBeCloseTo(0.55);
    expect(clampOpeningOffset(4, 1, 10)).toBeCloseTo(3.45);
  });

  it("rejects overlapping openings on the same wall", () => {
    const plan = drawPath([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    const first = addOpening(plan, plan.walls[0]!.id, "window", 1)!;
    expect(addOpening(first.plan, plan.walls[0]!.id, "door", 1.5)).toBeNull();
    expect(addOpening(first.plan, plan.walls[0]!.id, "door", 3)).not.toBeNull();
  });

  it("rejects openings taller than the wall", () => {
    expect(
      openingFits({ length: 4, height: 2.5 }, { id: "o", offset: 2, width: 1, height: 2, sill: 1 }, []),
    ).toBe(false);
  });

  it("only applies updates that still fit", () => {
    const plan = drawPath([{ x: 0, y: 0 }, { x: 4, y: 0 }]);
    const { plan: withDoor, openingId } = addOpening(plan, plan.walls[0]!.id, "door", 2)!;
    expect(updateOpening(withDoor, openingId, { width: 1.2 })!.openings[0]!.width).toBe(1.2);
    expect(updateOpening(withDoor, openingId, { width: 5 })).toBeNull();
    expect(updateOpening(withDoor, openingId, { offset: 0 })!.openings[0]!.offset).toBeCloseTo(0.5);
  });

  it("ignores unknown walls", () => {
    expect(addOpening(emptyPlan(), "missing", "door", 1)).toBeNull();
  });
});

describe("rectangular rooms", () => {
  it("adds a closed room at the origin of an empty plan", () => {
    const plan = addRectangularRoom(emptyPlan(), 4, 3)!;
    expect(plan.walls).toHaveLength(4);
    expect(plan.vertices.map((v) => [v.x, v.y])).toEqual([
      [0, 0],
      [4, 0],
      [4, 3],
      [0, 3],
    ]);
  });

  it("places a second room beside the existing walls", () => {
    const plan = addRectangularRoom(addRectangularRoom(emptyPlan(), 4, 3)!, 2, 2)!;
    expect(Math.min(...plan.vertices.slice(4).map((v) => v.x))).toBe(5);
  });

  it("rejects tiny rooms", () => {
    expect(addRectangularRoom(emptyPlan(), 0.2, 3)).toBeNull();
  });
});
