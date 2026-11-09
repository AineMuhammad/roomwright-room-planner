"use client";

type Option<T extends string> = {
  id: T;
  label: string;
  icon?: React.ReactNode;
  /** Hide the text label below the `sm` breakpoint (the icon stays). */
  compact?: boolean;
};

/** Pill-style single choice control (radio group semantics). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex shrink-0 rounded-ui bg-surface-sunken p-0.5 ${className}`}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          aria-label={option.compact ? option.label : undefined}
          title={option.label}
          onClick={() => onChange(option.id)}
          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium text-text-muted transition-colors hover:text-text aria-checked:bg-surface aria-checked:text-text aria-checked:shadow-ui-sm"
        >
          {option.icon}
          <span className={option.compact ? "hidden sm:inline" : undefined}>{option.label}</span>
        </button>
      ))}
    </div>
  );
}
