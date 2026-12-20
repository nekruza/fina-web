import { AlertTriangle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionFallbackProps {
  title?: string;
  description?: string;
  /** Renders a Try again button when given. */
  onRetry?: () => void;
  /** `dark` matches the call screen; `light` the rest of the app. */
  tone?: "light" | "dark";
  className?: string;
}

/**
 * The small card that stands in for one section of a page after it fails to
 * render. It is deliberately modest so the rest of the page stays the focus.
 */
export function SectionFallback({
  title = "This section couldn't load",
  description = "The rest of the page still works. Try again, or come back to it later.",
  onRetry,
  tone = "light",
  className,
}: SectionFallbackProps) {
  const dark = tone === "dark";

  return (
    <div
      role="alert"
      className={cn(
        "rounded-2xl border p-5",
        dark ? "border-white/10 bg-white/[0.04] text-white" : "border-line bg-surface text-ink",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={cn("mt-0.5 h-5 w-5 shrink-0", dark ? "text-amber-300" : "text-hot")}
          aria-hidden
        />
        <div className="min-w-0">
          <p className={cn("text-sm font-semibold", dark ? "text-white" : "text-ink")}>{title}</p>
          <p className={cn("mt-1 text-sm leading-relaxed", dark ? "text-white/60" : "text-sub")}>
            {description}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={cn(
                "mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2",
                dark
                  ? "border-white/15 text-white hover:bg-white/10 focus-visible:outline-[#4ade80]"
                  : "border-line text-ink hover:bg-cream focus-visible:outline-accent-brand"
              )}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
