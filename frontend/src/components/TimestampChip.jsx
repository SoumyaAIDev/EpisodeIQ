
import { formatTimestamp } from "../utils/format.js";

/**
 * The app's signature element: an amber tape-counter
 * that jumps to that moment on YouTube.
 */

export default function TimestampChip({ seconds, href }) {
  const label = formatTimestamp(seconds);

  const className =
    "inline-flex items-center rounded-md bg-amber-tape px-2 py-0.5 font-mono text-xs font-semibold text-amber-ink tabular-nums";

  if (!href) {
    return <span className={className}>{label}</span>;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`${className} hover:bg-amber-300`}
      aria-label={`Open the video at ${label}`}
    >
      {label}
    </a>
  );
}
