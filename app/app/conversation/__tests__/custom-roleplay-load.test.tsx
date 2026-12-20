/** @jest-environment jsdom */

import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { ConversationClient } from "../ConversationClient";

// Opening a custom roleplay must never quietly turn into a free conversation:
// a failed load offers a retry, and a deleted roleplay says so.

jest.mock("@tanstack/react-query", () => ({
  useQuery: jest.fn(),
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));
jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/practice/VoiceCallView", () => ({ VoiceCallView: () => null }));
jest.mock("@/components/ProUpgradeDialog", () => ({ ProUpgradeDialog: () => null }));
jest.mock("@/lib/supabase/client", () => ({ createClient: jest.fn() }));
jest.mock("@/lib/mixpanel", () => ({ track: jest.fn() }));
jest.mock("@/lib/queries/profile", () => ({ useProfile: jest.fn(), useUpdateProfile: jest.fn() }));
jest.mock("@/lib/queries/conversations", () => ({
  useConversationUsage: jest.fn(),
  putTranscript: jest.fn(),
}));

const { useQuery } = jest.requireMock("@tanstack/react-query");
const { useProfile, useUpdateProfile } = jest.requireMock("@/lib/queries/profile");
const { useConversationUsage } = jest.requireMock("@/lib/queries/conversations");

const PROFILE = {
  id: "user-1",
  targetLanguage: "spanish",
  nativeLanguage: "english",
  level: "beginner",
  tutorId: "luna",
  dailyGoalMinutes: 10,
  saveTranscripts: false,
  pro: { isPro: true },
  usage: { freeConversationsRemaining: 0 },
};

beforeEach(() => {
  useProfile.mockReturnValue({ data: PROFILE, isLoading: false, isError: false });
  useUpdateProfile.mockReturnValue({ mutate: jest.fn() });
  useConversationUsage.mockReturnValue({ data: { isPro: true, freeRemaining: 0 } });
});

it("offers a retry when the custom roleplay fails to load, instead of starting a free conversation", () => {
  const refetch = jest.fn();
  useQuery.mockReturnValue({ data: undefined, isPending: false, isError: true, fetchStatus: "idle", refetch });
  render(<ConversationClient roleplayId={null} customId="custom-1" tutorId={null} />);

  expect(screen.getByRole("alert")).toHaveTextContent("This roleplay couldn't load");
  expect(screen.queryByText("Free conversation")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to roleplays" })).toHaveAttribute("href", "/app/roleplay");

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(refetch).toHaveBeenCalledTimes(1);
});

it("treats an offline (paused) load as a failed load, not a deleted roleplay", () => {
  useQuery.mockReturnValue({
    data: undefined,
    isPending: true,
    isError: false,
    fetchStatus: "paused",
    refetch: jest.fn(),
  });
  render(<ConversationClient roleplayId={null} customId="custom-1" tutorId={null} />);

  expect(screen.getByRole("alert")).toHaveTextContent("This roleplay couldn't load");
});

it("says the roleplay is gone when it no longer exists", () => {
  useQuery.mockReturnValue({ data: null, isPending: false, isError: false, fetchStatus: "idle", refetch: jest.fn() });
  render(<ConversationClient roleplayId={null} customId="custom-1" tutorId={null} />);

  expect(screen.getByRole("heading", { name: "This roleplay isn't available" })).toBeInTheDocument();
  expect(screen.queryByText("Free conversation")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to roleplays" })).toHaveAttribute("href", "/app/roleplay");
});

it("still opens a plain free conversation when no custom roleplay was asked for", () => {
  useQuery.mockReturnValue({
    data: undefined,
    isPending: true,
    isError: false,
    fetchStatus: "idle",
    refetch: jest.fn(),
  });
  render(<ConversationClient roleplayId={null} customId={null} tutorId={null} />);

  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByText("Free conversation")).toBeInTheDocument();
});
