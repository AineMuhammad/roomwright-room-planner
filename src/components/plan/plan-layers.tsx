import { memo } from "react";
import { getCatalogItem } from "@/lib/catalog/catalog";
import {
  add,
  perpendicular,
  pointAlongWall,
  resolveWalls,
  scale,
  sub,
  wallAngle,
  wallDirection,
  wallFootprint,
  wallLength,
  type ResolvedWall,
} from "@/lib/plan/geometry";
import type { Room } from "@/lib/plan/rooms";
import type { FurnitureItem, LengthUnit, Opening, Plan, Vec2 } from "@/lib/plan/types";
import { formatArea, formatLength } from "@/lib/plan/units";

export const pts = (list: Vec2[]) => list.map((p) => `${p.x},${p.y}`).join(" ");
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** Keeps text upright: flips angles that would render upside down. */
function readableAngle(degrees: number) {
  const a = ((degrees % 360) + 360) % 360;
  return a > 90 && a <= 270 ? a - 180 : a;
}

export const RoomsLayer = memo(function RoomsLayer({
  rooms,
  unit,
  zoom,
}: {
  rooms: Room[];
  unit: LengthUnit;
  zoom: number;
}) {
  return (
    <g>
      {rooms.map((room) => (
        <g key={room.key}>
          <polygon points={pts(room.polygon)} fill="var(--plan-room)" />
          <text
            x={room.centroid.x}
            y={room.centroid.y}
            fontSize={12 / zoom}
            fontWeight={600}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="var(--plan-dimension)"
            strokeWidth={4 / zoom}
            className="plan-label select-none"
          >
            {formatArea(room.area, unit)}
          </text>
        </g>
      ))}
    </g>
  );
});

export const WallsLayer = memo(function WallsLayer({
  plan,
  selectedId,
  interactive,
}: {
  plan: Plan;
  selectedId: string | null;
  interactive: boolean;
}) {
  const walls = resolveWalls(plan);
  return (
    <g>
      {walls.map((wall) => (
        <polygon
          key={wall.id}
          data-kind={interactive ? "wall" : undefined}
          data-id={wall.id}
          data-testid="plan-wall"
          points={pts(wallFootprint(wall))}
          fill={wall.id === selectedId ? "var(--plan-selected)" : "var(--plan-wall)"}
        />
      ))}
      {plan.vertices.map((v) => {
        const thickness = Math.max(
          0,
          ...plan.walls.filter((w) => w.a === v.id || w.b === v.id).map((w) => w.thickness),
        );
        return <circle key={v.id} cx={v.x} cy={v.y} r={thickness / 2} fill="var(--plan-wall)" pointerEvents="none" />;
      })}
    </g>
  );
});

export const OpeningsLayer = memo(function OpeningsLayer({
  plan,
  selectedId,
  interactive,
}: {
  plan: Plan;
  selectedId: string | null;
  interactive: boolean;
}) {
  const walls = new Map(resolveWalls(plan).map((w) => [w.id, w]));
  return (
    <g>
      {plan.openings.map((opening) => {
        const wall = walls.get(opening.wallId);
        return wall ? (
          <OpeningShape
            key={opening.id}
            wall={wall}
            opening={opening}
            selected={opening.id === selectedId}
            interactive={interactive}
          />
        ) : null;
      })}
    </g>
  );
});

export function OpeningShape({
  wall,
  opening,
  selected = false,
  interactive = false,
  ghost = false,
}: {
  wall: ResolvedWall;
  opening: Pick<Opening, "id" | "kind" | "offset" | "width">;
  selected?: boolean;
  interactive?: boolean;
  ghost?: boolean;
}) {
  const center = pointAlongWall(wall, opening.offset);
  const angle = toDegrees(wallAngle(wall));
  const half = opening.width / 2;
  const t = wall.thickness;
  const stroke = ghost ? "var(--plan-selected)" : selected ? "var(--plan-selected)" : "var(--plan-wall)";
  return (
    <g
      transform={`translate(${center.x} ${center.y}) rotate(${angle})`}
      data-kind={interactive ? "opening" : undefined}
      data-id={opening.id}
      data-testid={ghost ? undefined : `plan-${opening.kind}`}
      opacity={ghost ? 0.6 : 1}
    >
      <rect x={-half} y={-t / 2 - 0.01} width={opening.width} height={t + 0.02} fill="var(--plan-opening)" stroke={stroke} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      {opening.kind === "door" ? (
        <path
          d={`M ${-half} ${t / 2} L ${-half} ${t / 2 + opening.width} A ${opening.width} ${opening.width} 0 0 0 ${half} ${t / 2}`}
          fill="none"
          stroke={stroke}
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
      ) : (
        <line x1={-half} x2={half} y1={0} y2={0} stroke={stroke} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      )}
    </g>
  );
}

export const DimensionsLayer = memo(function DimensionsLayer({
  plan,
  unit,
  zoom,
  center,
}: {
  plan: Plan;
  unit: LengthUnit;
  zoom: number;
  center: Vec2;
}) {
  return (
    <g pointerEvents="none">
      {resolveWalls(plan).map((wall) => {
        const mid = scale(add(wall.start, wall.end), 0.5);
        let normal = perpendicular(wallDirection(wall));
        // Put labels on the side facing away from the middle of the plan (usually outside).
        const toCenter = sub(center, mid);
        if (normal.x * toCenter.x + normal.y * toCenter.y > 0) normal = scale(normal, -1);
        const at = add(mid, scale(normal, wall.thickness / 2 + 14 / zoom));
        return (
          <text
            key={wall.id}
            x={at.x}
            y={at.y}
            fontSize={11 / zoom}
            fontWeight={500}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="var(--plan-dimension)"
            strokeWidth={3 / zoom}
            transform={`rotate(${readableAngle(toDegrees(wallAngle(wall)))} ${at.x} ${at.y})`}
            data-testid="wall-dimension"
            className="plan-label select-none"
          >
            {formatLength(wallLength(wall), unit)}
          </text>
        );
      })}
    </g>
  );
});

export const ItemsLayer = memo(function ItemsLayer({
  items,
  selectedId,
  blocked,
  zoom,
  interactive,
  onFocusItem,
}: {
  items: FurnitureItem[];
  selectedId: string | null;
  blocked: boolean;
  zoom: number;
  interactive: boolean;
  onFocusItem?: (id: string) => void;
}) {
  // Wall-mounted items are drawn last so they stay visible above floor furniture.
  const ordered = [...items].sort(
    (a, b) => Number(getCatalogItem(a.catalogId)?.placement === "wall") - Number(getCatalogItem(b.catalogId)?.placement === "wall"),
  );
  return (
    <g>
      {ordered.map((item) => {
        const entry = getCatalogItem(item.catalogId);
        if (!entry) return null;
        const selected = item.id === selectedId;
        const { width: w, depth: d } = entry.dimensions;
        const stroke = selected ? (blocked ? "var(--plan-invalid)" : "var(--plan-selected)") : "var(--plan-item-stroke)";
        const showLabel = entry.collides && entry.placement === "floor" && Math.min(w, d) * zoom > 26 && w * zoom > 50;
        return (
          <g
            key={item.id}
            transform={`translate(${item.x} ${item.y}) rotate(${toDegrees(item.rotation)})`}
            data-kind={interactive ? "item" : undefined}
            data-id={item.id}
            data-testid="plan-item"
            data-catalog-id={item.catalogId}
            tabIndex={interactive ? 0 : undefined}
            role={interactive ? "button" : undefined}
            aria-label={interactive ? `${entry.name}${selected ? " (selected)" : ""}` : undefined}
            aria-pressed={interactive ? selected : undefined}
            onFocus={interactive ? () => onFocusItem?.(item.id) : undefined}
            className="outline-none"
          >
            <rect
              x={-w / 2}
              y={-d / 2}
              width={w}
              height={d}
              rx={Math.min(0.06, Math.min(w, d) * 0.1)}
              fill={entry.collides ? "var(--plan-item)" : "transparent"}
              fillOpacity={entry.placement === "wall" ? 0.85 : 1}
              stroke={stroke}
              strokeWidth={selected ? 2 : 1}
              strokeDasharray={entry.collides ? undefined : "4 3"}
              vectorEffect="non-scaling-stroke"
            />
            {/* Front edge marker */}
            <line x1={-w / 2 + 0.03} x2={w / 2 - 0.03} y1={d / 2 - 0.02} y2={d / 2 - 0.02} stroke={stroke} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            {showLabel ? (
              <text
                fontSize={10 / zoom}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="var(--color-text-subtle)"
                fontWeight={500}
                transform={`rotate(${readableAngle(toDegrees(item.rotation)) - toDegrees(item.rotation)})`}
                className="pointer-events-none select-none"
              >
                {entry.name}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
});
