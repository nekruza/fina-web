/** @jest-environment jsdom */

import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import LessonFlashcardsPage from "../page";

// A lesson that fails to load is not a lesson that doesn't exist: the first
// gets a retry, the second a way back. Neither may leave "Loading…" up forever.

const mockParams = { lessonId: "g-abc" };
jest.mock("next/navigation", () => ({
  useParams: () => mockParams,
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/lib/queries/profile", () => ({ useProfile: () => ({ data: undefined }) }));
jest.mock("@/lib/queries/vocabulary", () => ({
  useFavoriteIds: () => ({ data: new Set() }),
  useToggleFavorite: () => ({ mutate: jest.fn() }),
  useMarkLessonCompleted: () => ({ mutate: jest.fn() }),
}));
jest.mock("@/lib/supabase/client", () => ({ createClient: jest.fn() }));
jest.mock("@/lib/db/generatedLessons", () => ({ getGeneratedLesson: jest.fn() }));
jest.mock("@/lib/db/lessons", () => ({
  loadLessonProgress: jest.fn().mockResolvedValue(null),
  saveLessonProgress: jest.fn(),
}));
jest.mock("@/components/vocabulary/FlashcardDeck", () => ({
  FlashcardDeck: ({ lesson }: { lesson: { title: string } }) => <h1>{lesson.title}</h1>,
}));

const { createClient } = jest.requireMock("@/lib/supabase/client");
const { getGeneratedLesson } = jest.requireMock("@/lib/db/generatedLessons");

const getUser = jest.fn();
const LESSON = { id: 1, title: "At the market", words: [] };

beforeEach(() => {
  jest.clearAllMocks();
  // clearAllMocks keeps queued *Once values, which would leak between tests.
  getGeneratedLesson.mockReset();
  mockParams.lessonId = "g-abc";
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  createClient.mockReturnValue({ auth: { getUser } });
});

it("offers a retry when an AI lesson fails to load, then shows it", async () => {
  getGeneratedLesson.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce(LESSON);
  render(<LessonFlashcardsPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent("This lesson couldn't load");
  expect(screen.queryByText("Lesson not found")).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "At the market" })).toBeInTheDocument();
});

it("doesn't hang on loading when checking the session fails", async () => {
  getUser.mockRejectedValue(new Error("auth down"));
  render(<LessonFlashcardsPage />);

  expect(await screen.findByRole("alert")).toHaveTextContent("This lesson couldn't load");
  expect(screen.queryByText("Loading lesson…")).not.toBeInTheDocument();
});

it("still says 'Lesson not found' when the lesson doesn't exist", async () => {
  getGeneratedLesson.mockResolvedValue(null);
  render(<LessonFlashcardsPage />);

  expect(await screen.findByText("Lesson not found")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("opens a built-in lesson even when the session check fails", async () => {
  mockParams.lessonId = "1";
  getUser.mockRejectedValue(new Error("auth down"));
  render(<LessonFlashcardsPage />);

  expect(await screen.findByRole("heading")).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
