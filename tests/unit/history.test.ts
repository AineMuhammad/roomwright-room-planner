import { describe, expect, it } from "vitest";
import { canRedo, canUndo, commit, createHistory, push, redo, replace, undo } from "@/lib/history";

describe("undo history", () => {
  it("undoes and redoes in order", () => {
    let h = createHistory("a");
    h = push(h, "b");
    h = push(h, "c");
    h = undo(h);
    expect(h.present).toBe("b");
    h = undo(h);
    expect(h.present).toBe("a");
    expect(canUndo(h)).toBe(false);
    h = redo(h);
    h = redo(h);
    expect(h.present).toBe("c");
    expect(canRedo(h)).toBe(false);
  });

  it("clears the redo stack on a new change", () => {
    let h = push(push(createHistory(1), 2), 3);
    h = push(undo(h), 4);
    expect(h.present).toBe(4);
    expect(canRedo(h)).toBe(false);
    expect(undo(h).present).toBe(2);
  });

  it("ignores pushes of the current state and no-op undo/redo", () => {
    const h = createHistory({ n: 1 });
    expect(push(h, h.present)).toBe(h);
    expect(undo(h)).toBe(h);
    expect(redo(h)).toBe(h);
  });

  it("caps the number of undo steps", () => {
    let h = createHistory(0, 3);
    for (let i = 1; i <= 10; i++) h = push(h, i);
    expect(h.past).toEqual([7, 8, 9]);
  });

  it("records a drag gesture as one step", () => {
    let h = createHistory("start");
    const base = h.present;
    h = replace(h, "drag-1");
    h = replace(h, "drag-2");
    h = commit(h, base, "drag-end");
    expect(h.present).toBe("drag-end");
    expect(h.past).toEqual(["start"]);
    expect(undo(h).present).toBe("start");
  });

  it("does not record a gesture that ended where it began", () => {
    let h = createHistory("start");
    h = replace(h, "moving");
    h = commit(h, "start", "start");
    expect(h.present).toBe("start");
    expect(canUndo(h)).toBe(false);
  });
});
