"use client";

import { Segmented } from "../ui/segmented";
import { CubeIcon, PlanIcon, SplitIcon } from "../ui/icons";

export type ViewLayout = "plan" | "split" | "3d";

export function ViewSwitch({ value, onChange }: { value: ViewLayout; onChange: (value: ViewLayout) => void }) {
  return (
    <Segmented
      label="Layout"
      value={value}
      onChange={onChange}
      options={[
        { id: "plan", label: "2D", icon: <PlanIcon size={15} />, compact: true },
        { id: "split", label: "Split", icon: <SplitIcon size={15} />, compact: true },
        { id: "3d", label: "3D", icon: <CubeIcon size={15} />, compact: true },
      ]}
    />
  );
}

/** Classes for the two panes: hidden panes stay laid out so the 3D canvas can still export images. */
export function paneClasses(layout: ViewLayout, pane: "plan" | "3d") {
  if (layout === "split") return "relative min-h-0 min-w-0";
  const visible = layout === pane;
  return visible ? "absolute inset-0" : "pointer-events-none invisible absolute inset-0";
}
