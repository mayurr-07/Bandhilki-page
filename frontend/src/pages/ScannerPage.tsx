import { Html5Qrcode, type Html5QrcodeCameraScanConfig } from "html5-qrcode";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock3,
  Download,
  Radio,
  RefreshCcw,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  UserRoundSearch,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivitySummaryCard,
  AnalyticsCard,
  PremiumButton,
  ScannerCard,
  StatusBadge,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { apiFetch, mapApiUser } from "../services/api";
import type { BandhilkiUser, ScannerState } from "../types";
import { cn } from "../utils/cn";

// ─── Constants ────────────────────────────────────────────────────────────────
const SCANNER_ELEMENT_ID = "bandhilki-live-qr-reader";
const AUTO_RESET_DELAY = 3000;


type CameraStatus = "starting" | "live" | "permission-denied" | "unavailable" | "in-use" | "error";
type ScanHistoryStatus = Exclude<ScannerState, "ready">;

interface ScanHistoryItem {
  id: string;
  name: string;
  time: string;
  status: ScanHistoryStatus;
  message: string;
}

interface VerifyResponse {
  success: boolean;
  scannerState: ScannerState;
  message: string;
  user: Record<string, unknown> | null;
}

// ─── Backend-authoritative QR verify ─────────────────────────────────────────
async function verifyQrPayload(rawText: string): Promise<VerifyResponse> {
  // Try to parse as JSON first (our BANDHILKI_ENTRY format)
  let body: { token?: string; payload?: string };
  try {
    const parsed = JSON.parse(rawText) as { type?: string; token?: string };
    if (parsed.type === "BANDHILKI_ENTRY" && parsed.token) {
      // Send the raw token directly — single-field, indexed lookup
      body = { token: parsed.token };
    } else {
      // Unknown JSON, send as raw payload for backend fallback
      body = { payload: rawText };
    }
  } catch {
    // Plain text → treat the whole string as a token
    body = { token: rawText.trim() };
  }

  const endpoint = "token" in body ? "/scanner/verify" : "/scanner/verify-payload";
  console.log("[SCANNER VERIFY REQUEST]", body);

  const response = await apiFetch<VerifyResponse>(
    endpoint,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );

  console.log("[SCANNER RESPONSE]", response);
  // apiFetch returns ApiResponse which we assert to VerifyResponse since it contains the exact fields
  return response as unknown as VerifyResponse;
}

export function ScannerPage() {
  // ─── Store ───────────────────────────────────────────────────────────────
  const allUsers   = useBandhilkiStore((s) => s.users);
  const setUsers   = useBandhilkiStore((s) => s.setUsers);
  const scannerState    = useBandhilkiStore((s) => s.scannerState);
  const lastScanned     = useBandhilkiStore((s) => s.lastScanned);
  const setScannerState = useBandhilkiStore((s) => s.setScannerState);
  const duplicateScanCooldown = useBandhilkiStore((s) => s.settings.scanner.duplicateScanCooldown);

  const cooldownRef = useRef(duplicateScanCooldown);
  cooldownRef.current = duplicateScanCooldown;

  // ─── Refs ────────────────────────────────────────────────────────────────
  const scannerRef       = useRef<Html5Qrcode | null>(null);
  const resetTimerRef    = useRef<number | null>(null);
  const lastProcessedRef = useRef<{ value: string; time: number } | null>(null);
  const isStartingRef    = useRef(false);
  const isVerifyingRef   = useRef(false); // guard against parallel verify calls

  // ─── State ───────────────────────────────────────────────────────────────
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");
  const [scanHistory, setScanHistory]   = useState<ScanHistoryItem[]>([]);
  const [sessionDisplayUser, setSessionDisplayUser] = useState<BandhilkiUser | null>(null);

  // ─── Audio Refs ──────────────────────────────────────────────────────────
  const successAudioRef = useRef<HTMLAudioElement | null>(null);
  const errorAudioRef   = useRef<HTMLAudioElement | null>(null);

  const scannerSettings = useBandhilkiStore((s) => s.settings.scanner);

  const playScannerSound = useCallback((type: "success" | "error") => {
    const audio = type === "success" ? successAudioRef.current : errorAudioRef.current;
    if (!audio) return;

    // Respect settings
    if (type === "success" && !scannerSettings.scannerSound) return;
    if (type === "error" && !scannerSettings.invalidQrSound) return;

    // Rapid scan optimization: reset and play
    audio.pause();
    audio.currentTime = 0;
    void audio.play().catch((err) => console.warn("[AUDIO PLAYBACK BLOCKED]", err));
  }, [scannerSettings]);

  // ─── Metrics (derived from live store) ───────────────────────────────────
  const metrics = useMemo(() => {
    const present  = allUsers.filter((u) => u.status === "present").length;
    const selected = allUsers.filter((u) => u.status === "selected").length;
    return {
      present,
      selected,
      attendanceRate: selected > 0 ? ((present / selected) * 100).toFixed(1) : "0.0",
      totalScans: scanHistory.length,
      successRate:
        scanHistory.length > 0
          ? ((scanHistory.filter((h) => h.status === "success").length / scanHistory.length) * 100).toFixed(1)
          : "0.0",
    };
  }, [allUsers, scanHistory]);

  // ─── Scanner controls ─────────────────────────────────────────────────────
  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        console.warn("Scanner stop/clear failed", e);
      } finally {
        scannerRef.current = null;
      }
    }
  }, []);

  const startScanner = useCallback(async () => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;
    await stopScanner();

    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
    scannerRef.current = scanner;
    const config: Html5QrcodeCameraScanConfig = {
      fps: 10,
      qrbox: { width: 280, height: 280 },
      aspectRatio: 1.0,
      disableFlip: false,
    };
    setCameraStatus("starting");

    try {
      await scanner.start({ facingMode: "environment" }, config, onScanSuccess, undefined);
      setCameraStatus("live");
    } catch (err) {
      const msg = String(err).toLowerCase();
      if (msg.includes("notallowed") || msg.includes("permission")) setCameraStatus("permission-denied");
      else if (msg.includes("notfound") || msg.includes("no camera")) setCameraStatus("unavailable");
      else if (msg.includes("in use") || msg.includes("active")) setCameraStatus("in-use");
      else setCameraStatus("error");
    } finally {
      isStartingRef.current = false;
    }
  }, [stopScanner]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Core scan handler — backend authoritative ───────────────────────────
  const onScanSuccess = useCallback(
    async (decodedText: string) => {
      console.log("[SCANNER RAW]", decodedText);
      const rawValue = decodedText.trim();
      const now = Date.now();

      // Cooldown / dedup
      if (
        lastProcessedRef.current?.value === rawValue &&
        now - lastProcessedRef.current.time < cooldownRef.current
      ) return;
      lastProcessedRef.current = { value: rawValue, time: now };

      // Guard against parallel verify calls
      if (isVerifyingRef.current) return;
      isVerifyingRef.current = true;

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }

      const timeStr = new Date().toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });

      try {
        const response = await verifyQrPayload(rawValue);
        const { scannerState: state, message, user: rawUser } = response;

        const user = rawUser ? mapApiUser(rawUser) : null;

        // Update scanner state for UI feedback
        setScannerState(state);
        setSessionDisplayUser(user);

        // Sound Feedback
        if (state === "success") {
          playScannerSound("success");
        } else if (state === "invalid" || state === "duplicate") {
          playScannerSound("error");
        }

        // If success — sync the user's updated status into the global store
        if (state === "success" && user) {
          setUsers(allUsers.map((u) => (u.id === user.id ? user : u)));
        }

        addHistory({
          name: user?.name ?? "Unknown QR",
          time: timeStr,
          status: state === "ready" ? "invalid" : state,
          message,
        });
      } catch (err) {
        console.error("[SCANNER ERROR]", err);
        setScannerState("invalid");
        playScannerSound("error");
        addHistory({ name: "Error", time: timeStr, status: "invalid", message: "Network error — retry" });
      } finally {
        isVerifyingRef.current = false;
      }

      resetTimerRef.current = window.setTimeout(() => {
        setScannerState("ready");
        resetTimerRef.current = null;
      }, AUTO_RESET_DELAY);
    },
    [allUsers, setUsers, setScannerState]
  );

  const addHistory = (item: Omit<ScanHistoryItem, "id">) => {
    setScanHistory((prev) =>
      [{ ...item, id: `${Date.now()}-${Math.random()}` }, ...prev].slice(0, 10)
    );
  };

  // ─── Lifecycle ────────────────────────────────────────────────────────────
  useEffect(() => {
    // Preload sounds
    successAudioRef.current = new Audio("/sounds/success.wav");
    successAudioRef.current.preload = "auto";
    errorAudioRef.current = new Audio("/sounds/error.wav");
    errorAudioRef.current.preload = "auto";

    setScannerState("ready");
    startScanner();
    return () => {
      void stopScanner();
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, [startScanner, stopScanner, setScannerState]);

  // ─── Memoised UI copy ────────────────────────────────────────────────────
  const statusCopy = useMemo(() => {
    if (cameraStatus !== "live" && cameraStatus !== "starting") {
      const errMap: Record<string, { title: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
        "permission-denied": { title: "Permission Denied",  sub: "Camera access is required to scan QR codes.", icon: ShieldAlert },
        "unavailable":       { title: "No Camera Found",    sub: "Unable to detect any camera hardware.", icon: Camera },
        "in-use":            { title: "Camera In Use",      sub: "Camera is locked by another application.", icon: AlertTriangle },
        "error":             { title: "Scanner Error",      sub: "Failed to initialise the camera subsystem.", icon: ShieldAlert },
      };
      const info = errMap[cameraStatus] ?? { title: "Scanner Offline", sub: "Something went wrong.", icon: ShieldAlert };
      return { ...info, tone: "border-rose-500/30 bg-rose-500/10 shadow-[0_0_34px_rgba(244,63,94,0.18)]" };
    }

    const stateMap: Record<ScannerState, { title: string; sub: string; icon: React.ComponentType<{ className?: string }>; tone: string }> = {
      success:   { title: "Access Granted",  sub: "Attendee verified and marked present.", icon: CheckCircle2, tone: "border-emerald-500/30 bg-emerald-500/10 shadow-[0_0_34px_rgba(16,185,129,0.18)]" },
      duplicate: { title: "Duplicate Scan",  sub: "This attendee has already checked in.", icon: Clock3,       tone: "border-amber-500/30 bg-amber-500/10 shadow-[0_0_34px_rgba(245,158,11,0.18)]" },
      invalid:   { title: "Invalid QR",      sub: "Attendee not authorised for event entry.", icon: AlertTriangle, tone: "border-rose-500/35 bg-rose-500/10 shadow-[0_0_38px_rgba(244,63,94,0.22)]" },
      ready:     { title: cameraStatus === "live" ? "Ready to Scan" : "Starting…", sub: "Point the camera at a BANDHILKI QR code.", icon: ScanLine, tone: "border-fuchsia-500/20 bg-white/[0.035] shadow-[0_0_34px_rgba(217,70,239,0.12)]" },
    };
    return stateMap[scannerState];
  }, [cameraStatus, scannerState]);

  const rightPanelStats = useMemo(
    () => [
      { label: "Today Present", value: String(metrics.present) },
      { label: "Total Scans",   value: String(metrics.totalScans) },
      { label: "Success Rate",  value: `${metrics.successRate}%` },
    ],
    [metrics]
  );

  const activeDisplayUser =
    scannerState === "ready" ? (lastScanned ?? sessionDisplayUser) : sessionDisplayUser;

  return (
    <DashboardLayout
      title="Scanner"
      subtitle="Backend-verified QR entry — production-grade, token-based attendance."
      rightPanel={<ScannerCard scannerState={scannerState} lastScanned={activeDisplayUser} stats={rightPanelStats} />}
    >
      <style>{`
        #${SCANNER_ELEMENT_ID} video, #${SCANNER_ELEMENT_ID} canvas {
          width: 100% !important; height: 100% !important; border-radius: 28px; object-fit: cover;
        }
        #${SCANNER_ELEMENT_ID} { position: absolute !important; inset: 0; overflow: hidden; background: #000; }
        #${SCANNER_ELEMENT_ID} > div { display: none !important; }
      `}</style>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr] 2xl:grid-cols-[1.2fr_0.8fr]">
        <AnalyticsCard title="Live Scanner" subtitle="Event Mode: Backend-verified token entry." className="flex-1">
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[1fr_300px] lg:items-start lg:gap-6 xl:grid-cols-[1fr_320px]">
            {/* Camera viewport */}
            <div className="scanner-frame relative min-h-[340px] flex-1 overflow-hidden rounded-[32px] border border-rose-500/30 bg-black shadow-[0_0_50px_rgba(244,63,94,0.14)] sm:min-h-[440px] md:min-h-[480px]">
              <div id={SCANNER_ELEMENT_ID} />

              {/* Overlays */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.6)_80%)]" />
              <div className="pointer-events-none absolute inset-8 sm:inset-10 rounded-[28px] border border-dashed border-white/20" />
              <div className="scanner-sweep pointer-events-none absolute left-10 right-10 top-1/2 h-px bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-90 shadow-[0_0_20px_rgba(251,113,133,0.8)] sm:left-14 sm:right-14" />

              {/* Status badge + refresh */}
              <div className="absolute right-4 top-4 z-10 flex flex-col items-end gap-2 sm:right-6 sm:top-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/25 bg-black/60 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-rose-100 backdrop-blur-xl sm:px-4 sm:py-2 sm:text-[10px]">
                  <span className="relative flex h-2 w-2">
                    <span className={cn("absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75", cameraStatus === "live" && "animate-ping")} />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
                  </span>
                  {cameraStatus === "live" ? "Live" : "Offline"}
                </div>
                <button
                  onClick={() => void startScanner()}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition hover:bg-black/60 active:scale-95 sm:h-10 sm:w-10"
                >
                  <RefreshCcw className={cn("h-4 w-4", cameraStatus === "starting" && "animate-spin")} />
                </button>
              </div>

              {/* State HUD (Enlarged for distance visibility) */}
              <div className="absolute bottom-3 left-3 right-3 z-10 sm:bottom-6 sm:left-6 sm:right-6">
                <motion.div
                  key={`${scannerState}-${cameraStatus}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("rounded-[24px] border p-3.5 backdrop-blur-xl sm:rounded-[28px] sm:p-6", statusCopy.tone)}
                >
                  <div className="flex items-center gap-3 sm:items-start sm:gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-white sm:h-14 sm:w-14 sm:rounded-2xl">
                      <statusCopy.icon className="h-5 w-5 sm:h-7 sm:w-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2 sm:mb-2 sm:gap-3">
                        <StatusBadge status={scannerState} />
                      </div>
                      <h2 className="truncate text-lg font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">{statusCopy.title}</h2>
                      <p className="mt-0.5 line-clamp-1 text-[10px] leading-relaxed text-zinc-300 sm:mt-1 sm:line-clamp-2 sm:text-xs">{statusCopy.sub}</p>
                      {cameraStatus !== "live" && cameraStatus !== "starting" && (
                        <PremiumButton size="sm" onClick={() => void startScanner()} className="mt-3 w-full sm:mt-4 sm:w-auto">Restart Camera</PremiumButton>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            {/* Right column stats (Visible on tablet/desktop, stacked on mobile) */}
            <div className="grid grid-cols-2 gap-4 lg:flex lg:w-full lg:flex-col xl:grid-cols-1">
              <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Pool" value={String(metrics.selected)} caption="Approved Attendees" />
              <ActivitySummaryCard icon={<CheckCircle2 className="h-5 w-5" />} title="Rate" value={`${metrics.attendanceRate}%`} caption="Entry Progress" />
              <div className="hidden xl:block">
                <ActivitySummaryCard icon={<Radio className="h-5 w-5" />} title="Sync" value="Live" caption="Auth Secured" />
              </div>
              <div className="col-span-2 rounded-[28px] border border-white/8 bg-white/[0.03] p-4 sm:p-5 lg:col-span-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Scanner Helper</p>
                <p className="mt-2 text-xs text-zinc-400">Staff: If camera freezes, tap restart below.</p>
                <PremiumButton variant="outline" size="sm" className="mt-4 w-full" onClick={() => void startScanner()}>Restart Scanner</PremiumButton>
              </div>
            </div>
          </div>
        </AnalyticsCard>

        {/* Right column (History & Profile) */}
        <div className="flex flex-col gap-5">
          {/* Attendee profile */}
          <AnalyticsCard title="Attendee Profile" subtitle="Identity sync from token.">
            <AnimatePresence mode="wait">
              {activeDisplayUser ? (
                <motion.div
                  key={activeDisplayUser.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="space-y-4"
                >
                  <div className="rounded-[28px] border border-white/8 bg-white/[0.03] p-4 sm:p-5">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-fuchsia-600 text-lg font-bold text-white shadow-lg sm:h-16 sm:w-16 sm:rounded-[24px]">
                        {activeDisplayUser.avatar || "U"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-lg font-bold text-white sm:text-xl">{activeDisplayUser.name}</p>
                          <StatusBadge status={activeDisplayUser.status} />
                        </div>
                        <p className="truncate text-xs text-zinc-500 sm:text-sm">{activeDisplayUser.email || "No email provided"}</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <DetailTile label="Mobile"     value={activeDisplayUser.mobile || "N/A"} />
                    <DetailTile label="City"       value={activeDisplayUser.city || "Unknown"} />
                    <DetailTile label="Entry"      value={activeDisplayUser.scanTime || "Pending"} />
                    <DetailTile label="Selection"  value={activeDisplayUser.status === "present" ? "Verified" : "Selected"} />
                  </div>
                </motion.div>
              ) : (
                <div className="rounded-[28px] border border-white/8 bg-white/[0.03] py-12 text-center text-zinc-500 sm:py-16">
                  <UserRoundSearch className="mx-auto h-8 w-8 opacity-20 sm:h-10 sm:w-10" />
                  <p className="mt-4 text-xs sm:text-sm">Scan an authorised QR code.</p>
                </div>
              )}
            </AnimatePresence>
          </AnalyticsCard>

          {/* Scan history log */}
          <AnalyticsCard title="Session Logs" subtitle="Last 10 scans." className="flex-1">
            <div className="max-h-[240px] space-y-2.5 overflow-y-auto pr-1 custom-scrollbar sm:max-h-[300px]">
              {scanHistory.length > 0 ? (
                scanHistory.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "flex items-center justify-between rounded-2xl border p-3.5",
                      item.status === "success"   ? "border-emerald-500/20 bg-emerald-500/5" :
                      item.status === "duplicate" ? "border-amber-500/20 bg-amber-500/5" :
                                                     "border-rose-500/20 bg-rose-500/5"
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white sm:text-sm">{item.name}</p>
                      <p className="truncate text-[10px] text-zinc-500">{item.message}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] font-bold text-zinc-300">{item.time}</p>
                      <span
                        className={cn(
                          "text-[9px] font-black uppercase tracking-widest",
                          item.status === "success"   ? "text-emerald-400" :
                          item.status === "duplicate" ? "text-amber-400"   : "text-rose-400"
                        )}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="py-4 text-center text-xs italic text-zinc-600">No session history.</p>
              )}
            </div>
          </AnalyticsCard>
        </div>
      </div>
    </DashboardLayout>
  );
}

function DetailTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-4 shadow-sm">
      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600">{label}</p>
      <p className="mt-2 truncate text-sm font-semibold text-zinc-200">{value}</p>
    </div>
  );
}

// Keep unused import happy — Download is used in SelectedPage QR modal
export { Download };
