import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { listDesigns } from "@/db/designs";
import { requireUserId } from "@/lib/session";
import { DesignCard } from "./design-card";
import { NewDesignButton, NewDesignTile } from "./new-design-dialog";

export const metadata: Metadata = { title: "My designs" };

export default async function DesignsPage() {
  const ownerId = await requireUserId("/designs");
  const designs = await listDesigns(ownerId);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">My designs</h1>
            <p className="mt-1 text-sm text-text-muted">
              {designs.length === 0
                ? "Plans you create are saved here automatically."
                : `${designs.length} ${designs.length === 1 ? "design" : "designs"}, most recently edited first.`}
            </p>
          </div>
          <NewDesignButton />
        </div>
        {designs.length === 0 ? (
          <section className="dot-grid flex flex-col items-center gap-4 rounded-ui-xl border border-dashed border-border-strong px-6 py-20 text-center">
            <span className="flex size-12 items-center justify-center rounded-ui-lg border border-border bg-surface shadow-ui-sm">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="text-primary">
                <rect x="3" y="3" width="18" height="18" rx="1" />
                <path d="M3 12h7v9M14 3v6h7" />
              </svg>
            </span>
            <div>
              <h2 className="text-lg font-semibold">No designs yet</h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-text-muted">
                Start from a blank canvas or a furnished apartment, then draw walls and drag furniture in.
              </p>
            </div>
            <NewDesignButton />
          </section>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <NewDesignTile />
            {designs.map((design) => (
              <DesignCard
                key={design.id}
                id={design.id}
                name={design.name}
                plan={design.plan}
                updatedAt={design.updatedAt.toISOString()}
                shared={Boolean(design.shareToken)}
              />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
