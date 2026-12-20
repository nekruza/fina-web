"use client";

import { RouteErrorFallback, type RouteErrorProps } from "@/components/errors/RouteErrorFallback";

/**
 * Catches errors in any /app page. It renders inside the app layout, so the
 * sidebar and navigation stay usable and only the page content is replaced.
 */
export default function AppError(props: RouteErrorProps) {
  return <RouteErrorFallback {...props} boundary="route.app" />;
}
