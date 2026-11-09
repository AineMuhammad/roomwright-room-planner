import { describe, expect, it } from "vitest";
import { getCatalogItem } from "@/lib/catalog/catalog";
import { buildCollisionWorld, canPlace } from "@/lib/furniture/collision";
import { detectRooms } from "@/lib/plan/rooms";
import { sampleApartment, sampleShowroom } from "@/lib/plan/samples";
import { planSchema } from "@/lib/plan/schema";
import type { Plan } from "@/lib/plan/types";

const schema = planSchema((id) => Boolean(getCatalogItem(id)));

function expectNoCollisions(plan: Plan) {
  for (const item of plan.items) {
    const world = buildCollisionWorld(plan, getCatalogItem, item.id);
    expect(canPlace(item, getCatalogItem(item.catalogId)!, world), item.catalogId).toBe(true);
  }
}

describe("sample plans", () => {
  it("builds a valid apartment with three rooms, openings and furniture", () => {
    const plan = sampleApartment();
    expect(schema.safeParse(plan).success).toBe(true);
    expect(detectRooms(plan)).toHaveLength(3);
    expect(plan.openings).toHaveLength(7);
    expect(plan.items.length).toBeGreaterThanOrEqual(20);
    expectNoCollisions(plan);
  });

  it("builds a showroom with more than 200 non-overlapping items", () => {
    const plan = sampleShowroom();
    expect(schema.safeParse(plan).success).toBe(true);
    expect(plan.items.length).toBeGreaterThan(200);
    expectNoCollisions(plan);
  });
});
