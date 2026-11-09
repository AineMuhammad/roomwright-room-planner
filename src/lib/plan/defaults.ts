import type { Opening, OpeningKind, Plan } from "./types";

export const DEFAULT_WALL_THICKNESS = 0.15;
export const DEFAULT_WALL_HEIGHT = 2.7;

export const OPENING_PRESETS: Record<OpeningKind, Pick<Opening, "width" | "height" | "sill">> = {
  door: { width: 0.9, height: 2.1, sill: 0 },
  window: { width: 1.2, height: 1.2, sill: 0.9 },
};

export function emptyPlan(): Plan {
  return {
    version: 1,
    vertices: [],
    walls: [],
    openings: [],
    items: [],
    floorMaterial: "oak",
    wallMaterial: "white",
  };
}
