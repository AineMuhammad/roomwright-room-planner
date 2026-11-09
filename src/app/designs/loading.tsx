export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-busy="true">
      <span role="status" className="sr-only">
        Loading designs…
      </span>
      <div className="mb-8 h-8 w-48 animate-pulse rounded-ui bg-surface-sunken" />
      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="overflow-hidden rounded-ui-xl border border-border bg-surface">
            <div className="aspect-[16/10] animate-pulse bg-surface-muted" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-sunken" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
