
/* Small shared building blocks used across pages. */

import { AlertTriangle, Loader2 } from "lucide-react";
import { STATUS_LABELS } from "../utils/format.js";

const STATUS_STYLES = {
  completed: "bg-emerald-50 text-ok ring-emerald-200",
  failed: "bg-red-50 text-bad ring-red-200",
  needs_audio: "bg-amber-50 text-warn ring-amber-200",
  awaiting_confirmation: "bg-amber-50 text-warn ring-amber-200",
  cancelled: "bg-slate-100 text-muted ring-slate-200",
};

export function StatusBadge({ status }) {
  const style =
    STATUS_STYLES[status] ||
    "bg-plum-50 text-plum-700 ring-plum-100";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function ProgressBar({ value, label = "Progress" }) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span>{Math.round(value || 0)}%</span>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-plum-100"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value || 0}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-plum-700 transition-all"
          style={{ width: `${Math.min(100, Math.max(0, value || 0))}%` }}
        />
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <Loader2
        className="h-4 w-4 animate-spin"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-bad"
      role="alert"
    >
      <AlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0"
        aria-hidden="true"
      />

      <div className="flex-1">
        <p>{message}</p>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 font-semibold underline"
          >
            Try again
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
      <h3 className="font-semibold text-ink">{title}</h3>

      {text && (
        <p className="mt-2 text-sm text-muted">
          {text}
        </p>
      )}

      {action && (
        <div className="mt-4">
          {action}
        </div>
      )}
    </div>
  );
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-ink">
          {title}
        </h1>

        {description && (
          <p className="mt-1 text-sm text-muted">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}) {
  const styles = {
    primary:
      "bg-plum-700 text-white hover:bg-plum-900 disabled:bg-plum-100 disabled:text-plum-500",

    secondary:
      "bg-surface text-ink ring-1 ring-inset ring-line hover:bg-paper disabled:text-muted",

    danger:
      "bg-surface text-bad ring-1 ring-inset ring-red-200 hover:bg-red-50",
  };

  return (
    <button
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant] || styles.primary} ${className}`}
      {...props}
    />
  );
}

export function Panel({ title, children, className = "" }) {
  return (
    <section
      className={`rounded-xl border border-line bg-surface p-5 ${className}`}
    >
      {title && (
        <h2 className="mb-4 text-lg font-semibold text-ink">
          {title}
        </h2>
      )}

      {children}
    </section>
  );
}
