/** @jest-environment jsdom */

import { act, renderHook, waitFor } from "@testing-library/react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { QueryProvider } from "../QueryProvider";

jest.mock("sonner", () => ({ toast: { error: jest.fn() } }));

const toastError = toast.error as jest.Mock;

function renderMutation(meta?: Record<string, unknown>) {
  return renderHook(
    () =>
      useMutation({
        meta,
        mutationFn: async () => {
          throw new Error("network down");
        },
      }),
    { wrapper: QueryProvider },
  );
}

describe("QueryProvider mutation errors", () => {
  it("tells the learner when a fire-and-forget mutation fails", async () => {
    const { result } = renderMutation({ errorMessage: "Couldn't delete that lesson. Please try again." });

    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(toastError).toHaveBeenCalledWith("Couldn't delete that lesson. Please try again.");
  });

  it("leaves mutations without an error message to their callers", async () => {
    const { result } = renderMutation();

    act(() => result.current.mutate());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(toastError).not.toHaveBeenCalled();
  });
});
