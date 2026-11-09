export function Spinner({ label = "Loading", className = "" }: { label?: string; className?: string }) {
  return (
    <span role="status" className={`inline-flex items-center gap-2.5 text-[13px] text-text-muted ${className}`}>
      <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-border-strong border-t-primary" />
      {label}
    </span>
  );
}

/** Centered full-area loading state. */
export function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner label={label} />
    </div>
  );
}
