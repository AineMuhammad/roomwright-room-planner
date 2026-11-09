import { createStore } from "zustand/vanilla";
import { getCatalogItem } from "@/lib/catalog/catalog";
import { buildCollisionWorld, canPlace, type CollisionWorld } from "@/lib/furniture/collision";
import { findFreeSpot, rotateBy, snapToWall, type Pose } from "@/lib/furniture/placement";
import * as history from "@/lib/history";
import { createId } from "@/lib/ids";
import { boundsOf, resolveWalls } from "@/lib/plan/geometry";
import { DEFAULT_SNAP, type SnapSettings } from "@/lib/plan/snapping";
import type { FurnitureItem, LengthUnit, Plan, Vec2 } from "@/lib/plan/types";
import { deleteOpening, deleteWall, type PointTarget } from "@/lib/plan/mutations";
import type { CameraMode, Quality } from "../viewer/scene";

export type Tool = "select" | "wall" | "door" | "window";
export type Selection = { kind: "wall" | "opening" | "item"; id: string } | null;
export type SaveStatus = "saved" | "dirty" | "saving" | "error";

export type EditorInit = {
  designId: string;
  name: string;
  unit: LengthUnit;
  plan: Plan;
  readOnly: boolean;
  quality: Quality;
};

type Gesture = { base: Plan; world: CollisionWorld | null; itemId: string | null; startPose: Pose | null };

export type EditorState = {
  designId: string;
  name: string;
  unit: LengthUnit;
  readOnly: boolean;
  history: history.History<Plan>;
  tool: Tool;
  selection: Selection;
  snap: SnapSettings & { enabled: boolean };
  /** Start of the wall currently being drawn, if any. */
  wallStart: PointTarget | null;
  cameraMode: CameraMode;
  quality: Quality;
  /** Bumped on every content change; autosave compares it with `savedRevision`. */
  revision: number;
  savedRevision: number;
  saveStatus: SaveStatus;
  saveError: string | null;
  /** True while the item being dragged overlaps something; it will snap back on release. */
  dragBlocked: boolean;
  gesture: Gesture | null;
  /** Message for screen readers and the status bar, e.g. "Can't place it there". */
  notice: string | null;

  setTool: (tool: Tool) => void;
  select: (selection: Selection) => void;
  setUnit: (unit: LengthUnit) => void;
  setName: (name: string) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  setQuality: (quality: Quality) => void;
  setWallStart: (start: PointTarget | null) => void;
  setNotice: (notice: string | null) => void;

  /** Applies a plan change as one undo step. `null` means "rejected" and is ignored. */
  apply: (change: (plan: Plan) => Plan | null) => boolean;
  beginGesture: (itemId?: string) => void;
  /** Updates the plan live during a drag without creating undo steps. */
  updateGesture: (change: (plan: Plan) => Plan | null) => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;

  addItem: (catalogId: string, at?: Vec2) => string | null;
  dragItemTo: (point: Vec2) => void;
  rotateItem: (id: string, degrees: number) => void;
  setItemPose: (id: string, pose: Partial<Pose>) => boolean;
  deleteSelection: () => void;

  markSaving: () => number;
  markSaved: (revision: number) => void;
  markSaveFailed: (error: string) => void;
};

export const selectPlan = (s: EditorState) => s.history.present;

function planCenter(plan: Plan): Vec2 {
  const bounds = boundsOf(resolveWalls(plan).flatMap((w) => [w.start, w.end]));
  return bounds ? { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 } : { x: 2, y: 2 };
}

function replaceItem(plan: Plan, id: string, patch: Partial<FurnitureItem>): Plan {
  return { ...plan, items: plan.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) };
}

export function createEditorStore(init: EditorInit) {
  return createStore<EditorState>()((set, get) => {
    const changed = (next: history.History<Plan>) =>
      set((s) => ({ history: next, revision: s.revision + 1, saveStatus: s.readOnly ? "saved" : "dirty" }));

    return {
      designId: init.designId,
      name: init.name,
      unit: init.unit,
      readOnly: init.readOnly,
      history: history.createHistory(init.plan, 200),
      tool: "select",
      selection: null,
      snap: { ...DEFAULT_SNAP, enabled: true },
      wallStart: null,
      cameraMode: "orbit",
      quality: init.quality,
      revision: 0,
      savedRevision: 0,
      saveStatus: "saved",
      saveError: null,
      dragBlocked: false,
      gesture: null,
      notice: null,

      setTool: (tool) => set({ tool, wallStart: null, selection: tool === "select" ? get().selection : null }),
      select: (selection) => set({ selection }),
      setUnit: (unit) => set((s) => ({ unit, revision: s.revision + 1, saveStatus: "dirty" })),
      setName: (name) => set((s) => ({ name, revision: s.revision + 1, saveStatus: "dirty" })),
      setSnapEnabled: (enabled) => set((s) => ({ snap: { ...s.snap, enabled } })),
      setCameraMode: (cameraMode) => set({ cameraMode }),
      setQuality: (quality) => set({ quality }),
      setWallStart: (wallStart) => set({ wallStart }),
      setNotice: (notice) => set({ notice }),

      apply: (change) => {
        const { readOnly, history: h } = get();
        if (readOnly) return false;
        const next = change(h.present);
        if (!next || next === h.present) return false;
        changed(history.push(h, next));
        return true;
      },

      beginGesture: (itemId) => {
        const { history: h, readOnly } = get();
        if (readOnly) return;
        const item = itemId ? h.present.items.find((i) => i.id === itemId) : undefined;
        set({
          gesture: {
            base: h.present,
            world: item ? buildCollisionWorld(h.present, getCatalogItem, item.id) : null,
            itemId: item?.id ?? null,
            startPose: item ? { x: item.x, y: item.y, rotation: item.rotation } : null,
          },
          dragBlocked: false,
        });
      },

      updateGesture: (change) => {
        const { history: h, gesture } = get();
        if (!gesture) return;
        const next = change(h.present);
        if (next && next !== h.present) set({ history: history.replace(h, next) });
      },

      endGesture: () => {
        const { gesture, history: h, dragBlocked } = get();
        if (!gesture) return;
        let final = h.present;
        if (dragBlocked && gesture.itemId && gesture.startPose) {
          final = replaceItem(final, gesture.itemId, gesture.startPose);
        }
        const next = history.commit(history.replace(h, final), gesture.base, final);
        set({
          gesture: null,
          dragBlocked: false,
          notice: dragBlocked ? "That spot is taken, so the item went back." : null,
        });
        if (final !== gesture.base) changed(next);
        else set({ history: next });
      },

      undo: () => {
        const h = get().history;
        if (history.canUndo(h)) {
          changed(history.undo(h));
          set({ selection: null, wallStart: null });
        }
      },
      redo: () => {
        const h = get().history;
        if (history.canRedo(h)) {
          changed(history.redo(h));
          set({ selection: null });
        }
      },

      addItem: (catalogId, at) => {
        const entry = getCatalogItem(catalogId);
        const plan = get().history.present;
        if (!entry || get().readOnly) return null;
        const point = at ?? planCenter(plan);
        const snapped = snapToWall(point, entry, plan);
        if (entry.placement === "wall" && !snapped) {
          set({ notice: `Draw a wall first: ${entry.name} hangs on walls.` });
          return null;
        }
        const start: Pose = snapped ?? { ...point, rotation: 0 };
        const world = buildCollisionWorld(plan, getCatalogItem);
        const pose = findFreeSpot(start, entry, world);
        if (!pose) {
          set({ notice: `There's no free space for ${entry.name}.` });
          return null;
        }
        const item: FurnitureItem = { id: createId(), catalogId, x: pose.x, y: pose.y, rotation: pose.rotation };
        get().apply((p) => ({ ...p, items: [...p.items, item] }));
        set({ selection: { kind: "item", id: item.id }, tool: "select", notice: `Added ${entry.name}.` });
        return item.id;
      },

      dragItemTo: (point) => {
        const { gesture } = get();
        if (!gesture?.itemId || !gesture.world) return;
        const plan = get().history.present;
        const item = plan.items.find((i) => i.id === gesture.itemId);
        const entry = item && getCatalogItem(item.catalogId);
        if (!item || !entry) return;
        const snapped = snapToWall(point, entry, plan);
        if (entry.placement === "wall" && !snapped) return;
        const pose: Pose = snapped ?? { x: point.x, y: point.y, rotation: item.rotation };
        const blocked = !canPlace({ ...item, ...pose }, entry, gesture.world);
        set({ dragBlocked: blocked });
        get().updateGesture((p) => replaceItem(p, item.id, { x: pose.x, y: pose.y, rotation: pose.rotation }));
      },

      setItemPose: (id, pose) => {
        const plan = get().history.present;
        const item = plan.items.find((i) => i.id === id);
        const entry = item && getCatalogItem(item.catalogId);
        if (!item || !entry) return false;
        const next = { ...item, ...pose };
        if (!canPlace(next, entry, buildCollisionWorld(plan, getCatalogItem, id))) {
          set({ notice: `${entry.name} would overlap something there.` });
          return false;
        }
        set({ notice: null });
        return get().apply((p) => replaceItem(p, id, pose));
      },

      rotateItem: (id, degrees) => {
        const item = get().history.present.items.find((i) => i.id === id);
        if (item) get().setItemPose(id, { rotation: rotateBy(item.rotation, degrees) });
      },

      deleteSelection: () => {
        const { selection } = get();
        if (!selection) return;
        const removed = get().apply((plan) => {
          if (selection.kind === "wall") return deleteWall(plan, selection.id);
          if (selection.kind === "opening") return deleteOpening(plan, selection.id);
          return { ...plan, items: plan.items.filter((i) => i.id !== selection.id) };
        });
        if (removed) set({ selection: null });
      },

      markSaving: () => {
        set({ saveStatus: "saving", saveError: null });
        return get().revision;
      },
      markSaved: (revision) =>
        set((s) => ({ savedRevision: revision, saveStatus: s.revision === revision ? "saved" : "dirty" })),
      markSaveFailed: (error) => set({ saveStatus: "error", saveError: error }),
    };
  });
}

export type EditorStore = ReturnType<typeof createEditorStore>;
