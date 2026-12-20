/** @jest-environment jsdom */

import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import * as Sentry from "@sentry/nextjs";
import { ErrorBoundary } from "../ErrorBoundary";

jest.mock("@sentry/nextjs", () => ({ captureException: jest.fn() }));

const captureException = Sentry.captureException as jest.Mock;

let shouldThrow = true;

function PriceChart() {
  if (shouldThrow) throw new Error("chart data malformed");
  return <p>Price chart</p>;
}

function ListingPage() {
  return (
    <main>
      <h1>Listing</h1>
      <p>£250,000</p>
      <ErrorBoundary name="listing.price-chart">
        <PriceChart />
      </ErrorBoundary>
    </main>
  );
}

beforeEach(() => {
  shouldThrow = true;
});

describe("ErrorBoundary", () => {
  it("renders its children when nothing throws", () => {
    shouldThrow = false;
    render(<ListingPage />);
    expect(screen.getByText("Price chart")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("contains a failing section: its siblings keep rendering and only it shows a fallback", () => {
    render(<ListingPage />);

    expect(screen.getByRole("heading", { name: "Listing" })).toBeInTheDocument();
    expect(screen.getByText("£250,000")).toBeInTheDocument();
    expect(screen.queryByText("Price chart")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("This section couldn't load");
  });

  it("reports the error to Sentry, tagged with the boundary's name", () => {
    render(<ListingPage />);

    expect(captureException).toHaveBeenCalledTimes(1);
    const [error, context] = captureException.mock.calls[0];
    expect(error).toEqual(new Error("chart data malformed"));
    expect(context.tags).toEqual({ error_boundary: "listing.price-chart" });
    expect(context.contexts.react.componentStack).toEqual(expect.any(String));
  });

  it("renders the children again when Try again is pressed", () => {
    render(<ListingPage />);
    shouldThrow = false;

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByText("Price chart")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps sibling state intact while a section fails", () => {
    function Counter() {
      const [count, setCount] = useState(0);
      return <button onClick={() => setCount((c) => c + 1)}>Clicked {count}</button>;
    }
    render(
      <>
        <Counter />
        <ErrorBoundary name="test">
          <PriceChart />
        </ErrorBoundary>
      </>
    );

    fireEvent.click(screen.getByRole("button", { name: "Clicked 0" }));
    expect(screen.getByRole("button", { name: "Clicked 1" })).toBeInTheDocument();
  });

  it("renders a custom fallback node", () => {
    render(
      <ErrorBoundary name="test" fallback={<p>Chart could not load</p>}>
        <PriceChart />
      </ErrorBoundary>
    );
    expect(screen.getByText("Chart could not load")).toBeInTheDocument();
  });

  it("passes the error and reset to a fallback function", () => {
    render(
      <ErrorBoundary
        name="test"
        fallback={({ error, reset }) => (
          <button onClick={reset}>Failed: {error.message}</button>
        )}
      >
        <PriceChart />
      </ErrorBoundary>
    );

    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Failed: chart data malformed" }));
    expect(screen.getByText("Price chart")).toBeInTheDocument();
  });

  it("hides the section entirely when the fallback is null", () => {
    const { container } = render(
      <ErrorBoundary name="test" fallback={null}>
        <PriceChart />
      </ErrorBoundary>
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("retries when a reset key changes", () => {
    const { rerender } = render(
      <ErrorBoundary name="test" resetKeys={["a"]}>
        <PriceChart />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();

    shouldThrow = false;
    rerender(
      <ErrorBoundary name="test" resetKeys={["b"]}>
        <PriceChart />
      </ErrorBoundary>
    );
    expect(screen.getByText("Price chart")).toBeInTheDocument();
  });

  it("stays on the fallback when the reset keys are unchanged", () => {
    const { rerender } = render(
      <ErrorBoundary name="test" resetKeys={["a"]}>
        <PriceChart />
      </ErrorBoundary>
    );

    shouldThrow = false;
    rerender(
      <ErrorBoundary name="test" resetKeys={["a"]}>
        <PriceChart />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
