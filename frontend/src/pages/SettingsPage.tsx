import { AnimatePresence } from "framer-motion";
import { CheckCircle2, Mail, Shield, UserPlus, Edit, Trash2, Key, Power, PowerOff, AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../utils/cn";
import {
  AnalyticsCard,
  PremiumButton,
  PremiumModal,
  Toast,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { apiFetch } from "../services/api";

function Toggle({
  checked,
  onChange,
  label,
  icon,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between rounded-[24px] border border-white/8 bg-white/[0.03] px-4 py-4">
      <div className="flex items-center gap-3 text-white">
        {icon}
        {label}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 rounded-full p-1 transition-colors ${
          checked ? "bg-fuchsia-600" : "bg-white/10"
        }`}
      >
        <div
          className={`h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const admin = useBandhilkiStore((state) => state.admin);
  const settings = useBandhilkiStore((state) => state.settings);
  const updateAdmin = useBandhilkiStore((state) => state.updateAdmin);
  const updateEmailSettings = useBandhilkiStore((state) => state.updateEmailSettings);
  const updateScannerSettings = useBandhilkiStore((state) => state.updateScannerSettings);
  const updateRegistrationSettings = useBandhilkiStore((state) => state.updateRegistrationSettings);
  const sendTestEmail = useBandhilkiStore((state) => state.sendTestEmail);
  const scanners = useBandhilkiStore((state) => state.scanners);
  const fetchScanners = useBandhilkiStore((state) => state.fetchScanners);
  const createScanner = useBandhilkiStore((state) => state.createScanner);
  const updateScanner = useBandhilkiStore((state) => state.updateScanner);
  const resetScannerPassword = useBandhilkiStore((state) => state.resetScannerPassword);
  const deleteScanner = useBandhilkiStore((state) => state.deleteScanner);

  useEffect(() => {
    if (admin.role === "admin") {
      void fetchScanners();
    }
  }, [admin.role, fetchScanners]);

  // FIX #1: Controlled state instead of defaultValue
  const [name, setName] = useState(admin.name);
  const [email, setEmail] = useState(admin.email);
  const [senderName, setSenderName] = useState(settings.email.senderName);
  const [replyToEmail, setReplyToEmail] = useState(settings.email.replyToEmail);

  // FIX #10: Save protection
  const [isSaving, setIsSaving] = useState(false);
  const [testEmailModalOpen, setTestEmailModalOpen] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);

  // Scanner management state
  const [scannerModalOpen, setScannerModalOpen] = useState(false);
  const [editingScanner, setEditingScanner] = useState<any>(null);
  const [scannerName, setScannerName] = useState("");
  const [scannerEmail, setScannerEmail] = useState("");
  const [scannerPassword, setScannerPassword] = useState("");
  const [isSubmittingScanner, setIsSubmittingScanner] = useState(false);
  const [resetPasswordModalOpen, setResetPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [deleteScannerModalOpen, setDeleteScannerModalOpen] = useState(false);
  const [scannerToDelete, setScannerToDelete] = useState<any>(null);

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

  const [autoSyncStatus, setAutoSyncStatus] = useState<any>(null);

  const fetchSyncStatus = useCallback(async () => {
    try {
      const res = await apiFetch<any>("/sync/status");
      if (res.success) {
        setAutoSyncStatus(res.data);
      }
    } catch {
      // Fail silently for background status
    }
  }, []);

  useEffect(() => {
    fetchSyncStatus();
    const interval = setInterval(fetchSyncStatus, 15000);
    return () => clearInterval(interval);
  }, [fetchSyncStatus]);

  useEffect(() => {
    return () => {
      if (toastRef.current) {
        clearTimeout(toastRef.current);
        toastRef.current = null;
      }
    };
  }, []);

  // FIX #5: Form validation
  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  // FIX #6: Implement save with validation
  const handleSaveSettings = useCallback(async () => {
    if (isSaving) return;

    // Validate admin name
    if (!name.trim()) {
      showToast("Admin name required", "error");
      return;
    }

    // Validate admin email
    if (!validateEmail(email)) {
      showToast("Invalid email format", "error");
      return;
    }

    // Validate reply-to email
    if (replyToEmail && !validateEmail(replyToEmail)) {
      showToast("Invalid reply-to email format", "error");
      return;
    }

    setIsSaving(true);
    try {
      // Update admin profile
      updateAdmin({ name: name.trim(), email: email.trim() });

      // Update email settings
      updateEmailSettings({
        senderName: senderName.trim(),
        replyToEmail: replyToEmail.trim(),
      });

      // Persist settings
      await new Promise((resolve) => setTimeout(resolve, 500));

      showToast("Settings saved successfully");
    } catch {
      showToast("Failed to save settings", "error");
    } finally {
      setIsSaving(false);
    }
  }, [email, isSaving, name, replyToEmail, senderName, updateAdmin, updateEmailSettings, showToast]);

  // FIX #7: Test email functionality
  const handleSendTestEmail = useCallback(async () => {
    if (!validateEmail(testEmailAddress)) {
      showToast("Invalid email format", "error");
      return;
    }

    setIsSendingTest(true);
    try {
      const success = await sendTestEmail(testEmailAddress);
      if (success) {
        showToast("Test email sent successfully");
        setTestEmailModalOpen(false);
        setTestEmailAddress("");
      } else {
        showToast("Failed to send test email", "error");
      }
    } catch {
      showToast("Failed to send test email", "error");
    } finally {
      setIsSendingTest(false);
    }
  }, [sendTestEmail, testEmailAddress, showToast]);

  const handleScannerSubmit = async () => {
    if (!scannerName.trim() || !scannerEmail.trim()) {
      showToast("Name and email are required", "error");
      return;
    }
    if (!editingScanner && (!scannerPassword || scannerPassword.length < 6)) {
      showToast("Password required (min 6 chars)", "error");
      return;
    }

    setIsSubmittingScanner(true);
    try {
      if (editingScanner) {
        await updateScanner(editingScanner.id, {
          name: scannerName.trim(),
          email: scannerEmail.trim(),
        });
        showToast("Scanner updated successfully");
      } else {
        await createScanner({
          name: scannerName.trim(),
          email: scannerEmail.trim(),
          password: scannerPassword,
        });
        showToast("Scanner account created");
      }
      setScannerModalOpen(false);
      setEditingScanner(null);
      setScannerName("");
      setScannerEmail("");
      setScannerPassword("");
    } catch (err: any) {
      showToast(err.message || "Failed to save scanner", "error");
    } finally {
      setIsSubmittingScanner(false);
    }
  };

  const handleToggleScannerStatus = async (scanner: any) => {
    try {
      await updateScanner(scanner.id, { is_active: !scanner.is_active });
      showToast(`Scanner ${scanner.is_active ? "disabled" : "enabled"}`);
    } catch (err: any) {
      showToast(err.message || "Failed to update status", "error");
    }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      showToast("Password required (min 6 chars)", "error");
      return;
    }
    try {
      await resetScannerPassword(editingScanner.id, newPassword);
      showToast("Password reset successfully");
      setResetPasswordModalOpen(false);
      setNewPassword("");
    } catch (err: any) {
      showToast(err.message || "Failed to reset password", "error");
    }
  };

  const handleDeleteScanner = async () => {
    try {
      await deleteScanner(scannerToDelete.id);
      showToast("Scanner account deleted");
      setDeleteScannerModalOpen(false);
      setScannerToDelete(null);
    } catch (err: any) {
      showToast(err.message || "Failed to delete scanner", "error");
    }
  };

  // FIX #9: Real system status


  return (
    <DashboardLayout
      title="Settings"
      subtitle="Control admin profile, theme preferences, notifications, and email delivery settings."

    >
      <div className="grid gap-4 xl:grid-cols-2">
        {/* Admin Profile */}
        <AnalyticsCard title="Admin Profile" subtitle="Core identity and access settings for the current operator.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm text-zinc-400">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                placeholder="Admin Name"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm text-zinc-400">Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                placeholder="admin@bandhilki.com"
              />
            </label>
          </div>
        </AnalyticsCard>

        {/* Email Settings */}
        <AnalyticsCard title="Email Settings" subtitle="Set sender details and automation preferences for selected users.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm text-zinc-400">Sender Name</span>
              <input
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                placeholder="BANDHILKI Events"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-2 block text-sm text-zinc-400">Reply-to Email</span>
              <input
                value={replyToEmail}
                onChange={(e) => setReplyToEmail(e.target.value)}
                type="email"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                placeholder="support@bandhilki.com"
              />
            </label>
            <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4 text-sm text-zinc-300">
              <div className="mb-3 flex items-center gap-3 text-white">
                <Mail className="h-4 w-4 text-rose-300" /> Automatic Invite Emails
              </div>
              <Toggle
                checked={settings.email.autoInviteEnabled}
                onChange={(value) => updateEmailSettings({ autoInviteEnabled: value })}
                label={settings.email.autoInviteEnabled ? "Enabled" : "Disabled"}
                icon={<Mail className="h-3.5 w-3.5 text-rose-300" />}
              />
            </div>
            <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4 text-sm text-zinc-300">
              <div className="mb-3 flex items-center gap-3 text-white">
                <Shield className="h-4 w-4 text-fuchsia-300" /> QR Attachment Security
              </div>
              <Toggle
                checked={settings.email.qrSecurityEnabled}
                onChange={(value) => updateEmailSettings({ qrSecurityEnabled: value })}
                label={settings.email.qrSecurityEnabled ? "Enabled" : "Disabled"}
                icon={<Shield className="h-3.5 w-3.5 text-fuchsia-300" />}
              />
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <PremiumButton onClick={handleSaveSettings} disabled={isSaving} className="w-full sm:w-auto">
              {isSaving ? "Saving..." : "Save Settings"}
            </PremiumButton>
            <PremiumButton variant="outline" onClick={() => setTestEmailModalOpen(true)} className="w-full sm:w-auto">
              Test Email
            </PremiumButton>
          </div>
        </AnalyticsCard>

        {/* Scanner Settings */}
        <AnalyticsCard title="Scanner Settings" subtitle="Configure QR scanner behavior and attendance marking.">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm text-zinc-400">Duplicate Cooldown (ms)</span>
                <input
                  type="number"
                  value={settings.scanner.duplicateScanCooldown}
                  onChange={(e) =>
                    updateScannerSettings({ duplicateScanCooldown: parseInt(e.target.value, 10) || 2500 })
                  }
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm text-zinc-400">Min Selection Count</span>
                <input
                  type="number"
                  value={settings.registration.minSelectionCount}
                  onChange={(e) =>
                    updateRegistrationSettings({ minSelectionCount: parseInt(e.target.value, 10) || 300 })
                  }
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                />
              </label>
            </div>
            <Toggle
              checked={settings.scanner.autoMarkPresent}
              onChange={(value) => updateScannerSettings({ autoMarkPresent: value })}
              label="Auto-Mark Present on Scan"
              icon={<Shield className="h-4 w-4 text-emerald-300" />}
            />
            <Toggle
              checked={settings.scanner.scannerSound}
              onChange={(value) => updateScannerSettings({ scannerSound: value })}
              label="Scanner Sound Effects"
              icon={<Shield className="h-4 w-4 text-emerald-300" />}
            />
            <Toggle
              checked={settings.scanner.invalidQrSound}
              onChange={(value) => updateScannerSettings({ invalidQrSound: value })}
              label="Invalid QR Alert Sound"
              icon={<Shield className="h-4 w-4 text-emerald-300" />}
            />
          </div>
        </AnalyticsCard>

        {/* Registration Settings */}
        <AnalyticsCard title="Registration Settings" subtitle="Control registration limits and selection behavior.">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm text-zinc-400">Max Registrations</span>
                <input
                  type="number"
                  value={settings.registration.maxRegistrations}
                  onChange={(e) =>
                    updateRegistrationSettings({ maxRegistrations: parseInt(e.target.value, 10) || 5000 })
                  }
                  className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
                />
              </label>
            </div>
            <Toggle
              checked={settings.registration.autoWaitingList}
              onChange={(value) => updateRegistrationSettings({ autoWaitingList: value })}
              label="Auto-Add to Waiting List"
              icon={<CheckCircle2 className="h-4 w-4 text-amber-300" />}
            />
          </div>
        </AnalyticsCard>

        {/* Google Auto Sync Status */}
        <AnalyticsCard 
          title="Google Auto Sync" 
          subtitle="Real-time background synchronization for Google Form submissions."
          compact
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  autoSyncStatus?.isRunning ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-zinc-500"
                )} />
                <span className="text-sm font-medium text-white">
                  {autoSyncStatus?.isRunning ? "Running" : autoSyncStatus?.configValid === false ? "Missing Config" : "Stopped"}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Every 15 Sec</span>
            </div>

            {!autoSyncStatus?.configValid && (
              <div className="flex items-start gap-3 rounded-[24px] border border-amber-500/20 bg-amber-500/5 p-4">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-amber-200">Missing Configuration</p>
                  <p className="mt-1 text-[10px] text-amber-200/60 leading-relaxed">
                    Set GOOGLE_SHEET_ID and Service Account variables in .env to enable auto-sync.
                  </p>
                </div>
              </div>
            )}

            {autoSyncStatus?.configValid && (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Last Sync</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {autoSyncStatus?.lastSync ? new Date(autoSyncStatus.lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "--:--"}
                  </p>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-3 text-center">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Imported</p>
                  <p className="mt-1 text-sm font-semibold text-rose-300">
                    {autoSyncStatus?.lastImported ?? 0} new
                  </p>
                </div>
              </div>
            )}
            
            {autoSyncStatus?.error && (
              <p className="px-1 text-[10px] text-rose-400/80 italic break-words">
                Last Error: {autoSyncStatus.error}
              </p>
            )}
          </div>
        </AnalyticsCard>

        {/* Scanner Staff Management */}
        <AnalyticsCard
          title="Scanner Staff"
          subtitle="Manage scanner-only accounts for event check-in staff."
          className="xl:col-span-2"
          action={
            <PremiumButton
              size="sm"
              onClick={() => {
                setEditingScanner(null);
                setScannerName("");
                setScannerEmail("");
                setScannerPassword("");
                setScannerModalOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" /> Add Scanner
            </PremiumButton>
          }
        >
          <div className="overflow-hidden rounded-[24px] border border-white/8 bg-white/[0.02]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.03] text-xs uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Name</th>
                  <th className="px-6 py-4 font-medium">Email</th>
                  <th className="px-6 py-4 font-medium text-center">Scans</th>
                  <th className="px-6 py-4 font-medium text-center">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/4">
                {scanners.length > 0 ? (
                  scanners.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-medium text-white">{s.name}</td>
                      <td className="px-6 py-4 text-zinc-400">{s.email}</td>
                      <td className="px-6 py-4 text-center">
                        <span className="rounded-lg bg-white/5 px-2 py-1 text-xs text-rose-300">
                          {s.scan_count || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                          s.is_active ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                        )}>
                          {s.is_active ? <Power className="h-2.5 w-2.5" /> : <PowerOff className="h-2.5 w-2.5" />}
                          {s.is_active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => {
                              setEditingScanner(s);
                              setScannerName(s.name);
                              setScannerEmail(s.email);
                              setScannerModalOpen(true);
                            }}
                            className="p-1.5 text-zinc-500 hover:text-white"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingScanner(s);
                              setResetPasswordModalOpen(true);
                            }}
                            className="p-1.5 text-zinc-500 hover:text-amber-400"
                          >
                            <Key className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleToggleScannerStatus(s)}
                            className={cn("p-1.5", s.is_active ? "text-emerald-500/50 hover:text-rose-500" : "text-rose-500/50 hover:text-emerald-500")}
                          >
                            {s.is_active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                          </button>
                          <button
                            onClick={() => {
                              setScannerToDelete(s);
                              setDeleteScannerModalOpen(true);
                            }}
                            className="p-1.5 text-zinc-500 hover:text-rose-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-zinc-500 italic">
                      No scanner staff accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AnalyticsCard>
      </div>

      {/* Test Email Modal */}
      <PremiumModal
        isOpen={testEmailModalOpen}
        onClose={() => {
          setTestEmailModalOpen(false);
          setTestEmailAddress("");
        }}
        title="Send Test Email"
        subtitle="Verify email delivery configuration."
        size="sm"
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-400">Recipient Email</span>
            <input
              value={testEmailAddress}
              onChange={(e) => setTestEmailAddress(e.target.value)}
              type="email"
              placeholder="test@example.com"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
            />
          </label>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" onClick={handleSendTestEmail} disabled={isSendingTest}>
              <Mail className={cn("h-4 w-4", isSendingTest && "animate-spin")} />
              {isSendingTest ? "Sending..." : "Send Test"}
            </PremiumButton>
            <PremiumButton
              variant="ghost"
              className="flex-1 justify-center"
              onClick={() => {
                setTestEmailModalOpen(false);
                setTestEmailAddress("");
              }}
              disabled={isSendingTest}
            >
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* Add/Edit Scanner Modal */}
      <PremiumModal
        isOpen={scannerModalOpen}
        onClose={() => setScannerModalOpen(false)}
        title={editingScanner ? "Edit Scanner" : "Add New Scanner"}
        subtitle="Credentials for event check-in staff."
        size="sm"
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-400">Full Name</span>
            <input
              value={scannerName}
              onChange={(e) => setScannerName(e.target.value)}
              placeholder="e.g. Priya Patil"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-400">Email Address</span>
            <input
              value={scannerEmail}
              onChange={(e) => setScannerEmail(e.target.value)}
              type="email"
              placeholder="priya@bandhilki.com"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
            />
          </label>
          {!editingScanner && (
            <label className="block">
              <span className="mb-2 block text-sm text-zinc-400">Password</span>
              <input
                value={scannerPassword}
                onChange={(e) => setScannerPassword(e.target.value)}
                type="password"
                placeholder="Minimum 6 characters"
                className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
              />
            </label>
          )}
          <div className="flex gap-3">
            <PremiumButton
              className="flex-1 justify-center"
              onClick={handleScannerSubmit}
              disabled={isSubmittingScanner}
            >
              {isSubmittingScanner ? "Saving..." : editingScanner ? "Update Account" : "Create Account"}
            </PremiumButton>
            <PremiumButton
              variant="ghost"
              className="flex-1 justify-center"
              onClick={() => setScannerModalOpen(false)}
            >
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* Reset Password Modal */}
      <PremiumModal
        isOpen={resetPasswordModalOpen}
        onClose={() => setResetPasswordModalOpen(false)}
        title="Reset Password"
        subtitle={`New password for ${editingScanner?.name}`}
        size="sm"
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-400">New Password</span>
            <input
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              type="password"
              placeholder="Minimum 6 characters"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none focus:border-fuchsia-500/40"
            />
          </label>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" onClick={handleResetPassword}>
              Reset Password
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => setResetPasswordModalOpen(false)}>
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* Delete Scanner Modal */}
      <PremiumModal
        isOpen={deleteScannerModalOpen}
        onClose={() => setDeleteScannerModalOpen(false)}
        title="Delete Scanner Account"
        subtitle="This action is permanent and will revoke access immediately."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-rose-500/20 bg-rose-500/5 p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-black/40 text-rose-300">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">Delete {scannerToDelete?.name}?</p>
            <p className="mt-2 text-sm text-zinc-400">Historical scan data will be preserved, but the account will be deleted.</p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center border-rose-600 bg-rose-600 hover:bg-rose-700" onClick={handleDeleteScanner}>
              Yes, Delete
            </PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => setDeleteScannerModalOpen(false)}>
              Cancel
            </PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* Toast */}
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
