import { getCatalogItem } from "@/lib/catalog/catalog";
import { bodyCorners, itemBody } from "@/lib/furniture/collision";
import { boundsOf, resolveWalls, wallFootprint } from "@/lib/plan/geometry";
import { detectRooms } from "@/lib/plan/rooms";
import type { Plan } from "@/lib/plan/types";

const points = (pts: { x: number; y: number }[]) => pts.map((p) => `${p.x},${p.y}`).join(" ");

/** Static, non-interactive plan drawing used for design cards. */
export function PlanPreview({ plan, className = "" }: { plan: Plan; className?: string }) {
  const walls = resolveWalls(plan);
  const bounds = boundsOf(walls.flatMap((w) => [w.start, w.end]).concat(plan.items.map((i) => ({ x: i.x, y: i.y }))));
  if (!bounds) {
    return (
      <div className={`flex items-center justify-center text-sm text-text-muted ${className}`}>Empty plan</div>
    );
  }
  const pad = 0.6;
  const viewBox = `${bounds.minX - pad} ${bounds.minY - pad} ${bounds.maxX - bounds.minX + pad * 2} ${bounds.maxY - bounds.minY + pad * 2}`;
  return (
    <svg viewBox={viewBox} className={className} preserveAspectRatio="xMidYMid meet" aria-hidden>
      {detectRooms(plan).map((room) => (
        <polygon key={room.key} points={points(room.polygon)} fill="var(--plan-room)" />
      ))}
      {plan.items.map((item) => {
        const entry = getCatalogItem(item.catalogId);
        if (!entry) return null;
        return (
          <polygon
            key={item.id}
            points={points(bodyCorners(itemBody(item, entry)))}
            fill="var(--plan-item)"
            stroke="var(--plan-item-stroke)"
            strokeWidth={0.03}
          />
        );
      })}
      {walls.map((wall) => (
        <polygon key={wall.id} points={points(wallFootprint(wall))} fill="var(--plan-wall)" />
      ))}
    </svg>
  );
}
