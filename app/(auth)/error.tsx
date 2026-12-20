"use client";

import { RouteErrorFallback, type RouteErrorProps } from "@/components/errors/RouteErrorFallback";

/** Renders inside the auth layout, so the brand panel stays in place. */
export default function AuthError(props: RouteErrorProps) {
  return (
    <RouteErrorFallback
      {...props}
      boundary="route.auth"
      title="This page couldn't load"
      homeHref="/login"
      homeLabel="Back to sign in"
    />
  );
}
