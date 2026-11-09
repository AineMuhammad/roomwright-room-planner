import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { SharedViewer } from "@/components/editor/shared-viewer";
import { getSharedDesign } from "@/db/designs";

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{16,64}$/);

async function load(token: string) {
  return tokenSchema.safeParse(token).success ? getSharedDesign(token) : null;
}

export async function generateMetadata({ params }: PageProps<"/share/[token]">): Promise<Metadata> {
  const design = await load((await params).token);
  // Shared links are unlisted, so keep them out of search engines.
  return { title: design?.name ?? "Shared design", robots: { index: false, follow: false } };
}

export default async function SharedDesignPage({ params }: PageProps<"/share/[token]">) {
  const design = await load((await params).token);
  if (!design) notFound();
  return <SharedViewer name={design.name} unit={design.unit} plan={design.plan} />;
}
