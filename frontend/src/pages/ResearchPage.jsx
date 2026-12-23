
import { useState } from "react";
import { Link } from "react-router-dom";
import usePodcasts from "../hooks/usePodcasts.js";
import { chatApi, getErrorMessage } from "../services/api.js";
import PodcastPicker from "../components/PodcastPicker.jsx";
import SourceList from "../components/SourceList.jsx";
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  Spinner,
} from "../components/ui.jsx";

const EXAMPLES = [
  "Which podcasts discussed RAG?",
  "Which guests talked about AI agents?",
  "Find every discussion about startup funding",
];

export default function ResearchPage() {
  const { items, loading } = usePodcasts({
    status: "completed",
    limit: 200,
  });

  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const search = async (text) => {
    const q = (text ?? query).trim();

    if (!q) return;

    setQuery(q);
    setBusy(true);
    setError(null);

    try {
      setResult(
        await chatApi.research({
          query: q,
          podcast_ids: selected,
          top_k: 10,
        })
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Research across podcasts"
        description="Search multiple podcast transcripts at once and find relevant discussions with timestamped sources."
      />

      <Panel className="mb-6">
        <div className="mb-4">
          <h2 className="mb-2 text-sm font-semibold">Choose podcasts</h2>

          {loading ? (
            <Spinner />
          ) : (
            <PodcastPicker
              podcasts={items}
              value={selected}
              onChange={setSelected}
              multiple
            />
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            search();
          }}
          className="flex gap-2"
        >
          <label htmlFor="research-query" className="sr-only">
            Research question
          </label>

          <input
            id="research-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What do you want to find?"
            className="min-h-11 flex-1 rounded-lg border border-line bg-surface px-3 text-sm"
          />

          <Button type="submit" disabled={busy || !query.trim()}>
            {busy ? "Searching…" : "Search"}
          </Button>
        </form>
      </Panel>

      {error && <ErrorBanner message={error} />}

      {!result && !busy && (
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => search(e)}
              className="min-h-11 rounded-full border border-line bg-surface px-4 text-sm hover:border-plum-500"
            >
              {e}
            </button>
          ))}
        </div>
      )}

      {busy && <Spinner label="Searching across transcripts" />}

      {result && !busy && (
        <div className="flex flex-col gap-6">
          <Panel>
            {!result.found_in_sources && (
              <p className="mb-3 text-sm font-medium text-amber-700">
                Not found in the transcripts
              </p>
            )}

            <div className="whitespace-pre-wrap text-sm leading-7">
              {result.answer}
            </div>
          </Panel>

          {result.podcasts_matched?.length > 0 && (
            <Panel>
              <h2 className="mb-3 text-sm font-semibold">
                Podcasts matched
              </h2>

              <div className="flex flex-col gap-3">
                {result.podcasts_matched.map((m) => (
                  <div
                    key={m.podcast_id}
                    className="flex items-center justify-between gap-4 border-b border-line pb-3 last:border-0"
                  >
                    <Link
                      to={`/podcasts/${m.podcast_id}`}
                      className="text-sm font-medium text-plum-700 hover:underline"
                    >
                      {m.title || "Untitled"}
                    </Link>

                    <span className="text-xs text-muted">
                      {m.source_count} passage
                      {m.source_count > 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {result.sources?.length > 0 && (
            <Panel>
              <h2 className="mb-3 text-sm font-semibold">
                Sources
              </h2>

              <SourceList
                sources={result.sources}
                showPodcast
              />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}
