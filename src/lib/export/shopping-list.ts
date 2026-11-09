import type { CatalogItem } from "../catalog/schema";
import type { FurnitureItem } from "../plan/types";

export type ShoppingLine = {
  catalogId: string;
  name: string;
  category: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
};

export type ShoppingList = { lines: ShoppingLine[]; totalCents: number; itemCount: number };

const toCents = (price: number) => Math.round(price * 100);

/** Groups placed furniture by catalog entry. Prices are summed in integer cents to avoid float drift. */
export function buildShoppingList(
  items: readonly FurnitureItem[],
  lookup: (id: string) => CatalogItem | undefined,
): ShoppingList {
  const lines = new Map<string, ShoppingLine>();
  for (const item of items) {
    const entry = lookup(item.catalogId);
    if (!entry) continue;
    const line = lines.get(entry.id);
    if (line) {
      line.quantity += 1;
      line.totalCents += line.unitPriceCents;
    } else {
      const unitPriceCents = toCents(entry.price);
      lines.set(entry.id, {
        catalogId: entry.id,
        name: entry.name,
        category: entry.category,
        quantity: 1,
        unitPriceCents,
        totalCents: unitPriceCents,
      });
    }
  }
  const sorted = [...lines.values()].sort(
    (a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name),
  );
  return {
    lines: sorted,
    totalCents: sorted.reduce((sum, line) => sum + line.totalCents, 0),
    itemCount: sorted.reduce((sum, line) => sum + line.quantity, 0),
  };
}

export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
}

const centsToDecimal = (cents: number) => (cents / 100).toFixed(2);

function csvCell(value: string | number): string {
  const text = String(value);
  // Leading formula characters are neutralised so spreadsheets don't execute item names.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function shoppingListCsv(list: ShoppingList, currency: string): string {
  const rows: (string | number)[][] = [
    ["Item", "Category", "Quantity", `Unit price (${currency})`, `Line total (${currency})`],
    ...list.lines.map((line) => [
      line.name,
      line.category,
      line.quantity,
      centsToDecimal(line.unitPriceCents),
      centsToDecimal(line.totalCents),
    ]),
    ["Total", "", list.itemCount, "", centsToDecimal(list.totalCents)],
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
