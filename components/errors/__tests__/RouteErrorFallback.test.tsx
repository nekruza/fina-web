/** @jest-environment jsdom */

import { fireEvent, render, screen } from "@testing-library/react";
import * as Sentry from "@sentry/nextjs";
import { RouteErrorFallback } from "../RouteErrorFallback";
import { SectionFallback } from "../SectionFallback";
import RootError from "@/app/error";
import AppError from "@/app/app/error";
import ConversationError from "@/app/app/conversation/error";
import AuthError from "@/app/(auth)/error";
import OnboardingError from "@/app/onboarding/error";
import NotFound from "@/app/not-found";

jest.mock("@sentry/nextjs", () => ({ captureException: jest.fn() }));

const captureException = Sentry.captureException as jest.Mock;

describe("RouteErrorFallback", () => {
  it("reports the error with the route's tag and the server digest", () => {
    const error = Object.assign(new Error("boom"), { digest: "abc123" });
    render(<RouteErrorFallback error={error} reset={jest.fn()} boundary="route.app" />);

    expect(captureException).toHaveBeenCalledWith(error, {
      tags: { error_boundary: "route.app" },
      extra: { digest: "abc123" },
    });
  });

  it("omits the digest when there is none", () => {
    const error = new Error("boom");
    render(<RouteErrorFallback error={error} reset={jest.fn()} boundary="route.app" />);

    expect(captureException).toHaveBeenCalledWith(error, {
      tags: { error_boundary: "route.app" },
      extra: undefined,
    });
  });

  it("calls reset from Try again and links home", () => {
    const reset = jest.fn();
    render(<RouteErrorFallback error={new Error("boom")} reset={reset} boundary="route.app" />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/app");
  });
});

describe("route error pages", () => {
  const cases = [
    { Page: RootError, boundary: "route.root", link: ["Go to the homepage", "/"] },
    { Page: AppError, boundary: "route.app", link: ["Back to home", "/app"] },
    { Page: ConversationError, boundary: "route.conversation", link: ["Choose a scenario", "/app/roleplay"] },
    { Page: AuthError, boundary: "route.auth", link: ["Back to sign in", "/login"] },
    { Page: OnboardingError, boundary: "route.onboarding", link: ["Go to the homepage", "/"] },
  ] as const;

  it.each(cases)("$boundary reports to Sentry and offers a way out", ({ Page, boundary, link }) => {
    const error = new Error("boom");
    render(<Page error={error} reset={jest.fn()} />);

    expect(captureException).toHaveBeenCalledWith(
      error,
      expect.objectContaining({ tags: { error_boundary: boundary } }),
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: link[0] })).toHaveAttribute("href", link[1]);
  });
});

describe("NotFound", () => {
  it("links back into the app and to the homepage", () => {
    render(<NotFound />);
    expect(screen.getByRole("heading", { name: "We couldn't find that page" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to your practice space" })).toHaveAttribute("href", "/app");
    expect(screen.getByRole("link", { name: "Homepage" })).toHaveAttribute("href", "/");
  });
});

describe("SectionFallback", () => {
  it("shows Try again only when a retry handler is given", () => {
    const { rerender } = render(<SectionFallback />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();

    const onRetry = jest.fn();
    rerender(<SectionFallback onRetry={onRetry} title="Custom title" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Custom title");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
