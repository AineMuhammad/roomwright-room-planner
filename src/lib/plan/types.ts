/**
 * Plan coordinates are metres on a flat plane. Plan `x` maps to 3D `x` and plan
 * `y` maps to 3D `z`, so the 2D editor (SVG, y pointing down) and the 3D scene
 * share one coordinate system.
 */
export type Vec2 = { x: number; y: number };

export type Vertex = Vec2 & { id: string };

export type Wall = {
  id: string;
  a: string;
  b: string;
  thickness: number;
  height: number;
};

export type OpeningKind = "door" | "window";

export type Opening = {
  id: string;
  wallId: string;
  kind: OpeningKind;
  /** Distance from the wall's `a` vertex to the opening centre, in metres. */
  offset: number;
  width: number;
  height: number;
  /** Height of the bottom edge above the floor. Doors use 0. */
  sill: number;
};

export type FurnitureItem = {
  id: string;
  catalogId: string;
  x: number;
  y: number;
  /** Radians, counter-clockwise in plan space (see `rotateLocal`). */
  rotation: number;
};

export type Plan = {
  version: 1;
  vertices: Vertex[];
  walls: Wall[];
  openings: Opening[];
  items: FurnitureItem[];
  floorMaterial: string;
  wallMaterial: string;
};

export type LengthUnit = "metric" | "imperial";
