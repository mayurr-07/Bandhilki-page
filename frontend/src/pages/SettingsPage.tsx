import { AnimatePresence } from "framer-motion";
import { CheckCircle2, Mail, Shield } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../utils/cn";
import {
  AnalyticsCard,
  PremiumButton,
  PremiumModal,
  Toast,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";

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

  // FIX #9: Real system status
  const systemStatus = useMemo(() => [
    {
      label: "Scanner Sync",
      value: settings.scanner.autoMarkPresent ? "Auto-Mark Enabled" : "Manual Mode",
    },
    {
      label: "Mail Delivery",
      value: settings.email.autoInviteEnabled ? "Auto-Invite Active" : "Manual Only",
    },
  ], [settings]);

  return (
    <DashboardLayout
      title="Settings"
      subtitle="Control admin profile, theme preferences, notifications, and email delivery settings."
      rightPanel={
        <div className="space-y-4">
          <AnalyticsCard title="System Status" subtitle="All premium modules status.">
            <div className="grid gap-3">
              {systemStatus.map(({ label, value }) => (
                <div key={label} className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{label}</p>
                  <p className="mt-3 text-base text-white">{value}</p>
                </div>
              ))}
            </div>
          </AnalyticsCard>
        </div>
      }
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
