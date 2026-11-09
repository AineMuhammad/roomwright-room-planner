"use client";

import { AlertIcon, CheckIcon } from "../ui/icons";
import { useEditor } from "./editor-context";

export function SaveStatus({ onRetry }: { onRetry: () => void }) {
  const status = useEditor((s) => s.saveStatus);
  const error = useEditor((s) => s.saveError);
  return (
    <div aria-live="polite" className="flex shrink-0 items-center text-xs font-medium" data-testid="save-status">
      {status === "saved" ? (
        <span className="flex items-center gap-1 text-text-subtle">
          <CheckIcon size={13} className="text-success" /> Saved
        </span>
      ) : status === "saving" ? (
        <span className="flex items-center gap-1.5 text-text-subtle">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-primary" /> <span className="max-sm:sr-only">Saving…</span>
        </span>
      ) : status === "dirty" ? (
        <span className="flex items-center gap-1.5 text-text-subtle">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" /> <span className="max-sm:sr-only">Unsaved changes</span>
        </span>
      ) : (
        <span className="flex items-center gap-1.5 rounded-full bg-danger-soft px-2 py-0.5 text-danger" title={error ?? undefined}>
          <AlertIcon size={13} /> Not saved
          <button type="button" className="underline underline-offset-2" onClick={onRetry}>
            Retry
          </button>
        </span>
      )}
    </div>
  );
}
