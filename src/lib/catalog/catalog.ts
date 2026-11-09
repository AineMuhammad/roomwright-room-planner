import manifestJson from "@/catalog/manifest.json";
import { catalogManifestSchema, type CatalogItem, type CatalogManifest } from "./schema";

export const catalog: CatalogManifest = catalogManifestSchema.parse(manifestJson);

const byId = new Map(catalog.items.map((item) => [item.id, item]));

export function getCatalogItem(id: string): CatalogItem | undefined {
  return byId.get(id);
}

export type CatalogLookup = (id: string) => CatalogItem | undefined;
