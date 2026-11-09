import { describe, expect, it } from "vitest";
import { getCatalogItem } from "@/lib/catalog/catalog";
import { addOpening } from "@/lib/plan/mutations";
import { planSchema } from "@/lib/plan/schema";
import { drawLoop, square } from "./helpers";

const schema = planSchema((id) => Boolean(getCatalogItem(id)));

function validPlan() {
  const room = drawLoop(square(4));
  const withDoor = addOpening(room, room.walls[0]!.id, "door", 2)!.plan;
  return { ...withDoor, items: [{ id: "i1", catalogId: "armchair", x: 2, y: 2, rotation: 0 }] };
}

describe("plan schema", () => {
  it("accepts a valid plan", () => {
    expect(schema.safeParse(validPlan()).success).toBe(true);
  });

  it("rejects walls that reference missing vertices", () => {
    const plan = validPlan();
    plan.walls[0] = { ...plan.walls[0]!, a: "nope" };
    expect(schema.safeParse(plan).success).toBe(false);
  });

  it("rejects openings on missing walls and unknown catalog items", () => {
    const plan = validPlan();
    expect(schema.safeParse({ ...plan, openings: [{ ...plan.openings[0]!, wallId: "nope" }] }).success).toBe(false);
    expect(schema.safeParse({ ...plan, items: [{ ...plan.items[0]!, catalogId: "spaceship" }] }).success).toBe(false);
  });

  it("rejects unknown materials and non-finite numbers", () => {
    expect(schema.safeParse({ ...validPlan(), floorMaterial: "lava" }).success).toBe(false);
    const plan = validPlan();
    expect(schema.safeParse({ ...plan, items: [{ ...plan.items[0]!, x: Number.NaN }] }).success).toBe(false);
  });

  it("strips unknown keys", () => {
    const parsed = schema.parse({ ...validPlan(), evil: true });
    expect("evil" in parsed).toBe(false);
  });
});
