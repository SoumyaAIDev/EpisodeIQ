
import { Link } from "react-router-dom";
import { MessagesSquare } from "lucide-react";
import usePodcasts from "../hooks/usePodcasts.js";
import {
  formatDate,
  formatDuration,
  isProcessing,
} from "../utils/format.js";
import {
  Button,
  EmptyState,
  ErrorBanner,
  PageHeader,
  ProgressBar,
  Spinner,
  StatusBadge,
} from "../components/ui.jsx";

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="text-2xl font-bold text-ink">{value}</div>
      <div className="mt-1 text-sm text-muted">{label}</div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    items,
    total,
    status_counts: counts,
    loading,
    error,
    reload,
  } = usePodcasts({ limit: 20 });

  const processing = items.filter((p) => isProcessing(p.status)).length;
  const attention = (counts.failed || 0) + (counts.needs_audio || 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your podcast research workspace"
        action={
          <Button as={Link} to="/podcasts/new">
            Add podcast
          </Button>
        }
      />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total podcasts" value={total} />
        <Stat label="Processing" value={processing} />
        <Stat label="Completed" value={counts.completed || 0} />
        <Stat label="Needs attention" value={attention} />
      </div>

      <div className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">
            Recent podcasts
          </h2>

          <Link
            to="/podcasts"
            className="text-sm font-medium text-plum-700 hover:underline"
          >
            View all
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No podcasts yet"
            description="Add a podcast to start researching and exploring its transcript."
            action={
              <Button as={Link} to="/podcasts/new">
                Add your first podcast
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {items.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-line bg-surface p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/podcasts/${p.id}`}
                      className="font-semibold text-ink hover:text-plum-700"
                    >
                      {p.title || "Fetching title…"}
                    </Link>

                    <p className="mt-1 text-xs text-muted">
                      {p.channel_name ? `${p.channel_name}, ` : ""}
                      {formatDuration(p.duration_seconds)}, added{" "}
                      {formatDate(p.created_at)}
                    </p>
                  </div>

                  <StatusBadge status={p.status} />
                </div>

                {isProcessing(p.status) && (
                  <div className="mt-3">
                    <ProgressBar
                      value={p.progress}
                      label="Processing progress"
                    />
                  </div>
                )}

                {p.status === "completed" && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Link
                      to={`/podcasts/${p.id}`}
                      className="text-sm font-medium text-plum-700 hover:underline"
                    >
                      View summary
                    </Link>

                    <Link
                      to={`/chat/${p.id}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-plum-700 hover:underline"
                    >
                      <MessagesSquare size={15} />
                      Chat with podcast
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
