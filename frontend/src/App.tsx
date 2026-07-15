import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { useAuth } from "./auth/AuthContext";
import { HomePage } from "./pages/HomePage";
import { DashboardPage } from "./pages/DashboardPage";
import { WorkerHomePage } from "./pages/WorkerHomePage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { InvitePage } from "./pages/InvitePage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { NewProjectPage } from "./pages/NewProjectPage";
import { ProjectDetailPage } from "./pages/ProjectDetailPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { TeamPage } from "./pages/TeamPage";
import "./App.css";

const CalendarPage = lazy(() =>
  import("./pages/CalendarPage").then((module) => ({ default: module.CalendarPage })),
);

// Головна після логіну: WORKER бачить свою робочу сторінку, решта - метрики-дашборд
function DashboardHome() {
  const { user } = useAuth();
  return user?.role === "WORKER" ? <WorkerHomePage /> : <DashboardPage />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <DashboardHome />
            </ProtectedRoute>
          }
        />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="invite/:token" element={<InvitePage />} />
        <Route
          path="onboarding"
          element={
            <ProtectedRoute roles={["ADMIN", "HEAD_MANAGER", "MANAGER"]}>
              <OnboardingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="projects"
          element={
            <ProtectedRoute>
              <ProjectsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="projects/new"
          element={
            <ProtectedRoute>
              <NewProjectPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="projects/:id"
          element={
            <ProtectedRoute>
              <ProjectDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="calendar"
          element={
            <ProtectedRoute>
              <Suspense fallback={<p className="muted">Loading calendar…</p>}>
                <CalendarPage />
              </Suspense>
            </ProtectedRoute>
          }
        />
        <Route
          path="team"
          element={
            <ProtectedRoute roles={["ADMIN", "HEAD_MANAGER", "MANAGER"]}>
              <TeamPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/users"
          element={
            <ProtectedRoute roles={["ADMIN"]}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
