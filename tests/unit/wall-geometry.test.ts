import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { buildFloorGeometry, buildOpeningGeometry, buildWallGeometry } from "@/components/viewer/geometry";
import { addOpening } from "@/lib/plan/mutations";
import { detectRooms } from "@/lib/plan/rooms";
import { emptyPlan } from "@/lib/plan/defaults";
import { drawLoop, square } from "./helpers";

const room = drawLoop(square(4));

function bounds(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox();
  return geometry.boundingBox!;
}

describe("3D wall geometry", () => {
  it("returns nothing for an empty plan", () => {
    expect(buildWallGeometry(emptyPlan())).toBeNull();
  });

  it("builds closed corners that cover the outer wall faces", () => {
    const box = bounds(buildWallGeometry(room)!);
    expect(box.min.x).toBeCloseTo(-0.075);
    expect(box.max.x).toBeCloseTo(4.075);
    expect(box.min.z).toBeCloseTo(-0.075);
    expect(box.max.z).toBeCloseTo(4.075);
    expect(box.max.y).toBeCloseTo(2.7);
  });

  it("adds pieces around openings and world-space UVs", () => {
    const plain = buildWallGeometry(room)!;
    const withWindow = addOpening(room, room.walls[0]!.id, "window", 2)!.plan;
    const geometry = buildWallGeometry(withWindow)!;
    // The window wall becomes four boxes (left, right, below and above the window) instead of one.
    expect(geometry.getAttribute("position").count).toBe(plain.getAttribute("position").count + 3 * 36);
    expect(geometry.getAttribute("uv")).toBeDefined();
  });

  it("builds frames, panes and door leaves", () => {
    let plan = addOpening(room, room.walls[0]!.id, "window", 2)!.plan;
    plan = addOpening(plan, room.walls[1]!.id, "door", 2)!.plan;
    const parts = buildOpeningGeometry(plan);
    expect(parts.frames).not.toBeNull();
    expect(parts.glass).not.toBeNull();
    expect(parts.doors).not.toBeNull();
    expect(bounds(parts.doors!).max.y).toBeCloseTo(2.05);
  });
});

describe("3D floor geometry", () => {
  it("lays the room polygon flat on the ground in plan orientation", () => {
    const box = bounds(buildFloorGeometry(detectRooms(room)[0]!));
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeCloseTo(0);
    expect(box.min.z).toBeCloseTo(0);
    expect(box.max.z).toBeCloseTo(4);
  });

  it("faces upwards", () => {
    const geometry = buildFloorGeometry(detectRooms(room)[0]!);
    expect(geometry.getAttribute("normal").getY(0)).toBeCloseTo(1);
  });
});
