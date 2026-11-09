"use client";

import { useActionState, useMemo, useState } from "react";
import { PlanPreview } from "@/components/plan/plan-preview";
import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter } from "@/components/ui/dialog";
import { Field, FormError } from "@/components/ui/field";
import { PlusIcon } from "@/components/ui/icons";
import { TEMPLATES, type TemplateId } from "@/lib/plan/samples";
import { createDesignAction, type ActionResult } from "./actions";

const TEMPLATE_OPTIONS: { id: TemplateId; label: string; hint: string }[] = [
  { id: "blank", label: "Blank canvas", hint: "Draw your own walls" },
  { id: "apartment", label: "One-bedroom apartment", hint: "Furnished, three rooms" },
  { id: "showroom", label: "Showroom", hint: "200+ items, performance demo" },
];

function NewDesignDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(createDesignAction, null);
  // Build preview plans only once the dialog is opened.
  const previews = useMemo(
    () => (open ? Object.fromEntries(TEMPLATE_OPTIONS.map((o) => [o.id, TEMPLATES[o.id].build()])) : null),
    [open],
  );

  return (
    <Dialog open={open} onClose={onClose} title="New design" description="Pick a starting point. You can change everything later." size="lg">
      <form action={action} className="flex flex-col gap-5">
        <FormError message={state && !state.ok ? state.error : null} />
        <Field label="Name" name="name" defaultValue="My room" required maxLength={80} autoFocus />
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Start from</legend>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {TEMPLATE_OPTIONS.map((option, index) => (
              <label
                key={option.id}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-ui-lg border has-focus-visible:outline-2 has-focus-visible:outline-focus border-border bg-surface transition-[border-color,box-shadow] hover:border-border-strong has-checked:border-primary has-checked:shadow-[0_0_0_3px_var(--color-primary-soft)]"
              >
                <input type="radio" name="template" value={option.id} defaultChecked={index === 0} className="peer sr-only" />
                <span className="dot-grid flex aspect-[4/3] items-center justify-center border-b border-border p-2">
                  {previews && previews[option.id]!.walls.length > 0 ? (
                    <PlanPreview plan={previews[option.id]!} className="h-full w-full" />
                  ) : (
                    <span className="flex size-10 items-center justify-center rounded-ui border border-dashed border-border-strong text-text-subtle">
                      <PlusIcon size={18} />
                    </span>
                  )}
                </span>
                <span className="flex flex-col px-3 py-2.5">
                  <span className="text-[13px] font-medium">{option.label}</span>
                  <span className="text-xs text-text-subtle">{option.hint}</span>
                </span>
                <span
                  aria-hidden
                  className="absolute top-2 right-2 size-4 rounded-full border-2 border-border-strong bg-surface peer-checked:border-[5px] peer-checked:border-primary"
                />
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium">Units</legend>
          <div className="inline-flex rounded-ui bg-surface-sunken p-0.5">
            {[
              ["metric", "Metric (m)"],
              ["imperial", "Imperial (ft/in)"],
            ].map(([value, label], index) => (
              <label
                key={value}
                className="cursor-pointer rounded-[6px] px-3 py-1.5 text-[13px] font-medium text-text-muted has-checked:bg-surface has-checked:text-text has-checked:shadow-ui-sm has-focus-visible:outline-2 has-focus-visible:outline-focus"
              >
                <input type="radio" name="unit" value={value} defaultChecked={index === 0} className="sr-only" /> {label}
              </label>
            ))}
          </div>
        </fieldset>
        <DialogFooter>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Creating…" : "Create design"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}

export function NewDesignButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)}>
        <PlusIcon size={16} /> New design
      </Button>
      <NewDesignDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Dashed "create" tile shown first in the designs grid. */
export function NewDesignTile() {
  const [open, setOpen] = useState(false);
  return (
    <li className="hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-full min-h-56 w-full flex-col items-center justify-center gap-3 rounded-ui-xl border border-dashed border-border-strong bg-surface/50 text-sm font-medium text-text-muted transition-colors hover:border-primary hover:bg-primary-soft/40 hover:text-primary"
      >
        <span className="flex size-10 items-center justify-center rounded-full border border-border bg-surface shadow-ui-xs">
          <PlusIcon size={18} />
        </span>
        Start a new design
      </button>
      <NewDesignDialog open={open} onClose={() => setOpen(false)} />
    </li>
  );
}
