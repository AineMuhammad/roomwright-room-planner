import Image from "next/image";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site/site-header";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { CubeIcon, DownloadIcon, LayersIcon, RulerIcon, ShareIcon, SofaIcon, SparkleIcon, WalkIcon } from "@/components/ui/icons";
import { catalog } from "@/lib/catalog/catalog";
import { formatMoney } from "@/lib/export/shopping-list";
import { SITE } from "@/lib/site";

const FEATURES = [
  {
    Icon: RulerIcon,
    title: "Precise 2D drafting",
    body: "Click to place corners with grid, angle and corner snapping. Doors and windows clip onto walls. Switch between metric and imperial.",
  },
  {
    Icon: CubeIcon,
    title: "Live 3D, three ways",
    body: "Every change shows up in 3D at once. Orbit around the room, look straight down, or walk through at eye level.",
  },
  {
    Icon: SofaIcon,
    title: `${catalog.items.length} true-to-size pieces`,
    body: "Furniture snaps flush to walls and can't overlap. Every move can be undone, and totals update as you go.",
  },
  {
    Icon: WalkIcon,
    title: "First-person walkthrough",
    body: "Walk the space with WASD or on-screen controls. Walls stop you; doors let you through.",
  },
  {
    Icon: ShareIcon,
    title: "Read-only share links",
    body: "Send clients or family a link to view the design in 2D and 3D. Turn it off at any time.",
  },
  {
    Icon: DownloadIcon,
    title: "Exports that ship",
    body: "Download a crisp top-down PNG and a priced shopping list CSV for budgeting and ordering.",
  },
];

const STEPS = [
  { title: "Draw the shell", body: "Trace walls or start from a template. Rooms and areas are detected for you." },
  { title: "Furnish it", body: "Drag pieces in from the catalog. They snap to walls and keep clear of each other." },
  { title: "Share and order", body: "Walk through in 3D, send a link, and export the shopping list." },
];

export default function HomePage() {
  const strip = catalog.items.filter((item) => item.placement === "floor").slice(0, 12);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden className="dot-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <div className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 pb-10 text-center sm:px-6 md:pt-24">
            <Badge tone="primary">
              <SparkleIcon size={12} /> 2D plans, live 3D, real furniture sizes
            </Badge>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
              {SITE.tagline}
            </h1>
            <p className="mt-5 max-w-xl text-base text-pretty text-text-muted sm:text-lg">{SITE.description}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/sign-up" className={buttonClasses("primary", "lg")}>
                Start planning free
              </Link>
              <Link href="/sign-in" className={buttonClasses("secondary", "lg")}>
                Sign in
              </Link>
            </div>
          </div>

          <div className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6">
            <figure className="overflow-hidden rounded-ui-xl border border-border bg-surface shadow-ui-lg">
              <div className="flex h-10 items-center gap-2 border-b border-border bg-surface-muted px-4" aria-hidden>
                <span className="size-2.5 rounded-full bg-border-strong" />
                <span className="size-2.5 rounded-full bg-border-strong" />
                <span className="size-2.5 rounded-full bg-border-strong" />
                <span className="ml-3 text-xs font-medium text-text-subtle">Riverside apartment</span>
              </div>
              <Image
                src="/marketing/editor.webp"
                alt="The Roomwright editor: furniture catalog, 2D floor plan, live 3D view and details panel."
                width={2880}
                height={1720}
                priority
                sizes="(min-width: 1024px) 1024px, 100vw"
                className="h-auto w-full"
              />
            </figure>
          </div>
        </section>

        <section className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-[13px] font-semibold text-primary">Everything in one place</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">From empty floor to a priced plan</h2>
            </div>
            <ul className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-ui-lg border border-border bg-surface-muted text-primary">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-text-muted">{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <div>
              <p className="text-[13px] font-semibold text-primary">How it works</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Three steps, no installs</h2>
              <ol className="mt-8 flex flex-col gap-6">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-contrast">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="font-semibold">{step.title}</h3>
                      <p className="mt-1 text-sm text-text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4" aria-label="Catalog highlights">
              {strip.map((item) => (
                <li key={item.id} className="group rounded-ui-lg border border-border bg-surface p-2 shadow-ui-xs transition-shadow hover:shadow-ui-md">
                  <Image src={item.thumbnail} alt="" width={128} height={128} className="h-auto w-full rounded-ui bg-surface-muted" />
                  <p className="mt-1.5 truncate text-xs font-medium">{item.name}</p>
                  <p className="text-[11px] text-text-subtle">{formatMoney(Math.round(item.price * 100), catalog.currency)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 rounded-ui-xl bg-primary px-6 py-14 text-center text-primary-contrast shadow-ui-md">
            <LayersIcon size={28} className="opacity-80" />
            <h2 className="max-w-xl text-3xl font-semibold tracking-tight text-balance">Your next room starts as a blank grid</h2>
            <p className="max-w-md text-[15px] opacity-85">Create a free account and start from scratch or from a furnished template.</p>
            <Link href="/sign-up" className={buttonClasses("secondary", "lg", "border-transparent text-primary")}>
              Create your first design
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
