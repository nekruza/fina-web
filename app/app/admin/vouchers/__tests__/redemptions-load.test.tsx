/** @jest-environment jsdom */

import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { VoucherAdmin } from "../VoucherAdmin";
import type { VoucherCodeRow } from "@/lib/vouchers";

// A failed redemptions load must not read as "Nobody has used this code yet".

jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const VOUCHER: VoucherCodeRow = {
  id: "v1",
  code: "FINA-TEST",
  description: null,
  duration_days: 30,
  max_redemptions: null,
  redemption_count: 1,
  starts_at: null,
  expires_at: null,
  active: true,
  created_at: "2026-12-01T00:00:00.000Z",
  updated_at: "2026-12-01T00:00:00.000Z",
};

const json = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response);

it("offers a retry when a code's redemptions fail to load", async () => {
  const fetchMock = jest
    .fn()
    .mockReturnValueOnce(json({ vouchers: [VOUCHER] }))
    .mockReturnValueOnce(json({ error: "boom" }, false))
    .mockReturnValueOnce(json({ redemptions: [] }));
  global.fetch = fetchMock as unknown as typeof fetch;

  render(<VoucherAdmin />);
  fireEvent.click(await screen.findByRole("button", { expanded: false, name: /FINA-TEST/ }));

  expect(await screen.findByText("Couldn't load redemptions.")).toBeInTheDocument();
  expect(screen.queryByText("Nobody has used this code yet.")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Nobody has used this code yet.")).toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(3);
});
