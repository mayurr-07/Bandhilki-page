import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence } from "framer-motion";
import { BarChart3, ShieldCheck, Download } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivitySummaryCard,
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
  const users = useMemo(
    () => allUsers.filter((user) => user.status === "present"),
    [allUsers]
  );

  const presentCount = users.length;

  const selectedCount = useMemo(
    () => allUsers.filter((user) => user.status === "selected").length,
    [allUsers]
  );

  const attendance = useMemo(() => {
    if (selectedCount > 0) {
      return ((presentCount / selectedCount) * 100).toFixed(1);
    }
    return "0.0";
  }, [presentCount, selectedCount]);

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
    () => [
      { accessorKey: "name", header: "Name", cell: ({ row }) => <AvatarCell user={row.original} /> },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "city", header: "City" },
      { accessorKey: "email", header: "Email" },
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
      },
    ],
    []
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
            <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 rounded-xl px-3 py-2 border border-emerald-500/10 tracking-widest uppercase">
              Present Count: {presentCount}
            </span>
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
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_300px] items-start">
          {/* Left Content */}
          <AnalyticsCard title="Attendance Analytics" subtitle="Track every successful entry with premium clarity.">
            <DataTable data={users} columns={columns} />
          </AnalyticsCard>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-4">
            <div className="hidden lg:contents">
              <div className="sticky top-0 space-y-4">
                <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Present" value={String(presentCount)} caption="Verified entries" />
                <ActivitySummaryCard icon={<BarChart3 className="h-5 w-5" />} title="Coverage" value={`${attendance}%`} caption="Total progress" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
              <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Present" value={String(presentCount)} caption="Verified entries" />
              <ActivitySummaryCard icon={<BarChart3 className="h-5 w-5" />} title="Coverage" value={`${attendance}%`} caption="Total progress" />
            </div>
          </div>
        </div>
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
