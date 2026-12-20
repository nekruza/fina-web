/** @jest-environment jsdom */

import { fireEvent, render, screen } from "@testing-library/react";
import ProgressPage from "../progress/page";
import FavoritesPage from "../vocabulary/favorites/page";
import LessonsPage from "../vocabulary/lessons/page";

// A failed load must not read as "you have nothing here": each page shows a
// fallback card for the part that failed, with a retry, and keeps the rest.

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/lib/queries/profile", () => ({ useProfile: jest.fn() }));
jest.mock("@/lib/queries/conversations", () => ({ useConversations: jest.fn() }));
jest.mock("@/lib/queries/vocabulary", () => ({
  useFavorites: jest.fn(),
  useFavoriteIds: jest.fn(),
  useToggleFavorite: jest.fn(),
  useCompletedLessons: jest.fn(),
  useGeneratedLessons: jest.fn(),
  useDeleteGeneratedLesson: jest.fn(),
}));

const { useProfile } = jest.requireMock("@/lib/queries/profile");
const { useConversations } = jest.requireMock("@/lib/queries/conversations");
const vocabulary = jest.requireMock("@/lib/queries/vocabulary");

const failed = (refetch = jest.fn()) => ({ data: undefined, isLoading: false, isError: true, refetch });

beforeEach(() => {
  useProfile.mockReturnValue({ data: undefined, isLoading: false });
  vocabulary.useFavoriteIds.mockReturnValue({ data: new Set() });
  vocabulary.useToggleFavorite.mockReturnValue({ mutate: jest.fn() });
  vocabulary.useCompletedLessons.mockReturnValue({ data: new Set() });
  vocabulary.useDeleteGeneratedLesson.mockReturnValue({ mutate: jest.fn() });
});

describe("Progress page", () => {
  it("shows a retryable fallback for the history, not an empty history", () => {
    const refetch = jest.fn();
    useConversations.mockReturnValue(failed(refetch));
    render(<ProgressPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Your conversation history couldn't load");
    expect(screen.queryByText("No saved conversations yet")).not.toBeInTheDocument();
    // The stat tiles above still render.
    expect(screen.getByText("Current streak")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("still shows the empty state when the history loads with nothing in it", () => {
    useConversations.mockReturnValue({ data: { sessions: [] }, isLoading: false, isError: false });
    render(<ProgressPage />);

    expect(screen.getByText("No saved conversations yet")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Favorites page", () => {
  it("shows a retryable fallback, not 'No favorite words yet'", () => {
    const refetch = jest.fn();
    vocabulary.useFavorites.mockReturnValue(failed(refetch));
    render(<FavoritesPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Your favorite words couldn't load");
    expect(screen.queryByText("No favorite words yet")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

describe("Lessons page", () => {
  it("keeps the built-in topics when the learner's AI lessons fail to load", () => {
    const refetch = jest.fn();
    vocabulary.useGeneratedLessons.mockReturnValue(failed(refetch));
    render(<LessonsPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Your AI lessons couldn't load");
    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("says the learner's AI lessons are still loading while the built-in topics show", () => {
    vocabulary.useGeneratedLessons.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
    });
    render(<LessonsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading your AI lessons…");
    expect(screen.getAllByRole("link").length).toBeGreaterThan(0);
  });
});
