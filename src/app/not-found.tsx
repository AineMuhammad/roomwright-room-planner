import Link from "next/link";
import { Logo } from "@/components/site/site-header";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="dot-grid flex min-h-dvh flex-col items-center justify-center gap-5 px-4 text-center">
      <Logo />
      <div className="rounded-ui-xl border border-border bg-surface px-8 py-10 shadow-ui-md">
        <p className="text-5xl font-semibold tracking-tight text-text-subtle">404</p>
        <h1 className="mt-3 text-xl font-semibold">Not found</h1>
        <p className="mt-1 max-w-xs text-sm text-text-muted">
          This design doesn&apos;t exist, was deleted, or its share link was turned off.
        </p>
        <Link href="/" className={buttonClasses("primary", "md", "mt-6")}>
          Go home
        </Link>
      </div>
    </main>
  );
}
