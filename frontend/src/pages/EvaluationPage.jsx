
import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import usePolling from "../hooks/usePolling.js";
import { evaluationApi, getErrorMessage } from "../services/api.js";
import {
  Button,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Panel,
  Spinner,
  StatusBadge,
} from "../components/ui.jsx";
import { formatDate, percent } from "../utils/format.js";

const METRICS = [
  ["hit_rate", "Hit rate", "Questions where at least one relevant chunk was retrieved"],
  ["recall_at_k", "Recall@k", "Share of answer locations found in the top k"],
  ["precision_at_k", "Precision@k", "Share of the top k chunks that were relevant"],
  ["mrr", "MRR", "How high the first relevant chunk ranks (1 = first)"],
  ["faithfulness", "Faithfulness", "Answer claims supported by the retrieved text"],
  ["answer_relevance", "Answer relevance", "How well answers match the expected answers"],
  ["abstention_accuracy", "Says I don't know", "Unanswerable questions correctly declined"],
];

export default function EvaluationPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({
    top_k: 5,
    mode: "hybrid",
    rerank: true,
    use_judge: true,
  });
  const [starting, setStarting] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await evaluationApi.results());
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const running = ["queued", "running"].includes(data?.run?.status);

  usePolling(load, 3000, running);

  const start = async () => {
    setStarting(true);
    setError(null);

    try {
      await evaluationApi.run(form);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  if (!data && !error) return <Spinner />;

  const metrics = data?.run?.metrics;

  const chartData = metrics
    ? METRICS.filter(([key]) => metrics[key] !== null).map(
        ([key, label]) => ({
          name: label,
          value: metrics[key],
        })
      )
    : [];

  const trend = (data?.history || [])
    .filter((h) => h.metrics)
    .slice()
    .reverse()
    .map((h, i) => ({
      run: `#${i + 1}`,
      hit: h.metrics.hit_rate,
      faith: h.metrics.faithfulness,
    }));

  return (
    <>
      <PageHeader
        title="RAG evaluation"
        description="Measure how well retrieval finds the right passages and how faithful the answers are."
      />

      <ErrorBanner message={error} />

      {data && !data.dataset_available ? (
        <EmptyState
          title="Create an evaluation dataset first"
          text="Process 2 or 3 podcasts, then run: python -m app.evaluation.generate_dataset --podcast-id <ID> --podcast-id <ID2>. Review the questions, then come back here."
        />
      ) : (
        <Panel className="mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <label className="text-sm font-medium">
              Top k
              <input
                type="number"
                min={1}
                max={20}
                value={form.top_k}
                onChange={(e) =>
                  setForm({
                    ...form,
                    top_k: Number(e.target.value),
                  })
                }
                className="mt-1 block min-h-11 w-24 rounded-lg border border-line bg-surface px-3"
              />
            </label>

            <label className="text-sm font-medium">
              Search mode
              <select
                value={form.mode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    mode: e.target.value,
                  })
                }
                className="mt-1 block min-h-11 rounded-lg border border-line bg-surface px-3"
              >
                <option value="hybrid">
                  Hybrid (vector + keyword)
                </option>
                <option value="vector">Vector only</option>
              </select>
            </label>

            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.rerank}
                className="h-4 w-4 accent-plum-700"
                onChange={(e) =>
                  setForm({
                    ...form,
                    rerank: e.target.checked,
                  })
                }
              />
              Rerank results
            </label>

            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={form.use_judge}
                className="h-4 w-4 accent-plum-700"
                onChange={(e) =>
                  setForm({
                    ...form,
                    use_judge: e.target.checked,
                  })
                }
              />
              Score answers with an LLM judge
            </label>

            <Button onClick={start} disabled={starting || running}>
              {running ? "Running…" : "Run evaluation"}
            </Button>
          </div>
        </Panel>
      )}

      {data?.run && (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-muted">
            <StatusBadge status={data.run.status} />
            Run from {formatDate(data.run.created_at)}, top k{" "}
            {data.run.config.top_k}, {data.run.config.mode} search,{" "}
            {data.run.config.rerank ? "reranked" : "no reranking"}
          </div>

          {data.run.status === "failed" && (
            <ErrorBanner message={data.run.error_message} />
          )}

          {running && <Spinner label="Evaluating questions" />}

          {metrics && (
            <>
              <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                {METRICS.map(([key, label, help]) => (
                  <div
                    key={key}
                    className="rounded-xl border border-line bg-surface p-4"
                    title={help}
                  >
                    <p className="text-2xl font-bold tabular-nums">
                      {percent(metrics[key])}
                    </p>
                    <p className="text-sm font-medium">{label}</p>
                    <p className="mt-1 text-xs text-muted">{help}</p>
                  </div>
                ))}
              </div>

              <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <Panel title="This run">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ left: 40 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          horizontal={false}
                        />
                        <XAxis
                          type="number"
                          domain={[0, 1]}
                          tickFormatter={(v) => `${v * 100}%`}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={110}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip formatter={(v) => percent(v)} />
                        <Bar
                          dataKey="value"
                          fill="#6a46a3"
                          radius={[0, 4, 4, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>

                <Panel title="Across runs">
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="run" />
                        <YAxis
                          domain={[0, 1]}
                          tickFormatter={(v) => `${v * 100}%`}
                        />
                        <Tooltip formatter={(v) => percent(v)} />
                        <Line
                          type="monotone"
                          dataKey="hit"
                          name="Hit rate"
                          stroke="#6a46a3"
                          strokeWidth={2}
                        />
                        <Line
                          type="monotone"
                          dataKey="faith"
                          name="Faithfulness"
                          stroke="#c98a1e"
                          strokeWidth={2}
                          strokeDasharray="5 3"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </Panel>
              </div>
            </>
          )}

          {data.results.length > 0 && (
            <Panel title="Per-question results">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[44rem] text-left text-sm">
                  <thead className="text-xs text-muted">
                    <tr>
                      <th className="py-2 pr-3">Question</th>
                      <th className="pr-3">Hit</th>
                      <th className="pr-3">Recall</th>
                      <th className="pr-3">Faithful</th>
                      <th className="pr-3">Relevance</th>
                      <th>Declined</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-line">
                    {data.results.map((r) => (
                      <tr key={r.id} className="align-top">
                        <td className="py-2 pr-3">
                          <p className="font-medium">{r.question}</p>

                          {!r.answerable && (
                            <p className="text-xs text-warn">
                              Not in the podcast
                            </p>
                          )}

                          <details>
                            <summary className="cursor-pointer text-xs text-plum-700">
                              Answers
                            </summary>

                            <p className="mt-1 text-xs">
                              <span className="font-medium">
                                Expected:
                              </span>{" "}
                              {r.expected_answer}
                            </p>

                            <p className="mt-1 text-xs">
                              <span className="font-medium">Got:</span>{" "}
                              {r.generated_answer}
                            </p>
                          </details>
                        </td>

                        <td className="pr-3">
                          {r.hit === null ? "–" : r.hit ? "Yes" : "No"}
                        </td>

                        <td className="pr-3 tabular-nums">
                          {percent(r.recall_at_k)}
                        </td>

                        <td className="pr-3 tabular-nums">
                          {percent(r.faithfulness)}
                        </td>

                        <td className="pr-3 tabular-nums">
                          {percent(r.answer_relevance)}
                        </td>

                        <td>{r.abstained ? "Yes" : "No"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}
        </>
      )}
    </>
  );
}
