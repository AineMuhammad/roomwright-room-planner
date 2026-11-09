"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { LengthUnit, Plan } from "@/lib/plan/types";
import { SITE } from "@/lib/site";
import { Badge } from "../ui/badge";
import { LogoIcon } from "../ui/icons";
import type { ViewerApi } from "../viewer/scene";
import { Viewer3D } from "../viewer/viewer";
import { EditorProvider } from "./editor-context";
import { ExportMenu } from "./export-menu";
import { Inspector } from "./inspector";
import { PlanCanvas } from "./plan-canvas";
import { paneClasses, ViewSwitch, type ViewLayout } from "./view-switch";

/** Read-only view of a shared design: plan, 3D and exports, no editing. */
export function SharedViewer({ name, unit, plan }: { name: string; unit: LengthUnit; plan: Plan }) {
  const viewer = useRef<ViewerApi | null>(null);
  const [layout, setLayout] = useState<ViewLayout>("split");
  return (
    <EditorProvider init={{ designId: "shared", name, unit, plan, readOnly: true, quality: "high" }}>
      <div className="flex h-dvh flex-col overflow-hidden bg-bg">
        <header className="relative flex h-13 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label={`${SITE.name} home`}>
            <span className="flex size-7 items-center justify-center rounded-ui bg-primary text-primary-contrast">
              <LogoIcon size={15} />
            </span>
          </Link>
          <h1 className="min-w-0 truncate text-sm font-semibold" data-testid="shared-name">
            {name}
          </h1>
          <Badge>View only</Badge>
          <div className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
            <ViewSwitch value={layout} onChange={setLayout} />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="lg:hidden">
              <ViewSwitch value={layout} onChange={setLayout} />
            </span>
            <ExportMenu viewer={viewer} />
          </div>
        </header>
        <div className="flex min-h-0 flex-1">
          <main className={`relative grid min-w-0 flex-1 ${layout === "split" ? "grid-rows-2 md:grid-cols-2 md:grid-rows-1" : ""}`}>
            <div className={`${paneClasses(layout, "plan")} border-border max-md:border-b md:border-r`}>
              <PlanCanvas />
            </div>
            <div className={paneClasses(layout, "3d")}>
              <Viewer3D onApi={(api) => (viewer.current = api)} />
            </div>
          </main>
          <aside className="hidden w-72 shrink-0 border-l border-border bg-surface lg:block" aria-label="Details">
            <Inspector />
          </aside>
        </div>
      </div>
    </EditorProvider>
  );
}
