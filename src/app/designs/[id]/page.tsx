import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/components/editor/editor";
import { getOwnedDesign } from "@/db/designs";
import { requireUserId } from "@/lib/session";
import { designIdSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Editor" };

export default async function DesignPage({ params }: PageProps<"/designs/[id]">) {
  const { id } = await params;
  const ownerId = await requireUserId(`/designs/${id}`);
  if (!designIdSchema.safeParse(id).success) notFound();
  const design = await getOwnedDesign(id, ownerId);
  if (!design) notFound();
  return (
    <Editor
      design={{ id: design.id, name: design.name, unit: design.unit, plan: design.plan, shareToken: design.shareToken }}
    />
  );
}
