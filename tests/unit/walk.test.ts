import { describe, expect, it } from "vitest";
import { addOpening } from "@/lib/plan/mutations";
import { canStandAt, walk } from "@/lib/plan/walk";
import { drawLoop, square } from "./helpers";

const room = drawLoop(square(4));
const withDoor = addOpening(room, room.walls[0]!.id, "door", 2)!.plan;

describe("first-person walking", () => {
  it("can stand in the open but not inside a wall", () => {
    expect(canStandAt(room, { x: 2, y: 2 })).toBe(true);
    expect(canStandAt(room, { x: 2, y: 0.2 })).toBe(false);
  });

  it("can pass through doors but not around their frames", () => {
    expect(canStandAt(withDoor, { x: 2, y: 0 })).toBe(true);
    expect(canStandAt(withDoor, { x: 1.6, y: 0 })).toBe(false);
  });

  it("slides along a wall when walking diagonally into it", () => {
    const next = walk(room, { x: 2, y: 0.5 }, { x: 0.1, y: -0.2 });
    expect(next).toEqual({ x: 2.1, y: 0.5 });
  });

  it("stays put when every direction is blocked", () => {
    const corner = { x: 0.4, y: 0.4 };
    expect(walk(room, corner, { x: -0.3, y: -0.3 })).toEqual(corner);
  });
});
