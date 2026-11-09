import { z } from "zod";

const metres = z.number().positive().max(20);

export const catalogItemSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "ids are lowercase kebab-case"),
  name: z.string().min(1).max(80),
  category: z.string().min(1).max(40),
  /** Unit price in the manifest currency, e.g. 249.99. */
  price: z.number().nonnegative(),
  dimensions: z.object({ width: metres, depth: metres, height: metres }),
  /** Path under /public to a .glb model. The model is scaled to `dimensions` at load time. */
  model: z.string().regex(/^\/.+\.glb$/),
  thumbnail: z.string().regex(/^\/.+\.(png|webp|jpg)$/),
  /** Floor items stand on the floor; wall items hang flush on the nearest wall. */
  placement: z.enum(["floor", "wall"]).default("floor"),
  /** Height of the item's bottom edge above the floor. */
  elevation: z.number().min(0).max(5).default(0),
  /** Rugs and similar flat items can sit under other furniture. */
  collides: z.boolean().default(true),
});

export const catalogManifestSchema = z.object({
  currency: z.string().length(3),
  categories: z.array(z.string().min(1)).min(1),
  items: z.array(catalogItemSchema).min(1),
});

export type CatalogItem = z.infer<typeof catalogItemSchema>;
export type CatalogManifest = z.infer<typeof catalogManifestSchema>;
