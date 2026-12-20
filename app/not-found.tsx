import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5">
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sub">404</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-ink">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-sm leading-relaxed text-sub">
          The link may be out of date, or the page may have moved.
        </p>
        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/app"
            className="inline-flex h-11 items-center justify-center rounded-full bg-accent-brand px-6 text-sm font-semibold text-cream transition hover:bg-accent-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-brand"
          >
            Go to your practice space
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-full border border-line px-6 text-sm font-semibold text-ink transition hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-brand"
          >
            Homepage
          </Link>
        </div>
      </div>
    </main>
  );
}
