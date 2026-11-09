"use client";

import { useState } from "react";
import { catalog, getCatalogItem } from "@/lib/catalog/catalog";
import { downloadText, downloadUrl, fileSlug } from "@/lib/export/download";
import { buildShoppingList, formatMoney, shoppingListCsv } from "@/lib/export/shopping-list";
import { Button } from "../ui/button";
import { Dialog, DialogFooter } from "../ui/dialog";
import { FormError } from "../ui/field";
import { DownloadIcon, ImageIcon, ListIcon } from "../ui/icons";
import type { ViewerApi } from "../viewer/scene";
import { useEditor } from "./editor-context";
import { selectPlan } from "./store";

function ExportOption({
  icon,
  title,
  body,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={title}
      className="flex items-start gap-3 rounded-ui-lg border border-border bg-surface p-3 text-left transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-ui-sm disabled:opacity-50"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-ui bg-primary-soft text-primary">{icon}</span>
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-text-subtle">{body}</span>
      </span>
    </button>
  );
}

export function ExportMenu({ viewer }: { viewer: React.RefObject<ViewerApi | null> }) {
  const plan = useEditor(selectPlan);
  const name = useEditor((s) => s.name);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = buildShoppingList(plan.items, getCatalogItem);

  const exportPng = () => {
    if (!viewer.current) {
      setError("The 3D view is still loading. Try again in a moment.");
      return;
    }
    try {
      downloadUrl(viewer.current.exportTopDown(), `${fileSlug(name)}-top-down.png`);
      setError(null);
    } catch {
      setError("Couldn't render the image on this device.");
    }
  };

  const exportCsv = () =>
    downloadText(shoppingListCsv(list, catalog.currency), `${fileSlug(name)}-shopping-list.csv`, "text/csv;charset=utf-8");

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <DownloadIcon size={15} /> <span className="hidden sm:inline">Export</span>
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Export" description="Download a picture of the plan or a priced shopping list." size="lg">
        <FormError message={error} />
        <div className="grid gap-2 sm:grid-cols-2">
          <ExportOption icon={<ImageIcon size={18} />} title="Top-down PNG" body="2048 px render of the whole plan" onClick={exportPng} />
          <ExportOption
            icon={<ListIcon size={18} />}
            title="Shopping list CSV"
            body="Quantities, prices and total"
            onClick={exportCsv}
            disabled={list.lines.length === 0}
          />
        </div>
        <section aria-labelledby="shopping-heading">
          <h3 id="shopping-heading" className="mb-2 text-[11px] font-semibold tracking-wider text-text-subtle uppercase">
            Shopping list
          </h3>
          {list.lines.length === 0 ? (
            <p className="rounded-ui-lg border border-dashed border-border px-4 py-6 text-center text-sm text-text-muted">No furniture placed yet.</p>
          ) : (
            <div className="scroll-thin max-h-64 overflow-y-auto rounded-ui-lg border border-border">
              <table className="w-full text-[13px]" data-testid="shopping-list">
                <thead className="sticky top-0 bg-surface-muted text-left text-xs text-text-subtle">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Item</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Qty</th>
                    <th scope="col" className="px-3 py-2 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {list.lines.map((line) => (
                    <tr key={line.catalogId} className="border-t border-border">
                      <td className="px-3 py-2">
                        {line.name}
                        <span className="ml-1.5 text-xs text-text-subtle">{line.category}</span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{line.quantity}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatMoney(line.totalCents, catalog.currency)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-surface-muted/60 font-semibold">
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2 text-right tabular-nums">{list.itemCount}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatMoney(list.totalCents, catalog.currency)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Close</Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
