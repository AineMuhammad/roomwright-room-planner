import { describe, expect, it } from "vitest";
import { getCatalogItem } from "@/lib/catalog/catalog";
import type { CatalogItem } from "@/lib/catalog/schema";
import {
  bodiesCollide,
  buildCollisionWorld,
  canPlace,
  findCollisions,
  footprintsOverlap,
  itemBody,
  type Body,
} from "@/lib/furniture/collision";
import { emptyPlan } from "@/lib/plan/defaults";
import type { FurnitureItem, Plan } from "@/lib/plan/types";
import { drawLoop, square } from "./helpers";

const body = (patch: Partial<Body>): Body => ({
  id: "b",
  center: { x: 0, y: 0 },
  halfWidth: 0.5,
  halfDepth: 0.5,
  rotation: 0,
  bottom: 0,
  top: 1,
  ...patch,
});

const entry = (id: string): CatalogItem => getCatalogItem(id)!;
const item = (patch: Partial<FurnitureItem> & { catalogId: string }): FurnitureItem => ({
  id: crypto.randomUUID(),
  x: 0,
  y: 0,
  rotation: 0,
  ...patch,
});

describe("oriented footprint overlap", () => {
  it("detects overlapping and separated boxes", () => {
    expect(footprintsOverlap(body({}), body({ center: { x: 0.9, y: 0 } }))).toBe(true);
    expect(footprintsOverlap(body({}), body({ center: { x: 1.1, y: 0 } }))).toBe(false);
  });

  it("allows boxes that only touch", () => {
    expect(footprintsOverlap(body({}), body({ center: { x: 1, y: 0 } }))).toBe(false);
  });

  it("accounts for rotation", () => {
    // A unit square rotated 45° reaches ~0.707 from its centre along the x axis.
    const diamond = body({ center: { x: 1.15, y: 0 }, rotation: Math.PI / 4 });
    expect(footprintsOverlap(body({}), diamond)).toBe(true);
    expect(footprintsOverlap(body({}), { ...diamond, center: { x: 1.25, y: 0 } })).toBe(false);
  });

  it("separates long thin boxes that only overlap in their bounding boxes", () => {
    const a = body({ halfWidth: 2, halfDepth: 0.05, rotation: Math.PI / 4 });
    const b = body({ center: { x: 1, y: -1 }, halfWidth: 0.2, halfDepth: 0.2 });
    expect(footprintsOverlap(a, b)).toBe(false);
  });
});

describe("vertical ranges", () => {
  it("lets a wall shelf hang above a sideboard", () => {
    expect(bodiesCollide(body({ top: 0.8 }), body({ bottom: 1.4, top: 1.44 }))).toBe(false);
    expect(bodiesCollide(body({ top: 1.9 }), body({ bottom: 1.4, top: 1.44 }))).toBe(true);
  });
});

describe("placement against a plan", () => {
  const room: Plan = drawLoop(square(5));

  it("blocks furniture overlapping existing furniture", () => {
    const sofa = item({ catalogId: "sofa-3-seat", x: 2.5, y: 2.5 });
    const plan = { ...room, items: [sofa] };
    const world = buildCollisionWorld(plan, getCatalogItem);
    expect(canPlace(item({ catalogId: "armchair", x: 3, y: 2.6 }), entry("armchair"), world)).toBe(false);
    expect(canPlace(item({ catalogId: "armchair", x: 2.5, y: 3.6 }), entry("armchair"), world)).toBe(true);
  });

  it("blocks furniture that intersects walls", () => {
    const world = buildCollisionWorld(room, getCatalogItem);
    const hits = findCollisions(itemBody(item({ catalogId: "bookshelf", x: 0.1, y: 2 }), entry("bookshelf")), world);
    expect(hits).toEqual([room.walls[3]!.id]);
  });

  it("lets non-colliding items such as rugs sit under furniture", () => {
    const plan = { ...room, items: [item({ catalogId: "area-rug", x: 2.5, y: 2.5 })] };
    const world = buildCollisionWorld(plan, getCatalogItem);
    expect(world.items).toHaveLength(0);
    expect(canPlace(item({ catalogId: "coffee-table", x: 2.5, y: 2.5 }), entry("coffee-table"), world)).toBe(true);
  });

  it("ignores the item being moved", () => {
    const table = item({ catalogId: "dining-table", x: 2.5, y: 2.5 });
    const plan = { ...emptyPlan(), items: [table] };
    const world = buildCollisionWorld(plan, getCatalogItem, table.id);
    expect(canPlace({ ...table, x: 2.6 }, entry("dining-table"), world)).toBe(true);
  });
});
