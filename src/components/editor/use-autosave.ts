"use client";

import { useCallback, useEffect } from "react";
import { saveDesignAction } from "@/app/designs/actions";
import type { EditorStore } from "./store";

const AUTOSAVE_DELAY = 1500;

/**
 * Saves the design shortly after each change (never mid-drag) and warns before
 * leaving with unsaved work. Returns a function for saving immediately.
 */
export function useAutosave(store: EditorStore) {
  const save = useCallback(async () => {
    const state = store.getState();
    if (state.readOnly || state.gesture || state.saveStatus === "saving") return;
    if (state.revision === state.savedRevision && state.saveStatus !== "error") return;
    const revision = state.markSaving();
    try {
      const result = await saveDesignAction({
        id: state.designId,
        name: state.name.trim() || "Untitled design",
        unit: state.unit,
        plan: state.history.present,
      });
      if (result.ok) store.getState().markSaved(revision);
      else store.getState().markSaveFailed(result.error);
    } catch {
      store.getState().markSaveFailed("Couldn't reach the server. Your changes are kept here; retry when you're back online.");
    }
  }, [store]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = store.subscribe((state, previous) => {
      const finishedSaving = previous.saveStatus === "saving" && state.saveStatus !== "saving";
      const needsSave = state.revision !== state.savedRevision && !state.gesture;
      if ((state.revision !== previous.revision || finishedSaving || previous.gesture !== state.gesture) && needsSave) {
        clearTimeout(timer);
        if (state.saveStatus !== "error") timer = setTimeout(save, AUTOSAVE_DELAY);
      }
    });
    const beforeUnload = (event: BeforeUnloadEvent) => {
      const state = store.getState();
      if (state.revision !== state.savedRevision) event.preventDefault();
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      unsubscribe();
      clearTimeout(timer);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [store, save]);

  return save;
}
