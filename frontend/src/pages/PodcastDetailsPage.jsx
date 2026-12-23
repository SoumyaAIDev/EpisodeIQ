
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage, podcastApi } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import ProcessingTracker from "../components/ProcessingTracker.jsx";
import TimestampChip from "../components/TimestampChip.jsx";
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  Spinner,
  StatusBadge,
} from "../components/ui.jsx";
import { formatDuration, youtubeAt } from "../utils/format.js";

const TABS = ["Summary", "Chapters", "Transcript"];

function List({ items }) {
  if (!items?.length) return <p className="text-sm text-muted">Nothing mentioned.</p>;

  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
      {items.map((x, i) => (
        <li key={i}>{x}</li>
      ))}
    </ul>
  );
}

function SummaryTab({ summary }) {
  const ins = summary.insights;

  return (
    <div className="space-y-6">
      <Panel title="Short summary">
        <p className="text-sm leading-relaxed text-ink">
          {summary.short_summary}
        </p>
      </Panel>

      <Panel title="Detailed summary">
        <p className="whitespace-pre-line text-sm leading-relaxed text-ink">
          {summary.detailed_summary}
        </p>
      </Panel>

      <Panel title="Guests">
        {ins.guests.length ? (
          <ul className="space-y-2">
            {ins.guests.map((g, i) => (
              <li key={i} className="text-sm">
                <strong>{g.name}:</strong> {g.description}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No guests identified.</p>
        )}
      </Panel>

      <Panel title="Topics">
        <List items={ins.main_topics} />
      </Panel>

      <Panel title="Key takeaways">
        <List items={ins.key_takeaways} />
      </Panel>

      <Panel title="Action items">
        <List items={ins.action_items} />
      </Panel>

      <Panel title="Resources mentioned">
        {ins.resources.length ? (
          <ul className="space-y-2">
            {ins.resources.map((r, i) => (
              <li key={i} className="text-sm">
                <strong>{r.title}</strong> ({r.kind}): {r.mentioned_context}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nothing mentioned.</p>
        )}
      </Panel>
    </div>
  );
}

function ChaptersTab({ chapters, videoId }) {
  return (
    <div className="space-y-3">
      {chapters.map((c, i) => (
        <div
          key={i}
          className="rounded-xl border border-line bg-surface p-4"
        >
          <div className="mb-2 flex items-center gap-3">
            <TimestampChip
              seconds={c.start_seconds}
              href={youtubeAt(videoId, c.start_seconds)}
            />
            <h3 className="font-semibold text-ink">{c.title}</h3>
          </div>

          <p className="text-sm leading-relaxed text-muted">{c.summary}</p>
        </div>
      ))}
    </div>
  );
}

function TranscriptTab({ transcript, videoId }) {
  const [query, setQuery] = useState("");

  // Group short caption lines into ~30-second paragraphs for easier reading.
  const paragraphs = useMemo(() => {
    const out = [];

    for (const seg of transcript.segments) {
      const last = out[out.length - 1];

      if (!last || seg.start - last.start >= 30) {
        out.push({ start: seg.start, text: seg.text });
      } else {
        last.text += ` ${seg.text}`;
      }
    }

    return out;
  }, [transcript]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? paragraphs.filter((p) => p.text.toLowerCase().includes(q))
    : paragraphs;

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Search the transcript
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. hiring"
          className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
        />
      </label>

      <p className="text-xs text-muted">
        {transcript.word_count.toLocaleString()} words from{" "}
        {transcript.source === "captions"
          ? "YouTube captions"
          : "Whisper transcription"}
        {q && `, ${shown.length} matching passages`}
      </p>

      <div className="space-y-3">
        {shown.map((p, i) => (
          <div
            key={i}
            className="flex gap-3 rounded-lg border border-line bg-surface p-3"
          >
            <TimestampChip
              seconds={p.start}
              href={youtubeAt(videoId, p.start)}
            />

            <p className="text-sm leading-relaxed text-ink">{p.text}</p>
          </div>
        ))}

        {shown.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            No matching passages found.
          </p>
        )}
      </div>
    </div>
  );
}

export default function PodcastDetailsPage() {
  const { podcastId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [podcast, setPodcast] = useState(null);
  const [summary, setSummary] = useState(null);
  const [transcript, setTranscript] = useState(null);
  const [tab, setTab] = useState("Summary");
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const p = await podcastApi.get(podcastId);

        if (cancelled) return;

        setPodcast(p);

        if (p.status === "completed") {
          const [s, t] = await Promise.all([
            podcastApi.summary(podcastId),
            podcastApi.transcript(podcastId),
          ]);

          if (!cancelled) {
            setSummary(s);
            setTranscript(t);
          }
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [podcastId, refresh]);

  const remove = async () => {
    if (
      !window.confirm(
        "Delete this podcast and everything generated from it?"
      )
    ) {
      return;
    }

    try {
      await podcastApi.remove(podcastId);
      toast("Podcast deleted.");
      navigate("/");
    } catch (err) {
      toast(getErrorMessage(err), "error");
    }
  };

  if (error) {
    return <ErrorBanner message={error} />;
  }

  if (!podcast) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={podcast.title || "Podcast details"}
        description={`${podcast.channel_name || "Unknown channel"} · ${formatDuration(podcast.duration_seconds)}`}
        action={
          <div className="flex flex-wrap gap-2">
            {podcast.status === "completed" && (
              <Button as={Link} to={`/chat/${podcastId}`}>
                Chat with this podcast
              </Button>
            )}

            <Button variant="secondary" onClick={remove}>
              Delete
            </Button>
          </div>
        }
      />

      {podcast.status !== "completed" ? (
        <ProcessingTracker
          podcastId={podcastId}
          onStatus={(s) =>
            s.status === "completed" && setRefresh((n) => n + 1)
          }
        />
      ) : !summary ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="mb-6 flex gap-2 overflow-x-auto border-b border-line">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`min-h-11 px-4 text-sm font-medium ${
                  tab === t
                    ? "border-b-2 border-plum-700 text-plum-700"
                    : "text-muted hover:text-ink"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "Summary" && <SummaryTab summary={summary} />}

          {tab === "Chapters" && (
            <ChaptersTab
              chapters={summary.chapters || []}
              videoId={podcast.video_id}
            />
          )}

          {tab === "Transcript" && transcript && (
            <TranscriptTab
              transcript={transcript}
              videoId={podcast.video_id}
            />
          )}
        </>
      )}
    </>
  );
}
