import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence } from "framer-motion";
import {
  Download,
  Eye,
  FileArchive,
  Mail,
  MoveRight,
  QrCode,
  Send,
  Upload,
  UserCheck,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "../utils/cn";
import {
  ActionButton,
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
import { ImportSelectedModal } from "../components/ImportSelectedModal";

type ModalType = "view" | "bulk-qr" | "bulk-email" | "qr-preview" | "resend-confirm" | null;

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
  const navigate = useNavigate();
  const allUsers = useBandhilkiStore((state) => state.users);
  const moveToWaiting = useBandhilkiStore((state) => state.moveToWaiting);
  const resendEmail = useBandhilkiStore((state) => state.resendEmail);
  const sendEmail = useBandhilkiStore((state) => state.sendEmail);

  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const [resendUserId, setResendUserId] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const resendUser = useMemo(() => {
    return resendUserId ? allUsers.find((u) => u.id === resendUserId) ?? null : null;
  }, [resendUserId, allUsers]);

  const [qrPreview, setQrPreview] = useState<{
    userId: string;
    qrImageBase64: string;
    qrToken: string;
  } | null>(null);

  const [isBulkQrLoading, setIsBulkQrLoading] = useState(false);
  const [isBulkEmailLoading, setIsBulkEmailLoading] = useState(false);
  const [isExportZipLoading, setIsExportZipLoading] = useState(false);
  const [isExportPdfLoading, setIsExportPdfLoading] = useState(false);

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

  const [cityFilter, setCityFilter] = useState<string>("all");
  const [tshirtFilter, setTshirtFilter] = useState<string>("all");

  const cityOptions = useMemo(() => Array.from(new Set(allUsers.filter(u => u.status === "selected" && u.city).map(u => u.city))), [allUsers]);
  const tshirtOptions = useMemo(() => Array.from(new Set(allUsers.filter(u => u.status === "selected" && u.tshirtSize).map(u => u.tshirtSize))), [allUsers]);

  const users = useMemo(
    () => allUsers.filter((user) => {
      if (user.status !== "selected") return false;
      if (cityFilter !== "all" && user.city !== cityFilter) return false;
      if (tshirtFilter !== "all" && user.tshirtSize !== tshirtFilter) return false;
      return true;
    }),
    [allUsers, cityFilter, tshirtFilter]
  );

  const activeUser = useMemo(() => {
    return activeUserId ? allUsers.find((u) => u.id === activeUserId) ?? null : null;
  }, [activeUserId, allUsers]);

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

  const closeModal = useCallback(() => {
    setActiveUserId(null);
    setModalType(null);
    setResendUserId(null);
  }, []);

  const handleGenerateQr = useCallback(
    async (user: BandhilkiUser) => {
      try {
        const res = await apiFetch<{ qrToken: string; qrImageBase64: string }>(
          `/users/${user.id}/generate-qr`,
          { method: "POST" }
        );
        if (!res.data) throw new Error(res.message ?? "Failed");
        const state = useBandhilkiStore.getState();
        state.setUsers(state.users.map(u => 
          u.id === user.id ? { ...u, qrGenerated: true } : u
        ));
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
    [showToast]
  );

  const handleSendEmail = useCallback(
    async (user: BandhilkiUser) => {
      if (user.emailSent) {
        showToast(`Email already sent to ${user.name}`, "warning");
        return;
      }
      try {
        await sendEmail(user.id);
        showToast(`Email sent to ${user.name}`);
      } catch {
        showToast("Failed to send email", "error");
      }
    },
    [sendEmail, showToast]
  );

  const handleResendConfirmation = useCallback((user: BandhilkiUser) => {
    setResendUserId(user.id);
    setModalType("resend-confirm");
  }, []);

  const handleResendExecute = useCallback(async () => {
    if (!resendUserId || isResending) return;
    setIsResending(true);
    try {
      await resendEmail(resendUserId);
      showToast("Invitation resent successfully", "success");
    } catch {
      showToast("Failed to resend email", "error");
    } finally {
      setIsResending(false);
      closeModal();
    }
  }, [resendUserId, isResending, resendEmail, showToast, closeModal]);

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
      if (!res.ok) throw new Error("Failed");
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
      if (!res.ok) throw new Error("Failed");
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
          <span className={cn(
            "inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ring-1",
            row.original.qrGenerated 
              ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30" 
              : "bg-white/5 text-zinc-500 ring-white/10"
          )}>
            {row.original.qrGenerated ? "Generated" : "Pending"}
          </span>
        ),
      },
      {
        accessorKey: "emailSent",
        header: "Email",
        cell: ({ row }) => (
          <span className={cn(
            "inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ring-1",
            row.original.emailSent 
              ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30" 
              : "bg-white/5 text-zinc-500 ring-white/10"
          )}>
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
              <ActionButton icon={<Eye className="h-4 w-4" />} tooltip="View" onClick={() => handleViewUser(user)} />
              <ActionButton icon={<QrCode className="h-4 w-4" />} tooltip="QR" onClick={() => handleGenerateQr(user)} variant="primary" disabled={user.qrGenerated} />
              {user.qrToken ? (
                <ActionButton icon={<Mail className="h-4 w-4 text-emerald-400" />} tooltip="Resend Invite" onClick={() => handleResendConfirmation(user)} variant="success" />
              ) : (
                <ActionButton icon={<Mail className="h-4 w-4" />} tooltip="Send Invite" onClick={() => handleSendEmail(user)} variant="primary" />
              )}
              <ActionButton icon={<MoveRight className="h-4 w-4" />} tooltip="Wait" onClick={() => handleMoveToWaiting(user)} />
            </div>
          );
        },
      },
    ],
    [handleGenerateQr, handleMoveToWaiting, handleSendEmail, handleResendConfirmation, handleViewUser]
  );

  return (
    <DashboardLayout
      title="Selected Pool"
      subtitle="Manage confirmed cohort, QR generation, and email dispatch."
    >
      <div className="flex flex-col gap-6">
        {/* Left Content */}
        <AnalyticsCard title="Campaign Control Hub" subtitle="Manage QR and email workflows for selected attendees.">
          <div className="mb-6 flex flex-col gap-4 border-b border-white/5 pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h4 className="text-[11px] font-black uppercase tracking-widest text-rose-300/80">Bulk Operations</h4>
              <p className="mt-1 text-xs text-zinc-500">Fast-track delivery pipeline.</p>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <PremiumButton size="sm" onClick={() => setIsImportModalOpen(true)}>
                <Upload className="h-3.5 w-3.5" />
                Import Selected Users
              </PremiumButton>
              <PremiumButton size="sm" onClick={() => setModalType("bulk-qr")} disabled={metrics.pendingQrCount === 0 || isBulkQrLoading}>
                <QrCode className={cn("h-3.5 w-3.5", isBulkQrLoading && "animate-spin")} />
                QR ({metrics.pendingQrCount})
              </PremiumButton>
              <PremiumButton size="sm" variant="secondary" onClick={() => setModalType("bulk-email")} disabled={metrics.pendingEmailCount === 0 || isBulkEmailLoading}>
                <Send className={cn("h-3.5 w-3.5", isBulkEmailLoading && "animate-spin")} />
                Email ({metrics.pendingEmailCount})
              </PremiumButton>
              <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
                <PremiumButton size="sm" variant="outline" onClick={handleExportZip} disabled={isExportZipLoading || metrics.total === 0}>
                  <FileArchive className={cn("h-3.5 w-3.5", isExportZipLoading && "animate-spin")} /> ZIP
                </PremiumButton>
                <PremiumButton size="sm" variant="outline" onClick={handleExportPdf} disabled={isExportPdfLoading || metrics.total === 0}>
                  <Download className={cn("h-3.5 w-3.5", isExportPdfLoading && "animate-spin")} /> PDF
                </PremiumButton>
              </div>
            </div>
          </div>
          {users.length > 0 || cityFilter !== "all" || tshirtFilter !== "all" ? (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <select value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-44 lg:flex-none">
                  <option value="all">All Cities</option>
                  {cityOptions.map((c) => <option key={String(c)} value={String(c)}>{c}</option>)}
                </select>
                <select value={tshirtFilter} onChange={(e) => setTshirtFilter(e.target.value)} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-44 lg:flex-none">
                  <option value="all">All T-shirt Sizes</option>
                  {tshirtOptions.map((c) => <option key={String(c)} value={String(c)}>{c}</option>)}
                </select>
              </div>
              {users.length > 0 ? (
                <DataTable data={users} columns={columns} />
              ) : (
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.08)]">
                    <UserCheck className="h-8 w-8" />
                  </div>
                  <h3 className="text-xl font-semibold text-white">No matches found</h3>
                  <p className="mt-2 text-sm text-zinc-500">Adjust your filters to see results.</p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-[24px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-fuchsia-400 shadow-[0_0_24px_rgba(217,70,239,0.08)]">
                <UserCheck className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-semibold text-white">No Selected Users</h3>
              <p className="mt-2 text-sm text-zinc-500">Attendees will appear here after selection.</p>
              <PremiumButton variant="outline" className="mt-6" onClick={() => navigate("/registrations")}>
                Go To Registrations
              </PremiumButton>
            </div>
          )}
        </AnalyticsCard>


        {/* Modals */}
        <PremiumModal isOpen={modalType === "view" && Boolean(activeUser)} onClose={closeModal} title="User Details" size="lg">
          {activeUser && (
            <div className="space-y-5">
              <div className="flex items-center gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-5">
                <div className="flex h-16 w-16 items-center justify-center rounded-[24px] bg-gradient-to-br from-rose-500 to-fuchsia-600 text-lg font-semibold text-white">
                  {activeUser.avatar || "U"}
                </div>
                <div>
                  <p className="text-xl font-semibold text-white">{activeUser.name}</p>
                  <p className="text-sm text-zinc-500">{activeUser.email}</p>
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
          )}
        </PremiumModal>

        <PremiumModal isOpen={modalType === "qr-preview" && Boolean(qrPreview)} onClose={() => setModalType(null)} title="QR Preview" size="sm">
          {qrPreview && (
            <div className="flex flex-col items-center gap-5 p-4">
              <img src={qrPreview.qrImageBase64} alt="QR" className="w-64 rounded-xl border border-white/10" />
              <p className="font-mono text-[10px] text-zinc-500">{qrPreview.qrToken}</p>
              <PremiumButton className="w-full justify-center" onClick={() => {
                const a = document.createElement("a");
                a.href = qrPreview.qrImageBase64;
                a.download = `qr-${qrPreview.userId}.png`;
                a.click();
              }}>Download</PremiumButton>
            </div>
          )}
        </PremiumModal>

        <PremiumModal isOpen={modalType === "bulk-qr"} onClose={closeModal} title="Bulk QR Generation" size="sm">
          <div className="space-y-5 p-2 text-center">
            <QrCode className="mx-auto h-12 w-12 text-fuchsia-400" />
            <p className="text-white">Generate {metrics.pendingQrCount} QR codes?</p>
            <div className="flex gap-3">
              <PremiumButton className="flex-1 justify-center" onClick={handleBulkQr} disabled={isBulkQrLoading}>Generate</PremiumButton>
              <PremiumButton className="flex-1 justify-center" variant="ghost" onClick={closeModal}>Cancel</PremiumButton>
            </div>
          </div>
        </PremiumModal>

        <PremiumModal isOpen={modalType === "bulk-email"} onClose={closeModal} title="Bulk Email Dispatch" size="sm">
          <div className="space-y-5 p-2 text-center">
            <Mail className="mx-auto h-12 w-12 text-rose-400" />
            <p className="text-white">Send {metrics.pendingEmailCount} emails?</p>
            <div className="flex gap-3">
              <PremiumButton className="flex-1 justify-center" variant="secondary" onClick={handleBulkEmail} disabled={isBulkEmailLoading}>Send</PremiumButton>
              <PremiumButton className="flex-1 justify-center" variant="ghost" onClick={closeModal}>Cancel</PremiumButton>
            </div>
          </div>
        </PremiumModal>

        <PremiumModal isOpen={modalType === "resend-confirm" && Boolean(resendUser)} onClose={closeModal} title="Resend Invitation Email" size="sm">
          {resendUser && (
            <div className="space-y-5 p-2 text-center">
              <Mail className="mx-auto h-12 w-12 text-emerald-400" />
              <div className="space-y-1">
                <p className="text-white font-semibold">Resend invitation email to:</p>
                <p className="text-zinc-300 text-sm">{resendUser.name}</p>
                <p className="text-zinc-500 text-xs font-mono">{resendUser.email}</p>
              </div>
              <div className="flex gap-3">
                <PremiumButton className="flex-1 justify-center border-emerald-500/40 bg-gradient-to-r from-emerald-700/70 to-emerald-600/70 shadow-[0_0_22px_rgba(16,185,129,0.2)]" onClick={handleResendExecute} disabled={isResending}>
                  {isResending ? "Sending..." : "Resend"}
                </PremiumButton>
                <PremiumButton className="flex-1 justify-center" variant="ghost" onClick={closeModal} disabled={isResending}>Cancel</PremiumButton>
              </div>
            </div>
          )}
        </PremiumModal>

        <AnimatePresence>
          {toast && (
            <div className="fixed bottom-6 right-6 z-50">
              <Toast message={toast.message} type={toast.type} onDismiss={dismissToast} />
            </div>
          )}
        </AnimatePresence>
      </div>

      <ImportSelectedModal 
        isOpen={isImportModalOpen} 
        onClose={() => setIsImportModalOpen(false)} 
        onSuccess={() => {
          setIsImportModalOpen(false);
          const fetchUsers = useBandhilkiStore.getState().fetchUsers;
          void fetchUsers();
          showToast("Import successful, selected pool refreshed.");
        }} 
      />
    </DashboardLayout>
  );
}
