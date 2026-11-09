import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Finish = { color: string; roughness?: number; metalness?: number };

export const FINISHES = {
  fabric: { color: "#8a9099", roughness: 0.95 },
  fabricWarm: { color: "#b8a487", roughness: 0.95 },
  cushion: { color: "#a2a8b0", roughness: 0.95 },
  oak: { color: "#c39a6b", roughness: 0.7 },
  walnut: { color: "#5b4030", roughness: 0.65 },
  white: { color: "#f0efeb", roughness: 0.6 },
  charcoal: { color: "#2e3033", roughness: 0.6 },
  metal: { color: "#b4b8bc", roughness: 0.35, metalness: 0.4 },
  brass: { color: "#c4a25a", roughness: 0.35, metalness: 0.45 },
  ceramic: { color: "#f7f7f5", roughness: 0.15 },
  screen: { color: "#1b1f26", roughness: 0.12, metalness: 0.2 },
  water: { color: "#cfe3ea", roughness: 0.05 },
  mirror: { color: "#c9d6dc", roughness: 0.08, metalness: 0.5 },
  leaf: { color: "#4f7a3a", roughness: 0.8 },
  terracotta: { color: "#b86a4a", roughness: 0.85 },
  linen: { color: "#e9e3d7", roughness: 0.95 },
  blanket: { color: "#6d8299", roughness: 0.95 },
  rug: { color: "#b8ad9c", roughness: 1 },
  rugAccent: { color: "#7d705f", roughness: 1 },
  artA: { color: "#d98e5f", roughness: 0.8 },
  artB: { color: "#4d6b8a", roughness: 0.8 },
  stone: { color: "#d9d6d0", roughness: 0.3 },
  lampShade: { color: "#efe6d2", roughness: 0.9 },
} satisfies Record<string, Finish>;

export type FinishName = keyof typeof FINISHES;
type Vec3 = [number, number, number];

/**
 * Tiny modelling DSL used to author the bundled furniture. Every model is built
 * around a bottom-centre origin with its front facing +z, then merged into one
 * mesh per finish so each model costs only a few draw calls when instanced.
 */
export class ModelBuilder {
  private parts: { geometry: THREE.BufferGeometry; finish: FinishName }[] = [];

  /** Adds a box whose bottom face centre sits at `at`. */
  box(finish: FinishName, size: Vec3, at: Vec3) {
    const geometry = new THREE.BoxGeometry(...size);
    geometry.translate(at[0], at[1] + size[1] / 2, at[2]);
    return this.add(finish, geometry);
  }

  /** Adds a vertical cylinder whose bottom centre sits at `at`. */
  cylinder(finish: FinishName, radiusTop: number, radiusBottom: number, height: number, at: Vec3, segments = 24) {
    const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
    geometry.translate(at[0], at[1] + height / 2, at[2]);
    return this.add(finish, geometry);
  }

  /** Adds a cylinder lying along the z axis, e.g. a round disc facing the front. */
  disc(finish: FinishName, radius: number, thickness: number, center: Vec3, segments = 40) {
    const geometry = new THREE.CylinderGeometry(radius, radius, thickness, segments);
    geometry.rotateX(Math.PI / 2);
    geometry.translate(...center);
    return this.add(finish, geometry);
  }

  sphere(finish: FinishName, radius: number, center: Vec3, squash: Vec3 = [1, 1, 1]) {
    const geometry = new THREE.SphereGeometry(radius, 20, 14);
    geometry.scale(...squash);
    geometry.translate(...center);
    return this.add(finish, geometry);
  }

  /** Four legs inset from the footprint corners. */
  legs(finish: FinishName, width: number, depth: number, height: number, inset: number, radius = 0.02) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this.cylinder(finish, radius, radius * 0.8, height, [sx * (width / 2 - inset), 0, sz * (depth / 2 - inset)], 12);
      }
    }
    return this;
  }

  add(finish: FinishName, geometry: THREE.BufferGeometry) {
    this.parts.push({ geometry: geometry.index ? geometry.toNonIndexed() : geometry, finish });
    return this;
  }

  toScene(name: string): THREE.Scene {
    const scene = new THREE.Scene();
    scene.name = name;
    const byFinish = new Map<FinishName, THREE.BufferGeometry[]>();
    for (const part of this.parts) {
      const list = byFinish.get(part.finish) ?? [];
      list.push(part.geometry);
      byFinish.set(part.finish, list);
    }
    for (const [finish, geometries] of byFinish) {
      const merged = mergeGeometries(geometries, false);
      if (!merged) throw new Error(`Could not merge ${finish} parts of ${name}`);
      const def: Finish = FINISHES[finish];
      const material = new THREE.MeshStandardMaterial({
        name: finish,
        color: def.color,
        roughness: def.roughness ?? 0.7,
        metalness: def.metalness ?? 0,
      });
      const mesh = new THREE.Mesh(mergeVertices(merged), material);
      mesh.name = `${name}-${finish}`;
      scene.add(mesh);
    }
    return scene;
  }
}
