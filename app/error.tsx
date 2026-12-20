"use client";

import { RouteErrorFallback, type RouteErrorProps } from "@/components/errors/RouteErrorFallback";

/**
 * Catches errors in pages that have no closer boundary (landing, legal pages)
 * and in the layouts of /app, /onboarding and the auth pages. The root layout
 * itself is covered by global-error.tsx.
 */
export default function RootError(props: RouteErrorProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5">
      <RouteErrorFallback {...props} boundary="route.root" homeHref="/" homeLabel="Go to the homepage" />
    </main>
  );
}
