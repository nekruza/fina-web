/** @jest-environment jsdom */
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { VoiceCallView } from "../VoiceCallView";

jest.mock("@/lib/hooks/useInworldRealtime", () => ({
  useInworldRealtime: jest.fn(),
}));
jest.mock("@/lib/hooks/useTimer", () => ({ useTimer: jest.fn() }));
const mockSpeech = {
  isSupported: true,
  isListening: false,
  transcript: "",
  finalTranscript: "",
  stopListening: jest.fn(),
  startListening: jest.fn(),
  resetTranscript: jest.fn(),
};
jest.mock("@/lib/hooks/useSpeechRecognition", () => ({
  useSpeechRecognition: () => mockSpeech,
}));
jest.mock("@/lib/hooks/useSpeechSynthesis", () => ({
  useSpeechSynthesis: () => ({ cancel: jest.fn(), speakAsync: jest.fn() }),
}));
jest.mock("@/lib/hooks/useAudioVisualizer", () => ({
  useAudioVisualizer: () => ({
    startAnalyser: jest.fn(),
    stopAnalyser: jest.fn(),
  }),
}));
// Flipped by the error-boundary test to make the video area crash mid-call.
let mockVideoAreaThrows = false;
jest.mock("../VideoArea", () => ({
  VideoArea: () => {
    if (mockVideoAreaThrows) throw new Error("video area crashed");
    return null;
  },
}));
jest.mock("@sentry/nextjs", () => ({ captureException: jest.fn() }));
jest.mock("../TranscriptPanel", () => ({ TranscriptPanel: () => null }));
jest.mock("../ControlBar", () => ({
  ControlBar: ({
    onToggleTypedInput,
    onHint,
    onStop,
    typedInputOpen,
    typedInputDisabled,
  }: {
    onToggleTypedInput: () => void;
    onHint: () => void;
    onStop: () => void;
    typedInputOpen: boolean;
    typedInputDisabled?: boolean;
  }) => (
    <>
      <button type="button" aria-label="End call" onClick={onStop}>
        End call
      </button>
      <button
        type="button"
        aria-label="Type a message"
        aria-pressed={typedInputOpen}
        disabled={typedInputDisabled}
        onClick={onToggleTypedInput}
      >
        Type a message
      </button>
      <button type="button" aria-label="Get a hint" onClick={onHint}>
        Get a hint
      </button>
    </>
  ),
}));
jest.mock("../HintOverlay", () => ({ HintOverlay: () => null }));

const { useInworldRealtime } = jest.requireMock("@/lib/hooks/useInworldRealtime");
const { useTimer } = jest.requireMock("@/lib/hooks/useTimer");
const connect = jest.fn();
const disconnect = jest.fn();
const pause = jest.fn();
const stopTrack = jest.fn();
const getUserMedia = jest.fn();
const originalRealtimeFlag = process.env.NEXT_PUBLIC_INWORLD_REALTIME_ENABLED;

function renderCall(sessionId: string | null = "session-1", extra: Partial<ComponentProps<typeof VoiceCallView>> = {}) {
  const onReset = jest.fn();
  const call = () => (
    <VoiceCallView
      roleplay={{
        id: "cafe",
        title: "At the cafe",
        description: "Order a drink",
        difficulty: "Beginner",
        emoji: "☕",
        category: "food",
        userRole: "Customer",
        aiRole: "Barista",
        scenario: "Order a coffee",
      }}
      tutorId="luna"
      language="english"
      level="beginner"
      nativeLanguage="english"
      dailyGoalMinutes={10}
      sessionId={sessionId}
      onComplete={jest.fn()}
      onReset={onReset}
      {...extra}
    />
  );
  const view = render(call());
  return {
    onReset,
    rerender: () => view.rerender(call()),
    unmount: view.unmount,
  };
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_INWORLD_REALTIME_ENABLED = "true";
  global.RTCPeerConnection = jest.fn() as unknown as typeof RTCPeerConnection;
  global.MediaStream = jest.fn(() => ({
    addTrack: jest.fn(),
    getTracks: () => [{ stop: stopTrack }],
  })) as unknown as typeof MediaStream;
  getUserMedia.mockResolvedValue({
    getVideoTracks: () => [{ stop: stopTrack }],
    getAudioTracks: () => [],
    getTracks: () => [{ stop: stopTrack }],
  });
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia },
  });
  connect.mockReset().mockResolvedValue(undefined);
  useInworldRealtime.mockReturnValue({
    connect,
    disconnect,
    messages: [],
    agentState: "idle",
    agentAudioStream: null,
  });
  mockSpeech.transcript = "";
  mockSpeech.finalTranscript = "";
  mockSpeech.stopListening.mockReset();
  mockSpeech.startListening.mockReset();
  mockSpeech.resetTranscript.mockReset();
  useTimer.mockReturnValue({
    seconds: 0,
    formatted: "00:00",
    start: jest.fn(),
    pause,
  });
});

afterAll(() => {
  if (originalRealtimeFlag === undefined) delete process.env.NEXT_PUBLIC_INWORLD_REALTIME_ENABLED;
  else process.env.NEXT_PUBLIC_INWORLD_REALTIME_ENABLED = originalRealtimeFlag;
});

it("passes the started conversation session into realtime setup", async () => {
  renderCall();
  await waitFor(() =>
    expect(connect).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-1",
        model: "google-ai-studio/gemini-3.8-flash",
      }),
    ),
  );
});

it("asks realtime for Czech-capable TTS when the call is in Czech", async () => {
  renderCall("session-1", { language: "czech" });
  await waitFor(() =>
    expect(connect).toHaveBeenCalledWith(
      expect.objectContaining({ voice: "Ashley", ttsModel: "inworld-tts-2", ttsLanguage: "cs-CZ" }),
    ),
  );
});

it("keeps the default TTS model for languages TTS 1.5 already speaks", async () => {
  renderCall();
  await waitFor(() => expect(connect).toHaveBeenCalled());
  expect(connect.mock.calls[0][0]).toMatchObject({ ttsModel: "inworld-tts-1.5-mini" });
  expect(connect.mock.calls[0][0].ttsLanguage).toBeUndefined();
});

it("only opens the typed reply after the message control is clicked", async () => {
  useInworldRealtime.mockReturnValue({
    connect,
    disconnect,
    messages: [],
    agentState: "listening",
    agentAudioStream: null,
  });
  renderCall();
  await waitFor(() => expect(connect).toHaveBeenCalled());
  expect(screen.queryByRole("textbox", { name: "Type a message" })).not.toBeInTheDocument();

  await screen.findByText("Your turn");
  fireEvent.click(screen.getByRole("button", { name: "Type a message" }));
  expect(await screen.findByRole("textbox", { name: "Type a message" })).toBeVisible();
});

it("shows recovery when the provider rejects a response after connecting", async () => {
  const realtime = {
    connect,
    disconnect,
    messages: [],
    agentState: "processing",
    agentAudioStream: null,
    error: null as string | null,
  };
  useInworldRealtime.mockReturnValue(realtime);
  const { rerender } = renderCall();
  await waitFor(() => expect(connect).toHaveBeenCalled());
  realtime.error = "The requested model is not supported";
  rerender();
  expect(
    await screen.findByRole("heading", {
      name: "Couldn’t connect to your tutor",
    }),
  ).toBeVisible();
  expect(pause).toHaveBeenCalled();
  expect(disconnect).toHaveBeenCalled();
  expect(stopTrack).toHaveBeenCalled();
});

it("handles a rejected connection and releases the camera", async () => {
  connect.mockRejectedValue(new Error("Failed to fetch realtime config: 403 — invalid_session"));
  const { onReset } = renderCall();
  expect(
    await screen.findByRole("heading", {
      name: "Couldn’t connect to your tutor",
    }),
  ).toBeVisible();
  expect(pause).toHaveBeenCalled();
  expect(disconnect).toHaveBeenCalled();
  expect(stopTrack).toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Go back" }));
  expect(onReset).toHaveBeenCalled();
});

it("does not request media or connect without a conversation session", async () => {
  renderCall(null);
  expect(
    await screen.findByRole("heading", {
      name: "Couldn’t connect to your tutor",
    }),
  ).toBeVisible();
  expect(getUserMedia).not.toHaveBeenCalled();
  expect(connect).not.toHaveBeenCalled();
});

it("includes the conversation session in fallback voice requests", async () => {
  process.env.NEXT_PUBLIC_INWORLD_REALTIME_ENABLED = "false";
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    body: { getReader: () => ({ read: async () => ({ done: true }) }) },
  });
  renderCall();
  await waitFor(() => expect(global.fetch).toHaveBeenCalledWith("/api/ai/voice", expect.any(Object)));
  const body = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
  expect(body.sessionId).toBe("session-1");
});

it("includes the conversation session in hint requests", async () => {
  global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ hints: ["Try saying hello"] }) });
  renderCall();
  await waitFor(() => expect(connect).toHaveBeenCalled());
  fireEvent.click(screen.getByRole("button", { name: "Get a hint" }));
  await waitFor(() => expect(global.fetch).toHaveBeenCalled());
  const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
  const body = JSON.parse(init.body);
  expect(url).toBe("/api/ai/voice");
  expect(body.isHint).toBe(true);
  expect(body.sessionId).toBe("session-1");
});

describe("leaving mid-call", () => {
  const said = [
    { role: "user", content: "[BEGIN]" },
    { role: "assistant", content: "Hi! What can I get you?" },
    { role: "user", content: "A latte, please" },
  ];

  beforeEach(() => {
    useInworldRealtime.mockReturnValue({
      connect,
      disconnect,
      messages: said,
      agentState: "listening",
      agentAudioStream: null,
      cancelResponse: jest.fn(),
      muteMic: jest.fn(),
    });
    useTimer.mockReturnValue({
      seconds: 42,
      formatted: "00:42",
      start: jest.fn(),
      pause,
    });
  });

  it("hands over what was said when the page is closed", async () => {
    const onLeave = jest.fn();
    renderCall("session-1", { onLeave });
    await waitFor(() => expect(connect).toHaveBeenCalled());

    window.dispatchEvent(new Event("pagehide"));

    expect(onLeave).toHaveBeenCalledWith(said.slice(1), 42);
  });

  it("hands it over when the learner navigates away inside the app", async () => {
    const onLeave = jest.fn();
    const { unmount } = renderCall("session-1", { onLeave });
    await waitFor(() => expect(connect).toHaveBeenCalled());

    unmount();

    expect(onLeave).toHaveBeenCalledWith(said.slice(1), 42);
  });

  it("does nothing when nothing was said", async () => {
    useInworldRealtime.mockReturnValue({
      connect,
      disconnect,
      messages: [{ role: "user", content: "[BEGIN]" }],
      agentState: "listening",
      agentAudioStream: null,
    });
    const onLeave = jest.fn();
    const { unmount } = renderCall("session-1", { onLeave });
    await waitFor(() => expect(connect).toHaveBeenCalled());

    unmount();

    expect(onLeave).not.toHaveBeenCalled();
  });

  it("does not fire after the call was ended normally", async () => {
    const onLeave = jest.fn();
    const onComplete = jest.fn();
    const { unmount } = renderCall("session-1", { onLeave, onComplete });
    await waitFor(() => expect(connect).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "End call" }));
    fireEvent.click(await screen.findByRole("button", { name: "Complete" }));
    unmount();

    expect(onComplete).toHaveBeenCalledWith(said.slice(1), 42);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("tells the learner the transcript will be saved only when saving is on", async () => {
    renderCall("session-1", { saveTranscripts: true });
    await waitFor(() => expect(connect).toHaveBeenCalled());

    fireEvent.click(screen.getByRole("button", { name: "End call" }));

    expect(await screen.findByText("We'll analyze your conversation and save the transcript.")).toBeInTheDocument();
  });
});

describe("fixing a misheard reply", () => {
  const sendText = jest.fn();

  function listeningRealtime() {
    sendText.mockReset();
    useInworldRealtime.mockReturnValue({
      connect,
      disconnect,
      sendText,
      messages: [],
      agentState: "listening",
      agentAudioStream: null,
    });
  }

  async function openEdit(heard = "I would like a cofee") {
    mockSpeech.finalTranscript = heard;
    listeningRealtime();
    renderCall();
    await waitFor(() => expect(connect).toHaveBeenCalled());
    fireEvent.click(await screen.findByRole("button", { name: "Edit spoken reply" }));
  }

  it("lets the learner correct the transcribed words, then sends the corrected text", async () => {
    await openEdit();

    // The mic stops so new speech can't overwrite the text being fixed.
    expect(mockSpeech.stopListening).toHaveBeenCalled();
    const field = screen.getByRole("textbox", { name: "Edit your reply" });
    expect(field).toHaveValue("I would like a cofee");
    // While editing, the raw transcript can't be sent by mistake.
    expect(screen.queryByRole("button", { name: "Send spoken reply" })).not.toBeInTheDocument();

    fireEvent.change(field, { target: { value: "I would like a coffee" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(sendText).toHaveBeenCalledTimes(1);
    expect(sendText).toHaveBeenCalledWith("I would like a coffee");
  });

  it("goes back to listening when the edit is closed without sending", async () => {
    await openEdit();
    mockSpeech.startListening.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Type a message" }));

    expect(screen.queryByRole("textbox", { name: "Edit your reply" })).not.toBeInTheDocument();
    expect(mockSpeech.startListening).toHaveBeenCalledTimes(1);
    expect(sendText).not.toHaveBeenCalled();
  });

  it("Escape cancels the edit and resumes listening", async () => {
    await openEdit();
    mockSpeech.startListening.mockClear();

    fireEvent.keyDown(screen.getByRole("textbox", { name: "Edit your reply" }), { key: "Escape" });

    expect(screen.queryByRole("textbox", { name: "Edit your reply" })).not.toBeInTheDocument();
    expect(mockSpeech.startListening).toHaveBeenCalledTimes(1);
  });

  it("offers no edit before anything has been heard", async () => {
    listeningRealtime();
    renderCall();
    await screen.findByText("Your turn");
    expect(screen.queryByRole("button", { name: "Edit spoken reply" })).not.toBeInTheDocument();
  });
});

describe("error boundaries", () => {
  afterEach(() => {
    mockVideoAreaThrows = false;
  });

  it("keeps the call running when the video area crashes", async () => {
    mockVideoAreaThrows = true;
    renderCall();

    expect(await screen.findByText("Video couldn't load")).toBeInTheDocument();
    // The rest of the call screen is still there, and the call wasn't torn down.
    expect(screen.getByRole("button", { name: "End call" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Get a hint" })).toBeInTheDocument();
    expect(disconnect).not.toHaveBeenCalled();
  });
});
