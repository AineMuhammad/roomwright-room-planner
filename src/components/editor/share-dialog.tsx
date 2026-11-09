"use client";

import { useState, useTransition } from "react";
import { setSharingAction } from "@/app/designs/actions";
import { Button } from "../ui/button";
import { Dialog, DialogFooter } from "../ui/dialog";
import { FormError, inputClasses } from "../ui/field";
import { CheckIcon, CopyIcon, ShareIcon } from "../ui/icons";
import { Switch } from "../ui/switch";
import { useEditor } from "./editor-context";

function shareUrl(token: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
  return `${base.replace(/\/$/, "")}/share/${token}`;
}

export function ShareDialog({ initialToken }: { initialToken: string | null }) {
  const designId = useEditor((s) => s.designId);
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState(initialToken);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const toggle = (enabled: boolean) =>
    startTransition(async () => {
      const result = await setSharingAction(designId, enabled).catch(() => null);
      if (result?.ok) {
        setToken(result.data.shareToken);
        setError(null);
      } else setError(result?.error ?? "Couldn't reach the server. Try again.");
    });

  const copy = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(shareUrl(token));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Copy failed. Select the link and copy it manually.");
    }
  };

  return (
    <>
      <Button size="sm" variant="primary" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <ShareIcon size={15} /> <span className="hidden sm:inline">Share</span>
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Share a read-only link"
        description="Anyone with the link can view the plan in 2D and 3D and download the shopping list. They can't edit it."
      >
        <div className="flex items-center justify-between gap-4 rounded-ui-lg border border-border bg-surface-muted/50 px-4 py-3">
          <div>
            <p className="text-sm font-medium">Link sharing</p>
            <p id="share-state" className="text-xs text-text-subtle" aria-live="polite">
              {pending ? "Updating…" : token ? "Sharing is on." : "Sharing is off. Turning it off again breaks old links."}
            </p>
          </div>
          <Switch checked={Boolean(token)} disabled={pending} onChange={toggle} label="Link sharing" describedBy="share-state" />
        </div>
        <FormError message={error} />
        {token ? (
          <div className="flex gap-2">
            <label htmlFor="share-url" className="sr-only">
              Share link
            </label>
            <input
              id="share-url"
              readOnly
              value={shareUrl(token)}
              onFocus={(event) => event.currentTarget.select()}
              className={`${inputClasses} min-w-0 flex-1 bg-surface-muted text-[13px]`}
              data-testid="share-url"
            />
            <Button onClick={copy} variant={copied ? "secondary" : "primary"}>
              {copied ? <CheckIcon size={15} className="text-success" /> : <CopyIcon size={15} />} {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        ) : null}
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Done</Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
