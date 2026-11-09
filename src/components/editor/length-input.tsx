"use client";

import { useId, useState } from "react";
import type { LengthUnit } from "@/lib/plan/types";
import { formatLength, parseLength } from "@/lib/plan/units";
import { inputClasses } from "../ui/field";

const display = (metres: number, unit: LengthUnit) =>
  unit === "metric" ? metres.toFixed(2) : formatLength(metres, unit);

/**
 * Text input for lengths that accepts metric or imperial notation (e.g. `2.4`,
 * `240cm`, `7' 10"`). Commits on Enter or blur; invalid input is reverted.
 */
export function LengthInput({
  label,
  value,
  unit,
  onCommit,
}: {
  label: string;
  value: number;
  unit: LengthUnit;
  onCommit: (metres: number) => boolean | void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);

  const commit = () => {
    if (draft === null) return;
    const parsed = parseLength(draft, unit);
    const accepted = parsed !== null && onCommit(parsed) !== false;
    setError(!accepted);
    setDraft(null);
  };

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex justify-between text-xs font-medium text-text-muted">
        {label}
        <span className="text-text-subtle">{unit === "metric" ? "m" : "ft/in"}</span>
      </label>
      <input
        id={id}
        inputMode="decimal"
        value={draft ?? display(value, unit)}
        aria-invalid={error || undefined}
        onFocus={() => setError(false)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setDraft(null);
        }}
        className={`${inputClasses} h-8 px-2.5 text-[13px] tabular-nums`}
      />
      {error ? <span className="text-xs text-danger">That value doesn&apos;t fit here.</span> : null}
    </div>
  );
}
