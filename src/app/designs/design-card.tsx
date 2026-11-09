"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { PlanPreview } from "@/components/plan/plan-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Field, FormError } from "@/components/ui/field";
import { CopyIcon, PencilIcon, ShareIcon, TrashIcon } from "@/components/ui/icons";
import { catalog, getCatalogItem } from "@/lib/catalog/catalog";
import { buildShoppingList, formatMoney } from "@/lib/export/shopping-list";
import { detectRooms } from "@/lib/plan/rooms";
import type { Plan } from "@/lib/plan/types";
import { deleteDesignAction, duplicateDesignAction, renameDesignAction } from "./actions";

type DesignCardProps = { id: string; name: string; plan: Plan; updatedAt: string; shared: boolean };

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export function DesignCard({ id, name, plan, updatedAt, shared }: DesignCardProps) {
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const stats = useMemo(() => {
    const list = buildShoppingList(plan.items, getCatalogItem);
    return { rooms: detectRooms(plan).length, items: list.itemCount, total: formatMoney(list.totalCents, catalog.currency) };
  }, [plan]);

  const run = (action: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setDialog(null);
        setError(null);
      } else setError(result.error ?? "Something went wrong");
    });

  const iconButton =
    "flex size-8 items-center justify-center rounded-ui text-text-subtle transition-colors hover:bg-surface-muted hover:text-text disabled:opacity-40";

  return (
    <li className="group flex flex-col overflow-hidden rounded-ui-xl border border-border bg-surface shadow-ui-xs transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-ui-md">
      <Link href={`/designs/${id}`} className="dot-grid relative block" aria-label={`Open ${name}`}>
        <PlanPreview plan={plan} className="aspect-[16/10] w-full p-5" />
        {shared ? (
          <Badge tone="success" className="absolute top-3 left-3 shadow-ui-xs">
            <ShareIcon size={11} /> Shared
          </Badge>
        ) : null}
      </Link>
      <div className="flex items-start justify-between gap-2 border-t border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-[15px] font-semibold">
            <Link href={`/designs/${id}`} className="hover:underline" tabIndex={-1}>
              {name}
            </Link>
          </h2>
          <p className="mt-0.5 truncate text-xs text-text-subtle">Edited {dateFormat.format(new Date(updatedAt))}</p>
        </div>
        <div className="-mr-1.5 flex shrink-0">
          <button type="button" className={iconButton} aria-label={`Rename ${name}`} title="Rename" onClick={() => setDialog("rename")}>
            <PencilIcon size={15} />
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label={`Duplicate ${name}`}
            title="Duplicate"
            disabled={pending}
            onClick={() => run(() => duplicateDesignAction(id))}
          >
            <CopyIcon size={15} />
          </button>
          <button type="button" className={`${iconButton} hover:text-danger`} aria-label={`Delete ${name}`} title="Delete" onClick={() => setDialog("delete")}>
            <TrashIcon size={15} />
          </button>
        </div>
      </div>
      <dl className="grid grid-cols-3 border-t border-border text-center text-xs">
        {[
          ["Rooms", stats.rooms],
          ["Pieces", stats.items],
          ["Total", stats.total],
        ].map(([label, value]) => (
          <div key={label} className="border-r border-border px-2 py-2 last:border-r-0">
            <dt className="text-text-subtle">{label}</dt>
            <dd className="mt-0.5 truncate font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {error && !dialog ? (
        <p role="alert" className="border-t border-border px-4 py-2 text-[13px] text-danger">
          {error}
        </p>
      ) : null}

      <Dialog open={dialog === "rename"} onClose={() => setDialog(null)} title="Rename design" size="sm">
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            const value = new FormData(event.currentTarget).get("name");
            run(() => renameDesignAction(id, value));
          }}
        >
          <Field label="Name" name="name" defaultValue={name} required maxLength={80} autoFocus error={error ?? undefined} />
          <DialogFooter>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={pending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      <Dialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title={`Delete “${name}”?`}
        description="This permanently deletes the design and turns off its share link. This can't be undone."
        size="sm"
      >
        <FormError message={error} />
        <DialogFooter>
          <Button onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant="danger" disabled={pending} onClick={() => run(() => deleteDesignAction(id))}>
            Delete design
          </Button>
        </DialogFooter>
      </Dialog>
    </li>
  );
}
