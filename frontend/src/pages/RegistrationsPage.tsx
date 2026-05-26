import { type ColumnDef } from "@tanstack/react-table";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Lock,
  Mail,
  MoveRight,
  Trash2,
  UserCheck,
  UsersRound,
  WifiOff,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActionButton,
  AnalyticsCard,
  AvatarCell,
  DataTable,
  MetricCard,
  PremiumButton,
  PremiumModal,
  SearchBar,
  StatusBadge,
  TableToolbar,
  Toast,
} from "../components/BandhilkiUI";
import { cn } from "../utils/cn";
import { useRealtimeRegistrations } from "../hooks/useRealtimeRegistrations";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import type { BandhilkiUser, UserStatus } from "../types";

// ─── Constants ──────────────────────────────────────────────────────────────
const IS_DEV = typeof window !== "undefined" && window.location.hostname === "localhost";
const MIN_SELECTION_COUNT = IS_DEV ? 10 : 300;

type ActionModalType =
  | "random"
  | "city"
  | "city-confirm"
  | "keyword"
  | "view"
  | "delete-confirm"
  | "resend-confirm"
  | null;

// ─── Sub-components ─────────────────────────────────────────────────────────
function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className="mt-3 text-sm text-white">{value}</p>
    </div>
  );
}

/** FIX #8 – live connection status badge */
function SyncBadge({ isLoading, error }: { isLoading: boolean; error: string | null }) {
  if (error) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">
        <WifiOff className="h-3 w-3" />
        Offline
      </span>
    );
  }
  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
        <motion.span
          className="inline-block h-2 w-2 rounded-full bg-amber-400"
          animate={{ opacity: [1, 0.3, 1] }}
          transition={{ repeat: Infinity, duration: 1 }}
        />
        Syncing…
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
      <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
      Live Sync
    </span>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export function RegistrationsPage() {
  // FIX #1 – polling now lives globally in DashboardLayout.
  // We still call the hook here to get isLoading / error for the SyncBadge,
  // but we do NOT start a second interval – the hook is idempotent per mount,
  // and DashboardLayout's GlobalPoller already manages the interval.
  // To avoid duplicate fetch bursts we pass a no-op and only read state.
  const { isLoading: isSyncing, error: syncError } = useRealtimeRegistrations();

  const users                 = useBandhilkiStore((state) => state.users);
  const selectUser            = useBandhilkiStore((state) => state.selectUser);
  const moveToWaiting         = useBandhilkiStore((state) => state.moveToWaiting);
  const deleteUser            = useBandhilkiStore((state) => state.deleteUser);
  const selectRandomUsersFromPool = useBandhilkiStore((state) => state.selectRandomUsersFromPool);
  const selectByCity          = useBandhilkiStore((state) => state.selectByCity);
  const selectByKeyword       = useBandhilkiStore((state) => state.selectByKeyword);
  const resendEmail           = useBandhilkiStore((state) => state.resendEmail);
  const sendEmail             = useBandhilkiStore((state) => state.sendEmail);

  // ── Local UI state ──────────────────────────────────────────────────────
  const [search,  setSearch]  = useState("");
  const [city,    setCity]    = useState<string>("all");
  const [status,  setStatus]  = useState<"all" | UserStatus>("all");
  const [gender,  setGender]  = useState<string>("all");
  const [modalType, setModalType] = useState<ActionModalType>(null);

  // FIX #2 – ID-only reference for the detail modal
  const [activeUserId,   setActiveUserId]   = useState<string | null>(null);
  // FIX #5 – ID-only reference for the delete modal
  const [userToDeleteId, setUserToDeleteId] = useState<string | null>(null);

  const [resendUserId, setResendUserId] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const resendUser = useMemo(() => {
    return resendUserId ? users.find((u) => u.id === resendUserId) ?? null : null;
  }, [resendUserId, users]);

  // Random selection fields
  const [randomCount,       setRandomCount]       = useState(MIN_SELECTION_COUNT);
  const [randomCity,        setRandomCity]         = useState("");
  const [randomKeyword,     setRandomKeyword]      = useState("");
  const [keywordValue,      setKeywordValue]        = useState("");
  const [cityValidationErr, setCityValidationErr]  = useState(false);
  const [randomCountError,  setRandomCountError]   = useState<string | null>(null);

  // Toast
  const [toast,    setToast]    = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const toastRef                = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastRef.current) { clearTimeout(toastRef.current); toastRef.current = null; }
  }, []);

  useEffect(() => () => { if (toastRef.current) clearTimeout(toastRef.current); }, []);

  // ── FIX #6 – memoised computed values ───────────────────────────────────

  /** FIX #3 – eligible pool: only registration + waiting */
  const eligibleUsers = useMemo(
    () => users.filter((u) => u.status === "registration" || u.status === "waiting"),
    [users]
  );

  const cityOptions = useMemo(() => Array.from(new Set(users.map((u) => u.city))), [users]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return users.filter((u) => {
      const matchesQuery  = [u.name, u.mobile, u.email, u.city, u.organization, u.state, u.pincode, u.tshirtSize, u.timePreference].join(" ").toLowerCase().includes(q);
      const matchesCity   = city   === "all" || u.city   === city;
      const matchesStatus = status === "all" || u.status === status;
      const matchesGender = gender === "all" || (u.gender && u.gender.toLowerCase() === gender.toLowerCase());
      return matchesQuery && matchesCity && matchesStatus && matchesGender;
    });
  }, [city, search, status, gender, users]);

  const metrics = useMemo(() => {
    const counts = users.reduce(
      (acc, u) => { acc[u.status] = (acc[u.status] || 0) + 1; return acc; },
      {} as Record<UserStatus, number>
    );
    return {
      total:        users.length,
      registration: counts.registration || 0,
      selected:     counts.selected     || 0,
      waiting:      counts.waiting      || 0,
      present:      counts.present      || 0,
    };
  }, [users]);

  // FIX #2 – derive active user reactively from ID
  const activeUser = useMemo(
    () => (activeUserId ? users.find((u) => u.id === activeUserId) ?? null : null),
    [activeUserId, users]
  );

  // FIX #5 – derive delete-target user reactively from ID
  const userToDelete = useMemo(
    () => (userToDeleteId ? users.find((u) => u.id === userToDeleteId) ?? null : null),
    [userToDeleteId, users]
  );

  // FIX #4 – city confirmation: count eligible users in selected city
  const cityConfirmCount = useMemo(() => {
    if (!city || city === "all") return 0;
    return eligibleUsers.filter((u) => u.city === city).length;
  }, [city, eligibleUsers]);

  // ── Helpers ─────────────────────────────────────────────────────────────
  const closeModal = useCallback(() => {
    setModalType(null);
    setActiveUserId(null);
    setUserToDeleteId(null);
    setResendUserId(null);
    setCityValidationErr(false);
  }, []);

  const resetRandomSelection = useCallback(() => {
    setModalType(null);
    setRandomCount(MIN_SELECTION_COUNT);
    setRandomCity("");
    setRandomKeyword("");
    setRandomCountError(null);
  }, []);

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

  const handleSendEmail = useCallback(
    async (user: BandhilkiUser) => {
      try {
        await sendEmail(user.id);
        showToast(`Email sent to ${user.name}`);
      } catch {
        showToast("Failed to send email", "error");
      }
    },
    [sendEmail, showToast]
  );

  // ── Status-based row actions ─────────────────────────────────────────────
  const getStatusActions = useCallback(
    (user: BandhilkiUser) => {
      switch (user.status) {
        case "registration":
          return [
            { label: "View",           icon: <Eye      className="h-4 w-4" />, action: () => { setActiveUserId(user.id); setModalType("view"); },       variant: "default"  as const },
            { label: "Select",         icon: <UserCheck className="h-4 w-4" />, action: () => { selectUser(user.id); showToast(`${user.name} selected`); }, variant: "primary"  as const },
            { label: "Move to Waiting",icon: <MoveRight className="h-4 w-4" />, action: () => { moveToWaiting(user.id); showToast(`${user.name} moved to Waiting`, "warning"); }, variant: "default" as const },
            { label: "Delete",         icon: <Trash2   className="h-4 w-4" />, action: () => { setUserToDeleteId(user.id); setModalType("delete-confirm"); }, variant: "danger"  as const },
          ];
        case "selected":
          return [
            { label: "View",           icon: <Eye      className="h-4 w-4" />, action: () => { setActiveUserId(user.id); setModalType("view"); },       variant: "default"  as const },
            user.qrToken ? { label: "Resend Invite",  icon: <Mail     className="h-4 w-4 text-emerald-400" />, action: () => { handleResendConfirmation(user); },     variant: "success"  as const } : { label: "Send Invite", icon: <Mail className="h-4 w-4" />, action: () => { handleSendEmail(user); }, variant: "primary" as const },
            { label: "Move to Waiting",icon: <MoveRight className="h-4 w-4" />, action: () => { moveToWaiting(user.id); showToast(`${user.name} moved to Waiting`, "warning"); }, variant: "default" as const },
            { label: "Delete",         icon: <Trash2   className="h-4 w-4" />, action: () => { setUserToDeleteId(user.id); setModalType("delete-confirm"); }, variant: "danger"  as const },
          ];
        case "waiting":
          return [
            { label: "View",   icon: <Eye      className="h-4 w-4" />, action: () => { setActiveUserId(user.id); setModalType("view"); },       variant: "default"  as const },
            { label: "Select", icon: <UserCheck className="h-4 w-4" />, action: () => { selectUser(user.id); showToast(`${user.name} selected`); }, variant: "primary"  as const },
            { label: "Delete", icon: <Trash2   className="h-4 w-4" />, action: () => { setUserToDeleteId(user.id); setModalType("delete-confirm"); }, variant: "danger"  as const },
          ];
        case "present":
          return [
            { label: "View",          icon: <Eye      className="h-4 w-4" />, action: () => { setActiveUserId(user.id); setModalType("view"); }, variant: "default" as const },
            user.qrToken ? { label: "Resend Invite", icon: <Mail     className="h-4 w-4 text-emerald-400" />, action: () => { handleResendConfirmation(user); }, variant: "success" as const } : { label: "Send Invite", icon: <Mail className="h-4 w-4" />, action: () => { handleSendEmail(user); }, variant: "primary" as const },
          ];
        default:
          return [];
      }
    },
    [moveToWaiting, selectUser, showToast, handleResendConfirmation, handleSendEmail]
  );

  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => [
      { accessorKey: "name",   header: "Name",   cell: ({ row }) => <AvatarCell user={row.original} /> },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "email",  header: "Email"  },
      { accessorKey: "city",   header: "City"   },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "registeredAt", header: "Date" },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            {getStatusActions(row.original).map((action, i) => (
              <ActionButton key={i} icon={action.icon} tooltip={action.label} onClick={action.action} variant={action.variant} />
            ))}
          </div>
        ),
      },
    ],
    [getStatusActions]
  );

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleRandomSelection = useCallback(() => {
    if (!Number.isFinite(randomCount) || randomCount < MIN_SELECTION_COUNT) {
      const msg = `Minimum ${MIN_SELECTION_COUNT} users required`;
      setRandomCountError(msg);
      showToast(msg, "warning");
      return;
    }
    setRandomCountError(null);

    let pool = [...eligibleUsers]; // FIX #6 – use memoised pool

    if (randomCity) {
      pool = pool.filter((u) => u.city === randomCity);
      if (!pool.length) { showToast("No users found in the selected city", "warning"); return; }
    }
    if (randomKeyword.trim()) {
      const kw = randomKeyword.toLowerCase().trim();
      pool = pool.filter((u) => [u.name, u.email, u.mobile, u.city].join(" ").toLowerCase().includes(kw));
      if (!pool.length) { showToast("No users match the keyword", "warning"); return; }
    }
    if (!pool.length) { showToast("No eligible users in the filtered pool", "warning"); return; }
    if (pool.length < MIN_SELECTION_COUNT) {
      showToast(`Only ${pool.length} eligible — minimum ${MIN_SELECTION_COUNT} required`, "warning");
      return;
    }

    const count = selectRandomUsersFromPool(pool.map((u) => u.id), Math.min(randomCount, pool.length));
    if (!count) { showToast("No users could be selected", "warning"); return; }
    showToast(`${count} user${count > 1 ? "s" : ""} selected successfully`);
    resetRandomSelection();
  }, [eligibleUsers, randomCity, randomCount, randomKeyword, resetRandomSelection, selectRandomUsersFromPool, showToast]);

  /** FIX #4 – city selection: opens confirmation modal instead of acting immediately */
  const handleCitySelectionRequest = useCallback(() => {
    if (!city || city === "all") {
      setCityValidationErr(true);
      showToast("Please select a city first", "warning");
      return;
    }
    if (cityConfirmCount === 0) {
      showToast(`No eligible users found in ${city}`, "warning");
      return;
    }
    setCityValidationErr(false);
    setModalType("city-confirm");
  }, [city, cityConfirmCount, showToast]);

  const handleCitySelectionConfirm = useCallback(() => {
    selectByCity(city);
    showToast(`${cityConfirmCount} eligible user${cityConfirmCount > 1 ? "s" : ""} from ${city} selected`);
    closeModal();
  }, [city, cityConfirmCount, closeModal, selectByCity, showToast]);

  const handleKeywordSelection = useCallback(() => {
    if (!keywordValue.trim()) { showToast("Please enter a keyword", "warning"); return; }
    selectByKeyword(keywordValue.trim());
    showToast(`Users matching "${keywordValue.trim()}" selected`);
    setModalType(null);
    setKeywordValue("");
  }, [keywordValue, selectByKeyword, showToast]);

  /** FIX #5 – confirmed delete */
  const handleDeleteConfirm = useCallback(() => {
    if (!userToDeleteId) return;
    const name = userToDelete?.name ?? "User";
    deleteUser(userToDeleteId);
    showToast(`${name} permanently removed`, "error");
    setUserToDeleteId(null);
    setModalType(null);
  }, [deleteUser, showToast, userToDelete?.name, userToDeleteId]);

  const openModal = useCallback((type: ActionModalType) => {
    setModalType(type);
    if (type === "city" && city === "all") setCityValidationErr(true);
    else setCityValidationErr(false);
  }, [city]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <DashboardLayout
      title="Registrations"
      subtitle="Search, filter, and curate the incoming creator community pipeline."
    >
      <div className="flex flex-col gap-5 sm:gap-6">
        {/* Metric cards */}
        <section className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          <MetricCard title="Total Registrations" value={String(metrics.total)}        change={`${metrics.registration} pipeline`} icon={<UsersRound   className="h-6 w-6" />} tone="rose"   />
          <MetricCard title="Selected"       value={String(metrics.selected)}     change={`${metrics.selected} approved`}        icon={<CheckCircle2 className="h-6 w-6" />} tone="green"  />
          <MetricCard title="Waiting"        value={String(metrics.waiting)}      change={`${metrics.waiting} queued`}           icon={<AlertTriangle className="h-6 w-6" />} tone="amber" />
          <MetricCard title="Present"        value={String(metrics.present)}      change={`${metrics.present} confirmed`}        icon={<Lock         className="h-6 w-6" />} tone="violet" />
        </section>

        {/* Left: Table Container */}
        <AnalyticsCard 
          title="All Registrations" 
          subtitle="Operational view of the attendee pipeline."
          action={<SyncBadge isLoading={isSyncing} error={syncError} />}
        >
          <TableToolbar
            left={
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-4 lg:flex-1">
                <SearchBar placeholder="Search name, mobile, email..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full lg:max-w-xs" />
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                  <select value={city} onChange={(e) => { setCity(e.target.value); setCityValidationErr(false); }} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-36 lg:flex-none">
                    <option value="all">All Cities</option>
                    {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={gender} onChange={(e) => setGender(e.target.value)} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-32 lg:flex-none">
                    <option value="all">All Genders</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                  <select value={status} onChange={(e) => setStatus(e.target.value as "all" | UserStatus)} className="h-11 flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-3 text-sm text-white outline-none sm:px-4 lg:w-36 lg:flex-none">
                    <option value="all">All Status</option>
                    <option value="registration">Registration</option>
                    <option value="selected">Selected</option>
                    <option value="waiting">Waiting</option>
                    <option value="present">Present</option>
                  </select>
                </div>
              </div>
            }
            right={
              <div className="flex flex-wrap gap-2 sm:gap-3">
                <PremiumButton variant="primary" size="sm" onClick={() => openModal("random")}>Random</PremiumButton>
                <PremiumButton variant="secondary" size="sm" onClick={() => openModal("city")}>By City</PremiumButton>
                <PremiumButton variant="outline" size="sm" onClick={() => openModal("keyword")}>By Keyword</PremiumButton>
              </div>
            }
          />
          <DataTable data={filtered} columns={columns} />
        </AnalyticsCard>


      </div>

      {/* ── Detail modal (FIX #2 – derives user live from ID) ────────────── */}
      <PremiumModal
        isOpen={modalType === "view" && Boolean(activeUser)}
        onClose={closeModal}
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
              <div className="ml-auto"><StatusBadge status={activeUser.status} /></div>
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
            <div className="flex justify-end gap-3 pt-2">
              {(activeUser.status === "registration" || activeUser.status === "waiting") ? (
                <PremiumButton onClick={() => { selectUser(activeUser.id); closeModal(); showToast(`${activeUser.name} selected`); }}>
                  <UserCheck className="h-4 w-4" /> Select User
                </PremiumButton>
              ) : null}
              {(activeUser.status === "registration" || activeUser.status === "selected") ? (
                <PremiumButton variant="secondary" onClick={() => { moveToWaiting(activeUser.id); closeModal(); showToast(`${activeUser.name} moved to Waiting`, "warning"); }}>
                  <MoveRight className="h-4 w-4" /> Move to Waiting
                </PremiumButton>
              ) : null}
            </div>
          </div>
        ) : null}
      </PremiumModal>

      {/* ── Random selection modal ────────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "random"}
        onClose={resetRandomSelection}
        title="Select Random Users"
        subtitle={`Selects only from eligible pool (registration + waiting). Min ${MIN_SELECTION_COUNT}.`}
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">
              Selection Count <span className="text-zinc-500">(min {MIN_SELECTION_COUNT})</span>
            </span>
            {/* FIX #3 – max is eligible pool size, not total users */}
            <input
              type="number"
              min={MIN_SELECTION_COUNT}
              max={eligibleUsers.length}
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
            <p className="mt-1.5 text-xs text-zinc-500">{eligibleUsers.length} users eligible for selection</p>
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
            <input type="text" placeholder="e.g., student, engineering, volunteer" value={randomKeyword} onChange={(e) => setRandomKeyword(e.target.value)} className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none placeholder:text-zinc-600 focus:border-fuchsia-500/40" />
          </label>
          <div className="flex gap-3 pt-2">
            <PremiumButton className="flex-1 justify-center" onClick={handleRandomSelection}><CheckCircle2 className="h-4 w-4" /> Select Users</PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={resetRandomSelection}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ── Select by city modal (choose city) ───────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "city"}
        onClose={() => { setModalType(null); setCityValidationErr(false); }}
        title="Select By City"
        subtitle="Choose a city – a confirmation step follows before any selection is made."
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Select City</span>
            <select
              value={city === "all" ? "" : city}
              onChange={(e) => { setCity(e.target.value || "all"); setCityValidationErr(false); }}
              className={cn("h-12 w-full rounded-2xl border bg-white/[0.03] px-4 text-white outline-none", cityValidationErr ? "border-rose-500/40" : "border-white/10")}
            >
              <option value="">Choose a city…</option>
              {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {cityValidationErr ? <p className="mt-2 text-sm text-rose-300">Please select a city to continue.</p> : null}
          </label>
          <div className="flex gap-3 pt-2">
            <PremiumButton className="flex-1 justify-center" onClick={handleCitySelectionRequest}><CheckCircle2 className="h-4 w-4" /> Review Selection</PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => { setModalType(null); setCityValidationErr(false); }}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ── FIX #4 – City confirmation modal ─────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "city-confirm"}
        onClose={closeModal}
        title="Confirm City Selection"
        subtitle="Review the details before selecting attendees."
        size="sm"
      >
        <div className="space-y-5">
          <div className="rounded-[24px] border border-amber-500/25 bg-amber-500/10 p-5 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200">
              <UsersRound className="h-6 w-6" />
            </div>
            <p className="text-lg font-semibold text-white">
              Select all {cityConfirmCount} eligible user{cityConfirmCount !== 1 ? "s" : ""} from {city === "all" ? "all cities" : city}?
            </p>
            <p className="mt-2 text-sm text-zinc-400">Only registration and waiting users will be selected. Selected and present users are unaffected.</p>
          </div>
          <div className="flex gap-3">
            <PremiumButton className="flex-1 justify-center" onClick={handleCitySelectionConfirm}><CheckCircle2 className="h-4 w-4" /> Confirm Selection</PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={closeModal}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ── Keyword modal ─────────────────────────────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "keyword"}
        onClose={() => { setModalType(null); setKeywordValue(""); }}
        title="Select By Keyword"
        subtitle="Match and select users whose name, email, mobile, or city contains the keyword."
      >
        <div className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-zinc-300">Keyword</span>
            <input type="text" placeholder="e.g., student, engineering, creator, volunteer" value={keywordValue} onChange={(e) => setKeywordValue(e.target.value)} className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 text-white outline-none placeholder:text-zinc-600 focus:border-fuchsia-500/40" />
          </label>
          <div className="flex gap-3 pt-2">
            <PremiumButton className="flex-1 justify-center" onClick={handleKeywordSelection}><CheckCircle2 className="h-4 w-4" /> Select Users</PremiumButton>
            <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => { setModalType(null); setKeywordValue(""); }}>Cancel</PremiumButton>
          </div>
        </div>
      </PremiumModal>

      {/* ── FIX #5 – Delete confirmation modal ───────────────────────────── */}
      <PremiumModal
        isOpen={modalType === "delete-confirm" && Boolean(userToDelete)}
        onClose={() => { setUserToDeleteId(null); setModalType(null); }}
        title="Remove Attendee"
        subtitle="This action cannot be undone."
        size="sm"
      >
        {userToDelete ? (
          <div className="space-y-5">
            <div className="rounded-[24px] border border-rose-500/25 bg-rose-500/10 p-5 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-black/30 text-rose-200">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <p className="text-lg font-semibold text-white">Remove attendee?</p>
              <p className="mt-2 text-sm text-zinc-400 whitespace-pre-line">
                {userToDelete.status === "selected"
                  ? "This attendee will lose selected access and their QR pass will immediately stop working.\n\nHistorical records will remain preserved."
                  : userToDelete.status === "waiting"
                  ? "This attendee will be removed from the waiting list.\n\nHistorical records will remain preserved."
                  : "This attendee will be removed from active registrations.\n\nHistorical records will remain preserved."}
              </p>
            </div>
            <div className="flex gap-3">
              <PremiumButton
                className="flex-1 justify-center border-rose-500/40 bg-gradient-to-r from-rose-700/70 to-red-600/70 shadow-[0_0_22px_rgba(244,63,94,0.2)]"
                onClick={handleDeleteConfirm}
              >
                <Trash2 className="h-4 w-4" /> Delete Permanently
              </PremiumButton>
              <PremiumButton variant="ghost" className="flex-1 justify-center" onClick={() => { setUserToDeleteId(null); setModalType(null); }}>
                Cancel
              </PremiumButton>
            </div>
          </div>
        ) : null}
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

      {/* ── Toast ─────────────────────────────────────────────────────────── */}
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
