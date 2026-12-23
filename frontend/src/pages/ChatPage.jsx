
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Mic, Send } from "lucide-react";
import usePodcasts from "../hooks/usePodcasts.js";
import { chatApi, getErrorMessage } from "../services/api.js";
import ChatThread from "../components/ChatThread.jsx";
import PodcastPicker from "../components/PodcastPicker.jsx";
import { Button, EmptyState, PageHeader, Spinner } from "../components/ui.jsx";

const EXAMPLES = [
  "What were the three main lessons?",
  "Which tools were discussed?",
  "What did the guest say about hiring?",
];

export default function ChatPage() {
  const { podcastId } = useParams();
  const navigate = useNavigate();
  const { items, loading } = usePodcasts({
    status: "completed",
    limit: 200,
  });

  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const bottom = useRef(null);
  const recognition = useRef(null);
  const voiceSupported = typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return undefined;

    const recorder = new SpeechRecognition();
    recorder.lang = navigator.language || "en-US";
    recorder.interimResults = true;
    recorder.continuous = false;
    recorder.onstart = () => setListening(true);
    recorder.onend = () => setListening(false);
    recorder.onerror = (event) => {
      setListening(false);
      if (event.error !== "aborted") {
        setVoiceError(event.error === "not-allowed"
          ? "Allow microphone access in your browser to dictate a question."
          : "Voice input stopped. You can type your question instead.");
      }
    };
    recorder.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join(" ")
        .trim();
      setQuestion(transcript);
    };
    recognition.current = recorder;

    return () => {
      try {
        recorder.stop();
      } catch {
        // It may already be stopped when the page changes.
      }
      recognition.current = null;
    };
  }, []);

  useEffect(() => {
    setMessages([]);
  }, [podcastId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, busy]);

  const ask = async (text) => {
    const q = (text ?? question).trim();

    if (!q || !podcastId || busy) return;

    const history = messages
      .filter((m) => !m.error)
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    setMessages((m) => [...m, { role: "user", content: q }]);
    setQuestion("");
    setBusy(true);

    try {
      const res = await chatApi.ask({
        podcast_id: podcastId,
        question: q,
        history,
      });

      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: res.answer,
          sources: res.sources,
          found: res.found_in_sources,
        },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: getErrorMessage(err),
          error: true,
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Chat with a podcast"
        description="Answers come only from the transcript, with timestamps you can click."
      />

      <section className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-plum-900 via-plum-700 to-[#7651aa] px-5 py-6 text-white shadow-xl shadow-plum-900/15 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border border-white/10 bg-white/5" />
        <div className="pointer-events-none absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-amber-tape/15 blur-2xl" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-tape">Your listening room</p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Find the moment that matters.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/80 sm:text-base">
            Ask a question, speak it with the microphone, and jump straight to the cited moment in the episode.
          </p>
        </div>
      </section>

      <div className="mb-6 max-w-md">
        {loading ? (
          <Spinner />
        ) : (
          <PodcastPicker
            podcasts={items}
            value={podcastId}
            onChange={(id) => navigate(id ? `/chat/${id}` : "/chat")}
          />
        )}
      </div>

      {!podcastId ? (
        <EmptyState
          title="Choose a podcast to start"
          text="Only podcasts that finished processing appear in the list."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {messages.length === 0 && (
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => ask(e)}
                  className="min-h-11 rounded-full border border-line bg-surface px-4 text-sm hover:border-plum-500"
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          <ChatThread messages={messages} />

          {busy && <Spinner label="Searching the transcript" />}

          <div ref={bottom} />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
            className="sticky bottom-4 flex gap-2 rounded-xl border border-line bg-surface p-2 shadow-sm"
          >
            <label htmlFor="question" className="sr-only">
              Your question
            </label>

            <input
              id="question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about this podcast"
              maxLength={2000}
              className="min-h-11 flex-1 rounded-lg px-3 text-sm outline-none"
            />

            <button
              type="button"
              onClick={() => {
                setVoiceError("");
                if (listening) {
                  recognition.current?.stop();
                } else {
                  try {
                    recognition.current?.start();
                  } catch {
                    setVoiceError("Voice input could not start. Check microphone access and try again.");
                  }
                }
              }}
              disabled={busy || !voiceSupported}
              aria-label={listening ? "Stop voice input" : "Dictate a question"}
              aria-pressed={listening}
              title={voiceSupported ? "Dictate a question" : "Voice input is not supported in this browser"}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg transition ${
                listening
                  ? "bg-red-100 text-red-700 ring-1 ring-red-200"
                  : "text-muted hover:bg-plum-50 hover:text-plum-700"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
            </button>

            <Button
              type="submit"
              disabled={busy || !question.trim()}
              aria-label="Send question"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
          <p className="-mt-2 min-h-5 px-1 text-xs text-muted" aria-live="polite">
            {voiceError || (listening ? "Listening… tap the microphone again to stop." : "")}
          </p>
        </div>
      )}
    </>
  );
}
