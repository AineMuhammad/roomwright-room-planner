import { z } from "zod";
import { FLOOR_MATERIALS, WALL_MATERIALS } from "../materials";
import type { Plan } from "./types";

export const PLAN_LIMITS = { vertices: 2000, walls: 2000, openings: 1000, items: 1500 } as const;

const id = z.string().min(1).max(64);
const coordinate = z.number().finite().min(-500).max(500);
const size = (max: number) => z.number().finite().positive().max(max);

const vertexSchema = z.object({ id, x: coordinate, y: coordinate });
const wallSchema = z.object({ id, a: id, b: id, thickness: size(1), height: size(10) });
const openingSchema = z.object({
  id,
  wallId: id,
  kind: z.enum(["door", "window"]),
  offset: z.number().finite().min(0).max(1000),
  width: size(10),
  height: size(10),
  sill: z.number().finite().min(0).max(10),
});
const itemSchema = z.object({
  id,
  catalogId: id,
  x: coordinate,
  y: coordinate,
  rotation: z.number().finite().min(-100).max(100),
});

/**
 * Validates a plan received from the client: shape, size limits and that every
 * reference (wall → vertex, opening → wall, item → catalog) resolves.
 */
export function planSchema(knownCatalogId: (id: string) => boolean) {
  return z
    .object({
      version: z.literal(1),
      vertices: z.array(vertexSchema).max(PLAN_LIMITS.vertices),
      walls: z.array(wallSchema).max(PLAN_LIMITS.walls),
      openings: z.array(openingSchema).max(PLAN_LIMITS.openings),
      items: z.array(itemSchema).max(PLAN_LIMITS.items),
      floorMaterial: z.enum(FLOOR_MATERIALS.map((m) => m.id) as [string, ...string[]]),
      wallMaterial: z.enum(WALL_MATERIALS.map((m) => m.id) as [string, ...string[]]),
    })
    .superRefine((plan, ctx) => {
      const vertexIds = new Set(plan.vertices.map((v) => v.id));
      const wallIds = new Set(plan.walls.map((w) => w.id));
      if (vertexIds.size !== plan.vertices.length) ctx.addIssue({ code: "custom", message: "Duplicate vertex id" });
      if (wallIds.size !== plan.walls.length) ctx.addIssue({ code: "custom", message: "Duplicate wall id" });
      for (const wall of plan.walls) {
        if (!vertexIds.has(wall.a) || !vertexIds.has(wall.b) || wall.a === wall.b) {
          ctx.addIssue({ code: "custom", message: `Wall ${wall.id} has invalid vertices` });
        }
      }
      for (const opening of plan.openings) {
        if (!wallIds.has(opening.wallId)) {
          ctx.addIssue({ code: "custom", message: `Opening ${opening.id} references a missing wall` });
        }
      }
      for (const item of plan.items) {
        if (!knownCatalogId(item.catalogId)) {
          ctx.addIssue({ code: "custom", message: `Unknown catalog item ${item.catalogId}` });
        }
      }
    }) satisfies z.ZodType<Plan>;
}
