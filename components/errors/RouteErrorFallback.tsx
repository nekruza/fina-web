"use client";

import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { RotateCcw } from "lucide-react";

export interface RouteErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

interface RouteErrorFallbackProps extends RouteErrorProps {
  /** Names the route in Sentry (tag `error_boundary`), e.g. "route.app". */
  boundary: string;
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
}

/**
 * Body of the `error.tsx` files. Next.js renders it in place of the page that
 * failed, inside that route's layout, so the sidebar and navigation stay.
 */
export function RouteErrorFallback({
  error,
  reset,
  boundary,
  title = "Something went wrong on this page",
  description = "We've been notified. You can try again, or head somewhere else in the meantime.",
  homeHref = "/app",
  homeLabel = "Back to home",
}: RouteErrorFallbackProps) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: { error_boundary: boundary },
      // Server errors reach the browser without their message; the digest
      // matches them to the server-side report.
      extra: error.digest ? { digest: error.digest } : undefined,
    });
  }, [error, boundary]);

  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center px-2 py-16 text-center sm:py-24">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sub">Error</p>
      <h1 className="mt-2 font-display text-3xl leading-tight text-ink">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-sub">{description}</p>
      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent-brand px-6 text-sm font-semibold text-cream transition hover:bg-accent-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-brand"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Try again
        </button>
        <Link
          href={homeHref}
          className="inline-flex h-11 items-center justify-center rounded-full border border-line px-6 text-sm font-semibold text-ink transition hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-brand"
        >
          {homeLabel}
        </Link>
      </div>
    </div>
  );
}
