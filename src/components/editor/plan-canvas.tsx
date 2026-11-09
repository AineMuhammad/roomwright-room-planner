"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useElementSize } from "@/hooks/use-element-size";
import { boundsOf, distance, projectOntoSegment, resolveWalls } from "@/lib/plan/geometry";
import { addOpening, addWall, moveVertex, updateOpening, type PointTarget } from "@/lib/plan/mutations";
import { detectRooms } from "@/lib/plan/rooms";
import { nearestWall, snapDrawPoint, snapToGrid, type SnapResult } from "@/lib/plan/snapping";
import type { Plan, Vec2 } from "@/lib/plan/types";
import { formatLength } from "@/lib/plan/units";
import { OPENING_PRESETS } from "@/lib/plan/defaults";
import { clampOpeningOffset } from "@/lib/plan/openings";
import { DimensionsLayer, ItemsLayer, OpeningShape, OpeningsLayer, RoomsLayer, WallsLayer } from "../plan/plan-layers";
import { MinusIcon, PlusIcon, FitIcon } from "../ui/icons";
import { useEditor, useEditorStore } from "./editor-context";
import { CATALOG_DRAG_TYPE } from "./catalog-panel";
import { selectPlan } from "./store";

type View = { x: number; y: number; zoom: number };
type Interaction =
  | { type: "pan"; startClient: Vec2; startView: View }
  | { type: "pinch"; startDistance: number; startMid: Vec2; startView: View }
  | { type: "item"; id: string; offset: Vec2; startClient: Vec2; moved: boolean }
  | { type: "vertex"; id: string }
  | { type: "opening"; id: string; wallId: string }
  | { type: "click"; startClient: Vec2 };

const MIN_ZOOM = 8;
const MAX_ZOOM = 400;
const CLICK_SLOP = 5;
const OPENING_PICK_RADIUS = 0.5;

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

function contentBounds(plan: Plan) {
  return boundsOf([
    ...resolveWalls(plan).flatMap((w) => [w.start, w.end]),
    ...plan.items.map((i) => ({ x: i.x, y: i.y })),
  ]);
}

function fitView(plan: Plan, width: number, height: number): View {
  const bounds = contentBounds(plan) ?? { minX: 0, minY: 0, maxX: 8, maxY: 6 };
  const pad = 1.2;
  const w = bounds.maxX - bounds.minX + pad * 2;
  const h = bounds.maxY - bounds.minY + pad * 2;
  const zoom = clampZoom(Math.min(width / w, height / h));
  return {
    zoom,
    x: (bounds.minX + bounds.maxX) / 2 - width / zoom / 2,
    y: (bounds.minY + bounds.maxY) / 2 - height / zoom / 2,
  };
}

function toTarget(hit: SnapResult): PointTarget {
  if (hit.kind === "vertex") return { point: hit.point, vertexId: hit.vertexId };
  if (hit.kind === "wall") return { point: hit.point, wallId: hit.wallId };
  return { point: hit.point };
}

export function PlanCanvas() {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const tool = useEditor((s) => s.tool);
  const selection = useEditor((s) => s.selection);
  const unit = useEditor((s) => s.unit);
  const wallStart = useEditor((s) => s.wallStart);
  const dragBlocked = useEditor((s) => s.dragBlocked);
  const readOnly = useEditor((s) => s.readOnly);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const size = useElementSize(containerRef);
  const [view, setView] = useState<View | null>(null);
  const [hover, setHover] = useState<Vec2 | null>(null);
  const interaction = useRef<Interaction | null>(null);
  const pointers = useRef(new Map<number, Vec2>());

  const ready = size.width > 0 && size.height > 0;
  const activeView = useMemo(
    () => view ?? (ready ? fitView(plan, size.width, size.height) : { x: 0, y: 0, zoom: 60 }),
    // The initial fit only depends on the first plan we see.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [view, ready, size.width, size.height],
  );

  const rooms = useMemo(() => detectRooms(plan), [plan]);
  const planCenter = useMemo(() => {
    const b = contentBounds(plan);
    return b ? { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 } : { x: 0, y: 0 };
  }, [plan]);

  const toPlan = useCallback(
    (clientX: number, clientY: number): Vec2 => {
      const rect = svgRef.current!.getBoundingClientRect();
      return { x: activeView.x + (clientX - rect.left) / activeView.zoom, y: activeView.y + (clientY - rect.top) / activeView.zoom };
    },
    [activeView],
  );

  const snapSettings = () => {
    const { snap } = store.getState();
    return snap.enabled ? snap : { grid: 0, angleStep: 0, radius: snap.radius };
  };

  const zoomAt = useCallback((factor: number, client?: Vec2) => {
    setView((current) => {
      const base = current ?? activeView;
      const rect = svgRef.current?.getBoundingClientRect();
      const anchorX = client && rect ? client.x - rect.left : size.width / 2;
      const anchorY = client && rect ? client.y - rect.top : size.height / 2;
      const zoom = clampZoom(base.zoom * factor);
      return {
        zoom,
        x: base.x + anchorX / base.zoom - anchorX / zoom,
        y: base.y + anchorY / base.zoom - anchorY / zoom,
      };
    });
  }, [activeView, size.width, size.height]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(Math.exp(-event.deltaY * 0.0015), { x: event.clientX, y: event.clientY });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // --- Clicks for the drawing tools -------------------------------------------------

  const handleWallClick = (point: Vec2) => {
    const state = store.getState();
    const hit = snapDrawPoint(point, selectPlan(state), snapSettings(), state.wallStart?.point);
    const target = toTarget(hit);
    if (!state.wallStart) {
      state.setWallStart(target);
      return;
    }
    let endVertexId: string | null = null;
    const added = state.apply((current) => {
      const result = addWall(current, state.wallStart!, target);
      if (!result) return null;
      endVertexId = result.endVertexId;
      return result.plan;
    });
    if (!added) return;
    // Landing on an existing corner closes the shape and ends the chain.
    state.setWallStart(hit.kind === "vertex" ? null : { point: hit.point, vertexId: endVertexId ?? undefined });
  };

  const handleOpeningClick = (point: Vec2, kind: "door" | "window") => {
    const state = store.getState();
    const current = selectPlan(state);
    const wall = nearestWall(point, current, OPENING_PICK_RADIUS);
    if (!wall) {
      state.setNotice(`Click on a wall to add a ${kind}.`);
      return;
    }
    let openingId: string | null = null;
    const added = state.apply((p) => {
      const result = addOpening(p, wall.id, kind, wall.offset);
      openingId = result?.openingId ?? null;
      return result?.plan ?? null;
    });
    if (added && openingId) {
      state.select({ kind: "opening", id: openingId });
      state.setNotice(null);
    } else state.setNotice(`There isn't room for a ${kind} there.`);
  };

  // --- Pointer handling -------------------------------------------------------------

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    svgRef.current?.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const state = store.getState();

    if (pointers.current.size === 2) {
      if (state.gesture) state.endGesture();
      const [a, b] = [...pointers.current.values()] as [Vec2, Vec2];
      interaction.current = {
        type: "pinch",
        startDistance: distance(a, b),
        startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        startView: activeView,
      };
      return;
    }

    const client = { x: event.clientX, y: event.clientY };
    if (event.button === 1) {
      interaction.current = { type: "pan", startClient: client, startView: activeView };
      return;
    }
    if (event.button === 2) {
      state.setWallStart(null);
      return;
    }

    if (state.tool !== "select" || readOnly) {
      interaction.current = { type: "click", startClient: client };
      return;
    }

    const target = (event.target as Element).closest<SVGElement>("[data-kind]");
    const kind = target?.dataset.kind;
    const id = target?.dataset.id;
    const point = toPlan(client.x, client.y);

    if (kind === "item" && id) {
      const item = selectPlan(state).items.find((i) => i.id === id)!;
      state.select({ kind: "item", id });
      interaction.current = { type: "item", id, offset: { x: item.x - point.x, y: item.y - point.y }, startClient: client, moved: false };
    } else if (kind === "vertex" && id) {
      state.beginGesture();
      interaction.current = { type: "vertex", id };
    } else if (kind === "opening" && id) {
      const opening = selectPlan(state).openings.find((o) => o.id === id)!;
      state.select({ kind: "opening", id });
      state.beginGesture();
      interaction.current = { type: "opening", id, wallId: opening.wallId };
    } else if (kind === "wall" && id) {
      state.select({ kind: "wall", id });
      interaction.current = { type: "pan", startClient: client, startView: activeView };
    } else {
      state.select(null);
      interaction.current = { type: "pan", startClient: client, startView: activeView };
    }
  };

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const client = { x: event.clientX, y: event.clientY };
    if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, client);
    const point = toPlan(client.x, client.y);
    const state = store.getState();
    const current = interaction.current;

    if (!current) {
      if (state.tool !== "select") setHover(point);
      return;
    }

    switch (current.type) {
      case "pinch": {
        const [a, b] = [...pointers.current.values()] as [Vec2, Vec2];
        if (!a || !b) return;
        const rect = svgRef.current!.getBoundingClientRect();
        const zoom = clampZoom(current.startView.zoom * (distance(a, b) / current.startDistance));
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const anchor = {
          x: current.startView.x + (current.startMid.x - rect.left) / current.startView.zoom,
          y: current.startView.y + (current.startMid.y - rect.top) / current.startView.zoom,
        };
        setView({ zoom, x: anchor.x - (mid.x - rect.left) / zoom, y: anchor.y - (mid.y - rect.top) / zoom });
        return;
      }
      case "pan":
        setView({
          ...current.startView,
          x: current.startView.x - (client.x - current.startClient.x) / current.startView.zoom,
          y: current.startView.y - (client.y - current.startClient.y) / current.startView.zoom,
        });
        return;
      case "click":
        if (distance(client, current.startClient) > CLICK_SLOP) {
          interaction.current = { type: "pan", startClient: current.startClient, startView: activeView };
        }
        setHover(point);
        return;
      case "item": {
        if (!current.moved) {
          if (distance(client, current.startClient) < CLICK_SLOP) return;
          current.moved = true;
          state.beginGesture(current.id);
        }
        const raw = { x: point.x + current.offset.x, y: point.y + current.offset.y };
        state.dragItemTo(state.snap.enabled ? snapToGrid(raw, 0.05) : raw);
        return;
      }
      case "vertex": {
        const hit = snapDrawPoint(point, selectPlan(state), snapSettings(), undefined, new Set([current.id]));
        state.updateGesture((p) => moveVertex(p, current.id, hit.point));
        return;
      }
      case "opening": {
        const wall = resolveWalls(selectPlan(state)).find((w) => w.id === current.wallId);
        if (!wall) return;
        const { offset } = projectOntoSegment(point, wall.start, wall.end);
        state.updateGesture((p) => updateOpening(p, current.id, { offset: state.snap.enabled ? Math.round(offset * 20) / 20 : offset }));
        return;
      }
    }
  };

  const onPointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId);
    const current = interaction.current;
    const state = store.getState();
    interaction.current = null;
    if (!current) return;
    if (current.type === "click") {
      const point = toPlan(event.clientX, event.clientY);
      if (state.tool === "wall") handleWallClick(point);
      else if (state.tool === "door" || state.tool === "window") handleOpeningClick(point, state.tool);
    }
    if (state.gesture) state.endGesture();
  };

  const onPointerCancel = (event: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(event.pointerId);
    interaction.current = null;
    if (store.getState().gesture) store.getState().endGesture();
  };

  // --- Dropping catalog items --------------------------------------------------------

  const onDragOver = (event: React.DragEvent) => {
    if (!readOnly && event.dataTransfer.types.includes(CATALOG_DRAG_TYPE)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }
  };
  const onDrop = (event: React.DragEvent) => {
    const catalogId = event.dataTransfer.getData(CATALOG_DRAG_TYPE);
    if (!catalogId) return;
    event.preventDefault();
    store.getState().addItem(catalogId, toPlan(event.clientX, event.clientY));
  };

  // --- Previews ------------------------------------------------------------------------

  const zoom = activeView.zoom;
  const settings = snapSettings();
  const drawHit = tool === "wall" && hover ? snapDrawPoint(hover, plan, settings, wallStart?.point) : null;
  const openingPreview = (() => {
    if ((tool !== "door" && tool !== "window") || !hover) return null;
    const near = nearestWall(hover, plan, OPENING_PICK_RADIUS);
    if (!near) return null;
    const width = OPENING_PRESETS[tool].width;
    const length = distance(near.wall.start, near.wall.end);
    return { wall: near.wall, opening: { id: "preview", kind: tool, width, offset: clampOpeningOffset(length, width, near.offset) } };
  })();

  const selectedWall = selection?.kind === "wall" ? plan.walls.find((w) => w.id === selection.id) : undefined;
  const handleVertices = selectedWall ? plan.vertices.filter((v) => v.id === selectedWall.a || v.id === selectedWall.b) : [];
  const visible = {
    x: activeView.x,
    y: activeView.y,
    w: size.width / zoom,
    h: size.height / zoom,
  };
  const cursor = tool === "wall" ? "crosshair" : tool === "select" ? "default" : "copy";

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[var(--plan-bg)]" onDragOver={onDragOver} onDrop={onDrop}>
      <svg
        ref={svgRef}
        data-testid="plan-canvas"
        role="application"
        aria-label="Floor plan editor"
        aria-describedby="plan-help"
        tabIndex={0}
        width={size.width}
        height={size.height}
        className="block touch-none select-none outline-none"
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerLeave={() => setHover(null)}
        onDoubleClick={() => store.getState().setWallStart(null)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <defs>
          <pattern id="plan-grid" width={1} height={1} patternUnits="userSpaceOnUse">
            <path d="M 1 0 L 0 0 0 1" fill="none" stroke="var(--plan-grid-major)" strokeWidth={1 / zoom} />
            {zoom > 30
              ? [0.25, 0.5, 0.75].map((t) => (
                  <path key={t} d={`M ${t} 0 V 1 M 0 ${t} H 1`} stroke="var(--plan-grid)" strokeWidth={1 / zoom} />
                ))
              : null}
          </pattern>
        </defs>
        <g transform={`scale(${zoom}) translate(${-activeView.x} ${-activeView.y})`}>
          <rect x={visible.x} y={visible.y} width={visible.w} height={visible.h} fill="url(#plan-grid)" />
          <RoomsLayer rooms={rooms} unit={unit} zoom={zoom} />
          <ItemsLayer
            items={plan.items}
            selectedId={selection?.kind === "item" ? selection.id : null}
            blocked={dragBlocked}
            zoom={zoom}
            interactive={!readOnly && tool === "select"}
            onFocusItem={(id) => store.getState().select({ kind: "item", id })}
          />
          <WallsLayer plan={plan} selectedId={selection?.kind === "wall" ? selection.id : null} interactive={!readOnly && tool === "select"} />
          <OpeningsLayer plan={plan} selectedId={selection?.kind === "opening" ? selection.id : null} interactive={!readOnly && tool === "select"} />
          <DimensionsLayer plan={plan} unit={unit} zoom={zoom} center={planCenter} />

          {handleVertices.map((v) => (
            <circle
              key={v.id}
              data-kind="vertex"
              data-id={v.id}
              cx={v.x}
              cy={v.y}
              r={7 / zoom}
              fill="var(--color-surface)"
              stroke="var(--plan-selected)"
              strokeWidth={2 / zoom}
              style={{ cursor: "move" }}
            />
          ))}

          {openingPreview ? <OpeningShape wall={openingPreview.wall} opening={openingPreview.opening} ghost /> : null}

          {drawHit ? (
            <g pointerEvents="none">
              {wallStart ? (
                <>
                  <line
                    x1={wallStart.point.x}
                    y1={wallStart.point.y}
                    x2={drawHit.point.x}
                    y2={drawHit.point.y}
                    stroke="var(--plan-selected)"
                    strokeWidth={0.15}
                    strokeOpacity={0.5}
                    strokeLinecap="round"
                  />
                  <text
                    x={(wallStart.point.x + drawHit.point.x) / 2}
                    y={(wallStart.point.y + drawHit.point.y) / 2 - 12 / zoom}
                    fontSize={12 / zoom}
                    textAnchor="middle"
                    fill="var(--plan-selected)"
                    className="font-semibold"
                    data-testid="draw-length"
                  >
                    {formatLength(distance(wallStart.point, drawHit.point), unit)}
                  </text>
                </>
              ) : null}
              <circle
                cx={drawHit.point.x}
                cy={drawHit.point.y}
                r={(drawHit.kind === "vertex" || drawHit.kind === "wall" ? 7 : 4) / zoom}
                fill={drawHit.kind === "vertex" || drawHit.kind === "wall" ? "none" : "var(--plan-selected)"}
                stroke="var(--plan-selected)"
                strokeWidth={2 / zoom}
              />
            </g>
          ) : null}
        </g>
      </svg>

      <p id="plan-help" className="sr-only">
        Use the wall tool and click to place corners; press Escape to stop drawing. In select mode, Tab moves
        between furniture, arrow keys nudge the selected piece, R rotates it and Delete removes it.
      </p>

      {plan.walls.length === 0 && !readOnly && tool !== "wall" ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-xs rounded-ui-xl border border-border bg-surface/95 px-5 py-4 text-center shadow-ui-md backdrop-blur">
            <p className="text-sm font-semibold">Start with some walls</p>
            <p className="mt-1 text-[13px] leading-relaxed text-text-muted">
              Pick the <strong className="font-semibold text-text">wall tool</strong> below and click to place corners,
              or add a ready-made room.
            </p>
          </div>
        </div>
      ) : null}

      <div className="absolute right-3 bottom-3 flex flex-col overflow-hidden rounded-ui-lg border border-border bg-surface/95 shadow-ui-md backdrop-blur">
        {[
          { label: "Zoom in", Icon: PlusIcon, onClick: () => zoomAt(1.25) },
          { label: "Zoom out", Icon: MinusIcon, onClick: () => zoomAt(0.8) },
          { label: "Fit plan to view", Icon: FitIcon, onClick: () => setView(fitView(plan, size.width, size.height)) },
        ].map(({ label, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            className="flex size-9 items-center justify-center text-text-muted transition-colors not-last:border-b not-last:border-border hover:bg-surface-muted hover:text-text"
            aria-label={label}
            title={label}
            onClick={onClick}
          >
            <Icon size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}

