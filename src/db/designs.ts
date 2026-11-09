import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { LengthUnit, Plan } from "@/lib/plan/types";
import { getDb } from "./client";
import { designs } from "./schema";

/** Data access for designs. Every query that changes data is scoped to the owner. */

export async function listDesigns(ownerId: string) {
  return getDb().select().from(designs).where(eq(designs.ownerId, ownerId)).orderBy(desc(designs.updatedAt));
}

export async function getOwnedDesign(id: string, ownerId: string) {
  const [design] = await getDb()
    .select()
    .from(designs)
    .where(and(eq(designs.id, id), eq(designs.ownerId, ownerId)))
    .limit(1);
  return design ?? null;
}

export async function getSharedDesign(token: string) {
  const [design] = await getDb().select().from(designs).where(eq(designs.shareToken, token)).limit(1);
  return design ?? null;
}

export async function createDesign(ownerId: string, name: string, plan: Plan, unit: LengthUnit = "metric") {
  const [design] = await getDb().insert(designs).values({ ownerId, name, plan, unit }).returning();
  return design!;
}

export async function updateDesign(
  id: string,
  ownerId: string,
  patch: { name?: string; plan?: Plan; unit?: LengthUnit },
) {
  const [design] = await getDb()
    .update(designs)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(designs.id, id), eq(designs.ownerId, ownerId)))
    .returning({ id: designs.id, updatedAt: designs.updatedAt });
  return design ?? null;
}

export async function deleteDesign(id: string, ownerId: string) {
  const deleted = await getDb()
    .delete(designs)
    .where(and(eq(designs.id, id), eq(designs.ownerId, ownerId)))
    .returning({ id: designs.id });
  return deleted.length > 0;
}

export async function duplicateDesign(id: string, ownerId: string) {
  const source = await getOwnedDesign(id, ownerId);
  if (!source) return null;
  return createDesign(ownerId, `${source.name} (copy)`.slice(0, 80), source.plan, source.unit);
}

export function generateShareToken() {
  return randomBytes(18).toString("base64url");
}

/** Turns the public link on (keeping an existing token) or off. Returns the token, or null when off. */
export async function setSharing(id: string, ownerId: string, enabled: boolean) {
  const design = await getOwnedDesign(id, ownerId);
  if (!design) return undefined;
  const shareToken = enabled ? (design.shareToken ?? generateShareToken()) : null;
  await getDb()
    .update(designs)
    .set({ shareToken })
    .where(and(eq(designs.id, id), eq(designs.ownerId, ownerId)));
  return shareToken;
}
