import { create } from "zustand";
import { persist } from "zustand/middleware";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface AuthAdmin {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar: string;
}

export interface AuthState {
  token: string | null;
  admin: AuthAdmin | null;
  isAuthenticated: boolean;
  isHydrated: boolean;

  // Actions
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const API_BASE =
  (import.meta as unknown as { env: Record<string, string> }).env
    ?.VITE_NEON_API_URL ?? "/api";

// ─── Store ────────────────────────────────────────────────────────────────────
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      admin: null,
      isAuthenticated: false,
      isHydrated: false,

      // ── login ─────────────────────────────────────────────────────────────
      login: async (email, password) => {
        try {
          const res = await fetch(`${API_BASE}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });

          const json = await res.json() as {
            success: boolean;
            message?: string;
            data?: { token: string; admin: AuthAdmin };
          };

          if (!json.success || !json.data) {
            return { ok: false, message: json.message ?? "Login failed" };
          }

          const admin = {
            ...json.data.admin,
            avatar: json.data.admin.avatar || json.data.admin.name.charAt(0).toUpperCase()
          };

          set({
            token: json.data.token,
            admin,
            isAuthenticated: true,
            isHydrated: true,
          });

          return { ok: true };
        } catch {
          return { ok: false, message: "Network error — server unreachable" };
        }
      },

      // ── logout ────────────────────────────────────────────────────────────
      logout: async () => {
        const { token } = get();
        // Fire-and-forget — server-side logout is a no-op for JWT
        if (token) {
          fetch(`${API_BASE}/auth/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => {});
        }
        set({ token: null, admin: null, isAuthenticated: false });
      },

      // ── refreshMe — validates persisted token on app load ─────────────────
      refreshMe: async () => {
        const { token } = get();
        if (!token) {
          set({ isHydrated: true });
          return;
        }

        try {
          const res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (!res.ok) {
            set({ token: null, admin: null, isAuthenticated: false, isHydrated: true });
            return;
          }

          const json = await res.json() as {
            success: boolean;
            data?: { admin: AuthAdmin };
          };

          if (json.success && json.data?.admin) {
            const admin = {
              ...json.data.admin,
              avatar: json.data.admin.avatar || json.data.admin.name.charAt(0).toUpperCase()
            };
            set({ admin, isAuthenticated: true, isHydrated: true });
          } else {
            set({ token: null, admin: null, isAuthenticated: false, isHydrated: true });
          }
        } catch {
          // Network down — keep optimistic state (token still valid locally)
          set({ isHydrated: true });
        }
      },
    }),
    {
      name: "bandhilki-auth",
      // Only persist token + admin
      partialize: (state) => ({
        token: state.token,
        admin: state.admin,
      }),
      onRehydrateStorage: () => (state) => {
        // This is called after hydration
        if (state) {
          // Sync isAuthenticated with token presence on hydration
          state.isAuthenticated = !!state.token;
          state.isHydrated = true;
        } else {
          // If no state found (first run), still mark as hydrated
          useAuthStore.setState({ isHydrated: true });
        }
      },
    }
  )
);
