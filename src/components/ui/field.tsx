import { useId } from "react";

export const inputClasses =
  "h-9 w-full rounded-ui border border-border bg-surface px-3 text-sm shadow-ui-xs transition-[border-color,box-shadow] placeholder:text-text-subtle hover:border-border-strong focus:border-primary focus:shadow-[0_0_0_3px_var(--color-primary-soft)] focus:outline-none aria-invalid:border-danger";

type FieldProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string };

export function Field({ label, error, hint, className = "", id, ...props }: FieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={inputId} className="text-[13px] font-medium">
        {label}
      </label>
      <input id={inputId} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={`${inputClasses} h-10`} {...props} />
      {error ? (
        <p id={`${inputId}-error`} className="text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-text-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-ui border border-danger/20 bg-danger-soft px-3 py-2 text-[13px] text-danger">
      {message}
    </p>
  );
}
