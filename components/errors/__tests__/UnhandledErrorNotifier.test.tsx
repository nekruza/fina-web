/** @jest-environment jsdom */

import { render } from "@testing-library/react";
import { toast } from "sonner";
import { classifyUnhandledError, UnhandledErrorNotifier } from "../UnhandledErrorNotifier";

jest.mock("sonner", () => ({ toast: { error: jest.fn() } }));

const toastError = toast.error as jest.Mock;

function fireRejection(reason: unknown) {
  // jsdom has no PromiseRejectionEvent constructor.
  const event = Object.assign(new Event("unhandledrejection"), { reason });
  window.dispatchEvent(event);
}

function fireError(error: unknown, message = "", filename = "") {
  window.dispatchEvent(new ErrorEvent("error", { error, message, filename }));
}

describe("classifyUnhandledError", () => {
  it.each([
    ["an aborted request", Object.assign(new Error("aborted"), { name: "AbortError" })],
    ["blocked autoplay", Object.assign(new Error("play() failed"), { name: "NotAllowedError" })],
    ["a ResizeObserver notice", new Error("ResizeObserver loop completed with undelivered notifications.")],
    ["an opaque cross-origin script error", "Script error."],
  ])("ignores %s", (_label, reason) => {
    expect(classifyUnhandledError(reason)).toBe("ignore");
  });

  it("ignores errors thrown by browser extensions", () => {
    expect(classifyUnhandledError(new Error("boom"), "boom", "chrome-extension://abc/content.js")).toBe("ignore");
  });

  it("spots a stale build from a failed chunk load", () => {
    expect(classifyUnhandledError(new Error("Loading chunk 742 failed."))).toBe("stale-build");
    expect(classifyUnhandledError(Object.assign(new Error("x"), { name: "ChunkLoadError" }))).toBe("stale-build");
  });

  it("treats anything else as an error worth telling the learner about", () => {
    expect(classifyUnhandledError(new TypeError("Cannot read properties of undefined"))).toBe("error");
    expect(classifyUnhandledError(undefined, "Uncaught boom")).toBe("error");
  });
});

describe("UnhandledErrorNotifier", () => {
  it("shows one toast, without replacing the page, for an unhandled rejection", () => {
    render(<UnhandledErrorNotifier />);
    fireRejection(new Error("save failed"));

    expect(toastError).toHaveBeenCalledWith("Something went wrong. Please try that again.", {
      id: "unhandled-error",
    });
  });

  it("shows the same toast for an error thrown in an event handler", () => {
    render(<UnhandledErrorNotifier />);
    fireError(new Error("click handler blew up"), "click handler blew up", "http://localhost/_next/app.js");

    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it("offers a reload when the app's code is out of date", () => {
    render(<UnhandledErrorNotifier />);
    fireRejection(new Error("Failed to fetch dynamically imported module: /_next/static/chunks/9.js"));

    expect(toastError).toHaveBeenCalledWith(
      "Fina has been updated. Reload to keep going.",
      expect.objectContaining({ id: "unhandled-error", action: expect.objectContaining({ label: "Reload" }) }),
    );
  });

  it("stays quiet for benign errors", () => {
    render(<UnhandledErrorNotifier />);
    fireRejection(Object.assign(new Error("aborted"), { name: "AbortError" }));
    fireError(null, "Script error.");

    expect(toastError).not.toHaveBeenCalled();
  });

  it("stops listening once unmounted", () => {
    const { unmount } = render(<UnhandledErrorNotifier />);
    unmount();
    fireRejection(new Error("late"));

    expect(toastError).not.toHaveBeenCalled();
  });
});
