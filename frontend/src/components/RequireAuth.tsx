import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import type { ReactNode } from "react";

/**
 * Wraps any route that requires authentication.
 * Redirects unauthenticated users to /login and preserves the intended URL
 * so they are sent back after a successful login.
 */
export function RequireAuth({ 
  children, 
  allowedRoles 
}: { 
  children: ReactNode;
  allowedRoles?: string[];
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const admin = useAuthStore((s) => s.admin);
  const location = useLocation();

  if (!isHydrated) {
    return null; // or a loading spinner
  }

  if (!isAuthenticated || !admin) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(admin.role)) {
    // If scanner tries to access restricted route, send to /scanner
    if (admin.role === "scanner") {
      return <Navigate to="/scanner" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
