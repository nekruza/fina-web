"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import * as Sentry from "@sentry/nextjs";
import { SectionFallback } from "./SectionFallback";

export interface ErrorFallbackProps {
  error: Error;
  /** Clears the error and renders the children again. */
  reset: () => void;
}

export interface ErrorBoundaryProps {
  /**
   * Names the section in Sentry (tag `error_boundary`), so an issue says which
   * part of the page failed, e.g. "home.streak-card".
   */
  name: string;
  children: ReactNode;
  /**
   * What to show in place of the children after they throw. Defaults to a
   * small "couldn't load" card with a Try again button. Pass `null` to hide
   * the section entirely.
   */
  fallback?: ReactNode | ((props: ErrorFallbackProps) => ReactNode);
  /**
   * When any of these values change, a failed section renders its children
   * again, e.g. reopening a panel or loading a different record.
   */
  resetKeys?: readonly unknown[];
}

interface ErrorBoundaryState {
  error: Error | null;
}

function keysChanged(prev: readonly unknown[] = [], next: readonly unknown[] = []) {
  return prev.length !== next.length || prev.some((value, i) => !Object.is(value, next[i]));
}

/**
 * Contains a rendering error to one section of a page. The rest of the page,
 * and any live state around it such as an ongoing call, keeps working while
 * this section shows its fallback.
 *
 * Like every React error boundary, it catches errors thrown while rendering
 * and in lifecycle methods, not in event handlers or async callbacks.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    Sentry.captureException(error, {
      tags: { error_boundary: this.props.name },
      contexts: { react: { componentStack: info.componentStack ?? null } },
    });
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && keysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { fallback } = this.props;
    if (typeof fallback === "function") return fallback({ error, reset: this.reset });
    if (fallback !== undefined) return fallback;
    return <SectionFallback onRetry={this.reset} />;
  }
}
