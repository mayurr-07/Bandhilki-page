import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { RegistrationsPage } from "../pages/RegistrationsPage";
import { SelectedPage } from "../pages/SelectedPage";
import { WaitingPage } from "../pages/WaitingPage";
import { PresentPage } from "../pages/PresentPage";
import { ScannerPage } from "../pages/ScannerPage";
import { SettingsPage } from "../pages/SettingsPage";
import { CameraDebugPage } from "../pages/CameraDebugPage";
import { RequireAuth } from "../components/RequireAuth";
import { useRealtimeRegistrations } from "../hooks/useRealtimeRegistrations";
import { useAuthStore } from "../store/useAuthStore";

function GlobalPoller() {
  useRealtimeRegistrations();
  return null;
}

/** On cold start, validate any persisted token against the server. */
function AuthInitializer() {
  const refreshMe = useAuthStore((s) => s.refreshMe);
  useEffect(() => { void refreshMe(); }, [refreshMe]);
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthInitializer />
      <GlobalPoller />
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected */}
        <Route path="/dashboard"     element={<RequireAuth><DashboardPage /></RequireAuth>} />
        <Route path="/registrations" element={<RequireAuth><RegistrationsPage /></RequireAuth>} />
        <Route path="/selected"      element={<RequireAuth><SelectedPage /></RequireAuth>} />
        <Route path="/waiting"       element={<RequireAuth><WaitingPage /></RequireAuth>} />
        <Route path="/present"       element={<RequireAuth><PresentPage /></RequireAuth>} />
        <Route path="/scanner"       element={<RequireAuth><ScannerPage /></RequireAuth>} />
        <Route path="/settings"      element={<RequireAuth><SettingsPage /></RequireAuth>} />
        <Route path="/camera-debug"  element={<CameraDebugPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
