import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileArchive,
  Mail,
  MoveRight,
  QrCode,
  Send,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "../utils/cn";
import {
  ActionButton,
  ActivitySummaryCard,
  AnalyticsCard,
  AvatarCell,
  DataTable,
  PremiumButton,
  PremiumModal,
  StatusBadge,
  Toast,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { useAuthStore } from "../store/useAuthStore";
import { apiFetch } from "../services/api";
import type { BandhilkiUser } from "../types";

type ModalType = "view" | "bulk-qr" | "bulk-email" | "qr-preview" | null;

const API_BASE =
  (import.meta as unknown as { env: Record<string, string> }).env
    ?.VITE_NEON_API_URL ?? "/api";

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className="mt-3 text-sm text-white">{value}</p>
    </div>
  );
}

export function SelectedPage() {
  // Polling is now global (DashboardLayout → GlobalPoller).
  const navigate = useNavigate();
  const allUsers = useBandhilkiStore((state) => state.users);
  const moveToWaiting = useBandhilkiStore((state) => state.moveToWaiting);
  const resendEmail = useBandhilkiStore((state) => state.resendEmail);
  const generateQr = useBandhilkiStore((state) => state.generateQr);

  // FIX #1: Use ID instead of storing stale user object
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [modalType, setModalType] = useState<ModalType>(null);

  // QR preview state
  const [qrPreview, setQrPreview] = useState<{
    userId: string;
    qrImageBase64: string;
    qrToken: string;
  } | null>(null);

  // FIX #3: Loading states for bulk operations
  const [isBulkQrLoading, setIsBulkQrLoading] = useState(false);
  const [isBulkEmailLoading, setIsBulkEmailLoading] = useState(false);
  const [isExportZipLoading, setIsExportZipLoading] = useState(false);
  const [isExportPdfLoading, setIsExportPdfLoading] = useState(false);

  // Toast system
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

  useEffect(() => {
    return () => {
      if (toastRef.current) {
        clearTimeout(toastRef.current);
        toastRef.current = null;
      }
    };
  }, []);

  // Derive selected users live from store
  const users = useMemo(
    () => allUsers.filter((user) => user.status === "selected"),
    [allUsers]
  );

  // FIX #1: Derive activeUser reactively from ID to prevent stale data
  const activeUser = useMemo(() => {
    return activeUserId ? allUsers.find((u) => u.id === activeUserId) ?? null : null;
  }, [activeUserId, allUsers]);

  // FIX #8: Memoize IDs only to reduce rerenders
  const metrics = useMemo(() => {
    const total = users.length;
    const qrGeneratedCount = users.filter((u) => u.qrGenerated).length;
    const emailSentCount = users.filter((u) => u.emailSent).length;
    const pendingQrIds = users.filter((u) => !u.qrGenerated).map((u) => u.id);
    const pendingEmailIds = users.filter((u) => !u.emailSent).map((u) => u.id);
    const pendingActions = pendingQrIds.length + pendingEmailIds.length;
    return {
      total,
      qrGeneratedCount,
      emailSentCount,
      pendingQrCount: pendingQrIds.length,
      pendingEmailCount: pendingEmailIds.length,
      pendingQrIds,
      pendingEmailIds,
      pendingActions,
    };
  }, [users]);

  // FIX #2: Safe modal close handler
  const closeModal = useCallback(() => {
    setActiveUserId(null);
    setModalType(null);
  }, []);

  // ─── Action Handlers with FIX #9: Error handling ─────────────────────
  const handleGenerateQr = useCallback(
    async (user: BandhilkiUser) => {
      try {
        const res = await apiFetch<{ qrToken: string; qrImageBase64: string }>(
          `/users/${user.id}/generate-qr`,
          { method: "POST" }
        );
        if (!res.data) throw new Error(res.message ?? "Failed");
        // Update store user to reflect qr_generated = true locally
        const state = useBandhilkiStore.getState();
        state.setUsers(state.users.map(u => 
          u.id === user.id ? { ...u, qrGenerated: true } : u
        ));
        // Show QR preview
        setQrPreview({
          userId: user.id,
          qrImageBase64: res.data.qrImageBase64,
          qrToken: res.data.qrToken,
        });
        setModalType("qr-preview");
        showToast(`QR generated for ${user.name}`);
      } catch {
        showToast("Failed to generate QR", "error");
      }
    },
    [generateQr, showToast]
  );

  const handleSendEmail = useCallback(
    async (user: BandhilkiUser) => {
      if (user.emailSent) {
        showToast(`Email already sent to ${user.name}`, "warning");
        return;
      }
      try {
        await resendEmail(user.id);
        showToast(`Email sent to ${user.name}`);
      } catch {
        showToast("Failed to send email", "error");
      }
    },
    [resendEmail, showToast]
  );

  // FIX #6: Close modal FIRST before state mutation
  const handleMoveToWaiting = useCallback(
    (user: BandhilkiUser) => {
      closeModal();
      moveToWaiting(user.id);
      showToast(`${user.name} moved to Waiting`, "warning");
    },
    [closeModal, moveToWaiting, showToast]
  );

  const handleViewUser = useCallback((user: BandhilkiUser) => {
    setActiveUserId(user.id);
    setModalType("view");
  }, []);

  // FIX #3 & #4: Loading states and smart button disabling
  const handleBulkQr = useCallback(async () => {
    if (isBulkQrLoading || metrics.pendingQrCount === 0) return;

    setIsBulkQrLoading(true);
    try {
      const res = await apiFetch<{ processed: number; skipped: number }>(
        "/users/bulk-generate-qr",
        {
          method: "POST",
          body: JSON.stringify({ userIds: metrics.pendingQrIds }),
        }
      );
      const { processed = 0 } = res.data ?? {};
      showToast(`QR generated for ${processed} user${processed > 1 ? "s" : ""}`);
      
      // Optimistic local update
      const state = useBandhilkiStore.getState();
      state.setUsers(state.users.map(u => 
        metrics.pendingQrIds.includes(u.id) ? { ...u, qrGenerated: true } : u
      ));
    } catch {
      showToast("Failed to generate QR codes", "error");
    } finally {
      setIsBulkQrLoading(false);
      setModalType(null);
    }
  }, [isBulkQrLoading, metrics.pendingQrCount, metrics.pendingQrIds, showToast]);

  const handleBulkEmail = useCallback(async () => {
    if (isBulkEmailLoading || metrics.pendingEmailCount === 0) return;

    setIsBulkEmailLoading(true);
    try {
      const res = await apiFetch<{ sent: number; failed: number; skipped: number }>(
        "/users/bulk-send-email",
        {
          method: "POST",
          body: JSON.stringify({ userIds: metrics.pendingEmailIds }),
        }
      );
      const { sent = 0, failed = 0 } = res.data ?? {};
      if (failed > 0) {
        showToast(`${sent} emails sent, ${failed} failed`, "warning");
      } else {
        showToast(`${sent} email${sent > 1 ? "s" : ""} sent successfully`);
      }

      // Optimistic local update
      const state = useBandhilkiStore.getState();
      state.setUsers(state.users.map(u => 
        metrics.pendingEmailIds.includes(u.id) ? { ...u, emailSent: true } : u
      ));
    } catch {
      showToast("Failed to send emails", "error");
    } finally {
      setIsBulkEmailLoading(false);
      setModalType(null);
    }
  }, [isBulkEmailLoading, metrics.pendingEmailCount, metrics.pendingEmailIds, showToast]);

  const handleExportZip = useCallback(async () => {
    if (isExportZipLoading) return;
    setIsExportZipLoading(true);
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`${API_BASE}/export/qr-zip`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (!res.ok) throw new Error("Failed to export ZIP");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bandhilki-selected-qrs.zip";
      a.click();
      URL.revokeObjectURL(url);
      showToast("ZIP exported successfully");
    } catch {
      showToast("Failed to export ZIP", "error");
    } finally {
      setIsExportZipLoading(false);
    }
  }, [isExportZipLoading, showToast]);

  const handleExportPdf = useCallback(async () => {
    if (isExportPdfLoading) return;
    setIsExportPdfLoading(true);
    try {
      const token = useAuthStore.getState().token;
      const res = await fetch(`${API_BASE}/export/qr-pdf`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (!res.ok) throw new Error("Failed to export PDF");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "bandhilki-qrs.pdf";
      a.click();
      URL.revokeObjectURL(url);
      showToast("PDF exported successfully");
    } catch {
      showToast("Failed to export PDF", "error");
    } finally {
      setIsExportPdfLoading(false);
    }
  }, [isExportPdfLoading, showToast]);

  // ─── Table Columns with FIX #10: Event safety ────────────────────────
  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => [
      { accessorKey: "name", header: "Name", cell: ({ row }) => <AvatarCell user={row.original} /> },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "email", header: "Email" },
      { accessorKey: "city", header: "City" },
      {
        accessorKey: "qrGenerated",
        header: "QR",
        cell: ({ row }) => (
          <span
            className={
              row.original.qrGenerated
                ? "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300 ring-1 ring-emerald-500/30"
                : "inline-flex rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500 ring-1 ring-white/10"
            }
          >
            {row.original.qrGenerated ? "Generated" : "Pending"}
          </span>
        ),
      },
      {
        accessorKey: "emailSent",
        header: "Email",
        cell: ({ row }) => (
          <span
            className={
              row.original.emailSent
                ? "inline-flex rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300 ring-1 ring-emerald-500/30"
                : "inline-flex rounded-full bg-white/5 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500 ring-1 ring-white/10"
            }
          >
            {row.original.emailSent ? "Sent" : "Pending"}
          </span>
        ),
      },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const user = row.original;
          return (
            <div className="flex items-center gap-2">
              <ActionButton
                icon={<Eye className="h-4 w-4" />}
                tooltip="View Details"
                onClick={() => handleViewUser(user)}
                variant="default"
              />
              <ActionButton
                icon={<QrCode className="h-4 w-4" />}
                tooltip={user.qrGenerated ? "QR Already Generated" : "Generate QR"}
                onClick={() => handleGenerateQr(user)}
                variant="primary"
                disabled={user.qrGenerated}
              />
              <ActionButton
                icon={<Mail className="h-4 w-4" />}
                tooltip={user.emailSent ? "Email Already Sent" : "Send Email"}
                onClick={() => handleSendEmail(user)}
                variant="primary"
                disabled={user.emailSent}
              />
              <ActionButton
                icon={<MoveRight className="h-4 w-4" />}
                tooltip="Move to Waiting"
                onClick={() => {
                  setActiveUserId(user.id);
                  handleMoveToWaiting(user);
                }}
                variant="default"
              />
            </div>
          );
        },
      },
    ],
    [handleGenerateQr, handleMoveToWaiting, handleSendEmail, handleViewUser]
  );

  return (
    <DashboardLayout
      title="Selected Pool"
      subtitle="Manage confirmed cohort, QR generation, and email dispatch."
      rightPanel={
        <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:flex lg:flex-col">
          <ActivitySummaryCard
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Selected"
            value={String(metrics.total)}
            caption="Total Invitees"
          />
          <ActivitySummaryCard
            icon={<QrCode className="h-5 w-5" />}
            title="QR Coverage"
            value={`${metrics.qrGeneratedCount}/${metrics.total || 0}`}
            caption={`${metrics.pendingQrCount} pending`}
          />
          <ActivitySummaryCard
            icon={<Send className="h-5 w-5" />}
            title="Email Sent"
            value={`${metrics.emailSentCount}/${metrics.total || 0}`}
            caption={`${metrics.pendingEmailCount} pending`}
          />
          <ActivitySummaryCard
            icon={<AlertTriangle className="h-5 w-5" />}
            title="Actions"
            value={String(metrics.pendingActions)}
            caption="Total Ops Pending"
          />
        </div>
      }
    >
      <AnalyticsCard title="Campaign Control Hub" subtitle="Manage QR and email workflows for selected attendees.">
        <div className="mb-6 flex flex-col gap-4 border-b border-white/5 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h4 className="text-sm font-bold uppercase tracking-widest text-rose-300">Bulk Operations</h4>
            <p className="mt-1 text-xs text-zinc-500">Fast-track QR and email delivery.</p>
          </div>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <PremiumButton
              size="sm"
              onClick={() => setModalType("bulk-qr")}
              disabled={metrics.pendingQrCount === 0 || isBulkQrLoading}
              className="flex-1 justify-center sm:flex-none"
            >
              <QrCode className={cn("h-4 w-4", isBulkQrLoading && "animate-spin")} />
              {isBulkQrLoading ? "..." : `QR (${metrics.pendingQrCount})`}
            </PremiumButton>
            <PremiumButton
              size="sm"
              variant="secondary"
              onClick={() => setModalType("bulk-email")}
              disabled={metrics.pendingEmailCount === 0 || isBulkEmailLoading}
              className="flex-1 justify-center sm:flex-none"
            >
              <Send className={cn("h-4 w-4", isBulkEmailLoading && "animate-spin")} />
              {isBulkEmailLoading ? "..." : `Email (${metrics.pendingEmailCount})`}
            </PremiumButton>
            <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
              <PremiumButton
                size="sm"
                variant="outline"
                onClick={handleExportZip}
                disabled={isExportZipLoading || metrics.total === 0}
                className="flex-1 justify-center sm:flex-none"
              >
                <FileArchive className={cn("h-4 w-4", isExportZipLoading && "animate-spin")} />
                {isExportZipLoading ? "..." : "ZIP"}
              </PremiumButton>
              <PremiumButton
                size="sm"
                variant="outline"
                onClick={handleExportPdf}
                disabled={isExportPdfLoading || metrics.total === 0}
                className="flex-1 justify-center sm:flex-none"
              >
                <Download className={cn("h-4 w-4", isExportPdfLoading && "animate-spin")} />
                {isExportPdfLoading ? "..." : "PDF"}
              </PremiumButton>
            </div>
          </div>
        </div>

        {users.length > 0 ? (
          <DataTable data={users} columns={columns} />
        ) : (
          // FIX #7: Enhanced empty state with CTA
          <div className="rounded-[28px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.08)]">
              <UserCheck className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-white">No Selected Users</h3>
            <p className="mt-2 text-sm text-zinc-500">No attendees have been selected yet.</p>
            <PremiumButton variant="outline" className="mt-6" onClick={() => navigate("/registrations")}>
              Go To Registrations
            </PremiumButton>
          </div>
        )}
      </AnalyticsCard>

      {/* ─── View User Modal ──────────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "view" && Boolean(activeUser)}
        onClose={closeModal}
        title="Selected User Details"
        subtitle="Full profile and event information for this attendee."
        size="lg"
      >
        {activeUser ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-gradient-to-br from-rose-500 to-fuchsia-600 text-lg font-semibold text-white shadow-[0_0_24px_rgba(217,70,239,0.24)]">
                {activeUser.avatar || "U"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xl font-semibold text-white">{activeUser.name}</p>
                <p className="mt-1 truncate text-sm text-zinc-500">{activeUser.email || "No email"}</p>
              </div>
              <div className="ml-auto">
                <StatusBadge status={activeUser.status} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Mobile Number" value={activeUser.mobile || "Not Available"} />
              <DetailField label="Email" value={activeUser.email || "Not Available"} />
              <DetailField label="Address" value={activeUser.address ?? "Not Available"} />
              <DetailField label="City" value={activeUser.city || "Not Available"} />
              <DetailField label="Registration Date" value={activeUser.registeredAt} />
              <DetailField label="QR Generated" value={activeUser.qrGenerated ? "Yes" : "No"} />
              <DetailField label="Email Sent" value={activeUser.emailSent ? "Yes" : "No"} />
              <DetailField label="Attendance Status" value={activeUser.status === "present" ? "Present" : "Selected"} />
              <DetailField label="Scan Time" value={activeUser.scanTime ?? "Not Available"} />
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              {!activeUser.qrGenerated ? (
                <PremiumButton onClick={() => { void handleGenerateQr(activeUser); closeModal(); }}>
                  <QrCode className="h-4 w-4" />
                  Generate QR
                </PremiumButton>
              ) : (
                <PremiumButton onClick={() => { void handleGenerateQr(activeUser); }}>
                  <Eye className="h-4 w-4" />
                  Preview QR
                </PremiumButton>
              )}
              {!activeUser.emailSent ? (
                <PremiumButton variant="secondary" onClick={() => { handleSendEmail(activeUser); closeModal(); }}>
                  <Mail className="h-4 w-4" />
                  Send Email
                </PremiumButton>
              ) : null}
              <PremiumButton variant="outline" onClick={() => handleMoveToWaiting(activeUser)}>
                <MoveRight className="h-4 w-4" />
                Move to Waiting
              </PremiumButton>
            </div>
          </div>
        ) : null}
      </PremiumModal>

      {/* ─── QR Preview Modal ──────────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "qr-preview" && Boolean(qrPreview)}
        onClose={() => { setModalType(null); setQrPreview(null); }}
        title="QR Code"
        subtitle="Scan this at the entry gate. Download and share with the attendee."
        size="sm"
      >
        {qrPreview ? (
          <div className="space-y-5">
            <div className="flex flex-col items-center gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-6">
              <img
                src={qrPreview.qrImageBase64}
                alt="BANDHILKI QR Code"
                className="aspect-square w-full max-w-[240px] rounded-2xl border border-white/10 shadow-lg sm:max-w-[280px]"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiPjwvY2lyY2xlPjxsaW5lIHgxPSIxMiIgeTE9IjgiIHgyPSIxMiIgeTI9IjEyIj48L2xpbmU+PGxpbmUgeDE9IjEyIiB5MT0iMTYiIHgyPSIxMi4wMSIgeTI9IjE2Ij48L2xpbmU+PC9zdmc+`; // SVG error icon
                }}
              />
              <div className="text-center">
                <p className="font-mono text-xs text-zinc-400 break-all">{qrPreview.qrToken}</p>
              </div>
            </div>
            <div className="flex gap-3">
              <PremiumButton
                className="flex-1 justify-center"
                onClick={() => {
                  const link = document.createElement("a");
                  link.href = qrPreview.qrImageBase64;
                  link.download = `bandhilki-qr-${qrPreview.userId}.png`;
                  link.click();
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Download PNG
              </PremiumButton>
              <PremiumButton
                variant="ghost"
                className="flex-1 justify-center"
                onClick={() => { setModalType(null); setQrPreview(null); }}
              >
                Close
              </PremiumButton>
            </div>
          </div>
        ) : null}
      </PremiumModal>

      {/* ─── Bulk QR Confirmation Modal ───────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "bulk-qr"}
        onClose={closeModal}
        title="Generate QR Codes"
        subtitle="QR codes are generated only for selected users without one."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-200">
              <QrCode className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">
              {metrics.pendingQrCount > 0
                ? `Generate QR for ${metrics.pendingQrCount} user${metrics.pendingQrCount > 1 ? "s" : ""}?`
                : "All selected users already have QR codes"}
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {metrics.pendingQrCount > 0
                ? "Only selected users without a QR code will receive one."
                : "No action required at this time."}
            </p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" onClick={handleBulkQr} disabled={metrics.pendingQrCount === 0 || isBulkQrLoading}>
              <CheckCircle2 className={cn("h-4 w-4", isBulkQrLoading && "animate-spin")} />
              {isBulkQrLoading ? "Generating..." : metrics.pendingQrCount > 0 ? "Generate QR" : "Done"}
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={closeModal} disabled={isBulkQrLoading}>
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ─── Bulk Email Confirmation Modal ────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "bulk-email"}
        onClose={closeModal}
        title="Send Invitation Emails"
        subtitle="Emails are dispatched only to selected users who haven't received one."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-200">
              <Mail className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">
              {metrics.pendingEmailCount > 0
                ? `Send emails to ${metrics.pendingEmailCount} user${metrics.pendingEmailCount > 1 ? "s" : ""}?`
                : "All selected users already received emails"}
            </p>
            <p className="mt-2 text-sm text-zinc-400">
              {metrics.pendingEmailCount > 0
                ? "Invitation emails with QR attachments will be dispatched."
                : "No action required at this time."}
            </p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" variant="secondary" onClick={handleBulkEmail} disabled={metrics.pendingEmailCount === 0 || isBulkEmailLoading}>
              <CheckCircle2 className={cn("h-4 w-4", isBulkEmailLoading && "animate-spin")} />
              {isBulkEmailLoading ? "Sending..." : metrics.pendingEmailCount > 0 ? "Send Emails" : "Done"}
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={closeModal} disabled={isBulkEmailLoading}>
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ─── Toast ────────────────────────────────────────────────────── */}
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
