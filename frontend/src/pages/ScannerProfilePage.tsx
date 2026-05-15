import { useEffect, useState } from "react";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useAuthStore } from "../store/useAuthStore";
import { AnalyticsCard, PremiumButton, Loader } from "../components/BandhilkiUI";
import { Mail, Shield, LogOut, CheckCircle2 } from "lucide-react";
import { apiFetch } from "../services/api";

export function ScannerProfilePage() {
  const admin = useAuthStore((state) => state.admin);
  const logout = useAuthStore((state) => state.logout);
  const [scanCount, setScanCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await apiFetch<{ scanCount: number }>("/scanner/my-stats");
        if (res.success && res.data) {
          setScanCount(res.data.scanCount);
        }
      } catch (err) {
        console.error("Failed to fetch scanner stats:", err);
      } finally {
        setIsLoading(false);
      }
    }
    void fetchStats();
  }, []);

  if (!admin) return null;

  return (
    <DashboardLayout
      title="Staff Profile"
      subtitle="View your account details and performance metrics."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Personal Details */}
        <AnalyticsCard title="Account Information" subtitle="Your official identification within the BANDHILKI hub.">
          <div className="space-y-6">
            <div className="flex items-center gap-5 p-2">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[28px] bg-gradient-to-br from-rose-500 to-fuchsia-600 text-3xl font-bold text-white shadow-[0_0_30px_rgba(217,70,239,0.25)]">
                {admin.avatar}
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-2xl font-bold text-white">{admin.name}</h2>
                <p className="flex items-center gap-2 text-zinc-500">
                  <Mail className="h-3.5 w-3.5" />
                  {admin.email}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Assigned Role</p>
                <div className="mt-3 flex items-center gap-2 text-white">
                  <Shield className="h-4 w-4 text-fuchsia-400" />
                  <span className="font-medium capitalize">{admin.role}</span>
                </div>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Account Status</p>
                <div className="mt-3 flex items-center gap-2 text-white">
                  <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-medium">Active</span>
                </div>
              </div>
            </div>
          </div>
        </AnalyticsCard>

        {/* Scan Performance */}
        <AnalyticsCard title="Scan Performance" subtitle="Real-time attribution metrics for your check-in session.">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="relative mb-6">
              <div className="absolute inset-0 scale-150 rounded-full bg-rose-500/10 blur-3xl" />
              <div className="relative flex h-32 w-32 items-center justify-center rounded-full border border-white/10 bg-black/40 shadow-[0_0_40px_rgba(239,68,68,0.15)]">
                {isLoading ? (
                  <Loader />
                ) : (
                  <span className="text-5xl font-black tracking-tighter text-white">
                    {scanCount ?? 0}
                  </span>
                )}
              </div>
            </div>
            <h4 className="text-lg font-semibold text-white">Total Valid Scans</h4>
            <p className="mt-2 text-sm text-zinc-500">Attendees successfully verified by your station.</p>
            
            <div className="mt-8 flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-4 py-2 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Syncing live with master ledger
            </div>
          </div>
        </AnalyticsCard>

        {/* Session Management */}
        <AnalyticsCard title="Security" subtitle="Manage your current session and access." className="lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-zinc-500">
              Your session will remain active for 7 days unless you manually log out.
            </div>
            <PremiumButton variant="outline" onClick={() => logout()} className="border-rose-500/20 text-rose-300 hover:bg-rose-500/10">
              <LogOut className="h-4 w-4" />
              Logout Securely
            </PremiumButton>
          </div>
        </AnalyticsCard>
      </div>
    </DashboardLayout>
  );
}
