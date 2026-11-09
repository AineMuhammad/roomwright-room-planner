/**
 * Surface finishes offered in the editor. Textures are generated procedurally
 * at runtime (see components/viewer/textures.ts), so there are no image assets
 * to license. Add an entry here and a matching pattern there to add a finish.
 */
export type FloorPattern = "planks" | "tiles" | "concrete" | "carpet";
export type WallPattern = "paint" | "brick";

export type MaterialDefinition<P extends string> = {
  id: string;
  name: string;
  pattern: P;
  /** Base colour, also used as the swatch and in low quality mode. */
  color: string;
  /** Secondary colour for grout, seams or grain. */
  accent: string;
  roughness: number;
};

export const FLOOR_MATERIALS: MaterialDefinition<FloorPattern>[] = [
  { id: "oak", name: "Oak planks", pattern: "planks", color: "#c89f6d", accent: "#a87f4f", roughness: 0.7 },
  { id: "walnut", name: "Walnut planks", pattern: "planks", color: "#6f4b33", accent: "#553723", roughness: 0.65 },
  { id: "tile", name: "White tile", pattern: "tiles", color: "#e9e7e2", accent: "#b9b5ad", roughness: 0.35 },
  { id: "slate", name: "Slate tile", pattern: "tiles", color: "#5d6266", accent: "#3f4346", roughness: 0.6 },
  { id: "concrete", name: "Polished concrete", pattern: "concrete", color: "#a3a19c", accent: "#8b8984", roughness: 0.5 },
  { id: "carpet", name: "Grey carpet", pattern: "carpet", color: "#8d8f94", accent: "#7c7e83", roughness: 1 },
];

export const WALL_MATERIALS: MaterialDefinition<WallPattern>[] = [
  { id: "white", name: "Warm white", pattern: "paint", color: "#f1eee8", accent: "#e4e0d8", roughness: 0.9 },
  { id: "greige", name: "Greige", pattern: "paint", color: "#cfc6b8", accent: "#c2b8a9", roughness: 0.9 },
  { id: "sage", name: "Sage", pattern: "paint", color: "#a9b8a0", accent: "#9aaa91", roughness: 0.9 },
  { id: "navy", name: "Navy", pattern: "paint", color: "#34435e", accent: "#2b3850", roughness: 0.85 },
  { id: "terracotta", name: "Terracotta", pattern: "paint", color: "#c27a5b", accent: "#b36c4f", roughness: 0.9 },
  { id: "brick", name: "Exposed brick", pattern: "brick", color: "#9c5a43", accent: "#d9cfc2", roughness: 0.95 },
];

export function floorMaterial(id: string) {
  return FLOOR_MATERIALS.find((m) => m.id === id) ?? FLOOR_MATERIALS[0]!;
}

export function wallMaterial(id: string) {
  return WALL_MATERIALS.find((m) => m.id === id) ?? WALL_MATERIALS[0]!;
}
