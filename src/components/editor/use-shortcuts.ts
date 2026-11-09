"use client";

import { useEffect } from "react";
import type { EditorStore, Tool } from "./store";

const TOOL_KEYS: Record<string, Tool> = { v: "select", w: "wall", d: "door", n: "window" };
const NUDGE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || Boolean(target.closest("dialog[open]")))
  );
}

export function useShortcuts(store: EditorStore, save: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTyping(event.target)) return;
      const state = store.getState();
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (mod && key === "s") {
        event.preventDefault();
        save();
        return;
      }
      if (state.readOnly) return;
      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) state.redo();
        else state.undo();
        return;
      }
      if (mod && key === "y") {
        event.preventDefault();
        state.redo();
        return;
      }
      if (mod || event.altKey) return;
      // Walk mode uses WASD and the arrow keys for movement.
      if (state.cameraMode === "walk") return;

      if (key === "escape") {
        if (state.wallStart) state.setWallStart(null);
        else if (state.selection) state.select(null);
        else state.setTool("select");
        return;
      }
      if (TOOL_KEYS[key]) {
        state.setTool(TOOL_KEYS[key]);
        return;
      }
      const selection = state.selection;
      if ((key === "delete" || key === "backspace") && selection) {
        event.preventDefault();
        state.deleteSelection();
        return;
      }
      if (selection?.kind !== "item") return;
      if (key === "r") {
        state.rotateItem(selection.id, event.shiftKey ? 15 : 90);
        return;
      }
      const nudge = NUDGE[event.key];
      if (nudge) {
        event.preventDefault();
        const item = state.history.present.items.find((i) => i.id === selection.id);
        const step = event.shiftKey ? 0.25 : 0.05;
        if (item) state.setItemPose(item.id, { x: item.x + nudge[0] * step, y: item.y + nudge[1] * step });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [store, save]);
}
