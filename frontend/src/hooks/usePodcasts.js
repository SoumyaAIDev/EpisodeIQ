
import { useCallback, useEffect, useState } from "react";

import { getErrorMessage, podcastApi } from "../services/api.js";
import usePolling from "./usePolling.js";
import { isProcessing } from "../utils/format.js";

/**
 * Load the podcast list.
 * Keeps refreshing while any podcast is still processing.
 */

export default function usePodcasts(params = {}) {
  const [data, setData] = useState({
    items: [],
    total: 0,
    status_counts: {},
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    try {
      setData(await podcastApi.list(JSON.parse(key)));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    load();
  }, [load]);

  usePolling(
    load,
    4000,
    data.items.some((p) => isProcessing(p.status))
  );

  return {
    ...data,
    loading,
    error,
    reload: load,
  };
}
