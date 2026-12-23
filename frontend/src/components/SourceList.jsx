
import TimestampChip from "./TimestampChip.jsx";

/** Transcript passages the answer was built from. Cited ones are marked. */
export default function SourceList({ sources, showPodcast = false }) {
  if (!sources?.length) return null;

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-ink">
        {sources.length} source{sources.length > 1 ? "s" : ""} from the transcript
      </div>

      <div className="space-y-2">
        {sources.map((s) => (
          <div
            key={s.index}
            className={`rounded-lg border p-3 ${
              s.cited
                ? "border-amber-300 bg-amber-50"
                : "border-gray-200 bg-white"
            }`}
          >
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-muted">
                [{s.index}]
              </span>

              {showPodcast && s.podcast_title && (
                <span className="text-sm font-medium text-ink">
                  {s.podcast_title}
                </span>
              )}

              {s.cited && (
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-ink">
                  Cited
                </span>
              )}
            </div>

            <p className="text-sm leading-relaxed text-muted">{s.snippet}</p>

            {s.timestamp != null && (
              <div className="mt-2">
                <TimestampChip
                  seconds={s.timestamp}
                  href={s.youtube_url}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
