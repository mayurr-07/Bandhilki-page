import { BrowserQRCodeReader, IScannerControls } from "@zxing/browser";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock3,
  Download,
  RefreshCcw,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnalyticsCard,
  PremiumButton,
  StatusBadge,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { apiFetch } from "../services/api";
import type { ScannerState } from "../types";
import { cn } from "../utils/cn";

// ─── Constants ────────────────────────────────────────────────────────────────
const SCANNER_ELEMENT_ID = "bandhilki-live-qr-reader";
const AUTO_RESET_DELAY = 3000;


type CameraStatus = "starting" | "live" | "permission-denied" | "unavailable" | "in-use" | "error";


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
      console.log("[SCANNER] Parsed BANDHILKI_ENTRY payload, token:", parsed.token);
      body = { token: parsed.token };
    } else {
      console.log("[SCANNER] Unknown JSON format, sending as raw payload");
      body = { payload: rawText };
    }
  } catch {
    console.log("[SCANNER] Plain text QR, treating as raw token");
    body = { token: rawText.trim() };
  }

  const endpoint = "token" in body ? "/scanner/verify" : "/scanner/verify-payload";
  console.log("[SCANNER] Calling", endpoint, "with body:", body);

  const response = await apiFetch<VerifyResponse>(
    endpoint,
    {
      method: "POST",
      body: JSON.stringify(body),
    }
  );

  console.log("[SCANNER] Raw apiFetch response:", response);
  console.log("[VERIFY] response", response);

  // Backend returns { success, scannerState, message, user } as a flat object.
  // apiFetch wraps it as ApiResponse<T> = { success, message?, data? }.
  // The scanner-specific fields (scannerState, user) are on the response directly
  // because the backend doesn't use the { data: ... } wrapper for scanner endpoints.
  const result = response as unknown as VerifyResponse;

  // Fallback: if scannerState ended up inside .data (future-proofing)
  if (!result.scannerState && response.data) {
    const inner = response.data as VerifyResponse;
    console.log("[SCANNER] scannerState found inside .data, unwrapping", inner);
    return inner;
  }

  console.log("[SCANNER] Verify result:", { state: result.scannerState, message: result.message, hasUser: !!result.user });
  return result;
}

export function ScannerPage() {
  // ─── Store ───────────────────────────────────────────────────────────────
  const scannerState    = useBandhilkiStore((s) => s.scannerState);
  const setScannerState = useBandhilkiStore((s) => s.setScannerState);
  const duplicateScanCooldown = useBandhilkiStore((s) => s.settings.scanner.duplicateScanCooldown);

  const cooldownRef = useRef(duplicateScanCooldown);
  cooldownRef.current = duplicateScanCooldown;

  // ─── Refs ────────────────────────────────────────────────────────────────
  const scannerRef       = useRef<BrowserQRCodeReader | null>(null);
  const controlsRef      = useRef<IScannerControls | null>(null);
  const resetTimerRef    = useRef<number | null>(null);
  const lastProcessedRef = useRef<{ value: string; time: number } | null>(null);
  const isStartingRef    = useRef(false);
  const isStoppingRef    = useRef(false); // NEW: hard stop lock
  const verifyingQrsRef  = useRef<Set<string>>(new Set()); // Track in-flight verifications per QR
  const onScanSuccessRef = useRef<(decodedText: string) => void>(() => {}); // stable ref for callback
  const hasMountedRef    = useRef(false); // guard against double-init in StrictMode
  const isMountedRef     = useRef(false); // track actual mount state
  console.log("[SCANNER] Component render");

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");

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



  // ─── Scanner controls ─────────────────────────────────────────────────────
  const stopScanner = useCallback(async () => {
    if (isStoppingRef.current) {
      console.log("[SCANNER] stopScanner skipped — already stopping");
      return;
    }

    if (controlsRef.current) {
      isStoppingRef.current = true;
      console.log("[SCANNER] stopScanner called");
      try {
        controlsRef.current.stop();
        console.log("[SCANNER] Active stream stopped.");
      } catch (e) {
        console.warn("[SCANNER] stop failed:", e);
      } finally {
        controlsRef.current = null;
        isStoppingRef.current = false;
      }
    }
  }, []);

  const startScanner = useCallback(async () => {
    if (isStartingRef.current || isStoppingRef.current) {
      console.log("[SCANNER] startScanner skipped — transition in progress", { starting: isStartingRef.current, stopping: isStoppingRef.current });
      return;
    }
    
    isStartingRef.current = true;
    console.log("[SCANNER] startScanner called");

    try {
      await stopScanner();
      
      // Safety delay for hardware release
      await new Promise(r => setTimeout(r, 200));

      if (!isMountedRef.current) {
        console.log("[SCANNER] startScanner aborted — component unmounted");
        return;
      }

      const videoElement = document.getElementById(SCANNER_ELEMENT_ID) as HTMLVideoElement;
      if (!videoElement) {
        console.error("[SCANNER] Video element not found in DOM:", SCANNER_ELEMENT_ID);
        return;
      }

      console.log("[SCANNER] Initializing BrowserQRCodeReader (QR ONLY)");
      const scanner = new BrowserQRCodeReader(undefined, { 
        delayBetweenScanAttempts: 50,
        delayBetweenScanSuccess: 500
      });
      scannerRef.current = scanner;

      setCameraStatus("starting");

      // Detect devices
      const videoInputDevices = await BrowserQRCodeReader.listVideoInputDevices();
      console.log("[SCANNER] Available devices:", videoInputDevices.length);

      if (videoInputDevices.length === 0) {
        setCameraStatus("unavailable");
        return;
      }

      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      let selectedDevice = videoInputDevices[0];

      if (isMobile) {
        // Find back camera
        selectedDevice = videoInputDevices.find(d => /back|rear|environment/i.test(d.label)) || videoInputDevices[0];
      }

      console.log("[SCANNER] Starting with device:", selectedDevice.label);

      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: selectedDevice.deviceId,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: isMobile ? { exact: "environment" } : "user"
        }
      };

      const controls = await scanner.decodeFromConstraints(
        constraints,
        videoElement,
        (result, error) => {
          if (result) {
            onScanSuccessRef.current(result.getText());
          }
          if (error && !(error.name === "NotFoundException")) {
            // Log only non-routine errors
            if (Math.random() < 0.01) console.log("[SCAN ERROR]", error);
          }
        }
      );

      controlsRef.current = controls;
      console.log("[SCANNER] Camera started successfully");
      setCameraStatus("live");

      // Mobile Video Compatibility Hack & Diagnostics
      setTimeout(async () => {
        if (videoElement) {
          // Force attributes for mobile
          videoElement.setAttribute("playsinline", "true");
          videoElement.muted = true;
          videoElement.autoplay = true;

          try {
            await videoElement.play();
            console.log("[MOBILE VIDEO] play success");
          } catch (err) {
            console.error("[MOBILE VIDEO] play failed (autoplay policy?)", err);
          }

          console.log("[MOBILE VIDEO DIAGNOSTICS]", {
            paused: videoElement.paused,
            readyState: videoElement.readyState,
            width: videoElement.videoWidth,
            height: videoElement.videoHeight,
            currentTime: videoElement.currentTime,
            hasStream: !!videoElement.srcObject,
          });

          console.log("[VIDEO QUALITY]", {
            width: videoElement.videoWidth,
            height: videoElement.videoHeight,
            readyState: videoElement.readyState,
            currentTime: videoElement.currentTime
          });
        }
      }, 1500);

    } catch (err) {
      console.error("[SCANNER] Critical start error:", err);
      setCameraStatus("error");
    } finally {
      isStartingRef.current = false;
    }
  }, [stopScanner]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Core scan handler — backend authoritative ───────────────────────────
  // NOTE: We use a ref-based pattern to avoid stale closures.
  // The actual handler is defined here and synced to onScanSuccessRef,
  // while startScanner passes a stable wrapper to Html5Qrcode.start().
  const onScanSuccess = useCallback(
    async (decodedText: string) => {
      console.log("[SCAN SUCCESS]", decodedText);
      console.log("[SCAN] QR detected:", decodedText);
      console.log("[SCAN] callback fired");
      console.log("[SCAN RAW]", decodedText);
      
      const rawValue = decodedText.trim();
      const now = Date.now();

      // Cooldown / dedup
      if (
        lastProcessedRef.current?.value === rawValue &&
        now - lastProcessedRef.current.time < cooldownRef.current
      ) {
        console.log("[SCANNER] Skipped — cooldown active for this QR");
        return;
      }
      lastProcessedRef.current = { value: rawValue, time: now };

      // Guard against parallel verify calls for the EXACT same QR
      if (verifyingQrsRef.current.has(rawValue)) {
        console.log("[SCANNER] Skipped — this QR is already in-flight");
        return;
      }
      verifyingQrsRef.current.add(rawValue);

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }



      try {
        console.log("[SCANNER] Calling verifyQrPayload...");
        console.log("[VERIFY] sending request");
        console.log("[VERIFY] payload", rawValue);
        const response = await verifyQrPayload(rawValue);
        const { scannerState: state, message, user: rawUser } = response;

        console.log("[SCANNER] Verify result — state:", state, "message:", message, "hasUser:", !!rawUser);

        if (!state) {
          console.error("[SCANNER] WARNING: scannerState is undefined/null in response!", response);
        }



        // Update scanner state for UI feedback
        setScannerState(state ?? "invalid");

        // Sound Feedback
        if (state === "success") {
          playScannerSound("success");
        } else if (state === "invalid" || state === "duplicate") {
          playScannerSound("error");
        }

        // If success — sync the user's updated status into the global store
        // Use functional updater to avoid stale closure on allUsers
        if (state === "success" && rawUser) {
          console.log("[SCANNER] Updating user store — marking attendee as present");
          useBandhilkiStore.setState((prev) => ({
            users: prev.users.map((u) => (u.id === (rawUser as any).id ? { ...u, status: "present" } : u)),
            lastScanned: rawUser as any,
          }));
        }


        verifyingQrsRef.current.delete(rawValue);
      } catch (err) {
        console.error("[SCANNER] Verify error:", err);
        console.error("[VERIFY ERROR]", err);
        setScannerState("invalid");
        playScannerSound("error");
      } finally {
        verifyingQrsRef.current.delete(rawValue);
      }

      resetTimerRef.current = window.setTimeout(() => {
        setScannerState("ready");
        resetTimerRef.current = null;
      }, AUTO_RESET_DELAY);
    },
    [setScannerState, playScannerSound] // removed allUsers/setUsers — using direct store access instead
  );

  // Keep the ref in sync so the stable callback wrapper always calls the latest handler
  onScanSuccessRef.current = onScanSuccess;



  // ─── Lifecycle ────────────────────────────────────────────────────────────
  useEffect(() => {
    console.log("[SCANNER] Mount Effect running");
    isMountedRef.current = true;

    if (hasMountedRef.current) {
      console.log("[SCANNER] Blocked re-initialization (Strict Mode or Re-render)");
      return;
    }
    hasMountedRef.current = true;

    // Preload sounds
    successAudioRef.current = new Audio("/sounds/success.wav");
    errorAudioRef.current   = new Audio("/sounds/error.wav");

    setScannerState("ready");
    void startScanner();

    return () => {
      isMountedRef.current = false;
      // We only stop if we are actually unmounting for real (not StrictMode dev double-fire)
      // but in production, we always stop. In dev, hasMountedRef.current = false
      // would allow re-init, but we want to prevent rapid stop/start.
      
      // Let's keep it simple: always stop on unmount, but the locks in start/stop
      // will prevent the race condition.
      console.log("[SCANNER] Unmount Cleanup running");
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



  return (
    <DashboardLayout
      title="Scanner"
      subtitle="Backend-verified QR entry — production-grade, token-based attendance."
    >
      <style>{`
        #${SCANNER_ELEMENT_ID} { 
          position: absolute !important; 
          inset: 0 !important; 
          overflow: hidden !important; 
          background: #000 !important;
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border-radius: 28px;
          z-index: 10 !important;
        }
        #${SCANNER_ELEMENT_ID} video {
          display: block !important;
          visibility: visible !important;
          opacity: 1 !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          background: #000 !important;
          z-index: 999 !important;
        }
        #${SCANNER_ELEMENT_ID} canvas {
          display: none !important;
        }
        /* Ensure library-generated containers don't collapse or hide the video */
        #${SCANNER_ELEMENT_ID} > div,
        #${SCANNER_ELEMENT_ID} > div > div {
          width: 100% !important;
          height: 100% !important;
          display: block !important;
        }
        /* Hide library controls exclusively */
        #${SCANNER_ELEMENT_ID} img[alt="Camera menu"], 
        #${SCANNER_ELEMENT_ID} button,
        #${SCANNER_ELEMENT_ID} #reader__dashboard_section { 
          display: none !important; 
          visibility: hidden !important;
        }
      `}</style>

      <div className="flex flex-col gap-5 max-w-5xl mx-auto">
        <AnalyticsCard title="Live Scanner" subtitle="Event Mode: Backend-verified token entry." className="w-full">
          <div className="flex flex-col gap-6">
            {/* Camera viewport */}
            <div className="scanner-frame relative min-h-[400px] w-full overflow-hidden rounded-[32px] border border-rose-500/30 bg-black shadow-[0_0_60px_rgba(244,63,94,0.18)] sm:min-h-[500px] md:min-h-[600px] lg:min-h-[700px]">
              <video id={SCANNER_ELEMENT_ID} autoPlay playsInline muted />

              {/* Overlays (Temporarily disabled for debugging) */}
              {/* <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.6)_80%)]" /> */}
              <div className="pointer-events-none absolute inset-8 sm:inset-10 rounded-[28px] border border-dashed border-white/20" />
              {/* <div className="scanner-sweep pointer-events-none absolute left-10 right-10 top-1/2 h-px bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-90 shadow-[0_0_20px_rgba(251,113,133,0.8)] sm:left-14 sm:right-14" /> */}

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

            {/* Scanner Helper / Action Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-5 sm:p-6">
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Scanner Assistant</p>
                <p className="mt-1 text-xs text-zinc-400">Point your camera at the QR code. If the feed freezes, use the reset button.</p>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <PremiumButton variant="outline" size="sm" className="flex-1 sm:flex-none px-8" onClick={() => void startScanner()}>Restart Scanner</PremiumButton>
              </div>
            </div>
          </div>
        </AnalyticsCard>
      </div>
    </DashboardLayout>
  );
}

// Keep unused import happy — Download is used in SelectedPage QR modal
export { Download };
