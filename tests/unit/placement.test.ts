import { describe, expect, it } from "vitest";
import { getCatalogItem } from "@/lib/catalog/catalog";
import { buildCollisionWorld, canPlace } from "@/lib/furniture/collision";
import { facingRotation, findFreeSpot, rotateBy, snapToWall } from "@/lib/furniture/placement";
import { rotateLocal } from "@/lib/plan/geometry";
import { drawLoop, square } from "./helpers";

const room = drawLoop(square(5));
const bookshelf = getCatalogItem("bookshelf")!;
const print = getCatalogItem("framed-print")!;

describe("facing rotation", () => {
  it("turns an item's front towards the given normal", () => {
    for (const normal of [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 }]) {
      const front = rotateLocal({ x: 0, y: 1 }, facingRotation(normal));
      expect(front.x).toBeCloseTo(normal.x);
      expect(front.y).toBeCloseTo(normal.y);
    }
  });

  it("rotates in degree steps and wraps around", () => {
    expect(rotateBy(0, 90)).toBeCloseTo(Math.PI / 2);
    expect(rotateBy(Math.PI * 1.5, 90)).toBeCloseTo(0);
    expect(rotateBy(0, -90)).toBeCloseTo(Math.PI * 1.5);
  });
});

describe("snapping furniture to walls", () => {
  it("pulls a floor item flush against a nearby wall, facing into the room", () => {
    const pose = snapToWall({ x: 2, y: 0.35 }, bookshelf, room)!;
    expect(pose.wallId).toBe(room.walls[0]!.id);
    expect(pose.y).toBeCloseTo(0.075 + bookshelf.dimensions.depth / 2);
    expect(pose.x).toBeCloseTo(2);
    const front = rotateLocal({ x: 0, y: 1 }, pose.rotation);
    expect(front.y).toBeCloseTo(1);
  });

  it("leaves floor items alone in the middle of the room", () => {
    expect(snapToWall({ x: 2.5, y: 2.5 }, bookshelf, room)).toBeNull();
  });

  it("keeps the item within the wall's length, clear of the corner", () => {
    const pose = snapToWall({ x: 4.6, y: 0.3 }, bookshelf, room)!;
    expect(pose.x).toBeCloseTo(5 - 0.075 - bookshelf.dimensions.width / 2);
  });

  it("always mounts wall items on the nearest wall", () => {
    const pose = snapToWall({ x: 4, y: 2.5 }, print, room)!;
    expect(pose.wallId).toBe(room.walls[1]!.id);
    expect(pose.x).toBeCloseTo(5 - 0.075 - print.dimensions.depth / 2);
    const front = rotateLocal({ x: 0, y: 1 }, pose.rotation);
    expect(front.x).toBeCloseTo(-1);
  });

  it("produces poses that don't collide with the wall they snap to", () => {
    const pose = snapToWall({ x: 2, y: 0.3 }, bookshelf, room)!;
    const world = buildCollisionWorld(room, getCatalogItem);
    expect(canPlace({ id: "b", catalogId: bookshelf.id, ...pose }, bookshelf, world)).toBe(true);
  });
});

describe("finding a free spot", () => {
  it("returns the start pose when it is free", () => {
    const world = buildCollisionWorld(room, getCatalogItem);
    expect(findFreeSpot({ x: 2.5, y: 2.5, rotation: 0 }, bookshelf, world)).toEqual({ x: 2.5, y: 2.5, rotation: 0 });
  });

  it("moves the item to the nearest free position", () => {
    const occupied = {
      ...room,
      items: [{ id: "t", catalogId: "dining-table", x: 2.5, y: 2.5, rotation: 0 }],
    };
    const world = buildCollisionWorld(occupied, getCatalogItem);
    const chair = getCatalogItem("dining-chair")!;
    const spot = findFreeSpot({ x: 2.5, y: 2.5, rotation: 0 }, chair, world)!;
    expect(canPlace({ id: "c", catalogId: chair.id, ...spot }, chair, world)).toBe(true);
    expect(Math.hypot(spot.x - 2.5, spot.y - 2.5)).toBeLessThan(1.2);
  });

  it("gives up when nothing fits within the search radius", () => {
    const tiny = drawLoop(square(0.5));
    const world = buildCollisionWorld(tiny, getCatalogItem);
    expect(findFreeSpot({ x: 0.25, y: 0.25, rotation: 0 }, bookshelf, world, { maxRadius: 0.3 })).toBeNull();
  });
});
