
import axios from "axios";

// All requests go to /api on the same origin.
// Vite (dev) or nginx (Docker) forwards them to FastAPI.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 120000,
});

/** Turn any Axios error into one clear sentence for the UI. */
export function getErrorMessage(error) {
  if (error?.response?.data?.detail)
    return error.response.data.detail;

  if (error?.code === "ECONNABORTED")
    return "The server took too long to answer. Try again.";

  if (error?.request && !error.response)
    return "Can't reach the API. Check that the backend is running.";

  return error?.message || "Something went wrong.";
}

export const podcastApi = {
  ingest: (youtubeUrl) =>
    api.post("/podcasts/ingest", {
      youtube_url: youtubeUrl,
    }).then((r) => r.data),

  uploadAudio: ({ file, podcastId, title }, onProgress) => {
    const form = new FormData();

    form.append("file", file);

    if (podcastId) form.append("podcast_id", podcastId);
    if (title) form.append("title", title);

    return api
      .post("/podcasts/upload-audio", form, {
        timeout: 0,
        onUploadProgress: (e) =>
          e.total && onProgress?.(
            Math.round((e.loaded / e.total) * 100)
          ),
      })
      .then((r) => r.data);
  },

  list: (params = {}) =>
    api.get("/podcasts", { params }).then((r) => r.data),

  get: (id) =>
    api.get(`/podcasts/${id}`).then((r) => r.data),

  status: (id) =>
    api.get(`/podcasts/${id}/status`).then((r) => r.data),

  transcript: (id) =>
    api.get(`/podcasts/${id}/transcript`).then((r) => r.data),

  summary: (id) =>
    api.get(`/podcasts/${id}/summary`).then((r) => r.data),

  remove: (id) =>
    api.delete(`/podcasts/${id}`),
};

export const chatApi = {
  ask: (body) =>
    api.post("/chat", body).then((r) => r.data),

  research: (body) =>
    api.post("/research/search", body).then((r) => r.data),
};

export const agentApi = {
  run: (body) =>
    api.post("/agent/run", body).then((r) => r.data),

  status: (runId) =>
    api.get(`/agent/${runId}/status`).then((r) => r.data),

  confirm: (runId, approved) =>
    api.post(`/agent/${runId}/confirm`, { approved })
      .then((r) => r.data),

  list: () =>
    api.get("/agent/runs").then((r) => r.data),
};

export const evaluationApi = {
  run: (body) =>
    api.post("/evaluation/run", body).then((r) => r.data),

  results: (runId) =>
    api.get("/evaluation/results", {
      params: runId ? { run_id: runId } : {},
    }).then((r) => r.data),
};

export default api;
