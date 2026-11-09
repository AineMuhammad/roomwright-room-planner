import { describe, expect, it } from "vitest";
import { createEditorStore, selectPlan } from "@/components/editor/store";
import { drawLoop, square } from "./helpers";

function setup() {
  return createEditorStore({
    designId: "d1",
    name: "Test",
    unit: "metric",
    plan: drawLoop(square(6)),
    readOnly: false,
    quality: "high",
  });
}

describe("editor store", () => {
  it("adds catalog items on a free spot and selects them", () => {
    const store = setup();
    const first = store.getState().addItem("dining-table", { x: 3, y: 3 })!;
    const second = store.getState().addItem("dining-table", { x: 3, y: 3 })!;
    const plan = selectPlan(store.getState());
    const [a, b] = [first, second].map((id) => plan.items.find((i) => i.id === id)!);
    expect(Math.hypot(a!.x - b!.x, a!.y - b!.y)).toBeGreaterThan(0.85);
    expect(store.getState().selection).toEqual({ kind: "item", id: second });
    expect(store.getState().saveStatus).toBe("dirty");
  });

  it("refuses wall items when there are no walls", () => {
    const store = createEditorStore({ designId: "d", name: "n", unit: "metric", plan: { ...drawLoop(square(4)), walls: [], vertices: [] }, readOnly: false, quality: "low" });
    expect(store.getState().addItem("framed-print")).toBeNull();
    expect(store.getState().notice).toMatch(/hangs on walls/);
  });

  it("records a drag as a single undo step", () => {
    const store = setup();
    const id = store.getState().addItem("armchair", { x: 2, y: 2 })!;
    const s = store.getState();
    s.beginGesture(id);
    for (const x of [2.2, 2.4, 2.6]) store.getState().dragItemTo({ x, y: 2 });
    store.getState().endGesture();
    expect(selectPlan(store.getState()).items[0]!.x).toBeCloseTo(2.6);
    store.getState().undo();
    expect(selectPlan(store.getState()).items[0]!.x).toBeCloseTo(2);
    store.getState().undo();
    expect(selectPlan(store.getState()).items).toHaveLength(0);
  });

  it("snaps a blocked drag back to where it started", () => {
    const store = setup();
    store.getState().addItem("dining-table", { x: 3, y: 3 });
    const chair = store.getState().addItem("armchair", { x: 1, y: 1 })!;
    store.getState().beginGesture(chair);
    store.getState().dragItemTo({ x: 3, y: 3 });
    expect(store.getState().dragBlocked).toBe(true);
    store.getState().endGesture();
    const item = selectPlan(store.getState()).items.find((i) => i.id === chair)!;
    expect([item.x, item.y]).toEqual([1, 1]);
    expect(store.getState().notice).toMatch(/spot is taken/);
  });

  it("snaps dragged items flush to walls", () => {
    const store = setup();
    const id = store.getState().addItem("bookshelf", { x: 3, y: 3 })!;
    store.getState().beginGesture(id);
    store.getState().dragItemTo({ x: 3, y: 0.3 });
    store.getState().endGesture();
    expect(selectPlan(store.getState()).items[0]!.y).toBeCloseTo(0.075 + 0.16);
  });

  it("rejects rotations that would collide", () => {
    const store = setup();
    const id = store.getState().addItem("sofa-3-seat", { x: 3, y: 0.6 })!;
    store.getState().rotateItem(id, 90);
    expect(selectPlan(store.getState()).items[0]!.rotation).toBeCloseTo(0);
    expect(store.getState().notice).toMatch(/overlap/);
  });

  it("deletes the selection and tracks save state", () => {
    const store = setup();
    store.getState().addItem("armchair");
    store.getState().deleteSelection();
    expect(selectPlan(store.getState()).items).toHaveLength(0);
    const revision = store.getState().markSaving();
    store.getState().markSaved(revision);
    expect(store.getState().saveStatus).toBe("saved");
  });

  it("ignores edits in read-only mode", () => {
    const store = createEditorStore({ designId: "d", name: "n", unit: "metric", plan: drawLoop(square(4)), readOnly: true, quality: "high" });
    expect(store.getState().addItem("armchair")).toBeNull();
    expect(store.getState().apply((p) => ({ ...p, floorMaterial: "tile" }))).toBe(false);
  });
});
