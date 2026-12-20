"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Error boundaries only see errors thrown while rendering. An error thrown in
 * a click handler, or a promise nobody awaited, ends up here instead. Sentry
 * already records both through its global handlers, so this only tells the
 * learner, with one toast that never replaces the page they're on.
 */

const TOAST_ID = "unhandled-error";

/** Benign failures the browser reports as errors: nothing for the learner to do. */
const IGNORED_NAMES = new Set([
  "AbortError", // A request or media load we cancelled on purpose.
  "NotAllowedError", // Autoplay blocked; the call screen asks for a tap instead.
]);

const IGNORED_MESSAGES = [
  /ResizeObserver loop/i, // Layout notice from the browser, not a failure.
  /^Script error\.?$/i, // A cross-origin script (often an extension) with no details.
];

const EXTENSION_URL = /^(chrome|moz|safari(-web)?)-extension:/;

const CHUNK_LOAD_ERROR = /Loading chunk [\w-]+ failed|ChunkLoadError|Failed to fetch dynamically imported module/i;

function describe(value: unknown): { name: string; message: string } {
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (typeof value === "string") return { name: "", message: value };
  return { name: "", message: "" };
}

export type UnhandledErrorKind = "ignore" | "stale-build" | "error";

/** Decides what, if anything, to tell the learner about an unhandled error. */
export function classifyUnhandledError(reason: unknown, message = "", filename = ""): UnhandledErrorKind {
  if (EXTENSION_URL.test(filename)) return "ignore";

  const described = describe(reason);
  const text = described.message || message;
  if (IGNORED_NAMES.has(described.name)) return "ignore";
  if (IGNORED_MESSAGES.some((pattern) => pattern.test(text))) return "ignore";
  if (CHUNK_LOAD_ERROR.test(text) || described.name === "ChunkLoadError") return "stale-build";
  return "error";
}

function notify(kind: UnhandledErrorKind) {
  if (kind === "ignore") return;
  if (kind === "stale-build") {
    // A new deployment replaced the code this tab was loaded with.
    toast.error("Fina has been updated. Reload to keep going.", {
      id: TOAST_ID,
      action: { label: "Reload", onClick: () => window.location.reload() },
    });
    return;
  }
  // The shared id collapses a burst of errors into one toast.
  toast.error("Something went wrong. Please try that again.", { id: TOAST_ID });
}

export function UnhandledErrorNotifier() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      notify(classifyUnhandledError(event.error, event.message, event.filename));
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      notify(classifyUnhandledError(event.reason));
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  return null;
}
