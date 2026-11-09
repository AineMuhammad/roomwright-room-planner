"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LengthUnit, Plan } from "@/lib/plan/types";
import { canRedo, canUndo } from "@/lib/history";
import { Button, IconButton } from "../ui/button";
import { ArrowLeftIcon, CloseIcon, LogoIcon, RedoIcon, SlidersIcon, SofaIcon, UndoIcon } from "../ui/icons";
import type { ViewerApi } from "../viewer/scene";
import { Viewer3D } from "../viewer/viewer";
import { CatalogPanel } from "./catalog-panel";
import { EditorProvider, useEditor, useEditorStore } from "./editor-context";
import { ExportMenu } from "./export-menu";
import { Inspector } from "./inspector";
import { PlanCanvas } from "./plan-canvas";
import { SaveStatus } from "./save-status";
import { ShareDialog } from "./share-dialog";
import { ToolDock, ToolHint } from "./toolbar";
import { useAutosave } from "./use-autosave";
import { useShortcuts } from "./use-shortcuts";
import { paneClasses, ViewSwitch, type ViewLayout } from "./view-switch";

export type EditorDesign = {
  id: string;
  name: string;
  unit: LengthUnit;
  plan: Plan;
  shareToken: string | null;
};

/** Picks a starting 3D quality: a saved preference, else "low" on small or weak devices. */
function useInitialQuality() {
  const store = useEditorStore();
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem("roomwright:quality");
    } catch {
      // Storage unavailable: fall through to the device heuristic.
    }
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || window.innerWidth < 768;
    store.getState().setQuality(saved === "high" || saved === "low" ? saved : weak ? "low" : "high");
  }, [store]);
}

function Notice() {
  const store = useEditorStore();
  const notice = useEditor((s) => s.notice);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => store.getState().setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice, store]);
  return (
    <div aria-live="polite" className="pointer-events-none absolute top-14 left-1/2 z-20 -translate-x-1/2">
      {notice ? (
        <p className="sheet-in rounded-full bg-text px-4 py-2 text-[13px] font-medium whitespace-nowrap text-surface shadow-ui-lg" data-testid="editor-notice">
          {notice}
        </p>
      ) : null}
    </div>
  );
}

function NameInput() {
  const store = useEditorStore();
  const name = useEditor((s) => s.name);
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <>
      <label htmlFor="design-name" className="sr-only">
        Design name
      </label>
      <input
        id="design-name"
        value={draft ?? name}
        maxLength={80}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => {
          if (draft !== null && draft.trim() && draft !== name) store.getState().setName(draft.trim());
          setDraft(null);
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
        className="h-8 w-full max-w-60 min-w-0 truncate rounded-ui border border-transparent bg-transparent px-2 text-sm font-semibold transition-colors hover:border-border focus:border-primary focus:bg-surface focus:outline-none"
      />
    </>
  );
}

function HistoryButtons() {
  const store = useEditorStore();
  const undoable = useEditor((s) => canUndo(s.history));
  const redoable = useEditor((s) => canRedo(s.history));
  return (
    <div className="flex items-center">
      <IconButton label="Undo (Ctrl+Z)" size="sm" disabled={!undoable} onClick={() => store.getState().undo()}>
        <UndoIcon size={17} />
      </IconButton>
      <IconButton label="Redo (Ctrl+Shift+Z)" size="sm" disabled={!redoable} onClick={() => store.getState().redo()}>
        <RedoIcon size={17} />
      </IconButton>
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 lg:hidden">
      <button type="button" aria-label="Close panel" tabIndex={-1} className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div role="dialog" aria-label={title} className="sheet-in absolute inset-x-0 bottom-0 flex h-[65dvh] flex-col rounded-t-ui-xl border-t border-border bg-surface shadow-ui-lg">
        <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-border-strong" />
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-sm font-semibold">{title}</span>
          <button type="button" aria-label="Close panel" className="flex size-8 items-center justify-center rounded-ui text-text-subtle hover:bg-surface-muted hover:text-text" onClick={onClose}>
            <CloseIcon size={16} />
          </button>
        </div>
        <div className="min-h-0 flex-1 border-t border-border">{children}</div>
      </div>
    </div>
  );
}

function EditorLayout({ shareToken }: { shareToken: string | null }) {
  const store = useEditorStore();
  const save = useAutosave(store);
  useShortcuts(store, save);
  useInitialQuality();
  const viewer = useRef<ViewerApi | null>(null);
  const [layout, setLayout] = useState<ViewLayout>("split");
  const [panel, setPanel] = useState<"catalog" | "inspector" | null>(null);

  // On small screens, open the inspector when something gets selected.
  useEffect(
    () =>
      store.subscribe((state, previous) => {
        if (state.selection && state.selection !== previous.selection && window.innerWidth < 1024) {
          setPanel((current) => (current === "catalog" ? current : "inspector"));
        }
      }),
    [store],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg">
      <header className="relative flex h-13 shrink-0 items-center gap-1.5 border-b border-border bg-surface px-2 sm:px-3">
        <Link
          href="/designs"
          className="flex size-8 shrink-0 items-center justify-center rounded-ui text-text-muted hover:bg-surface-muted hover:text-text"
          aria-label="Back to my designs"
          title="My designs"
        >
          <ArrowLeftIcon size={17} />
        </Link>
        <span aria-hidden className="hidden size-7 shrink-0 items-center justify-center rounded-ui bg-primary text-primary-contrast sm:flex">
          <LogoIcon size={15} />
        </span>
        <div className="flex min-w-0 items-center gap-2">
          <NameInput />
          <SaveStatus onRetry={save} />
        </div>
        <div className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
          <ViewSwitch value={layout} onChange={setLayout} />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <HistoryButtons />
          <span aria-hidden className="mx-1 hidden h-5 w-px bg-border sm:block" />
          <ExportMenu viewer={viewer} />
          <ShareDialog initialToken={shareToken} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-68 shrink-0 border-r border-border bg-surface lg:block" aria-label="Furniture catalog">
          <CatalogPanel />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 justify-center border-b border-border bg-surface px-2 py-1.5 lg:hidden">
            <ViewSwitch value={layout} onChange={setLayout} />
          </div>
          <div className={`relative grid min-h-0 flex-1 ${layout === "split" ? "grid-rows-2 md:grid-cols-2 md:grid-rows-1" : ""}`}>
            <div className={`${paneClasses(layout, "plan")} border-border max-md:border-b md:border-r`}>
              <PlanCanvas />
              <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
                <ToolHint />
              </div>
              <div className="absolute bottom-3 left-3 sm:left-1/2 sm:-translate-x-1/2">
                <ToolDock />
              </div>
            </div>
            <div className={paneClasses(layout, "3d")} aria-hidden={layout === "plan" || undefined}>
              <Viewer3D onApi={(api) => (viewer.current = api)} />
            </div>
            <Notice />
          </div>
          <nav aria-label="Panels" className="flex shrink-0 gap-2 border-t border-border bg-surface p-2 lg:hidden">
            <Button size="sm" variant={panel === "catalog" ? "primary" : "secondary"} className="flex-1" aria-pressed={panel === "catalog"} onClick={() => setPanel(panel === "catalog" ? null : "catalog")}>
              <SofaIcon size={16} /> Furniture
            </Button>
            <Button size="sm" variant={panel === "inspector" ? "primary" : "secondary"} className="flex-1" aria-pressed={panel === "inspector"} onClick={() => setPanel(panel === "inspector" ? null : "inspector")}>
              <SlidersIcon size={16} /> Details
            </Button>
          </nav>
        </main>

        <aside className="hidden w-72 shrink-0 border-l border-border bg-surface lg:block" aria-label="Details">
          <Inspector />
        </aside>
      </div>

      {panel ? (
        <Sheet title={panel === "catalog" ? "Furniture" : "Details"} onClose={() => setPanel(null)}>
          {panel === "catalog" ? <CatalogPanel inSheet onAdded={() => setPanel(null)} /> : <Inspector />}
        </Sheet>
      ) : null}
    </div>
  );
}

export function Editor({ design }: { design: EditorDesign }) {
  return (
    <EditorProvider
      init={{ designId: design.id, name: design.name, unit: design.unit, plan: design.plan, readOnly: false, quality: "high" }}
    >
      <EditorLayout shareToken={design.shareToken} />
    </EditorProvider>
  );
}
