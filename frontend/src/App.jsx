import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import AppLayout from "./layouts/AppLayout.jsx";

import DashboardPage from "./pages/DashboardPage.jsx";
import AddPodcastPage from "./pages/AddPodcastPage.jsx";
import PodcastDetailsPage from "./pages/PodcastDetailsPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import ResearchPage from "./pages/ResearchPage.jsx";
import AgentPage from "./pages/AgentPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

import { Spinner } from "./components/ui.jsx";

// The charts library is large, so the evaluation page loads only when opened.
const EvaluationPage = lazy(() =>
  import("./pages/EvaluationPage.jsx")
);

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />

        <Route path="add" element={<AddPodcastPage />} />

        <Route
          path="podcasts/:podcastId"
          element={<PodcastDetailsPage />}
        />

        <Route path="chat" element={<ChatPage />} />

        <Route
          path="chat/:podcastId"
          element={<ChatPage />}
        />

        <Route path="research" element={<ResearchPage />} />

        <Route path="agent" element={<AgentPage />} />

        <Route
          path="evaluation"
          element={
            <Suspense fallback={<Spinner />}>
              <EvaluationPage />
            </Suspense>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}