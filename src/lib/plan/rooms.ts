import { polygonArea, polygonCentroid, vertexMap } from "./geometry";
import type { Plan, Vec2 } from "./types";

export type Room = {
  /** Stable key derived from the vertex ids that bound the room. */
  key: string;
  vertexIds: string[];
  polygon: Vec2[];
  area: number;
  centroid: Vec2;
};

const MIN_ROOM_AREA = 0.05;

/**
 * Finds enclosed rooms by tracing the faces of the planar wall graph. At each
 * vertex we turn onto the next edge clockwise from the one we arrived on, which
 * walks every bounded face counter-clockwise (positive area) and every outer
 * boundary clockwise, so only positive faces are kept.
 */
export function detectRooms(plan: Pick<Plan, "vertices" | "walls">): Room[] {
  const vertices = vertexMap(plan);
  const neighbours = new Map<string, string[]>();
  for (const wall of plan.walls) {
    if (!vertices.has(wall.a) || !vertices.has(wall.b) || wall.a === wall.b) continue;
    link(neighbours, wall.a, wall.b);
    link(neighbours, wall.b, wall.a);
  }

  const angleFrom = (from: string, to: string) => {
    const a = vertices.get(from)!;
    const b = vertices.get(to)!;
    return Math.atan2(b.y - a.y, b.x - a.x);
  };
  for (const [id, list] of neighbours) {
    list.sort((p, q) => angleFrom(id, p) - angleFrom(id, q));
  }

  const visited = new Set<string>();
  const rooms: Room[] = [];
  for (const [start, list] of neighbours) {
    for (const next of list) {
      if (visited.has(`${start}>${next}`)) continue;
      const face = traceFace(start, next, neighbours, visited);
      if (!face) continue;
      const polygon = face.map((id) => {
        const v = vertices.get(id)!;
        return { x: v.x, y: v.y };
      });
      const area = polygonArea(polygon);
      if (area < MIN_ROOM_AREA) continue;
      rooms.push({
        key: [...face].sort().join("|"),
        vertexIds: face,
        polygon,
        area,
        centroid: polygonCentroid(polygon),
      });
    }
  }
  return rooms;
}

function link(map: Map<string, string[]>, from: string, to: string) {
  const list = map.get(from) ?? [];
  if (!list.includes(to)) list.push(to);
  map.set(from, list);
}

function traceFace(
  start: string,
  next: string,
  neighbours: Map<string, string[]>,
  visited: Set<string>,
): string[] | null {
  const face: string[] = [];
  let from = start;
  let to = next;
  const limit = neighbours.size * 4 + 4;
  for (let steps = 0; steps < limit; steps++) {
    visited.add(`${from}>${to}`);
    face.push(from);
    const around = neighbours.get(to)!;
    const back = around.indexOf(from);
    const turn = around[(back - 1 + around.length) % around.length]!;
    from = to;
    to = turn;
    if (from === start && to === next) return face.length >= 3 ? face : null;
  }
  return null;
}
