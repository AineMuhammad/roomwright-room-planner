/**
 * Generates the bundled CC0 furniture models (public/models/*.glb) from the
 * designs in furniture.ts at the dimensions listed in the catalog manifest.
 * Catalog items without a design (e.g. downloaded models) are skipped.
 * Usage: pnpm assets:models
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { catalogManifestSchema } from "../../src/lib/catalog/schema";
import { DESIGNS } from "./furniture";
import { ModelBuilder } from "./model-builder";

// GLTFExporter reads its binary output through FileReader, which Node lacks.
class NodeFileReader {
  result: ArrayBuffer | null = null;
  onloadend: (() => void) | null = null;
  readAsArrayBuffer(blob: Blob) {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }
}
Object.assign(globalThis, { FileReader: NodeFileReader });

const root = path.resolve(import.meta.dirname, "../..");
const manifest = catalogManifestSchema.parse(
  JSON.parse(await readFile(path.join(root, "src/catalog/manifest.json"), "utf8")),
);

const exporter = new GLTFExporter();
for (const item of manifest.items) {
  const design = DESIGNS[item.id];
  if (!design) {
    // Items backed by third-party models have no procedural design; leave their files alone.
    console.log(`- ${item.model} (no procedural design, skipped)`);
    continue;
  }
  const builder = new ModelBuilder();
  design(builder, item.dimensions);
  const scene = builder.toScene(item.id);

  const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
  const { width, height, depth } = item.dimensions;
  const drift = Math.max(Math.abs(size.x - width), Math.abs(size.y - height), Math.abs(size.z - depth));
  if (drift > 0.25) console.warn(`${item.id}: model bounds ${size.toArray()} differ from manifest dimensions`);

  const glb = (await exporter.parseAsync(scene, { binary: true })) as ArrayBuffer;
  const file = path.join(root, "public", item.model);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, Buffer.from(glb));
  console.log(`✓ ${item.model} (${(glb.byteLength / 1024).toFixed(1)} KB)`);
}
