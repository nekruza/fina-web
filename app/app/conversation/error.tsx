"use client";

import { RouteErrorFallback, type RouteErrorProps } from "@/components/errors/RouteErrorFallback";

/** The live call is the most complex screen, so its failure gets its own copy. */
export default function ConversationError(props: RouteErrorProps) {
  return (
    <RouteErrorFallback
      {...props}
      boundary="route.conversation"
      title="The conversation hit a problem"
      description="We've been notified. Try again to start a fresh session, or pick another scenario."
      homeHref="/app/roleplay"
      homeLabel="Choose a scenario"
    />
  );
}
