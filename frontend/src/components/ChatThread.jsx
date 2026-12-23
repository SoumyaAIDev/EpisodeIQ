
import SourceList from "./SourceList.jsx";

/** A list of chat turns: user questions on the right, answers with sources on the left. */
export default function ChatThread({ messages, showPodcast = false }) {
  return (
    <div className="flex flex-col gap-4">
      {messages.map((m, i) => (
        <div
          key={m.id ?? i}
          className={`flex ${
            m.role === "user" ? "justify-end" : "justify-start"
          }`}
        >
          {m.role === "user" ? (
            <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-plum px-4 py-3 text-sm text-white">
              {m.content}
            </div>
          ) : (
            <div className="w-full max-w-[85%] space-y-3">
              {m.error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {m.content}
                </div>
              ) : (
                <>
                  {m.found === false && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      Not found in the transcript
                    </div>
                  )}

                  <div className="rounded-2xl rounded-bl-sm bg-surface px-4 py-3 text-sm leading-relaxed text-ink shadow-sm">
                    {m.content}
                  </div>

                  {m.sources?.length > 0 && (
                    <SourceList
                      sources={m.sources}
                      showPodcast={showPodcast}
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
