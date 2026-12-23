
/** Pick one podcast (select) or several (checkboxes). Only ready podcasts are offered. */
export default function PodcastPicker({
  podcasts,
  value,
  onChange,
  multiple = false,
  label = "Podcast",
}) {
  const ready = podcasts.filter((p) => p.status === "completed");

  if (!multiple) {
    return (
      <label className="block text-sm font-medium">
        {label}
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value || null)}
          className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm"
        >
          <option value="">Choose a podcast</option>
          {ready.map((p) => (
            <option key={p.id} value={p.id}>
              {p.title || "Untitled podcast"}
            </option>
          ))}
        </select>
      </label>
    );
  }

  const toggle = (id) =>
    onChange(
      value.includes(id)
        ? value.filter((v) => v !== id)
        : [...value, id]
    );

  return (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>

      <p className="mb-2 text-xs text-muted">
        Leave all unticked to use every ready podcast.
      </p>

      <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-line bg-surface p-2">
        {ready.length === 0 && (
          <p className="p-2 text-sm text-muted">
            No ready podcasts yet.
          </p>
        )}

        {ready.map((p) => (
          <label
            key={p.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-paper"
          >
            <input
              type="checkbox"
              checked={value.includes(p.id)}
              onChange={() => toggle(p.id)}
              className="h-4 w-4 accent-plum-700"
            />

            <span className="text-sm">
              {p.title || "Untitled podcast"}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
