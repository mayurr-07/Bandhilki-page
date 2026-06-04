import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence } from "framer-motion";
import { ShieldCheck, Download } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  AnalyticsCard,
  AvatarCell,
  DataTable,
  PremiumButton,
  Toast,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { useAuthStore } from "../store/useAuthStore";
import type { BandhilkiUser } from "../types";

const API_BASE =
  (import.meta as unknown as { env: Record<string, string> }).env
    ?.VITE_NEON_API_URL ?? "/api";

export function PresentPage() {
  const allUsers = useBandhilkiStore((state) => state.users);
  const token = useAuthStore((state) => state.token);
  const admin = useAuthStore((state) => state.admin);

  // States
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  // Toasts
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const toastRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastRef.current) {
      clearTimeout(toastRef.current);
      toastRef.current = null;
    }
  }, []);

  // Derive present users
  const [timePreferenceFilter, setTimePreferenceFilter] = useState<string>("all");

  const timePreferenceOptions = useMemo(() => Array.from(new Set(allUsers.filter(u => u.status === "present" && u.timePreference).map(u => u.timePreference))), [allUsers]);

  const users = useMemo(
    () => allUsers.filter((user) => {
      if (user.status !== "present") return false;
      if (timePreferenceFilter !== "all" && user.timePreference !== timePreferenceFilter) return false;
      return true;
    }),
    [allUsers, timePreferenceFilter]
  );

  const presentCount = users.length;



  // Export handlers
  const handleExportPdf = useCallback(async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    showToast("Generating report...", "warning");
    try {
      const res = await fetch(`${API_BASE}/attendance/export/pdf`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error("Failed to export");
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance-report-${new Date().toISOString().split("T")[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      
      showToast("Report exported successfully", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to export report", "error");
    } finally {
      setIsExportingPdf(false);
    }
  }, [token, isExportingPdf, showToast]);

  const handleExportExcel = useCallback(async () => {
    if (isExportingExcel) return;
    setIsExportingExcel(true);
    showToast("Generating report...", "warning");
    try {
      const res = await fetch(`${API_BASE}/attendance/export/excel`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) throw new Error("Failed to export");
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `attendance-report-${new Date().toISOString().split("T")[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      
      showToast("Report exported successfully", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to export report", "error");
    } finally {
      setIsExportingExcel(false);
    }
  }, [token, isExportingExcel, showToast]);

  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => {
      const base: ColumnDef<BandhilkiUser>[] = [
        { accessorKey: "name", header: "Name", cell: ({ row }) => <AvatarCell user={row.original} /> }
      ];

      if (admin?.role === "admin") {
        base.push(
          { accessorKey: "mobile", header: "Mobile" },
          { accessorKey: "city", header: "City" },
          { accessorKey: "email", header: "Email" }
        );
      }

      base.push(
        { accessorKey: "scannedByName", header: "Scanned By", cell: ({ row }) => <span className="font-medium text-white/80">{row.original.scannedByName ?? "—"}</span> },
        { 
          accessorKey: "scanTime", 
          header: "Time", 
          cell: ({ row }) => (
            <div className="flex flex-col">
              <span className="text-white font-medium">{row.original.scanTime ?? "—"}</span>
              {row.original.scannedAt && (
                <span className="text-[10px] text-zinc-500 uppercase">
                  {new Date(row.original.scannedAt).toLocaleDateString()}
                </span>
              )}
            </div>
          ) 
        }
      );

      return base;
    },
    [admin?.role]
  );

  return (
    <DashboardLayout
      title="Attendance"
      subtitle="Track verified entries and real-time occupancy."
    >
      <div className="flex flex-col gap-6">
        {/* Top actions toolbar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[24px] border border-white/8 bg-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="text-sm font-bold tracking-wide text-zinc-300">Live Attendance Tracking</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.15)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              Present Count: {presentCount}
            </span>
            {admin?.role === "admin" && (
              <>
                <PremiumButton 
                  size="sm" 
                  variant="outline" 
                  onClick={handleExportPdf}
                  disabled={isExportingPdf || isExportingExcel}
                  className="border-white/10 bg-white/5 text-zinc-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isExportingPdf ? "Generating PDF..." : "Export PDF"}
                </PremiumButton>
                <PremiumButton 
                  size="sm" 
                  variant="secondary" 
                  onClick={handleExportExcel}
                  disabled={isExportingPdf || isExportingExcel}
                >
                  <Download className="h-3.5 w-3.5" />
                  {isExportingExcel ? "Generating Excel..." : "Export Excel"}
                </PremiumButton>
              </>
            )}
          </div>
        </div>

        {/* Left Content */}
        <AnalyticsCard title="Attendance Analytics" subtitle="Track every successful entry with premium clarity.">
          {users.length > 0 || timePreferenceFilter !== "all" ? (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <select value={timePreferenceFilter} onChange={(e) => setTimePreferenceFilter(e.target.value)} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-44 lg:flex-none">
                  <option value="all">All Time Preferences</option>
                  {timePreferenceOptions.map((c) => <option key={String(c)} value={String(c)}>{c}</option>)}
                </select>
              </div>
              {users.length > 0 ? (
                <DataTable data={users} columns={columns} />
              ) : (
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.08)]">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-semibold text-white">No matches found</h3>
                  <p className="mt-2 text-sm text-zinc-500">Adjust your filters to see results.</p>
                </div>
              )}
            </>
          ) : (
            <DataTable data={users} columns={columns} />
          )}
        </AnalyticsCard>
      </div>

      {/* Premium Toast Container */}
      <AnimatePresence>
        {toast ? (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm">
            <Toast message={toast.message} type={toast.type} onDismiss={dismissToast} />
          </div>
        ) : null}
      </AnimatePresence>
    </DashboardLayout>
  );
}
