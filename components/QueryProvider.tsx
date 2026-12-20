"use client";

import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // A mutation fired with plain mutate() has nobody to catch its error.
        // Hooks that are used that way name the failure in meta.errorMessage,
        // so it reaches the learner. Callers using mutateAsync handle their own.
        mutationCache: new MutationCache({
          onError: (_error, _variables, _context, mutation) => {
            const message = mutation.meta?.errorMessage;
            if (typeof message === "string") toast.error(message);
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000, // 5 minutes
            retry: (failureCount, error) => {
              if (
                error instanceof Error &&
                "status" in error &&
                typeof (error as { status: number }).status === "number"
              ) {
                const status = (error as { status: number }).status;
                if (status >= 400 && status < 500) return false;
              }
              return failureCount < 2;
            },
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
