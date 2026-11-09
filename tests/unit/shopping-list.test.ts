import { describe, expect, it } from "vitest";
import type { CatalogItem } from "@/lib/catalog/schema";
import { fileSlug } from "@/lib/export/download";
import { buildShoppingList, formatMoney, shoppingListCsv } from "@/lib/export/shopping-list";

const entries: Record<string, CatalogItem> = {
  chair: {
    id: "chair",
    name: "Chair, \"Classic\"",
    category: "Dining",
    price: 19.99,
    dimensions: { width: 0.5, depth: 0.5, height: 0.9 },
    model: "/models/chair.glb",
    thumbnail: "/thumbnails/chair.png",
    placement: "floor",
    elevation: 0,
    collides: true,
  },
  sofa: {
    id: "sofa",
    name: "=Sofa",
    category: "Living",
    price: 1299,
    dimensions: { width: 2, depth: 0.9, height: 0.8 },
    model: "/models/sofa.glb",
    thumbnail: "/thumbnails/sofa.png",
    placement: "floor",
    elevation: 0,
    collides: true,
  },
};

const placed = (catalogId: string) => ({ id: crypto.randomUUID(), catalogId, x: 0, y: 0, rotation: 0 });

describe("shopping list", () => {
  const list = buildShoppingList(
    [placed("chair"), placed("sofa"), placed("chair"), placed("chair"), placed("unknown")],
    (id) => entries[id],
  );

  it("groups items, sums in cents and skips unknown entries", () => {
    expect(list.lines.map((l) => [l.catalogId, l.quantity, l.totalCents])).toEqual([
      ["chair", 3, 5997],
      ["sofa", 1, 129900],
    ]);
    expect(list.totalCents).toBe(135897);
    expect(list.itemCount).toBe(4);
  });

  it("writes an escaped CSV with a total row", () => {
    expect(shoppingListCsv(list, "USD").split("\r\n")).toEqual([
      "Item,Category,Quantity,Unit price (USD),Line total (USD)",
      '"Chair, ""Classic""",Dining,3,19.99,59.97',
      "'=Sofa,Living,1,1299.00,1299.00",
      "Total,,4,,1358.97",
      "",
    ]);
  });

  it("formats money", () => {
    expect(formatMoney(135897, "USD")).toBe("$1,358.97");
  });

  it("handles an empty room", () => {
    const empty = buildShoppingList([], (id) => entries[id]);
    expect(empty.totalCents).toBe(0);
    expect(shoppingListCsv(empty, "USD")).toContain("Total,,0,,0.00");
  });
});

describe("file names", () => {
  it("slugifies design names", () => {
    expect(fileSlug("Ana's Café — Floor 2!")).toBe("ana-s-cafe-floor-2");
    expect(fileSlug("???")).toBe("design");
  });
});
