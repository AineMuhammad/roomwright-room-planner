"use client";

import Image from "next/image";
import { catalog, getCatalogItem } from "@/lib/catalog/catalog";
import { buildShoppingList, formatMoney } from "@/lib/export/shopping-list";
import { FLOOR_MATERIALS, WALL_MATERIALS, type MaterialDefinition } from "@/lib/materials";
import { resolveWalls, wallLength } from "@/lib/plan/geometry";
import { setWallLength, updateOpening, updateWall } from "@/lib/plan/mutations";
import { detectRooms } from "@/lib/plan/rooms";
import { formatArea, formatLength } from "@/lib/plan/units";
import { Kbd } from "../ui/badge";
import { Button } from "../ui/button";
import { CloseIcon, DoorIcon, RotateIcon, TrashIcon, WallIcon, WindowIcon } from "../ui/icons";
import { useEditor, useEditorStore } from "./editor-context";
import { LengthInput } from "./length-input";
import { selectPlan } from "./store";

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-border px-4 py-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold tracking-wider text-text-subtle uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value, testId }: { label: string; value: string | number; testId?: string }) {
  return (
    <div className="rounded-ui border border-border bg-surface-muted/50 px-3 py-2.5">
      <dt className="text-[11px] text-text-subtle">{label}</dt>
      <dd className="mt-0.5 truncate text-[15px] font-semibold tabular-nums" data-testid={testId}>
        {value}
      </dd>
    </div>
  );
}

function Swatches<P extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: MaterialDefinition<P>[];
  value: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  const current = options.find((m) => m.id === value);
  return (
    <fieldset>
      <legend className="mb-2 flex w-full justify-between text-[13px]">
        <span className="font-medium">{label}</span>
        <span className="text-text-subtle">{current?.name}</span>
      </legend>
      <div className="grid grid-cols-6 gap-1.5">
        {options.map((m) => (
          <button
            key={m.id}
            type="button"
            title={m.name}
            aria-label={`${label}: ${m.name}`}
            aria-pressed={m.id === value}
            disabled={disabled}
            onClick={() => onChange(m.id)}
            className="aspect-square rounded-ui border border-black/10 shadow-ui-xs transition-[box-shadow,transform] hover:scale-105 disabled:cursor-default disabled:hover:scale-100 aria-pressed:shadow-[0_0_0_2px_var(--color-surface),0_0_0_4px_var(--color-primary)]"
            style={{ background: `linear-gradient(135deg, ${m.color} 0 55%, ${m.accent} 55% 100%)` }}
          />
        ))}
      </div>
    </fieldset>
  );
}

function PlanSummary() {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const unit = useEditor((s) => s.unit);
  const readOnly = useEditor((s) => s.readOnly);
  const rooms = detectRooms(plan);
  const list = buildShoppingList(plan.items, getCatalogItem);
  const area = rooms.reduce((sum, r) => sum + r.area, 0);

  return (
    <>
      <Section title="Overview">
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Rooms" value={rooms.length} />
          <Stat label="Floor area" value={formatArea(area, unit)} />
          <Stat label="Pieces" value={list.itemCount} testId="item-count" />
          <Stat label="Total" value={formatMoney(list.totalCents, catalog.currency)} testId="plan-total" />
        </dl>
      </Section>
      <Section title="Finishes">
        <Swatches
          label="Floor"
          options={FLOOR_MATERIALS}
          value={plan.floorMaterial}
          disabled={readOnly}
          onChange={(id) => store.getState().apply((p) => ({ ...p, floorMaterial: id }))}
        />
        <Swatches
          label="Walls"
          options={WALL_MATERIALS}
          value={plan.wallMaterial}
          disabled={readOnly}
          onChange={(id) => store.getState().apply((p) => ({ ...p, wallMaterial: id }))}
        />
      </Section>
      {!readOnly ? (
        <Section title="Shortcuts">
          <ul className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-[13px] text-text-muted">
            {[
              [["V", "W", "D", "N"], "Switch tools"],
              [["R"], "Rotate selected piece"],
              [["←", "→"], "Nudge selected piece"],
              [["Del"], "Delete selection"],
              [["Ctrl", "Z"], "Undo · add Shift to redo"],
            ].map(([keys, label]) => (
              <li key={label as string} className="contents">
                <span className="flex gap-1">
                  {(keys as string[]).map((k) => (
                    <Kbd key={k}>{k}</Kbd>
                  ))}
                </span>
                <span>{label as string}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}

function SelectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: React.ReactNode; subtitle?: string }) {
  const store = useEditorStore();
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-ui border border-border bg-surface-muted text-text-muted">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{title}</p>
        {subtitle ? <p className="truncate text-xs text-text-subtle">{subtitle}</p> : null}
      </div>
      <button
        type="button"
        aria-label="Clear selection"
        title="Clear selection (Esc)"
        onClick={() => store.getState().select(null)}
        className="flex size-7 items-center justify-center rounded-ui text-text-subtle hover:bg-surface-muted hover:text-text"
      >
        <CloseIcon size={14} />
      </button>
    </div>
  );
}

function WallInspector({ id }: { id: string }) {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const unit = useEditor((s) => s.unit);
  const wall = resolveWalls(plan).find((w) => w.id === id);
  if (!wall) return null;
  const apply = store.getState().apply;
  return (
    <Section title="Selected">
      <SelectionHeader icon={<WallIcon />} title="Wall" subtitle={formatLength(wallLength(wall), unit)} />
      <LengthInput label="Length" value={wallLength(wall)} unit={unit} onCommit={(m) => apply((p) => setWallLength(p, id, m))} />
      <div className="grid grid-cols-2 gap-2">
        <LengthInput
          label="Thickness"
          value={wall.thickness}
          unit={unit}
          onCommit={(m) => m >= 0.05 && m <= 1 && apply((p) => updateWall(p, id, { thickness: m }))}
        />
        <LengthInput label="Height" value={wall.height} unit={unit} onCommit={(m) => m >= 1 && m <= 10 && apply((p) => updateWall(p, id, { height: m }))} />
      </div>
      <p className="text-xs text-text-subtle">Drag the round handles on the plan to move this wall&apos;s corners.</p>
      <DeleteButton label="Delete wall" />
    </Section>
  );
}

function OpeningInspector({ id }: { id: string }) {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const unit = useEditor((s) => s.unit);
  const opening = plan.openings.find((o) => o.id === id);
  if (!opening) return null;
  const update = (patch: Parameters<typeof updateOpening>[2]) => store.getState().apply((p) => updateOpening(p, id, patch));
  const isDoor = opening.kind === "door";
  return (
    <Section title="Selected">
      <SelectionHeader
        icon={isDoor ? <DoorIcon /> : <WindowIcon />}
        title={isDoor ? "Door" : "Window"}
        subtitle={`${formatLength(opening.width, unit)} × ${formatLength(opening.height, unit)}`}
      />
      <div className="grid grid-cols-2 gap-2">
        <LengthInput label="Width" value={opening.width} unit={unit} onCommit={(m) => update({ width: m })} />
        <LengthInput label="Height" value={opening.height} unit={unit} onCommit={(m) => update({ height: m })} />
        {!isDoor ? <LengthInput label="Sill height" value={opening.sill} unit={unit} onCommit={(m) => update({ sill: m })} /> : null}
        <LengthInput label="From wall start" value={opening.offset} unit={unit} onCommit={(m) => update({ offset: m })} />
      </div>
      <DeleteButton label={`Delete ${opening.kind}`} />
    </Section>
  );
}

function ItemInspector({ id }: { id: string }) {
  const store = useEditorStore();
  const plan = useEditor(selectPlan);
  const unit = useEditor((s) => s.unit);
  const item = plan.items.find((i) => i.id === id);
  const entry = item && getCatalogItem(item.catalogId);
  if (!item || !entry) return null;
  const degrees = Math.round((item.rotation * 180) / Math.PI) % 360;
  const { rotateItem } = store.getState();
  const { width, depth, height } = entry.dimensions;
  return (
    <Section title="Selected">
      <SelectionHeader
        icon={<Image src={entry.thumbnail} alt="" width={40} height={40} />}
        title={<span data-testid="selected-item-name">{entry.name}</span>}
        subtitle={`${entry.category} · ${formatMoney(Math.round(entry.price * 100), catalog.currency)}`}
      />
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["W", width],
          ["D", depth],
          ["H", height],
        ].map(([label, value]) => (
          <div key={label} className="rounded-ui bg-surface-muted px-2 py-1.5">
            <dt className="text-[10px] font-semibold text-text-subtle">{label}</dt>
            <dd className="text-xs font-medium tabular-nums">{formatLength(value as number, unit)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-1.5">
        <span className="flex justify-between text-xs font-medium text-text-muted" id="rotation-label">
          Rotation
          <span className="text-text tabular-nums" data-testid="item-rotation">
            {degrees}°
          </span>
        </span>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-labelledby="rotation-label">
          <Button size="sm" onClick={() => rotateItem(id, -90)} aria-label="Rotate 90° counter-clockwise">
            <RotateIcon size={14} className="-scale-x-100" /> 90°
          </Button>
          <Button size="sm" onClick={() => rotateItem(id, 90)} aria-label="Rotate 90° clockwise">
            <RotateIcon size={14} /> 90°
          </Button>
          <Button size="sm" onClick={() => rotateItem(id, 15)} aria-label="Rotate 15° clockwise">
            15°
          </Button>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-text-subtle">Pieces snap flush to walls when dragged close and can&apos;t overlap others.</p>
      <DeleteButton label="Remove from room" />
    </Section>
  );
}

function DeleteButton({ label }: { label: string }) {
  const store = useEditorStore();
  return (
    <Button size="sm" className="w-full text-danger hover:border-danger/30 hover:bg-danger-soft" onClick={() => store.getState().deleteSelection()}>
      <TrashIcon size={14} /> {label}
    </Button>
  );
}

export function Inspector() {
  const selection = useEditor((s) => s.selection);
  const readOnly = useEditor((s) => s.readOnly);
  return (
    <div className="scroll-thin flex h-full min-h-0 flex-col overflow-y-auto" aria-label="Inspector">
      {!readOnly && selection?.kind === "wall" ? <WallInspector id={selection.id} /> : null}
      {!readOnly && selection?.kind === "opening" ? <OpeningInspector id={selection.id} /> : null}
      {!readOnly && selection?.kind === "item" ? <ItemInspector id={selection.id} /> : null}
      <PlanSummary />
    </div>
  );
}
