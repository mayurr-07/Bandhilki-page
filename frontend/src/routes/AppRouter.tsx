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
import { ScannerProfilePage } from "../pages/ScannerProfilePage";
import { SettingsPage } from "../pages/SettingsPage";
import { CameraDebugPage } from "../pages/CameraDebugPage";
import { RequireAuth } from "../components/RequireAuth";
import { useRealtimeRegistrations } from "../hooks/useRealtimeRegistrations";
import { useAuthStore } from "../store/useAuthStore";

function GlobalPoller() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  if (!isAuthenticated) return null;
  
  return <RealtimePoller />;
}

function RealtimePoller() {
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
        <Route path="/dashboard"     element={<RequireAuth allowedRoles={["admin"]}><DashboardPage /></RequireAuth>} />
        <Route path="/registrations" element={<RequireAuth allowedRoles={["admin"]}><RegistrationsPage /></RequireAuth>} />
        <Route path="/selected"      element={<RequireAuth allowedRoles={["admin"]}><SelectedPage /></RequireAuth>} />
        <Route path="/waiting"       element={<RequireAuth allowedRoles={["admin"]}><WaitingPage /></RequireAuth>} />
        <Route path="/present"       element={<RequireAuth allowedRoles={["admin", "scanner"]}><PresentPage /></RequireAuth>} />
        <Route path="/scanner"       element={<RequireAuth allowedRoles={["admin", "scanner"]}><ScannerPage /></RequireAuth>} />
        <Route path="/profile"       element={<RequireAuth allowedRoles={["admin", "scanner"]}><ScannerProfilePage /></RequireAuth>} />
        <Route path="/settings"      element={<RequireAuth allowedRoles={["admin"]}><SettingsPage /></RequireAuth>} />
        <Route path="/camera-debug"  element={<CameraDebugPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
