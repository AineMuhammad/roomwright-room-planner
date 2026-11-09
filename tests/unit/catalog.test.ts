import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/catalog/catalog";

describe("catalog manifest", () => {
  it("ships at least 20 items with unique ids", () => {
    expect(catalog.items.length).toBeGreaterThanOrEqual(20);
    expect(new Set(catalog.items.map((i) => i.id)).size).toBe(catalog.items.length);
  });

  it("only uses declared categories", () => {
    for (const item of catalog.items) expect(catalog.categories).toContain(item.category);
  });

  it.each(catalog.items.map((i) => [i.id, i] as const))("%s has its model and thumbnail on disk", (_, item) => {
    expect(existsSync(path.join("public", item.model))).toBe(true);
    expect(existsSync(path.join("public", item.thumbnail))).toBe(true);
  });

  it("mounts wall items above the floor", () => {
    for (const item of catalog.items.filter((i) => i.placement === "wall")) {
      expect(item.elevation).toBeGreaterThan(0);
    }
  });
});
