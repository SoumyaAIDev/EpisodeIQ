
export const STATUS_LABELS = {
  queued: "Queued",
  fetching_transcript: "Fetching captions",
  needs_audio: "Needs audio",
  transcribing: "Transcribing",
  chunking: "Chunking",
  embedding: "Embedding",
  summarizing: "Summarising",
  completed: "Ready",
  failed: "Failed",
  running: "Running",
  awaiting_confirmation: "Waiting for you",
  cancelled: "Cancelled",
};

const DONE = new Set([
  "completed",
  "failed",
  "needs_audio",
  "cancelled",
  "awaiting_confirmation",
]);

export const isProcessing = (status) => !DONE.has(status);

/**
 * 754 -> "12:34"
 * 3725 -> "1:02:05"
 */
export function formatTimestamp(seconds = 0) {
  const total = Math.max(0, Math.floor(seconds));

  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;

  const pad = (n) => String(n).padStart(2, "0");

  return h
    ? `${h}:${pad(m)}:${pad(s)}`
    : `${m}:${pad(s)}`;
}

export function formatDuration(seconds) {
  if (!seconds) return "Unknown length";

  const m = Math.round(seconds / 60);

  return m >= 60
    ? `${Math.floor(m / 60)} h ${m % 60} min`
    : `${m} min`;
}

export function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function youtubeAt(videoId, seconds) {
  return videoId
    ? `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(seconds)}s`
    : null;
}

export const percent = (value) =>
  value === null || value === undefined
    ? "–"
    : `${Math.round(value * 100)}%`;
