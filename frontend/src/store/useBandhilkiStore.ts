import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiFetch, mapApiUser } from "../services/api";
import { fetchRegistrations } from "../services/neonApi";
import type {
  BandhilkiUser,
  BandhilkiSettings,
  LinePoint,
  MetricSummary,
  PieSlice,
  ScannerState,
  EmailSettings,
  ScannerSettings,
  RegistrationSettings,
} from "../types";

/* const sampleUsers: BandhilkiUser[] = [
  {
    id: "usr-001",
    name: "Rahul Sharma",
    mobile: "9876543210",
    email: "rahul@gmail.com",
    city: "Pune",
    address: "A-204, Skyline Residency, Baner Road, Pune",
    registeredAt: "May 27, 2024 10:30 AM",
    status: "present",
    qrGenerated: true,
    emailSent: true,
    avatar: "RS",
    scanTime: "10:32 AM",
  },
  {
    id: "usr-002",
    name: "Neha Verma",
    mobile: "9123456780",
    email: "neha@gmail.com",
    city: "Mumbai",
    address: "12B, Marine Heights, Worli, Mumbai",
    registeredAt: "May 27, 2024 10:28 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "NV",
  },
  {
    id: "usr-003",
    name: "Amit Patel",
    mobile: "9988776655",
    email: "amit@gmail.com",
    city: "Surat",
    address: "Plot 42, Diamond Lane, Adajan, Surat",
    registeredAt: "May 27, 2024 10:25 AM",
    status: "selected",
    qrGenerated: true,
    emailSent: true,
    avatar: "AP",
  },
  {
    id: "usr-004",
    name: "Priya Singh",
    mobile: "9000900000",
    email: "priya@gmail.com",
    city: "Delhi",
    registeredAt: "May 27, 2024 10:22 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "PS",
  },
  {
    id: "usr-005",
    name: "Karan Malhotra",
    mobile: "9811198111",
    email: "karan@gmail.com",
    city: "Bangalore",
    registeredAt: "May 27, 2024 10:19 AM",
    status: "selected",
    qrGenerated: true,
    emailSent: true,
    avatar: "KM",
  },
  {
    id: "usr-006",
    name: "Sana Khan",
    mobile: "9898989898",
    email: "sana@gmail.com",
    city: "Hyderabad",
    registeredAt: "May 27, 2024 10:17 AM",
    status: "registration",
    qrGenerated: false,
    emailSent: false,
    avatar: "SK",
  },
  {
    id: "usr-007",
    name: "Arjun Mehta",
    mobile: "9700011111",
    email: "arjun@gmail.com",
    city: "Pune",
    registeredAt: "May 27, 2024 10:13 AM",
    status: "present",
    qrGenerated: true,
    emailSent: true,
    avatar: "AM",
    scanTime: "10:24 AM",
  },
  {
    id: "usr-008",
    name: "Ishita Roy",
    mobile: "9834556677",
    email: "ishita@gmail.com",
    city: "Mumbai",
    registeredAt: "May 27, 2024 10:10 AM",
    status: "selected",
    qrGenerated: true,
    emailSent: false,
    avatar: "IR",
  },
  {
    id: "usr-009",
    name: "Rohan Das",
    mobile: "9911223344",
    email: "rohan@gmail.com",
    city: "Kolkata",
    registeredAt: "May 27, 2024 10:05 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "RD",
  },
  {
    id: "usr-010",
    name: "Meera Joshi",
    mobile: "9822012345",
    email: "meera@gmail.com",
    city: "Jaipur",
    registeredAt: "May 27, 2024 10:00 AM",
    status: "registration",
    qrGenerated: false,
    emailSent: false,
    avatar: "MJ",
  },
  {
    id: "usr-011",
    name: "Vikram Rao",
    mobile: "9765432101",
    email: "vikram@gmail.com",
    city: "Chennai",
    registeredAt: "May 27, 2024 09:56 AM",
    status: "selected",
    qrGenerated: true,
    emailSent: true,
    avatar: "VR",
  },
  {
    id: "usr-012",
    name: "Tanya Kapoor",
    mobile: "9845001122",
    email: "tanya@gmail.com",
    city: "Indore",
    registeredAt: "May 27, 2024 09:49 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "TK",
  },
  {
    id: "usr-013",
    name: "Suresh Raina",
    mobile: "9988112233",
    email: "suresh@gmail.com",
    city: "Chennai",
    registeredAt: "May 27, 2024 09:40 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "SR",
  },
  {
    id: "usr-014",
    name: "Manish Pandey",
    mobile: "9911882233",
    email: "manish@gmail.com",
    city: "Bangalore",
    registeredAt: "May 27, 2024 09:35 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "MP",
  },
  {
    id: "usr-015",
    name: "Hardik Pandya",
    mobile: "9822113344",
    email: "hardik@gmail.com",
    city: "Baroda",
    registeredAt: "May 27, 2024 09:30 AM",
    status: "waiting",
    qrGenerated: false,
    emailSent: false,
    avatar: "HP",
  },
]; */

const baseMetrics: MetricSummary = {
  totalRegistrations: 7000,
  selectedUsers: 300,
  waitingUsers: 6700,
  presentUsers: 215,
};

const lineSeries: LinePoint[] = [
  { label: "May 20", value: 1600 },
  { label: "May 21", value: 2500 },
  { label: "May 22", value: 4100 },
  { label: "May 23", value: 3600 },
  { label: "May 24", value: 4900 },
  { label: "May 25", value: 6200 },
  { label: "May 26", value: 7000 },
];

const selectionBreakdown: PieSlice[] = [
  { label: "Selected", value: 300, color: "#ef4444" },
  { label: "Waiting", value: 6700, color: "#7c3aed" },
  { label: "Rejected", value: 0, color: "#374151" },
];





const defaultSettings: BandhilkiSettings = {
  email: {
    senderName: "BANDHILKI Events",
    replyToEmail: "support@bandhilki.in",
    autoInviteEnabled: true,
    qrSecurityEnabled: true,
  },
  scanner: {
    duplicateScanCooldown: 2500,
    autoMarkPresent: true,
    scannerSound: true,
    invalidQrSound: true,
  },
  registration: {
    minSelectionCount: 300,
    autoWaitingList: false,
    maxRegistrations: 10000,
  },
};

// const IS_DEV = typeof window !== "undefined" && window.location.hostname === "localhost";

const getTimestamp = () =>
  new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

interface BandhilkiState {
  settings: BandhilkiSettings;
  users: BandhilkiUser[];
  scanners: any[];
  metrics: MetricSummary;
  lineSeries: LinePoint[];
  selectionBreakdown: PieSlice[];
  scannerState: ScannerState;
  lastScanned: BandhilkiUser | null;
  selectUser: (id: string) => Promise<void>;
  moveToWaiting: (id: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  generateQr: (id: string) => Promise<void>;
  sendEmail: (id: string) => Promise<void>;
  resendEmail: (id: string) => Promise<void>;
  markPresent: (id: string) => Promise<void>;
  setScannerState: (state: ScannerState) => void;
  selectRandomUsers: (count?: number) => void;
  selectRandomUsersFromPool: (eligibleUserIds: string[], count: number) => number;
  selectByCity: (city: string) => void;
  selectByKeyword: (keyword: string) => void;
  updateEmailSettings: (email: Partial<EmailSettings>) => void;
  updateScannerSettings: (scanner: Partial<ScannerSettings>) => void;
  updateRegistrationSettings: (registration: Partial<RegistrationSettings>) => void;
  saveSettings: () => void;
  sendTestEmail: (email: string) => Promise<boolean>;
  setUsers: (users: BandhilkiUser[]) => void;
  fetchUsers: () => Promise<void>;
  fetchScanners: () => Promise<void>;
  createScanner: (data: any) => Promise<void>;
  updateScanner: (id: string, data: any) => Promise<void>;
  resetScannerPassword: (id: string, password: string) => Promise<void>;
  deleteScanner: (id: string) => Promise<void>;
  showToast: ((message: string, type?: "success" | "error" | "warning") => void) | null;
}

export const useBandhilkiStore = create<BandhilkiState>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,
      users: [],
      scanners: [],
      metrics: baseMetrics,
      lineSeries,
      selectionBreakdown,
      scannerState: "ready",
      lastScanned: null,
      // ─── selectUser ───────────────────────────────────────────────────────
      selectUser: async (id) => {
        // Optimistic update for instant feel
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, status: "selected" as const, qrGenerated: true } : u
          ),
        }));
        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/select`, { method: "PATCH" });
          if (res.data) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(res.data as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[selectUser] API error:", err);
          // Optimistic update stays — polling will reconcile on next tick
        }
      },

      // ─── moveToWaiting ────────────────────────────────────────────────────
      moveToWaiting: async (id) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, status: "waiting" as const } : u
          ),
        }));
        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/waiting`, { method: "PATCH" });
          if (res.data) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(res.data as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[moveToWaiting] API error:", err);
        }
      },

      // ─── deleteUser ───────────────────────────────────────────────────────
      deleteUser: async (id) => {
        // Optimistic removal
        set((state) => ({ users: state.users.filter((u) => u.id !== id) }));
        try {
          await apiFetch(`/users/${id}`, { method: "DELETE" });
        } catch (err) {
          console.error("[deleteUser] API error:", err);
          // Backend may have blocked the delete (selected/present guard)
          // Polling will restore the user on the next cycle if deletion was rejected
        }
      },

      // ─── generateQr ───────────────────────────────────────────────────────
      generateQr: async (id) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, qrGenerated: true } : u
          ),
        }));
        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/generate-qr`, { method: "POST" });
          const data = res.data;
          if (data && data.user) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(data.user as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[generateQr] API error:", err);
        }
      },

      // ─── sendEmail ────────────────────────────────────────────────────────
      sendEmail: async (id) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, emailSent: true } : u
          ),
        }));
        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/send-email`, { method: "POST" });
          const data = res.data;
          if (data) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(data as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[sendEmail] API error:", err);
          throw err;
        }
      },

      // ─── resendEmail ──────────────────────────────────────────────────────
      resendEmail: async (id) => {
        set((state) => ({
          users: state.users.map((u) =>
            u.id === id ? { ...u, emailSent: true } : u
          ),
        }));
        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/resend-email`, { method: "POST" });
          if (res.data) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(res.data as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[resendEmail] API error:", err);
          throw err;
        }
      },

      // ─── markPresent (scanner — keeps instant state machine) ──────────────
      markPresent: async (id) => {
        // Run scanner state checks synchronously against local state first
        // so the scanner page feels instantaneous
        const current = (() => {
          let snap: BandhilkiUser | undefined;
          // Access store snapshot without subscribing
          set((state) => { snap = state.users.find((u) => u.id === id); return {}; });
          return snap;
        })();

        if (!current) {
          set({ scannerState: "invalid" as ScannerState });
          return;
        }

        if (current.status === "present") {
          set({ scannerState: "duplicate" as ScannerState, lastScanned: current });
          return;
        }

        // Optimistic update — fires before the network round-trip
        const optimistic: BandhilkiUser = {
          ...current,
          status: "present" as const,
          scanTime: getTimestamp(),
          qrGenerated: true,
          emailSent: true,
        };
        set((state) => ({
          users: state.users.map((u) => (u.id === id ? optimistic : u)),
          lastScanned: optimistic,
          scannerState: "success" as ScannerState,
        }));

        try {
          const res = await apiFetch<Record<string, unknown>>(`/users/${id}/present`, { method: "PATCH" });
          if (res.data) {
            set((state) => ({
              users: state.users.map((u) => (u.id === id ? mapApiUser(res.data as Record<string, unknown>) : u)),
            }));
          }
        } catch (err) {
          console.error("[markPresent] API error:", err);
          // Scanner state stays success; polling will reconcile
        }
      },
      setScannerState: (scannerState) => set({ scannerState }),
      selectRandomUsers: (count = 3) =>
        set((state) => {
          const pool = state.users.filter(
            (user) => user.status === "registration" || user.status === "waiting"
          );
          const shuffled = [...pool].sort(() => Math.random() - 0.5);
          const selectedIds = shuffled.slice(0, count).map((user) => user.id);

          return {
            users: state.users.map((user) =>
              selectedIds.includes(user.id)
                ? {
                  ...user,
                  status: "selected" as const,
                  qrGenerated: true,
                }
                : user
            ),
          };
        }),
      selectRandomUsersFromPool: (eligibleUserIds, count) => {
        let selectedCount = 0;
        set((state) => {
          const eligibleSet = new Set(eligibleUserIds);
          const eligibleUsers = state.users.filter(
            (user) =>
              eligibleSet.has(user.id) &&
              (user.status === "registration" || user.status === "waiting")
          );

          const shuffled = [...eligibleUsers].sort(() => Math.random() - 0.5);
          const picked = shuffled.slice(0, Math.max(0, count));
          const pickedIds = new Set(picked.map((user) => user.id));
          selectedCount = pickedIds.size;

          if (selectedCount === 0) {
            return {};
          }

          return {
            users: state.users.map((user) =>
              pickedIds.has(user.id)
                ? {
                  ...user,
                  status: "selected" as const,
                  qrGenerated: true,
                }
                : user
            ),
          };
        });
        return selectedCount;
      },
      selectByCity: (city) =>
        set((state) => {
          const targetCity = city.trim().toLowerCase();
          return {
            users: state.users.map((user) => {
              if (
                user.city.toLowerCase() === targetCity &&
                (user.status === "registration" || user.status === "waiting")
              ) {
                return {
                  ...user,
                  status: "selected" as const,
                  qrGenerated: true,
                };
              }
              return user;
            }),
          };
        }),
      selectByKeyword: (keyword) =>
        set((state) => {
          const targetKeyword = keyword.trim().toLowerCase();
          return {
            users: state.users.map((user) => {
              const isEligible = user.status === "registration" || user.status === "waiting";
              const matchesKeyword = [user.name, user.email, user.mobile, user.city]
                .join(" ")
                .toLowerCase()
                .includes(targetKeyword);

              if (isEligible && matchesKeyword) {
                return {
                  ...user,
                  status: "selected" as const,
                  qrGenerated: true,
                };
              }
              return user;
            }),
          };
        }),
      updateEmailSettings: (email) =>
        set((state) => ({
          settings: {
            ...state.settings,
            email: { ...state.settings.email, ...email },
          },
        })),
      updateScannerSettings: (scanner) =>
        set((state) => ({
          settings: {
            ...state.settings,
            scanner: { ...state.settings.scanner, ...scanner },
          },
        })),
      updateRegistrationSettings: (registration) =>
        set((state) => ({
          settings: {
            ...state.settings,
            registration: { ...state.settings.registration, ...registration },
          },
        })),
      saveSettings: () => {
        // Settings are auto-persisted by zustand middleware
      },
      sendTestEmail: async (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return false;

        try {
          const settings = get().settings;
          const res = await apiFetch<{ success: boolean }>("/email/test", {
            method: "POST",
            body: JSON.stringify({
              email,
              senderName: settings.email.senderName,
              replyToEmail: settings.email.replyToEmail,
            }),
          });
          return !!res.success;
        } catch (error) {
          console.error("[Test Email] Failed:", error);
          throw error;
        }
      },
      setUsers: (users) => set({ users }),
      fetchUsers: async () => {
        try {
          const res = await fetchRegistrations();
          if (res.success && res.data) {
            set({ users: res.data });
          }
        } catch (error) {
          console.error("[fetchUsers] Failed:", error);
        }
      },
      fetchScanners: async () => {
        try {
          const res = await apiFetch<any[]>("/admin/scanners");
          if (res.success && res.data) {
            set({ scanners: res.data });
          }
        } catch (error) {
          console.error("[fetchScanners] Failed:", error);
        }
      },
      createScanner: async (data) => {
        const res = await apiFetch<any>("/admin/scanners", {
          method: "POST",
          body: JSON.stringify(data),
        });
        if (res.success) {
          const { fetchScanners } = _get();
          await fetchScanners();
        } else {
          throw new Error(res.message);
        }
      },
      updateScanner: async (id, data) => {
        const res = await apiFetch<any>(`/admin/scanners/${id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        });
        if (res.success) {
          const { fetchScanners } = _get();
          await fetchScanners();
        } else {
          throw new Error(res.message);
        }
      },
      resetScannerPassword: async (id, password) => {
        const res = await apiFetch<any>(`/admin/scanners/${id}/reset-password`, {
          method: "POST",
          body: JSON.stringify({ password }),
        });
        if (!res.success) {
          throw new Error(res.message);
        }
      },
      deleteScanner: async (id) => {
        const res = await apiFetch<any>(`/admin/scanners/${id}`, {
          method: "DELETE",
        });
        if (res.success) {
          const { fetchScanners } = _get();
          await fetchScanners();
        } else {
          throw new Error(res.message);
        }
      },
      showToast: null, // Will be set by component
    }),
    {
      name: "bandhilki-settings",
      partialize: (state) => ({
        settings: state.settings,
      }),
    }
  )
);
