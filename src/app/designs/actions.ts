"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import * as repo from "@/db/designs";
import { getCatalogItem } from "@/lib/catalog/catalog";
import { TEMPLATES } from "@/lib/plan/samples";
import { planSchema } from "@/lib/plan/schema";
import { requireUserId } from "@/lib/session";
import { designIdSchema, designNameSchema, unitSchema } from "@/lib/validation";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

const savedPlanSchema = planSchema((id) => Boolean(getCatalogItem(id)));

const createSchema = z.object({
  name: designNameSchema,
  template: z.enum(Object.keys(TEMPLATES) as [keyof typeof TEMPLATES, ...(keyof typeof TEMPLATES)[]]),
  unit: unitSchema,
});

export async function createDesignAction(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ownerId = await requireUserId("/designs");
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    template: formData.get("template"),
    unit: formData.get("unit") ?? "metric",
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const design = await repo.createDesign(
    ownerId,
    parsed.data.name,
    TEMPLATES[parsed.data.template].build(),
    parsed.data.unit,
  );
  redirect(`/designs/${design.id}`);
}

const saveSchema = z.object({
  id: designIdSchema,
  name: designNameSchema,
  unit: unitSchema,
  plan: savedPlanSchema,
});

export async function saveDesignAction(input: unknown): Promise<ActionResult<{ savedAt: string }>> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "The design could not be saved because it contains invalid data." };
  const ownerId = await requireUserId(`/designs/${parsed.data.id}`);
  const updated = await repo.updateDesign(parsed.data.id, ownerId, {
    name: parsed.data.name,
    unit: parsed.data.unit,
    plan: parsed.data.plan,
  });
  if (!updated) return { ok: false, error: "This design no longer exists." };
  revalidatePath("/designs");
  return { ok: true, data: { savedAt: updated.updatedAt.toISOString() } };
}

export async function renameDesignAction(id: unknown, name: unknown): Promise<ActionResult> {
  const parsed = z.object({ id: designIdSchema, name: designNameSchema }).safeParse({ id, name });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid name" };
  const ownerId = await requireUserId("/designs");
  const updated = await repo.updateDesign(parsed.data.id, ownerId, { name: parsed.data.name });
  if (!updated) return { ok: false, error: "This design no longer exists." };
  revalidatePath("/designs");
  return { ok: true, data: undefined };
}

export async function deleteDesignAction(id: unknown): Promise<ActionResult> {
  const parsed = designIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid design" };
  const ownerId = await requireUserId("/designs");
  if (!(await repo.deleteDesign(parsed.data, ownerId))) return { ok: false, error: "This design no longer exists." };
  revalidatePath("/designs");
  return { ok: true, data: undefined };
}

export async function duplicateDesignAction(id: unknown): Promise<ActionResult> {
  const parsed = designIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, error: "Invalid design" };
  const ownerId = await requireUserId("/designs");
  if (!(await repo.duplicateDesign(parsed.data, ownerId))) return { ok: false, error: "This design no longer exists." };
  revalidatePath("/designs");
  return { ok: true, data: undefined };
}

export async function setSharingAction(
  id: unknown,
  enabled: unknown,
): Promise<ActionResult<{ shareToken: string | null }>> {
  const parsed = z.object({ id: designIdSchema, enabled: z.boolean() }).safeParse({ id, enabled });
  if (!parsed.success) return { ok: false, error: "Invalid request" };
  const ownerId = await requireUserId("/designs");
  const shareToken = await repo.setSharing(parsed.data.id, ownerId, parsed.data.enabled);
  if (shareToken === undefined) return { ok: false, error: "This design no longer exists." };
  revalidatePath("/designs");
  return { ok: true, data: { shareToken } };
}
