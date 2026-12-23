
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  CircleDashed,
  Hand,
  Loader2,
  Mail,
  XCircle,
} from "lucide-react";
import usePodcasts from "../hooks/usePodcasts.js";
import usePolling from "../hooks/usePolling.js";
import { agentApi, getErrorMessage } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import PodcastPicker from "../components/PodcastPicker.jsx";
import {
  Button,
  ErrorBanner,
  PageHeader,
  Panel,
  Spinner,
  StatusBadge,
} from "../components/ui.jsx";
import { formatDate } from "../utils/format.js";

const EXAMPLES = [
  "Find the five most useful lessons from this podcast and email them to me.",
  "Compare how these podcasts talk about AI agents.",
  "Write a research report on what the guests recommend for learning AI engineering.",
];

const TOOL_NAMES = {
  get_transcript: "Read the transcript",
  search_chunks: "Search transcripts",
  summarize_section: "Summarise a section",
  extract_action_items: "Extract action items",
  extract_recommendations: "Extract recommendations",
  compare_podcasts: "Compare podcasts",
  generate_research_report: "Write a research report",
  send_email: "Send an email",
};

function StepIcon({ status }) {
  const cls = "h-5 w-5 shrink-0";

  if (status === "done") {
    return <CheckCircle2 className={`${cls} text-ok`} aria-hidden="true" />;
  }

  if (status === "error" || status === "rejected") {
    return <XCircle className={`${cls} text-bad`} aria-hidden="true" />;
  }

  if (status === "awaiting_approval") {
    return <Hand className={`${cls} text-warn`} aria-hidden="true" />;
  }

  if (status === "running") {
    return (
      <Loader2
        className={`${cls} animate-spin text-plum-500`}
        aria-hidden="true"
      />
    );
  }

  return <CircleDashed className={`${cls} text-muted`} aria-hidden="true" />;
}

function ApprovalCard({ action, onDecide, deciding }) {
  const args = action.args || {};

  return (
    <div
      className="rounded-xl border-2 border-amber-tape bg-amber-50 p-5"
      role="region"
      aria-label="Approval needed"
    >
      <div className="mb-3 flex items-center gap-2 font-semibold text-amber-ink">
        <Mail className="h-5 w-5" aria-hidden="true" />
        The agent wants to send this email
      </div>

      <dl className="mb-3 grid gap-1 text-sm sm:grid-cols-[5rem_1fr]">
        <dt className="text-muted">To</dt>
        <dd>{args.recipient}</dd>

        <dt className="text-muted">Subject</dt>
        <dd className="font-medium">{args.subject}</dd>
      </dl>

      <pre className="mb-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-surface p-3 font-sans text-sm">
        {args.content}
      </pre>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onDecide(true)} disabled={deciding}>
          Approve and send
        </Button>

        <Button
          variant="secondary"
          onClick={() => onDecide(false)}
          disabled={deciding}
        >
          Don't send
        </Button>
      </div>
    </div>
  );
}

export default function AgentPage() {
  const toast = useToast();
  const { items } = usePodcasts({ status: "completed", limit: 200 });

  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState([]);
  const [email, setEmail] = useState("");
  const [runId, setRunId] = useState(null);
  const [run, setRun] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadHistory = useCallback(
    () => agentApi.list().then(setHistory).catch(() => {}),
    []
  );

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const loadRun = useCallback(async () => {
    if (!runId) return;

    try {
      const r = await agentApi.status(runId);
      setRun(r);

      if (!["queued", "running"].includes(r.status)) {
        loadHistory();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [runId, loadHistory]);

  useEffect(() => {
    setRun(null);
    loadRun();
  }, [runId]); // eslint-disable-line react-hooks/exhaustive-deps

  usePolling(
    loadRun,
    2000,
    !!runId && (!run || ["queued", "running"].includes(run.status))
  );

  const start = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const created = await agentApi.run({
        message,
        podcast_ids: selected,
        user_email: email.trim() || null,
      });

      setRunId(created.run_id);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const decide = async (approved) => {
    setBusy(true);

    try {
      await agentApi.confirm(runId, approved);

      toast(
        approved
          ? "Approved. The agent is sending the email."
          : "Email cancelled."
      );

      setRun((r) => ({
        ...r,
        status: "running",
        pending_action: null,
      }));
    } catch (err) {
      toast(getErrorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Research agent"
        description="Give the agent a task. It decides which tools to use, and asks you before sending any email."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-6">
          <Panel>
            <form onSubmit={start} className="space-y-4">
              <label className="block text-sm font-medium">
                Task

                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  required
                  minLength={2}
                  placeholder="What should the agent do?"
                  className="mt-1 block w-full rounded-lg border border-line bg-surface p-3 text-sm"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setMessage(e)}
                    className="min-h-11 rounded-full border border-line px-3 text-left text-xs hover:border-plum-500"
                  >
                    {e}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <PodcastPicker
                  multiple
                  podcasts={items}
                  value={selected}
                  onChange={setSelected}
                  label="Podcasts in scope"
                />

                <label className="block text-sm font-medium">
                  Your email (needed only for email tasks)

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                </label>
              </div>

              <ErrorBanner message={error} />

              <Button
                type="submit"
                disabled={busy || message.trim().length < 2}
              >
                Start the agent
              </Button>
            </form>
          </Panel>

          {runId && !run && <Spinner label="Starting the agent" />}

          {run && (
            <Panel>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Run</h2>
                <StatusBadge status={run.status} />
              </div>

              <p className="mb-4 text-sm text-muted">
                {run.user_message}
              </p>

              <ol className="mb-4 space-y-2" aria-label="Agent steps">
                {run.steps.length === 0 &&
                  ["queued", "running"].includes(run.status) && (
                    <Spinner label="The agent is planning" />
                  )}

                {run.steps.map((s) => (
                  <li
                    key={s.id}
                    className="flex gap-3 rounded-lg border border-line p-3 text-sm"
                  >
                    <StepIcon status={s.status} />

                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {TOOL_NAMES[s.tool] || s.tool}
                      </p>

                      <p className="truncate font-mono text-xs text-muted">
                        {JSON.stringify(s.args)}
                      </p>

                      {s.result_preview && (
                        <details className="mt-1">
                          <summary className="cursor-pointer text-xs text-plum-700">
                            Result
                          </summary>

                          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap font-sans text-xs text-muted">
                            {s.result_preview}
                          </pre>
                        </details>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              {run.status === "awaiting_confirmation" &&
                run.pending_action && (
                  <ApprovalCard
                    action={run.pending_action}
                    onDecide={decide}
                    deciding={busy}
                  />
                )}

              {run.status === "failed" && (
                <ErrorBanner message={run.error_message} />
              )}

              {run.final_output && (
                <div className="rounded-lg bg-paper p-4">
                  <h3 className="mb-2 font-semibold">Result</h3>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {run.final_output}
                  </p>
                </div>
              )}
            </Panel>
          )}
        </div>

        <aside>
          <h2 className="mb-2 font-semibold">Recent runs</h2>

          {history.length === 0 ? (
            <p className="text-sm text-muted">No runs yet.</p>
          ) : (
            <ul className="space-y-2">
              {history.map((h) => (
                <li key={h.run_id}>
                  <button
                    type="button"
                    onClick={() => setRunId(h.run_id)}
                    className={`w-full rounded-lg border p-3 text-left text-sm hover:border-plum-500 ${
                      h.run_id === runId
                        ? "border-plum-500 bg-plum-50"
                        : "border-line bg-surface"
                    }`}
                  >
                    <span className="line-clamp-2">
                      {h.user_message}
                    </span>

                    <span className="mt-1 flex items-center justify-between gap-2 text-xs text-muted">
                      {formatDate(h.created_at)}
                      <StatusBadge status={h.status} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
