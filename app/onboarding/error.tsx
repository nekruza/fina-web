"use client";

import { RouteErrorFallback, type RouteErrorProps } from "@/components/errors/RouteErrorFallback";

/** Answers already given are saved as the learner goes, so Try again resumes. */
export default function OnboardingError(props: RouteErrorProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5">
      <RouteErrorFallback
        {...props}
        boundary="route.onboarding"
        title="Setup hit a problem"
        description="We've been notified. Try again to pick up where you left off."
        homeHref="/"
        homeLabel="Go to the homepage"
      />
    </main>
  );
}
