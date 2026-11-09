"use client";

import { IconButton } from "../ui/button";
import { DoorIcon, MagnetIcon, PointerIcon, WallIcon, WindowIcon } from "../ui/icons";
import { AddRoomButton } from "./add-room-dialog";
import { useEditor, useEditorStore } from "./editor-context";
import type { Tool } from "./store";

const TOOLS: { id: Tool; label: string; shortcut: string; Icon: typeof PointerIcon }[] = [
  { id: "select", label: "Select and move", shortcut: "V", Icon: PointerIcon },
  { id: "wall", label: "Draw walls", shortcut: "W", Icon: WallIcon },
  { id: "door", label: "Add door", shortcut: "D", Icon: DoorIcon },
  { id: "window", label: "Add window", shortcut: "N", Icon: WindowIcon },
];

const HINTS: Record<Tool, string | null> = {
  select: null,
  wall: "Click to place corners · click the first corner to close · Esc to finish",
  door: "Click a wall to add a door",
  window: "Click a wall to add a window",
};

function Divider() {
  return <span aria-hidden className="mx-0.5 h-5 w-px shrink-0 bg-border" />;
}

/** Floating dock with drawing tools and plan toggles, docked to the bottom of the plan. */
export function ToolDock() {
  const store = useEditorStore();
  const tool = useEditor((s) => s.tool);
  const snapOn = useEditor((s) => s.snap.enabled);
  const unit = useEditor((s) => s.unit);
  const state = store.getState();

  return (
    <div
      role="toolbar"
      aria-label="Plan tools"
      className="flex items-center gap-0.5 rounded-ui-lg border border-border bg-surface/95 p-1 shadow-ui-md backdrop-blur"
    >
      {TOOLS.map(({ id, label, shortcut, Icon }) => (
        <IconButton key={id} label={`${label} (${shortcut})`} pressed={tool === id} onClick={() => state.setTool(id)}>
          <Icon />
        </IconButton>
      ))}
      <AddRoomButton />
      <Divider />
      <IconButton tone="toggle" label={snapOn ? "Snapping on" : "Snapping off"} pressed={snapOn} onClick={() => state.setSnapEnabled(!snapOn)}>
        <MagnetIcon />
      </IconButton>
      <button
        type="button"
        onClick={() => state.setUnit(unit === "metric" ? "imperial" : "metric")}
        className="h-9 min-w-9 shrink-0 rounded-ui px-2 text-[13px] font-semibold text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
        aria-label={`Units: ${unit}. Switch to ${unit === "metric" ? "imperial" : "metric"}`}
        title="Switch units"
      >
        {unit === "metric" ? "m" : "ft"}
      </button>
    </div>
  );
}

/** Contextual instruction for the active tool, shown at the top of the plan. */
export function ToolHint() {
  const tool = useEditor((s) => s.tool);
  const hint = HINTS[tool];
  if (!hint) return null;
  return (
    <p className="pointer-events-none rounded-full border border-border bg-surface/95 px-3 py-1 text-xs font-medium text-text-muted shadow-ui-sm backdrop-blur">
      {hint}
    </p>
  );
}
