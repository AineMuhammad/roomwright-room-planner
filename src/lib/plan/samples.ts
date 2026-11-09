import { catalog, getCatalogItem } from "../catalog/catalog";
import { buildCollisionWorld, canPlace } from "../furniture/collision";
import { findFreeSpot, snapToWall } from "../furniture/placement";
import { createId } from "../ids";
import { emptyPlan } from "./defaults";
import { addOpening, addWall, type PointTarget } from "./mutations";
import { snapDrawPoint } from "./snapping";
import type { OpeningKind, Plan, Vec2 } from "./types";

/**
 * Builds plans through the same operations the editor uses, so templates and
 * seed data always satisfy the editor's invariants (snapping, collisions).
 */
class PlanBuilder {
  plan: Plan = emptyPlan();

  constructor(materials?: Pick<Plan, "floorMaterial" | "wallMaterial">) {
    if (materials) this.plan = { ...this.plan, ...materials };
  }

  walls(...points: Vec2[]) {
    for (let i = 0; i < points.length - 1; i++) {
      const result = addWall(this.plan, this.target(points[i]!), this.target(points[i + 1]!));
      if (result) this.plan = result.plan;
    }
    return this;
  }

  /** Adds an opening on the wall passing through `at`. */
  opening(kind: OpeningKind, at: Vec2) {
    const hit = snapDrawPoint(at, this.plan, { grid: 0, angleStep: 0, radius: 0.01 });
    const wall = hit.kind === "wall" ? this.plan.walls.find((w) => w.id === hit.wallId) : undefined;
    if (!wall) return this;
    const start = this.plan.vertices.find((v) => v.id === wall.a)!;
    const result = addOpening(this.plan, wall.id, kind, Math.hypot(at.x - start.x, at.y - start.y));
    if (result) this.plan = result.plan;
    return this;
  }

  /** Places an item, snapping to walls when asked and nudging it to a free spot if it overlaps. */
  item(catalogId: string, at: Vec2, rotationDeg = 0, againstWall = false) {
    const entry = getCatalogItem(catalogId);
    if (!entry) throw new Error(`Unknown catalog item ${catalogId}`);
    const snapped = againstWall || entry.placement === "wall" ? snapToWall(at, entry, this.plan) : null;
    const pose = snapped ?? { ...at, rotation: (rotationDeg * Math.PI) / 180 };
    const world = buildCollisionWorld(this.plan, getCatalogItem);
    const free = canPlace({ id: "new", catalogId, ...pose }, entry, world) ? pose : findFreeSpot(pose, entry, world);
    if (free) {
      this.plan = {
        ...this.plan,
        items: [...this.plan.items, { id: createId(), catalogId, x: free.x, y: free.y, rotation: free.rotation }],
      };
    }
    return this;
  }

  private target(point: Vec2): PointTarget {
    const hit = snapDrawPoint(point, this.plan, { grid: 0, angleStep: 0, radius: 0.01 });
    if (hit.kind === "vertex") return { point: hit.point, vertexId: hit.vertexId };
    if (hit.kind === "wall") return { point: hit.point, wallId: hit.wallId };
    return { point };
  }
}

/** A one-bedroom apartment: living/dining room, bedroom and bathroom. */
export function sampleApartment(): Plan {
  return new PlanBuilder({ floorMaterial: "oak", wallMaterial: "white" })
    .walls({ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 7 }, { x: 0, y: 7 }, { x: 0, y: 0 })
    .walls({ x: 5, y: 0 }, { x: 5, y: 7 })
    .walls({ x: 5, y: 4 }, { x: 9, y: 4 })
    .opening("door", { x: 4.2, y: 7 })
    .opening("door", { x: 5, y: 0.9 })
    .opening("door", { x: 5, y: 5.5 })
    .opening("window", { x: 1.6, y: 0 })
    .opening("window", { x: 0, y: 1.2 })
    .opening("window", { x: 9, y: 2 })
    .opening("window", { x: 7.5, y: 7 })
    .item("area-rug", { x: 1.9, y: 3 }, 90)
    .item("sofa-3-seat", { x: 0.6, y: 3 }, 0, true)
    .item("coffee-table", { x: 1.9, y: 3 }, 90)
    .item("media-console", { x: 4.7, y: 3 }, 0, true)
    .item("wall-tv", { x: 4.9, y: 3 })
    .item("armchair", { x: 3.4, y: 1.3 }, 225)
    .item("floor-lamp", { x: 0.4, y: 4.6 })
    .item("bookshelf", { x: 3.8, y: 0.3 }, 0, true)
    .item("dining-table", { x: 2.8, y: 5.6 })
    .item("dining-chair", { x: 2.3, y: 4.88 })
    .item("dining-chair", { x: 3.3, y: 4.88 })
    .item("dining-chair", { x: 2.3, y: 6.32 }, 180)
    .item("dining-chair", { x: 3.3, y: 6.32 }, 180)
    .item("potted-plant", { x: 0.45, y: 6.5 })
    .item("framed-print", { x: 0.1, y: 5.6 })
    .item("bed-queen", { x: 7, y: 1.2 }, 0, true)
    .item("nightstand", { x: 5.9, y: 0.3 }, 0, true)
    .item("nightstand", { x: 8.1, y: 0.3 }, 0, true)
    .item("framed-print", { x: 7, y: 0.1 })
    .item("wardrobe", { x: 7.8, y: 3.6 }, 0, true)
    .item("bathtub", { x: 7.9, y: 6.6 }, 0, true)
    .item("toilet", { x: 8.6, y: 4.9 }, 0, true)
    .item("sink-vanity", { x: 6.2, y: 4.4 }, 0, true)
    .item("round-mirror", { x: 6.2, y: 4.1 }).plan;
}

/**
 * A large showroom with 200+ pieces, used to demonstrate instanced rendering
 * and to profile the editor on low-end devices.
 */
export function sampleShowroom(): Plan {
  const width = 30;
  const depth = 26.5;
  const builder = new PlanBuilder({ floorMaterial: "concrete", wallMaterial: "greige" }).walls(
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: depth },
    { x: 0, y: depth },
    { x: 0, y: 0 },
  );
  for (const x of [5, 15, 25]) builder.opening("window", { x, y: 0 });
  builder.opening("door", { x: 15, y: depth });

  const compact = catalog.items.filter(
    (i) => i.placement === "floor" && i.collides && i.dimensions.width <= 1.4 && i.dimensions.depth <= 1.4,
  );
  let n = 0;
  for (let y = 1.5; y < depth - 1; y += 1.8) {
    for (let x = 1.5; x < width - 1; x += 1.8) {
      builder.item(compact[n % compact.length]!.id, { x, y }, (n * 45) % 360);
      n++;
    }
  }
  return builder.plan;
}

export const TEMPLATES = {
  blank: { label: "Blank canvas", build: emptyPlan },
  apartment: { label: "One-bedroom apartment", build: sampleApartment },
  showroom: { label: "Showroom (200+ items)", build: sampleShowroom },
} as const;

export type TemplateId = keyof typeof TEMPLATES;
