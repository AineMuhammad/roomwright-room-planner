import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { auth } from "@/auth";
import { buttonClasses } from "@/components/ui/button";
import { LogOutIcon, LogoIcon } from "@/components/ui/icons";
import { SITE } from "@/lib/site";

export function Logo({ size = "md" }: { size?: "sm" | "md" }) {
  return (
    <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <span
        className={`flex items-center justify-center rounded-ui bg-primary text-primary-contrast shadow-ui-sm ${size === "sm" ? "size-7" : "size-8"}`}
      >
        <LogoIcon size={size === "sm" ? 15 : 17} />
      </span>
      {SITE.name}
    </Link>
  );
}

function initials(name: string | null | undefined, email: string | null | undefined) {
  const source = name?.trim() || email || "?";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user;
  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Account" className="flex items-center gap-1.5">
          {user ? (
            <>
              <Link href="/designs" className={buttonClasses("ghost", "sm")}>
                My designs
              </Link>
              <span
                className="ml-1 hidden size-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-primary sm:flex"
                title={user.email ?? undefined}
                aria-hidden
              >
                {initials(user.name, user.email)}
              </span>
              <form action={signOutAction}>
                <button type="submit" className={buttonClasses("ghost", "sm")} aria-label="Sign out" title="Sign out">
                  <LogOutIcon size={16} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/sign-in" className={buttonClasses("ghost", "sm")}>
                Sign in
              </Link>
              <Link href="/sign-up" className={buttonClasses("primary", "sm")}>
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-8 text-[13px] text-text-muted sm:flex-row sm:items-center sm:px-6">
        <Logo size="sm" />
        <p>
          © {new Date().getFullYear()} {SITE.name}. Plan rooms in the browser.
        </p>
      </div>
    </footer>
  );
}
