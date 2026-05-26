import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Mail,
  PieChart,
  QrCode,
  RefreshCw,
  ScanLine,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import {
  ActionButton,
  AnalyticsCard,
  AvatarCell,
  DataTable,
  LineChart,
  DonutChart,
  MetricCard,
  PremiumButton,
  PremiumModal,
  QuickActionGrid,
  StatusBadge,
  Toast,
} from "../components/BandhilkiUI";
import { cn } from "../utils/cn";
import { useDashboardMetrics } from "../hooks/useDashboardMetrics";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import type { BandhilkiUser } from "../types";
import { ImportSelectedModal } from "../components/ImportSelectedModal";

// Dev-safe minimum: low for testing, 300 for production builds.
const IS_DEV = typeof window !== "undefined" && window.location.hostname === "localhost";
const MIN_SELECTION_COUNT = IS_DEV ? 2 : 300;

type DashboardModal = "random" | "qr" | "email" | "delete" | "view" | null;

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className="mt-3 text-sm text-white">{value}</p>
    </div>
  );
}

export function DashboardPage() {
  const { metrics, lineSeries, selectionBreakdown, recentRegistrations } = useDashboardMetrics();
  
  // Polling is now global (DashboardLayout → GlobalPoller).
  const users = useBandhilkiStore((state) => state.users);
  const selectRandomUsersFromPool = useBandhilkiStore((state) => state.selectRandomUsersFromPool);
  const generateQr = useBandhilkiStore((state) => state.generateQr);
  const resendEmail = useBandhilkiStore((state) => state.resendEmail);
  const deleteUser = useBandhilkiStore((state) => state.deleteUser);
  const [activeUser, setActiveUser] = useState<BandhilkiUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BandhilkiUser | null>(null);
  const [modalType, setModalType] = useState<DashboardModal>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const navigate = useNavigate();

  // Random selection modal state
  const [randomCount, setRandomCount] = useState(MIN_SELECTION_COUNT);
  const [randomCity, setRandomCity] = useState<string>("");
  const [randomKeyword, setRandomKeyword] = useState<string>("");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [randomCountError, setRandomCountError] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const toastRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastRef.current) { clearTimeout(toastRef.current); toastRef.current = null; }
  }, []);

  useEffect(() => {
    return () => {
      if (toastRef.current) { clearTimeout(toastRef.current); toastRef.current = null; }
    };
  }, []);

  const cityOptions = useMemo(() => Array.from(new Set(users.map((u) => u.city))), [users]);

  // Computed counts for dynamic stats & confirmation modals
  const qrEligible = useMemo(
    () => users.filter((u) => u.status === "selected" && !u.qrGenerated),
    [users]
  );
  const emailEligible = useMemo(
    () => users.filter((u) => u.status === "selected" && !u.emailSent),
    [users]
  );
  const eligiblePool = useMemo(
    () => users.filter((u) => u.status === "registration" || u.status === "waiting"),
    [users]
  );
  const presentCount = useMemo(() => users.filter((u) => u.status === "present").length, [users]);
  const selectedTotal = useMemo(() => users.filter((u) => u.status === "selected").length, [users]);
  const successRate = (presentCount + selectedTotal) > 0 ? `${((presentCount / (presentCount + selectedTotal)) * 100).toFixed(1)}%` : "0%";

  // ─── Status-based table actions ───────────────────────────────────────
  const getRowActions = useCallback(
    (user: BandhilkiUser) => {
      switch (user.status) {
        case "registration":
          return [
            { label: "View", icon: <Eye className="h-4 w-4" />, action: () => { setActiveUser(user); setModalType("view"); }, variant: "default" as const },
            { label: "Delete", icon: <Trash2 className="h-4 w-4" />, action: () => { setDeleteTarget(user); setModalType("delete"); }, variant: "danger" as const },
          ];
        case "selected":
          return [
            { label: "View", icon: <Eye className="h-4 w-4" />, action: () => { setActiveUser(user); setModalType("view"); }, variant: "default" as const },
            { label: "Generate QR", icon: <QrCode className="h-4 w-4" />, action: () => { if (!user.qrGenerated) { generateQr(user.id); showToast(`QR generated for ${user.name}`); } else { showToast("QR already generated", "warning"); } }, variant: "primary" as const, disabled: user.qrGenerated },
            { label: "Send Email", icon: <Mail className="h-4 w-4" />, action: () => { if (!user.emailSent) { resendEmail(user.id); showToast(`Email sent to ${user.name}`); } else { showToast("Email already sent", "warning"); } }, variant: "primary" as const, disabled: user.emailSent },
            { label: "Delete", icon: <Trash2 className="h-4 w-4" />, action: () => { setDeleteTarget(user); setModalType("delete"); }, variant: "danger" as const },
          ];
        case "waiting":
          return [
            { label: "View", icon: <Eye className="h-4 w-4" />, action: () => { setActiveUser(user); setModalType("view"); }, variant: "default" as const },
            { label: "Delete", icon: <Trash2 className="h-4 w-4" />, action: () => { setDeleteTarget(user); setModalType("delete"); }, variant: "danger" as const },
          ];
        case "present":
          return [
            { label: "View", icon: <Eye className="h-4 w-4" />, action: () => { setActiveUser(user); setModalType("view"); }, variant: "default" as const },
          ];
        default:
          return [];
      }
    },
    [generateQr, resendEmail, showToast]
  );

  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => <AvatarCell user={row.original} />,
      },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "email", header: "Email" },
      { accessorKey: "city", header: "City" },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      { accessorKey: "registeredAt", header: "Date" },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {getRowActions(row.original).map((action, index) => (
              <ActionButton
                key={index}
                icon={action.icon}
                tooltip={action.label}
                onClick={action.action}
                variant={action.variant}
              />
            ))}
          </div>
        ),
      },
    ],
    [getRowActions]
  );

  // ─── Handlers ─────────────────────────────────────────────────────────

  const handleRandomSelection = () => {
    if (!Number.isFinite(randomCount) || randomCount < MIN_SELECTION_COUNT) {
      const msg = `Minimum ${MIN_SELECTION_COUNT} users required`;
      setRandomCountError(msg);
      showToast(msg, "warning");
      return;
    }
    setRandomCountError(null);

    let pool = [...users];
    if (randomCity) {
      pool = pool.filter((u) => u.city === randomCity);
      if (pool.length === 0) { showToast("No users found in selected city", "warning"); return; }
    }
    if (randomKeyword.trim()) {
      const kw = randomKeyword.toLowerCase().trim();
      pool = pool.filter((u) => [u.name, u.email, u.mobile, u.city].join(" ").toLowerCase().includes(kw));
      if (pool.length === 0) { showToast("No users match the keyword", "warning"); return; }
    }
    pool = pool.filter((u) => u.status === "registration" || u.status === "waiting");
    if (pool.length === 0) { showToast("No eligible users in the filtered pool", "warning"); return; }
    if (pool.length < MIN_SELECTION_COUNT) {
      showToast(`Only ${pool.length} eligible — minimum ${MIN_SELECTION_COUNT} required`, "warning");
      return;
    }

    const ids = pool.map((u) => u.id);
    const count = selectRandomUsersFromPool(ids, Math.min(randomCount, pool.length));
    if (count === 0) { showToast("No users could be selected", "warning"); return; }
    showToast(`${count} user${count > 1 ? "s" : ""} selected successfully`);
    closeRandomModal();
  };

  const closeRandomModal = () => {
    setModalType(null);
    setRandomCount(MIN_SELECTION_COUNT);
    setRandomCity("");
    setRandomKeyword("");
    setRandomCountError(null);
  };

  const handleBulkQr = () => {
    if (qrEligible.length === 0) {
      showToast("All selected users already have QR codes", "warning");
      setModalType(null);
      return;
    }
    qrEligible.forEach((u) => generateQr(u.id));
    showToast(`QR generated for ${qrEligible.length} selected user${qrEligible.length > 1 ? "s" : ""}`);
    setModalType(null);
  };

  const handleBulkEmail = () => {
    if (emailEligible.length === 0) {
      showToast("All selected users already received emails", "warning");
      setModalType(null);
      return;
    }
    emailEligible.forEach((u) => resendEmail(u.id));
    showToast(`Emails sent to ${emailEligible.length} selected user${emailEligible.length > 1 ? "s" : ""}`);
    setModalType(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteUser(deleteTarget.id);
    showToast(`${deleteTarget.name} removed`, "error");
    setDeleteTarget(null);
    setModalType(null);
  };
  const handleGoogleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    showToast("Starting Google Sheets sync...", "warning");
    try {
      const res = await apiFetch<{ imported: number; duplicates: number; totalRows: number }>("/sync/google", { method: "POST" });
      if (res.success && res.data) {
        showToast(`Sync successful: ${res.data.imported} new, ${res.data.duplicates} duplicates.`, "success");
        // FIX: Instant frontend reflection
        const fetchUsers = useBandhilkiStore.getState().fetchUsers;
        void fetchUsers();
      } else {
        showToast(res.message || "Sync failed", "error");
      }
    } catch (err: any) {
      console.error("[SYNC] Error:", err);
      showToast(err.message || "Sync failed", "error");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <DashboardLayout
      title="Dashboard"
      subtitle="Welcome back, Admin 👋 Here's what's happening with your event."
    >
      <div className="flex flex-col gap-5 sm:gap-6">
        <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          <MetricCard title="Registrations" value={metrics.totalRegistrations.toLocaleString()} change={`${eligiblePool.length} eligible pool`} icon={<Users className="h-6 w-6" />} tone="rose" />
          <MetricCard title="Selected" value={metrics.selectedUsers.toLocaleString()} change={`${qrEligible.length} pending QR`} icon={<UserCheck className="h-6 w-6" />} tone="violet" />
          <MetricCard title="Waiting" value={metrics.waitingUsers.toLocaleString()} change={`${emailEligible.length} pending email`} icon={<PieChart className="h-6 w-6" />} tone="amber" />
          <MetricCard title="Present" value={metrics.presentUsers.toLocaleString()} change={`${successRate} occupancy`} icon={<ScanLine className="h-6 w-6" />} tone="green" />
        </section>

        <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4 2xl:gap-6">
          <AnalyticsCard title="Registrations Overview" subtitle="Activity: Last 7 days" className="min-h-[320px] 2xl:col-span-2">
            <LineChart data={lineSeries} />
          </AnalyticsCard>
          <AnalyticsCard title="Selection Overview" subtitle="Distribution breakdown" className="min-h-[320px] 2xl:col-span-2">
            <DonutChart data={selectionBreakdown} />
          </AnalyticsCard>
          <AnalyticsCard title="Quick Actions" subtitle="Event command center" className="lg:col-span-2 2xl:col-span-4">
            <QuickActionGrid
              actions={[
                {
                  label: `Select Random Users`,
                  onClick: () => setModalType("random"),
                  tone: "primary",
                },
                {
                  label: `Generate QR (${qrEligible.length})`,
                  onClick: () => setModalType("qr"),
                  tone: "primary",
                },
                {
                  label: `Send Emails (${emailEligible.length})`,
                  onClick: () => setModalType("email"),
                  tone: "secondary",
                },
                {
                  label: "Open QR Scanner",
                  onClick: () => navigate("/scanner"),
                  tone: "outline",
                },
                {
                  label: "Import Selected Users",
                  onClick: () => setIsImportModalOpen(true),
                  tone: "outline",
                  icon: <Upload className="h-4 w-4" />
                },
                {
                  label: isSyncing ? "Syncing..." : "Sync Google Form",
                  onClick: handleGoogleSync,
                  tone: "outline",
                  disabled: isSyncing,
                  icon: <RefreshCw className={cn("h-4 w-4", isSyncing && "animate-spin")} />,
                },
              ]}
            />
          </AnalyticsCard>
        </section>

        <motion.section 
          initial={{ opacity: 0, y: 16 }} 
          animate={{ opacity: 1, y: 0 }} 
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mt-2"
        >
          <AnalyticsCard 
            title="Recent Registrations" 
            subtitle="Latest system entries" 
            action={<PremiumButton to="/registrations" variant="outline" size="sm">View All</PremiumButton>}
          >
            <DataTable data={recentRegistrations} columns={columns} />
          </AnalyticsCard>
        </motion.section>
      </div>

      {/* ─── View User Modal ──────────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "view" && Boolean(activeUser)}
        onClose={() => { setActiveUser(null); setModalType(null); }}
        title="Registration Details"
        subtitle="Full profile and event information for this attendee."
        size="lg"
      >
        {activeUser ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-gradient-to-br from-rose-500 to-fuchsia-600 text-lg font-semibold text-white shadow-[0_0_24px_rgba(217,70,239,0.24)]">
                {activeUser.avatar}
              </div>
              <div>
                <p className="text-xl font-semibold text-white">{activeUser.name}</p>
                <p className="mt-1 text-sm text-zinc-500">{activeUser.email}</p>
              </div>
              <div className="ml-auto">
                <StatusBadge status={activeUser.status} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="col-span-full pt-2 first:pt-0">
                <h4 className="text-xs font-bold tracking-[0.2em] uppercase text-rose-400 border-b border-white/10 pb-2 mb-2">Personal Information</h4>
              </div>
              <DetailField label="Full Name"        value={activeUser.name || "— Not Provided"} />
              <DetailField label="Gender"           value={activeUser.gender || "— Not Provided"} />
              <DetailField label="Age"              value={activeUser.age ? String(activeUser.age) : "— Not Provided"} />
              <DetailField label="Mobile Number"    value={activeUser.mobile || "— Not Provided"} />
              <DetailField label="Email"            value={activeUser.email || "— Not Provided"} />
              <DetailField label="Organization"     value={activeUser.organization || "— Not Provided"} />

              <div className="col-span-full pt-4">
                <h4 className="text-xs font-bold tracking-[0.2em] uppercase text-rose-400 border-b border-white/10 pb-2 mb-2">Location Information</h4>
              </div>
              <DetailField label="Address"          value={activeUser.address || "— Not Provided"} />
              <DetailField label="City"             value={activeUser.city || "— Not Provided"} />
              <DetailField label="State"            value={activeUser.state || "— Not Provided"} />
              <DetailField label="Pincode"          value={activeUser.pincode || "— Not Provided"} />

              <div className="col-span-full pt-4">
                <h4 className="text-xs font-bold tracking-[0.2em] uppercase text-rose-400 border-b border-white/10 pb-2 mb-2">Event Information</h4>
              </div>
              <DetailField label="Time Preference"  value={activeUser.timePreference || "— Not Provided"} />
              <DetailField label="T-shirt Size"     value={activeUser.tshirtSize || "— Not Provided"} />

              <div className="col-span-full pt-4">
                <h4 className="text-xs font-bold tracking-[0.2em] uppercase text-rose-400 border-b border-white/10 pb-2 mb-2">System Information</h4>
              </div>
              <DetailField label="Attendance"       value={activeUser.status === "present" ? "Present" : activeUser.status === "selected" ? "Selected" : "Pending"} />
              <DetailField label="Email Sent"       value={activeUser.emailSent ? "Yes" : "No"} />
              <DetailField label="QR Generated"    value={activeUser.qrGenerated ? "Yes" : "No"} />
              <DetailField label="Registration Date" value={activeUser.registeredAt || "— Not Provided"} />
              <DetailField label="Scan Time"        value={activeUser.scanTime || "— Not Provided"} />
              <DetailField label="Scanned By"       value={activeUser.scannedByName || "— Not Provided"} />
              <DetailField label="Scanned At"       value={activeUser.scannedAt ? new Date(activeUser.scannedAt).toLocaleString() : "— Not Provided"} />
            </div>
          </div>
        ) : null}
      </PremiumModal>

      {/* ─── Random Selection Modal ───────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "random"}
        onClose={closeRandomModal}
        title="Select Random Users"
        subtitle={`Selects only from eligible pool (registration + waiting). Min ${MIN_SELECTION_COUNT}.`}
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">
              Selection Count <span className="text-zinc-500">(min {MIN_SELECTION_COUNT})</span>
            </span>
            <input
              type="number"
              min={MIN_SELECTION_COUNT}
              max={users.length}
              value={randomCount}
              onChange={(e) => {
                const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                setRandomCount(v);
                if (v >= MIN_SELECTION_COUNT) setRandomCountError(null);
              }}
              className={cn(
                "h-12 w-full rounded-2xl border bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40",
                randomCountError ? "border-rose-500/40" : "border-white/10"
              )}
            />
            {randomCountError ? <p className="mt-2 text-sm text-rose-300">{randomCountError}</p> : null}
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">City Filter <span className="text-zinc-500">(optional)</span></span>
            <select value={randomCity} onChange={(e) => setRandomCity(e.target.value)} className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none">
              <option value="">All Cities</option>
              {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Keyword Filter <span className="text-zinc-500">(optional)</span></span>
            <input type="text" placeholder="e.g., student, engineering" value={randomKeyword} onChange={(e) => setRandomKeyword(e.target.value)} className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none placeholder:text-zinc-600 focus:border-fuchsia-500/40" />
          </label>
          <div className="flex gap-3 pt-2">
            <PremiumButton className="flex-1 justify-center" onClick={handleRandomSelection}><CheckCircle2 className="h-4 w-4" /> Select Users</PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={closeRandomModal}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ─── QR Confirmation Modal ────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "qr"}
        onClose={() => setModalType(null)}
        title="Generate QR Codes"
        subtitle="QR codes are generated only for selected users who don't have one yet."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200">
              <QrCode className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">
              {qrEligible.length > 0 ? `Generate QR for ${qrEligible.length} selected user${qrEligible.length > 1 ? "s" : ""}?` : "All selected users already have QR codes"}
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {qrEligible.length > 0 ? "Only selected users without a QR code will receive one." : "No action required at this time."}
            </p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" onClick={handleBulkQr} disabled={qrEligible.length === 0}>
              <QrCode className="h-4 w-4" /> {qrEligible.length > 0 ? "Generate QR" : "Done"}
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => setModalType(null)}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ─── Email Confirmation Modal ─────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "email"}
        onClose={() => setModalType(null)}
        title="Send Invitation Emails"
        subtitle="Emails are dispatched only to selected users who haven't received one yet."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-200">
              <Mail className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">
              {emailEligible.length > 0 ? `Send emails to ${emailEligible.length} selected user${emailEligible.length > 1 ? "s" : ""}?` : "All selected users already received emails"}
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {emailEligible.length > 0 ? "Invitation emails with QR attachments will be dispatched." : "No action required at this time."}
            </p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" variant="secondary" onClick={handleBulkEmail} disabled={emailEligible.length === 0}>
              <Mail className="h-4 w-4" /> {emailEligible.length > 0 ? "Send Emails" : "Done"}
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => setModalType(null)}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ─── Delete Confirmation Modal ────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "delete" && Boolean(deleteTarget)}
        onClose={() => { setDeleteTarget(null); setModalType(null); }}
        title="Remove Attendee"
        subtitle="This action cannot be undone."
        size="sm"
      >
        {deleteTarget ? (
          <div className="space-y-5">
            <div className="rounded-[24px] border border-rose-500/20 bg-rose-500/10 p-5 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-black/30 text-rose-200">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <p className="text-lg font-semibold text-white">Remove attendee?</p>
              <p className="mt-2 text-sm text-zinc-400 whitespace-pre-line">
                {deleteTarget.status === "selected"
                  ? "This attendee will lose selected access and their QR pass will immediately stop working.\n\nHistorical records will remain preserved."
                  : deleteTarget.status === "waiting"
                  ? "This attendee will be removed from the waiting list.\n\nHistorical records will remain preserved."
                  : "This attendee will be removed from active registrations.\n\nHistorical records will remain preserved."}
              </p>
            </div>
            <div className="flex gap-3">
              <PremiumButton className="flex-1 justify-center border-rose-500/40 bg-gradient-to-r from-rose-700/70 to-red-600/70 shadow-[0_0_22px_rgba(244,63,94,0.2)]" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" /> Delete
              </PremiumButton>
              <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => { setDeleteTarget(null); setModalType(null); }}>Cancel</PremiumButton>
            </div>
          </div>
        ) : null}
      </PremiumModal>



      {/* ─── Toast ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast ? (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm">
            <Toast message={toast.message} type={toast.type} onDismiss={dismissToast} />
          </div>
        ) : null}
      </AnimatePresence>

      <ImportSelectedModal 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        onSuccess={() => {
          setIsImportModalOpen(false);
          const fetchUsers = useBandhilkiStore.getState().fetchUsers;
          void fetchUsers();
          showToast("Import successful, dashboard data refreshed.");
        }} 
      />
    </DashboardLayout>
  );
}
