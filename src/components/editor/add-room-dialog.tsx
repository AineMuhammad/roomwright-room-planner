"use client";

import { useState } from "react";
import { addRectangularRoom } from "@/lib/plan/mutations";
import { Button, IconButton } from "../ui/button";
import { Dialog, DialogFooter } from "../ui/dialog";
import { FormError } from "../ui/field";
import { RoomIcon } from "../ui/icons";
import { useEditor, useEditorStore } from "./editor-context";
import { LengthInput } from "./length-input";

/** Keyboard-friendly way to create walls: a rectangle from typed dimensions. */
export function AddRoomButton() {
  const store = useEditorStore();
  const unit = useEditor((s) => s.unit);
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(4);
  const [depth, setDepth] = useState(3.5);
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const ok = store.getState().apply((plan) => addRectangularRoom(plan, width, depth));
    if (ok) {
      setOpen(false);
      setError(null);
      store.getState().setTool("select");
    } else setError("Rooms must be at least 0.5 m on each side.");
  };

  return (
    <>
      <IconButton label="Add a rectangular room" onClick={() => setOpen(true)}>
        <RoomIcon />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add a rectangular room" description="Four walls are added next to your existing plan." size="sm">
        <div className="grid grid-cols-2 gap-3">
          <LengthInput label="Width" value={width} unit={unit} onCommit={setWidth} />
          <LengthInput label="Depth" value={depth} unit={unit} onCommit={setDepth} />
        </div>
        <FormError message={error} />
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" onClick={add}>
            Add room
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
