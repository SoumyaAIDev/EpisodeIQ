
import { useState } from "react";
import { getErrorMessage, podcastApi } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import ProcessingTracker from "../components/ProcessingTracker.jsx";
import { Button, ErrorBanner, PageHeader, Panel } from "../components/ui.jsx";

const YOUTUBE = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i;

export default function AddPodcastPage() {
  const toast = useToast();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [trackedId, setTrackedId] = useState(null);

  const submit = async (event) => {
    event.preventDefault();

    if (!YOUTUBE.test(url.trim())) {
      return setError(
        "Enter a YouTube link, like https://www.youtube.com/watch?v=…"
      );
    }

    setBusy(true);
    setError(null);

    try {
      const result = await podcastApi.ingest(url.trim());

      setTrackedId(result.podcast_id);

      toast(
        result.already_exists
          ? "This podcast is already in your library."
          : "Podcast added. Processing has started."
      );

      setUrl("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Add a podcast"
        description="Paste a YouTube link. We’ll retrieve its audio, create a timestamped transcript, and prepare an episode summary."
      />

      <div className="max-w-2xl">
        <Panel title="From YouTube">
          <form onSubmit={submit} className="space-y-3">
            <label className="block text-sm font-medium">
              YouTube link
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
              />
            </label>

            <ErrorBanner message={error} />

            <Button type="submit" disabled={busy}>
              {busy ? "Adding…" : "Add podcast"}
            </Button>
          </form>

          {trackedId && (
            <div className="mt-5 space-y-4">
              <ProcessingTracker
                key={trackedId}
                podcastId={trackedId}
              />
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
