"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { catalog } from "@/lib/catalog/catalog";
import { formatMoney } from "@/lib/export/shopping-list";
import { formatLength } from "@/lib/plan/units";
import { inputClasses } from "../ui/field";
import { PlusIcon, SearchIcon } from "../ui/icons";
import { useEditor, useEditorStore } from "./editor-context";

/** MIME-like type used to carry a catalog id through HTML drag and drop. */
export const CATALOG_DRAG_TYPE = "application/x-roomwright-item";

const ALL = "All";

/** `inSheet` hides the panel title when a surrounding sheet already shows one. */
export function CatalogPanel({ onAdded, inSheet = false }: { onAdded?: () => void; inSheet?: boolean }) {
  const store = useEditorStore();
  const unit = useEditor((s) => s.unit);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(ALL);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.items.filter(
      (item) =>
        (category === ALL || item.category === category) &&
        (!q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)),
    );
  }, [query, category]);

  return (
    <section aria-labelledby="catalog-heading" className="@container flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-3 px-3 pt-3 pb-2">
        <div className="flex items-baseline justify-between">
          <h2 id="catalog-heading" className={inSheet ? "sr-only" : "text-[13px] font-semibold"}>
            Furniture
          </h2>
          <span className="text-xs text-text-subtle">{items.length} pieces</span>
        </div>
        <div className="relative">
          <SearchIcon size={15} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-text-subtle" />
          <label className="sr-only" htmlFor="catalog-search">
            Search furniture
          </label>
          <input
            id="catalog-search"
            type="search"
            placeholder="Search furniture…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={`${inputClasses} h-8 pl-8 text-[13px]`}
          />
        </div>
        <div role="radiogroup" aria-label="Category" className="scroll-thin -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1">
          {[ALL, ...catalog.categories].map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={category === c}
              onClick={() => setCategory(c)}
              className="h-7 shrink-0 rounded-full border border-border bg-surface px-2.5 text-xs font-medium text-text-muted transition-colors hover:border-border-strong hover:text-text aria-checked:border-text aria-checked:bg-text aria-checked:text-surface"
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-1 px-6 py-10 text-center">
          <p className="text-sm font-medium">Nothing matches “{query}”</p>
          <p className="text-xs text-text-subtle">Try another word or clear the category filter.</p>
        </div>
      ) : (
        <ul className="scroll-thin grid min-h-0 flex-1 grid-cols-2 content-start @min-[22rem]:grid-cols-3 @min-[34rem]:grid-cols-4 gap-2 overflow-y-auto px-3 pt-1 pb-3" data-testid="catalog-list">
          {items.map((item) => (
            <li
              key={item.id}
              draggable
              data-testid="catalog-item"
              data-catalog-id={item.id}
              onDragStart={(event) => {
                event.dataTransfer.setData(CATALOG_DRAG_TYPE, item.id);
                event.dataTransfer.effectAllowed = "copy";
              }}
              className="group relative flex cursor-grab flex-col rounded-ui-lg border border-border bg-surface p-1.5 transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-ui-sm active:cursor-grabbing"
            >
              <div className="relative overflow-hidden rounded-ui bg-surface-muted">
                <Image src={item.thumbnail} alt="" width={128} height={128} draggable={false} className="h-auto w-full transition-transform duration-200 group-hover:scale-105" />
                <button
                  type="button"
                  className="absolute right-1 bottom-1 flex size-7 items-center justify-center rounded-full border border-border bg-surface text-text shadow-ui-sm transition-colors hover:bg-primary hover:text-primary-contrast focus-visible:bg-primary focus-visible:text-primary-contrast"
                  aria-label={`Add ${item.name}`}
                  title="Add to room"
                  onClick={() => {
                    if (store.getState().addItem(item.id)) onAdded?.();
                  }}
                >
                  <PlusIcon size={14} />
                </button>
              </div>
              <div className="px-0.5 pt-1.5">
                <p className="truncate text-xs font-medium" title={item.name}>
                  {item.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-text-subtle">
                  {formatLength(item.dimensions.width, unit)} × {formatLength(item.dimensions.depth, unit)}
                </p>
                <p className="mt-0.5 text-xs font-semibold">{formatMoney(Math.round(item.price * 100), catalog.currency)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
