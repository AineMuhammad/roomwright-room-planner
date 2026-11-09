import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { pointAlongWall, resolveWalls, wallAngle, wallLength, type ResolvedWall } from "@/lib/plan/geometry";
import { wallPieces } from "@/lib/plan/openings";
import type { Room } from "@/lib/plan/rooms";
import type { Plan } from "@/lib/plan/types";

/**
 * Replaces box UVs with world-space ones (1 unit = 1 metre), so procedural
 * textures keep a constant scale across walls and pieces of any size.
 */
function applyWorldUVs(geometry: THREE.BufferGeometry) {
  const position = geometry.getAttribute("position");
  const normal = geometry.getAttribute("normal");
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    const nz = Math.abs(normal.getZ(i));
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const [u, v] = ny >= nx && ny >= nz ? [x, z] : nx >= nz ? [z, y] : [x, y];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** A box spanning [u0,u1] along the wall and [v0,v1] in height, centred on the wall's thickness. */
function wallBox(wall: ResolvedWall, u0: number, u1: number, v0: number, v1: number, depth: number, inset = 0) {
  const box = new THREE.BoxGeometry(u1 - u0, v1 - v0, depth).toNonIndexed();
  const mid = pointAlongWall(wall, (u0 + u1) / 2);
  box.rotateY(-wallAngle(wall));
  box.translate(mid.x, (v0 + v1) / 2 + inset, mid.y);
  return box;
}

function vertexDegrees(plan: Plan) {
  const degree = new Map<string, number>();
  for (const w of plan.walls) for (const v of [w.a, w.b]) degree.set(v, (degree.get(v) ?? 0) + 1);
  return degree;
}

/** All walls as one mesh with holes for doors and windows. */
export function buildWallGeometry(plan: Plan): THREE.BufferGeometry | null {
  const degree = vertexDegrees(plan);
  const boxes: THREE.BufferGeometry[] = [];
  for (const wall of resolveWalls(plan)) {
    const openings = plan.openings.filter((o) => o.wallId === wall.id);
    // Extend into shared corners so joints are closed.
    const extendStart = (degree.get(wall.a) ?? 0) > 1 ? wall.thickness / 2 : 0;
    const extendEnd = (degree.get(wall.b) ?? 0) > 1 ? wall.thickness / 2 : 0;
    for (const piece of wallPieces(wallLength(wall), wall.height, openings, extendStart, extendEnd)) {
      boxes.push(wallBox(wall, piece.u0, piece.u1, piece.v0, piece.v1, wall.thickness));
    }
  }
  if (boxes.length === 0) return null;
  const merged = mergeGeometries(boxes);
  applyWorldUVs(merged);
  return merged;
}

export type OpeningGeometry = {
  frames: THREE.BufferGeometry | null;
  doors: THREE.BufferGeometry | null;
  glass: THREE.BufferGeometry | null;
};

const FRAME = 0.05;

/** Frames, open door leaves and window panes for every opening. */
export function buildOpeningGeometry(plan: Plan): OpeningGeometry {
  const walls = new Map(resolveWalls(plan).map((w) => [w.id, w]));
  const frames: THREE.BufferGeometry[] = [];
  const doors: THREE.BufferGeometry[] = [];
  const glass: THREE.BufferGeometry[] = [];

  for (const o of plan.openings) {
    const wall = walls.get(o.wallId);
    if (!wall) continue;
    const left = o.offset - o.width / 2;
    const right = o.offset + o.width / 2;
    const top = o.sill + o.height;
    const depth = wall.thickness + 0.02;
    frames.push(wallBox(wall, left, left + FRAME, o.sill, top, depth));
    frames.push(wallBox(wall, right - FRAME, right, o.sill, top, depth));
    frames.push(wallBox(wall, left, right, top - FRAME, top, depth));

    if (o.kind === "window") {
      frames.push(wallBox(wall, left, right, o.sill, o.sill + FRAME, depth + 0.04));
      frames.push(wallBox(wall, o.offset - 0.015, o.offset + 0.015, o.sill, top, 0.04));
      glass.push(wallBox(wall, left + FRAME, right - FRAME, o.sill + FRAME, top - FRAME, 0.01));
    } else {
      // Door leaf swung open by 80° around its hinge at the left jamb.
      const leafWidth = o.width - FRAME * 2;
      const leaf = new THREE.BoxGeometry(leafWidth, o.height - FRAME, 0.04).toNonIndexed();
      leaf.translate(leafWidth / 2, (o.height - FRAME) / 2, 0);
      leaf.rotateY(-((80 * Math.PI) / 180));
      leaf.rotateY(-wallAngle(wall));
      const hinge = pointAlongWall(wall, left + FRAME);
      leaf.translate(hinge.x, o.sill, hinge.y);
      doors.push(leaf);
    }
  }
  const merge = (list: THREE.BufferGeometry[]) => (list.length ? mergeGeometries(list) : null);
  return { frames: merge(frames), doors: merge(doors), glass: merge(glass) };
}

/** Flat floor polygon for a room, with UVs in metres. */
export function buildFloorGeometry(room: Room): THREE.BufferGeometry {
  const shape = new THREE.Shape(room.polygon.map((p) => new THREE.Vector2(p.x, -p.y)));
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}
