"use client";

import type { ThreeEvent } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { Component, useRef, useSyncExternalStore } from "react";
import { snapToGrid } from "@/lib/plan/snapping";
import type { Vec2 } from "@/lib/plan/types";
import { useEditor, useEditorStore } from "../editor/editor-context";
import { CATALOG_DRAG_TYPE } from "../editor/catalog-panel";
import { selectPlan } from "../editor/store";
import { Button } from "../ui/button";
import { AlertIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, GaugeIcon, OrbitIcon, TopViewIcon, WalkIcon } from "../ui/icons";
import { Segmented } from "../ui/segmented";
import { Spinner } from "../ui/spinner";
import type { CameraMode, ViewerApi } from "./scene";
import type { WalkInput } from "./walk-controls";

const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center">
      <Spinner label="Loading 3D view…" />
    </div>
  ),
});

const subscribeNoop = () => () => {};
function hasWebGL() {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertIcon size={20} />
        </span>
        <p className="font-medium">The 3D view stopped working.</p>
        <p className="max-w-xs text-sm text-text-muted">
          A model may have failed to load, or the graphics driver reset. Your plan is safe.
        </p>
        <Button onClick={() => this.setState({ failed: false })}>Reload 3D view</Button>
      </div>
    );
  }
}

const MODES: { id: CameraMode; label: string; Icon: typeof OrbitIcon }[] = [
  { id: "orbit", label: "Orbit", Icon: OrbitIcon },
  { id: "top", label: "Top", Icon: TopViewIcon },
  { id: "walk", label: "Walk", Icon: WalkIcon },
];

function HoldButton({ label, onHold, children }: { label: string; onHold: (active: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-ui-lg border border-border bg-surface/95 text-text-muted shadow-ui-md backdrop-blur active:bg-primary active:text-primary-contrast"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
    </button>
  );
}

/** The 3D panel: camera mode switcher, walk controls and drag/drop into the scene. */
export function Viewer3D({ onApi }: { onApi: (api: ViewerApi) => void }) {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const mode = useEditor((s) => s.cameraMode);
  const quality = useEditor((s) => s.quality);
  const selection = useEditor((s) => s.selection);
  const dragBlocked = useEditor((s) => s.dragBlocked);
  const readOnly = useEditor((s) => s.readOnly);
  const supported = useSyncExternalStore(subscribeNoop, hasWebGL, () => true);
  const walkInput = useRef<WalkInput>({ forward: 0, turn: 0 });
  const api = useRef<ViewerApi | null>(null);

  const onReady = (value: ViewerApi) => {
    api.current = value;
    onApi(value);
  };

  const onItemPointerDown = (id: string, event: ThreeEvent<PointerEvent>) => {
    const state = store.getState();
    event.stopPropagation();
    state.select({ kind: "item", id });
    if (state.readOnly || state.cameraMode === "walk" || !api.current) return false;
    const item = selectPlan(state).items.find((i) => i.id === id);
    const start = api.current.floorPointAt(event.nativeEvent.clientX, event.nativeEvent.clientY);
    if (!item || !start) return false;
    const offset: Vec2 = { x: item.x - start.x, y: item.y - start.y };
    const origin = { x: event.nativeEvent.clientX, y: event.nativeEvent.clientY };
    let moved = false;

    const move = (e: PointerEvent) => {
      if (!moved) {
        if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 4) return;
        moved = true;
        store.getState().beginGesture(id);
      }
      const point = api.current?.floorPointAt(e.clientX, e.clientY);
      if (!point) return;
      const raw = { x: point.x + offset.x, y: point.y + offset.y };
      store.getState().dragItemTo(store.getState().snap.enabled ? snapToGrid(raw, 0.05) : raw);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      if (moved) store.getState().endGesture();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    return true;
  };

  const onDrop = (event: React.DragEvent) => {
    const catalogId = event.dataTransfer.getData(CATALOG_DRAG_TYPE);
    const point = api.current?.floorPointAt(event.clientX, event.clientY);
    if (!catalogId || !point) return;
    event.preventDefault();
    store.getState().addItem(catalogId, point);
  };

  function setAxis(axis: keyof WalkInput, value: number) {
    walkInput.current[axis] = value;
  }

  if (!supported) {
    return (
      <div role="alert" className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="font-medium">3D isn&apos;t available on this device</p>
        <p className="max-w-xs text-sm text-text-muted">Your browser doesn&apos;t support WebGL 2. The 2D plan still works.</p>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full bg-[#ebeae6]"
      onDragOver={(event) => {
        if (!readOnly && event.dataTransfer.types.includes(CATALOG_DRAG_TYPE)) event.preventDefault();
      }}
      onDrop={onDrop}
    >
      <SceneErrorBoundary>
        <Scene
          plan={plan}
          mode={mode}
          quality={quality}
          selectedItemId={selection?.kind === "item" ? selection.id : null}
          dragBlocked={dragBlocked}
          walkInput={walkInput}
          onReady={onReady}
          onItemPointerDown={onItemPointerDown}
          onBackgroundClick={() => store.getState().select(null)}
        />
      </SceneErrorBoundary>

      <div className="absolute top-3 left-3 rounded-ui-lg border border-border bg-surface/95 p-0.5 shadow-ui-md backdrop-blur">
        <Segmented
          label="3D camera"
          value={mode}
          onChange={(id) => store.getState().setCameraMode(id)}
          className="bg-transparent"
          options={MODES.map(({ id, label, Icon }) => ({ id, label, icon: <Icon size={15} /> }))}
        />
      </div>
      <button
        type="button"
        onClick={() => {
          const next = quality === "high" ? "low" : "high";
          store.getState().setQuality(next);
          try {
            localStorage.setItem("roomwright:quality", next);
          } catch {
            // Storage can be unavailable (private mode); the toggle still works for this session.
          }
        }}
        className="absolute top-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-ui-lg border border-border bg-surface/95 px-2.5 text-[13px] font-medium text-text-muted shadow-ui-md backdrop-blur transition-colors hover:text-text"
        aria-label={`3D quality: ${quality}. Switch to ${quality === "high" ? "low" : "high"}`}
        title="3D quality (use Low on older devices)"
      >
        <GaugeIcon size={15} />
        <span className="hidden sm:inline">{quality === "high" ? "High quality" : "Low quality"}</span>
      </button>

      {mode === "walk" ? (
        <>
          <p className="pointer-events-none absolute bottom-3 left-3 hidden rounded-full border border-border bg-surface/95 px-3 py-1 text-xs font-medium text-text-muted shadow-ui-sm backdrop-blur sm:block">
            W/S or ↑/↓ to walk · A/D or ←/→ to turn · drag to look
          </p>
          <div className="absolute right-3 bottom-3 grid grid-cols-3 gap-1" aria-label="Walk controls">
            <span />
            <HoldButton label="Walk forward" onHold={(active) => setAxis("forward", active ? 1 : 0)}>
              <ChevronUpIcon />
            </HoldButton>
            <span />
            <HoldButton label="Turn left" onHold={(active) => setAxis("turn", active ? 1 : 0)}>
              <ChevronLeftIcon />
            </HoldButton>
            <HoldButton label="Walk backward" onHold={(active) => setAxis("forward", active ? -1 : 0)}>
              <ChevronDownIcon />
            </HoldButton>
            <HoldButton label="Turn right" onHold={(active) => setAxis("turn", active ? -1 : 0)}>
              <ChevronRightIcon />
            </HoldButton>
          </div>
        </>
      ) : null}
    </div>
  );
}
