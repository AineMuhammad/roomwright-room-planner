import { PlanPreview } from "@/components/plan/plan-preview";
import { Logo } from "@/components/site/site-header";
import { sampleApartment } from "@/lib/plan/samples";
import { SITE } from "@/lib/site";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <main className="flex flex-col px-4 py-6 sm:px-10">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
      <aside aria-hidden className="relative hidden overflow-hidden border-l border-border bg-surface-muted lg:flex lg:flex-col lg:justify-center lg:p-12">
        <div className="dot-grid absolute inset-0 opacity-70" />
        <div className="relative mx-auto w-full max-w-lg">
          <div className="rounded-ui-xl border border-border bg-surface p-6 shadow-ui-lg">
            <PlanPreview plan={sampleApartment()} className="aspect-[9/7] w-full" />
          </div>
          <p className="mt-8 text-2xl font-semibold tracking-tight">{SITE.tagline}</p>
          <p className="mt-2 text-[15px] text-text-muted">{SITE.description}</p>
        </div>
      </aside>
    </div>
  );
}
