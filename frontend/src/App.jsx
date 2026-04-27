import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import JobsPage from "./pages/JobsPage.jsx";
import NewJobPage from "./pages/NewJobPage.jsx";
import JobDetailPage from "./pages/JobDetailPage.jsx";
import InterviewPage from "./pages/InterviewPage.jsx";
import ResultsPage from "./pages/ResultsPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/jobs" replace />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/new" element={<NewJobPage />} />
        <Route path="/jobs/:id" element={<JobDetailPage />} />
        <Route path="/jobs/:id/interview/:filename" element={<InterviewPage />} />
        <Route path="/jobs/:id/results" element={<ResultsPage />} />
      </Route>
    </Routes>
  );
}
