
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage, podcastApi } from "../services/api.js";
import usePolling from "../hooks/usePolling.js";
import { isProcessing, STATUS_LABELS } from "../utils/format.js";
import { ErrorBanner, ProgressBar, StatusBadge } from "./ui.jsx";

/** Shows live progress for one podcast until it is ready, needs audio, or failed. */
export default function ProcessingTracker({ podcastId, onStatus }) {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const s = await podcastApi.status(podcastId);
      setStatus(s);
      setError(null);
      onStatus?.(s);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [podcastId, onStatus]);

  useEffect(() => {
    load();
  }, [load]);

  usePolling(load, 3000, !status || isProcessing(status.status));

  if (error) {
    return <ErrorBanner message={error} onRetry={load} />;
  }

  if (!status) return null;

  return (
    <div
      className="space-y-3 rounded-xl border border-line bg-surface p-4"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">
          {STATUS_LABELS[status.status]}
        </span>
        <StatusBadge status={status.status} />
      </div>

      <ProgressBar
        value={status.progress}
        label="Processing progress"
      />

      {status.error_message && (
        <p className="text-sm text-muted">{status.error_message}</p>
      )}

      {status.status === "completed" && (
        <div className="flex flex-wrap gap-3 text-sm font-semibold">
          <Link
            className="text-plum-700 underline underline-offset-2"
            to={`/podcasts/${podcastId}`}
          >
            Open summary
          </Link>

          <Link
            className="text-plum-700 underline underline-offset-2"
            to={`/chat/${podcastId}`}
          >
            Chat with it
          </Link>
        </div>
      )}
    </div>
  );
}
