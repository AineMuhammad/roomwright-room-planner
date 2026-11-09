/**
 * Seeds demo data: one demo account with three designs (a furnished apartment
 * with sharing on, a 200+ item showroom, and a single bedroom). Safe to re-run:
 * the demo account is deleted and recreated each time.
 * Usage: pnpm db:seed
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { designs, users } from "../src/db/schema";
import { getCatalogItem } from "../src/lib/catalog/catalog";
import { findFreeSpot, snapToWall } from "../src/lib/furniture/placement";
import { buildCollisionWorld } from "../src/lib/furniture/collision";
import { hashPassword } from "../src/lib/password";
import { emptyPlan } from "../src/lib/plan/defaults";
import { addOpening, addRectangularRoom } from "../src/lib/plan/mutations";
import { sampleApartment, sampleShowroom } from "../src/lib/plan/samples";
import type { Plan } from "../src/lib/plan/types";
import { loadEnv } from "./env";

const DEMO_EMAIL = "demo@roomwright.dev";
const DEMO_PASSWORD = "demo-password";

function bedroom(): Plan {
  let plan = addRectangularRoom({ ...emptyPlan(), floorMaterial: "carpet", wallMaterial: "sage" }, 4, 3.6)!;
  const [top, right, bottom] = plan.walls;
  plan = addOpening(plan, top!.id, "window", 2)!.plan;
  plan = addOpening(plan, bottom!.id, "door", 3.2)!.plan;
  plan = addOpening(plan, right!.id, "window", 1.8)!.plan;
  const place = (catalogId: string, at: { x: number; y: number }) => {
    const entry = getCatalogItem(catalogId)!;
    const start = snapToWall(at, entry, plan) ?? { ...at, rotation: 0 };
    const pose = findFreeSpot(start, entry, buildCollisionWorld(plan, getCatalogItem));
    if (pose) plan = { ...plan, items: [...plan.items, { id: crypto.randomUUID(), catalogId, ...pose }] };
  };
  place("bed-single", { x: 1.2, y: 1.2 });
  place("nightstand", { x: 2.1, y: 0.3 });
  place("desk", { x: 0.45, y: 2.9 });
  place("task-chair", { x: 1.1, y: 2.9 });
  place("dresser", { x: 3.6, y: 1.8 });
  place("potted-plant", { x: 3.6, y: 3.2 });
  place("framed-print", { x: 3.9, y: 1.8 });
  return plan;
}

loadEnv();
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
const client = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(client);

await db.delete(users).where(eq(users.email, DEMO_EMAIL));
const [user] = await db
  .insert(users)
  .values({ name: "Demo Designer", email: DEMO_EMAIL, passwordHash: await hashPassword(DEMO_PASSWORD) })
  .returning();

await db.insert(designs).values([
  { ownerId: user!.id, name: "Riverside apartment", plan: sampleApartment(), shareToken: "demo-riverside-apartment" },
  { ownerId: user!.id, name: "Furniture showroom", plan: sampleShowroom(), unit: "metric" },
  { ownerId: user!.id, name: "Kids' bedroom", plan: bedroom(), unit: "imperial" },
]);

await client.end();
console.log(`Seeded demo account ${DEMO_EMAIL} / ${DEMO_PASSWORD} with 3 designs.`);
console.log("Shared demo link: /share/demo-riverside-apartment");
