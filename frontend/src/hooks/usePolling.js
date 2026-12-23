
import { useEffect, useRef } from "react";

/**
 * Call `callback` every `intervalMs` while `active` is true.
 * Stops polling when the component unmounts.
 */

export default function usePolling(callback, intervalMs, active) {
  const saved = useRef(callback);

  useEffect(() => {
    saved.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!active) return undefined;

    const id = setInterval(() => saved.current(), intervalMs);

    return () => clearInterval(id);
  }, [intervalMs, active]);
}
