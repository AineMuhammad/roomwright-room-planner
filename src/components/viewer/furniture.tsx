"use client";

import { useGLTF } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getCatalogItem } from "@/lib/catalog/catalog";
import type { CatalogItem } from "@/lib/catalog/schema";
import type { FurnitureItem } from "@/lib/plan/types";

type Part = { geometry: THREE.BufferGeometry; material: THREE.Material; matrix: THREE.Matrix4 };

/**
 * Flattens a model into its meshes, each with a matrix that scales the whole
 * model to the catalog's real-world dimensions and puts its origin at the
 * bottom centre. This lets any third-party model be dropped into the catalog.
 */
function extractParts(scene: THREE.Object3D, entry: CatalogItem): Part[] {
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const { width, height, depth } = entry.dimensions;
  const normalize = new THREE.Matrix4()
    .makeScale(width / (size.x || 1), height / (size.y || 1), depth / (size.z || 1))
    .multiply(
      new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2),
    );
  const parts: Part[] = [];
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    parts.push({
      geometry: mesh.geometry,
      material: mesh.material as THREE.Material,
      matrix: normalize.clone().multiply(mesh.matrixWorld),
    });
  });
  return parts;
}

const scratch = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const yAxis = new THREE.Vector3(0, 1, 0);
const one = new THREE.Vector3(1, 1, 1);

/** World matrix for an item: plan (x, y) → 3D (x, z), plan rotation → negative yaw. */
export function itemMatrix(item: FurnitureItem, entry: CatalogItem, target = new THREE.Matrix4()) {
  rotation.setFromAxisAngle(yAxis, -item.rotation);
  return target.compose(new THREE.Vector3(item.x, entry.elevation, item.y), rotation, one);
}

function InstancedPart({
  part,
  items,
  entry,
  shadows,
  onItemPointerDown,
}: {
  part: Part;
  items: FurnitureItem[];
  entry: CatalogItem;
  shadows: boolean;
  onItemPointerDown?: (id: string, event: ThreeEvent<PointerEvent>) => void;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  // Capacity grows in powers of two so adding one item doesn't rebuild the mesh.
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(items.length, 1)));

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((item, index) => {
      mesh.setMatrixAt(index, itemMatrix(item, entry, scratch).multiply(part.matrix));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    invalidate();
  }, [items, entry, part, capacity, invalidate]);

  return (
    <instancedMesh
      key={capacity}
      ref={ref}
      args={[part.geometry, part.material, capacity]}
      castShadow={shadows}
      receiveShadow={shadows}
      onPointerDown={(event) => {
        const item = event.instanceId === undefined ? undefined : items[event.instanceId];
        if (item && onItemPointerDown) onItemPointerDown(item.id, event);
      }}
    />
  );
}

function ModelInstances({
  entry,
  items,
  shadows,
  onItemPointerDown,
}: {
  entry: CatalogItem;
  items: FurnitureItem[];
  shadows: boolean;
  onItemPointerDown?: (id: string, event: ThreeEvent<PointerEvent>) => void;
}) {
  const gltf = useGLTF(entry.model, false);
  const parts = useMemo(() => extractParts(gltf.scene, entry), [gltf, entry]);
  return parts.map((part, index) => (
    <InstancedPart key={index} part={part} items={items} entry={entry} shadows={shadows} onItemPointerDown={onItemPointerDown} />
  ));
}

/** Renders all placed furniture with one instanced mesh per model part. */
export function Furniture({
  items,
  shadows,
  onItemPointerDown,
}: {
  items: FurnitureItem[];
  shadows: boolean;
  onItemPointerDown?: (id: string, event: ThreeEvent<PointerEvent>) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, FurnitureItem[]>();
    for (const item of items) {
      const list = map.get(item.catalogId) ?? [];
      list.push(item);
      map.set(item.catalogId, list);
    }
    return [...map.entries()];
  }, [items]);

  return groups.map(([catalogId, group]) => {
    const entry = getCatalogItem(catalogId);
    if (!entry) return null;
    return (
      <Suspense key={catalogId} fallback={null}>
        <ModelInstances entry={entry} items={group} shadows={shadows} onItemPointerDown={onItemPointerDown} />
      </Suspense>
    );
  });
}

/** Outline box around the selected item; red while a drag is blocked. */
export function SelectionBox({ item, blocked }: { item: FurnitureItem; blocked: boolean }) {
  const entry = getCatalogItem(item.catalogId);
  const geometry = useMemo(() => {
    if (!entry) return null;
    const { width, height, depth } = entry.dimensions;
    const box = new THREE.BoxGeometry(width + 0.04, height + 0.04, depth + 0.04);
    box.translate(0, height / 2, 0);
    return new THREE.EdgesGeometry(box);
  }, [entry]);
  const matrix = useMemo(() => (entry ? itemMatrix(item, entry) : null), [item, entry]);
  if (!geometry || !matrix) return null;
  return (
    <lineSegments geometry={geometry} matrix={matrix} matrixAutoUpdate={false} layers={1} renderOrder={10}>
      <lineBasicMaterial color={blocked ? "#d92d20" : "#2563eb"} depthTest={false} transparent />
    </lineSegments>
  );
}
