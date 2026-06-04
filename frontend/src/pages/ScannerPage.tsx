import { BrowserQRCodeReader, IScannerControls } from "@zxing/browser";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  Download,
  RefreshCcw,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AnalyticsCard,
  PremiumButton,
  StatusBadge,
  Toast,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { apiFetch } from "../services/api";
import type { ScannerState } from "../types";
import { cn } from "../utils/cn";
import { useAuthStore } from "../store/useAuthStore";
import {
  getAttendeeByToken,
  getOfflineScanByToken,
  saveOfflineScan,
  getPendingScans,
  markScansAsSynced,
  getSyncMeta,
  updateSyncMeta,
  saveAttendees,
  getAttendeeStats,
  saveSingleAttendee,
} from "../services/offlineDb";

// ─── Constants ────────────────────────────────────────────────────────────────
const SCANNER_ELEMENT_ID = "bandhilki-live-qr-reader";

interface CameraStreamProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  id: string;
}

const CameraStream = React.memo(({ videoRef, id }: CameraStreamProps) => {
  console.log("[SCANNER] Rendering stable CameraStream component");
  return (
    <video
      ref={videoRef}
      id={id}
      autoPlay
      playsInline
      muted
    />
  );
});

CameraStream.displayName = "CameraStream";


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
  const scannerState = useBandhilkiStore((s) => s.scannerState);
  const setScannerState = useBandhilkiStore((s) => s.setScannerState);
  const duplicateScanCooldown = useBandhilkiStore((s) => s.settings.scanner.duplicateScanCooldown);
  const { admin } = useAuthStore();
  if (!admin) return null; // Guard for safety, though RequireAuth should handle this

  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cachedStats, setCachedStats] = useState({ selected: 0, present: 0, total: 0 });
  const [pendingCount, setPendingCount] = useState(0);
  const [lastDownloadTime, setLastDownloadTime] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const toastRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" | "warning" = "success") => {
    setToast({ message, type });
    if (toastRef.current) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
    if (toastRef.current) {
      window.clearTimeout(toastRef.current);
      toastRef.current = null;
    }
  }, []);

  const navigate = useNavigate();
  const handleBack = () => {
    // Scanner staff → their profile page (no browser history nav)
    if ((admin as { role?: string })?.role === "scanner") {
      navigate("/profile");
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  };

  const cooldownRef = useRef(duplicateScanCooldown);
  cooldownRef.current = duplicateScanCooldown;

  // ─── Refs ────────────────────────────────────────────────────────────────
  const scannerRef = useRef<BrowserQRCodeReader | null>(null);
  const lastScanned = useBandhilkiStore((s) => s.lastScanned);
  const controlsRef = useRef<IScannerControls | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const lastProcessedRef = useRef<{ value: string; time: number } | null>(null);
  const isStartingRef = useRef(false);
  const isStoppingRef = useRef(false); // NEW: hard stop lock
  const verifyingQrsRef = useRef<Set<string>>(new Set()); // Track in-flight verifications per QR
  const onScanSuccessRef = useRef<(decodedText: string) => void>(() => { }); // stable ref for callback
  const hasMountedRef = useRef(false); // guard against double-init in StrictMode
  const isMountedRef = useRef(false); // track actual mount state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  console.log("[SCANNER] Component render");

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("starting");
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);

  useEffect(() => {
    const check = () => {
      const isWindowMobile = window.innerWidth < 768;
      setIsMobile((prev) => {
        if (prev !== isWindowMobile) {
          console.log("[SCANNER] Viewport boundary crossed. Setting isMobile to:", isWindowMobile);
          return isWindowMobile;
        }
        return prev;
      });
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ─── Audio Refs ──────────────────────────────────────────────────────────
  const successAudioRef = useRef<HTMLAudioElement | null>(null);
  const errorAudioRef = useRef<HTMLAudioElement | null>(null);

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

    isStoppingRef.current = true;
    console.log("[SCANNER] stopScanner called");

    // 1. Stop ZXing decode controls
    if (controlsRef.current) {
      try {
        controlsRef.current.stop();
        console.log("[SCANNER] Active decode controls stopped.");
      } catch (e) {
        console.warn("[SCANNER] controls.stop() failed:", e);
      }
      controlsRef.current = null;
    }

    // 2. Release camera hardware — stop all MediaStream tracks
    const video = videoRef.current;
    if (video?.srcObject) {
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach((track) => {
        track.stop();
        console.log("[SCANNER] Track stopped:", track.kind, track.label);
      });
      video.srcObject = null;
      console.log("[SCANNER] srcObject cleared, camera hardware released.");
    }

    isStoppingRef.current = false;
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

      const videoElement = videoRef.current;
      if (!videoElement) {
        console.error("[SCANNER] Video element reference not found in DOM");
        return;
      }

      console.log("[SCANNER] Initializing BrowserQRCodeReader");
      const scanner = new BrowserQRCodeReader(undefined, {
        delayBetweenScanAttempts: 50,
        delayBetweenScanSuccess: 500
      });
      scannerRef.current = scanner;

      setCameraStatus("starting");

      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      let stream: MediaStream | null = null;

      try {
        console.log("[SCANNER] Requesting getUserMedia (Ideal: Environment/720p)");
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: isMobile ? { ideal: "environment" } : "user",
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (err) {
        console.warn("[SCANNER] Ideal constraints failed, trying fallback:", err);
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });
      }

      if (!stream) {
        throw new Error("Failed to acquire camera stream");
      }

      console.log("[SCANNER] Attaching stream to video element");
      videoElement.srcObject = stream;
      videoElement.setAttribute("playsinline", "true");
      videoElement.muted = true;
      videoElement.autoplay = true;

      try {
        await videoElement.play();
        console.log("[MOBILE VIDEO] play success");
      } catch (err) {
        console.error("[MOBILE VIDEO] play failed:", err);
      }

      // Brutal Diagnostics
      console.log("[MOBILE STREAM DIAGNOSTICS]", {
        hasStream: !!videoElement.srcObject,
        paused: videoElement.paused,
        readyState: videoElement.readyState,
        currentTime: videoElement.currentTime,
        width: videoElement.videoWidth,
        height: videoElement.videoHeight,
      });

      const controls = await scanner.decodeFromVideoElement(
        videoElement,
        (result, error) => {
          if (result) {
            onScanSuccessRef.current(result.getText());
          }
          // SUPPRESSED: NotFoundException is normal and fires every frame
          // We only log critical hardware/permission errors now.
          if (error && !(error.name === "NotFoundException" || error.name === "NotFoundException2")) {
            // Only log 0.1% of actual errors to keep console clean in production
            if (Math.random() < 0.001) console.warn("[SCANNER ERROR]", error.message);
          }
        }
      );

      if (!isMountedRef.current) {
        console.log("[SCANNER] startScanner cleanup — aborting before decode loop");
        controls.stop();
        return;
      }

      controlsRef.current = controls;
      console.log("[SCANNER] Camera started successfully");
      setCameraStatus("live");

    } catch (err) {
      console.error("[SCANNER] Critical start error:", err);
      setCameraStatus("error");
    } finally {
      isStartingRef.current = false;
    }
  }, [stopScanner]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Offline Synchronization & Cache Helper Functions ─────────────────────
  const autoDownloadAttendees = useCallback(async () => {
    if (navigator.onLine) {
      try {
        console.log("[OFFLINE] Downloading selected/present cache...");
        const res = await apiFetch<Array<{ id: string; name: string; qrToken: string; status: string; updatedAt: string }>>(
          "/scanner/offline-export"
        );

        if (res.success && res.data) {
          await saveAttendees(res.data);
          let selected = 0;
          let present = 0;
          for (const att of res.data) {
            if (att.status === "selected") selected++;
            else if (att.status === "present") present++;
          }
          const count = res.data.length;
          await updateSyncMeta({
            lastDownloadTime: new Date().toISOString(),
            attendeeCount: count,
            syncVersion: 1
          });
          setCachedStats({ selected, present, total: count });
          setLastDownloadTime(new Date().toISOString());
        }
      } catch (err) {
        console.error("[OFFLINE] Auto-download failed:", err);
        const stats = await getAttendeeStats();
        setCachedStats(stats);
      }
    } else {
      const stats = await getAttendeeStats();
      setCachedStats(stats);
    }

    const meta = await getSyncMeta();
    if (meta) {
      setLastDownloadTime(meta.lastDownloadTime);
      setLastSyncTime(meta.lastSyncTime);
    }
  }, []);

  const performSync = useCallback(async (showFeedback = true) => {
    const pending = await getPendingScans();
    if (pending.length === 0) {
      if (showFeedback) showToast("No pending scans to sync", "success");
      return;
    }

    setIsSyncing(true);
    try {
      const BATCH_SIZE = 50;
      let syncedCount = 0;

      for (let i = 0; i < pending.length; i += BATCH_SIZE) {
        const batch = pending.slice(i, i + BATCH_SIZE);
        const payload = batch.map((item) => ({
          qrToken: item.qrToken,
          scanTime: item.scanTime,
          scannerUserId: item.scannerUserId,
          scannerName: item.scannerName,
        }));

        const res = await apiFetch<Array<{ qrToken: string; success: boolean }>>(
          "/scanner/offline-sync",
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );

        if (res.success && res.data) {
          const successTokens = res.data
            .filter((item) => item.success)
            .map((item) => item.qrToken);

          if (successTokens.length > 0) {
            await markScansAsSynced(successTokens);
            syncedCount += successTokens.length;
          }
        } else {
          throw new Error(res.message || "Sync failed");
        }
      }

      await updateSyncMeta({ lastSyncTime: new Date().toISOString() });
      
      const remaining = await getPendingScans();
      setPendingCount(remaining.length);

      const meta = await getSyncMeta();
      if (meta) {
        setLastSyncTime(meta.lastSyncTime);
      }

      // Refresh attendee cache stats on successful sync
      await autoDownloadAttendees();

      if (syncedCount > 0 && showFeedback) {
        showToast(`Synchronized ${syncedCount} scans successfully`, "success");
      }
    } catch (err) {
      console.error("[OFFLINE SYNC FAILED]", err);
      if (showFeedback) {
        showToast("Synchronization failed — network unreachable", "error");
      }
    } finally {
      setIsSyncing(false);
    }
  }, [showToast, autoDownloadAttendees]);

  const handleOfflineValidate = useCallback(async (attendee: any, token: string) => {
    const newScan = {
      userId: attendee.id,
      attendeeName: attendee.name,
      qrToken: token,
      scanTime: new Date().toISOString(),
      scannerUserId: admin.id,
      scannerName: admin.name,
      syncStatus: "pending" as const
    };

    await saveOfflineScan(newScan);
    
    const pending = await getPendingScans();
    setPendingCount(pending.length);

    setScannerState("success");
    playScannerSound("success");

    const dummyUser = {
      id: attendee.id,
      name: attendee.name,
      qrToken: token,
      status: "present" as const,
      scanTime: new Date(newScan.scanTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      scannedByName: admin.name
    };

    useBandhilkiStore.setState((prev) => ({
      users: prev.users.map((u) => (u.id === attendee.id ? { ...u, status: "present" } : u)),
      lastScanned: dummyUser as any,
    }));

    resetTimerRef.current = window.setTimeout(() => {
      setScannerState("ready");
      resetTimerRef.current = null;
    }, 1500);
  }, [admin.id, admin.name, setScannerState, playScannerSound]);

  // ─── Core scan handler — backend authoritative with offline fallbacks ───
  const onScanSuccess = useCallback(
    async (decodedText: string) => {
      console.log("[SCAN SUCCESS]", decodedText);
      const rawValue = decodedText.trim();
      const now = Date.now();

      let token = rawValue;
      try {
        const parsed = JSON.parse(rawValue);
        if (
          parsed &&
          parsed.type === "BANDHILKI_ENTRY" &&
          typeof parsed.token === "string"
        ) {
          token = parsed.token;
        }
      } catch {
        // Legacy QR format
      }

      // Cooldown / dedup
      if (
        lastProcessedRef.current?.value === token &&
        now - lastProcessedRef.current.time < cooldownRef.current
      ) {
        console.log("[SCANNER] Skipped — cooldown active for this QR");
        return;
      }
      lastProcessedRef.current = { value: token, time: now };

      // Guard against parallel verify calls for the EXACT same QR
      if (verifyingQrsRef.current.has(token)) {
        console.log("[SCANNER] Skipped — this QR is already in-flight");
        return;
      }
      verifyingQrsRef.current.add(token);

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }

      try {
        // STEP 1: Check offlineScans (duplicate check)
        const existingScan = await getOfflineScanByToken(token);
        if (existingScan) {
          setScannerState("duplicate");
          playScannerSound("error");

          const dummyUser = {
            id: existingScan.userId,
            name: existingScan.attendeeName,
            qrToken: existingScan.qrToken,
            scanTime: new Date(existingScan.scanTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            scannedByName: existingScan.scannerName,
            status: "present" as const,
          };
          useBandhilkiStore.setState({ lastScanned: dummyUser as any });

          resetTimerRef.current = window.setTimeout(() => {
            setScannerState("ready");
            resetTimerRef.current = null;
          }, 1500);

          verifyingQrsRef.current.delete(token);
          return;
        }

        // STEP 2: Check attendees cache
        let cachedAttendee = await getAttendeeByToken(token);
        if (!cachedAttendee) {
          // If offline and not in cache, we cannot verify! Reject.
          if (!navigator.onLine) {
            setScannerState("invalid");
            playScannerSound("error");
            useBandhilkiStore.setState({ lastScanned: null });

            resetTimerRef.current = window.setTimeout(() => {
              setScannerState("ready");
              resetTimerRef.current = null;
            }, 1500);

            verifyingQrsRef.current.delete(token);
            return;
          }
          // If online, bypass the local cache check and proceed to backend verification!
        }

        // STEP 3: If online, execute server verification
        if (navigator.onLine) {
          try {
            console.log("[SCANNER] Online verification for:", rawValue);
            const response = await verifyQrPayload(rawValue);
            const { scannerState: state, user: rawUser } = response;

            if (state === "success" && rawUser) {
              // Store local audit record (Phase 6)
              const auditScan = {
                userId: String(rawUser.id),
                attendeeName: String(rawUser.name),
                qrToken: token,
                scanTime: String(rawUser.scan_time || new Date().toISOString()),
                scannerUserId: admin.id,
                scannerName: admin.name,
                syncStatus: "synced" as const,
                syncedAt: new Date().toISOString()
              };
              await saveOfflineScan(auditScan);

              // Cache the attendee locally (Fallback Fix)
              const localAttendee = {
                id: String(rawUser.id),
                name: String(rawUser.name),
                qrToken: token,
                status: String(rawUser.status || "present"),
                updatedAt: String(rawUser.updated_at || rawUser.created_at || new Date().toISOString())
              };
              await saveSingleAttendee(localAttendee);

              // Refresh attendee cache stats so total/present counts increment
              const stats = await getAttendeeStats();
              setCachedStats(stats);

              setScannerState("success");
              playScannerSound("success");

              // Sync attendee details into the store
              useBandhilkiStore.setState((prev) => ({
                users: prev.users.map((u) => (u.id === rawUser.id ? { ...u, status: "present" } : u)),
                lastScanned: rawUser as any,
              }));
            } else {
              setScannerState(state || "invalid");
              playScannerSound("error");
              if (rawUser) {
                useBandhilkiStore.setState({ lastScanned: rawUser as any });
              } else {
                useBandhilkiStore.setState({ lastScanned: null });
              }
            }

            resetTimerRef.current = window.setTimeout(() => {
              setScannerState("ready");
              resetTimerRef.current = null;
            }, 1500);

          } catch (err) {
            console.warn("[SCANNER] Online verification failed (network), falling back to offline validation:", err);
            // Fallback automatically to offline mode (STEP 4) if we have the cache
            if (cachedAttendee) {
              await handleOfflineValidate(cachedAttendee, token);
            } else {
              setScannerState("invalid");
              playScannerSound("error");
              useBandhilkiStore.setState({ lastScanned: null });

              resetTimerRef.current = window.setTimeout(() => {
                setScannerState("ready");
                resetTimerRef.current = null;
              }, 1500);
            }
          }
        } else {
          // Offline validation (STEP 4)
          // Since we are offline, Step 2 guarantees cachedAttendee is not null here
          await handleOfflineValidate(cachedAttendee!, token);
        }
      } catch (err) {
        console.error("[SCANNER] Core scan handler error:", err);
        setScannerState("invalid");
        playScannerSound("error");
        resetTimerRef.current = window.setTimeout(() => {
          setScannerState("ready");
          resetTimerRef.current = null;
        }, 1500);
      } finally {
        verifyingQrsRef.current.delete(token);
      }
    },
    [admin.id, admin.name, cooldownRef, setScannerState, playScannerSound, handleOfflineValidate]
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
    errorAudioRef.current = new Audio("/sounds/error.wav");

    setScannerState("ready");
    void startScanner();

    return () => {
      isMountedRef.current = false;
      hasMountedRef.current = false; // Allow re-initialization on next mount
      console.log("[SCANNER] Unmount Cleanup running");
      void stopScanner();
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, [startScanner, stopScanner, setScannerState]);

  // ─── Offline Synchronization & Cache Lifecycle ─────────────────────────────
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      console.log("[OFFLINE] Connection restored, auto-syncing...");
      void performSync(true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      console.log("[OFFLINE] Connection lost");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const initializeOfflineCache = async () => {
      const stats = await getAttendeeStats();
      setCachedStats(stats);
      const pending = await getPendingScans();
      setPendingCount(pending.length);

      await autoDownloadAttendees();

      if (pending.length > 0 && navigator.onLine) {
        void performSync(true);
      }
    };

    void initializeOfflineCache();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [performSync, autoDownloadAttendees]);

  // ─── Memoised UI copy ────────────────────────────────────────────────────
  const statusCopy = useMemo(() => {
    if (cameraStatus !== "live" && cameraStatus !== "starting") {
      const errMap: Record<string, { title: string; sub: string; icon: React.ComponentType<{ className?: string }> }> = {
        "permission-denied": { title: "Permission Denied", sub: "Camera access is required to scan QR codes.", icon: ShieldAlert },
        "unavailable": { title: "No Camera Found", sub: "Unable to detect any camera hardware.", icon: Camera },
        "in-use": { title: "Camera In Use", sub: "Camera is locked by another application.", icon: AlertTriangle },
        "error": { title: "Scanner Error", sub: "Failed to initialise the camera subsystem.", icon: ShieldAlert },
      };
      const info = errMap[cameraStatus] ?? { title: "Scanner Offline", sub: "Something went wrong.", icon: ShieldAlert };
      return { ...info, tone: "border-rose-500/30 bg-rose-500/10 shadow-[0_0_34px_rgba(244,63,94,0.18)]" };
    }

    const name = lastScanned?.name;
    const email = lastScanned?.email;

    const stateMap: Record<ScannerState, { title: string; sub: string; icon: React.ComponentType<{ className?: string }>; tone: string; email?: string }> = {
      success: {
        title: name ? `✓ ${name}` : "Access Granted",
        sub: "Marked Present",
        email,
        icon: CheckCircle2,
        tone: "border-emerald-500/40 bg-emerald-500/10 shadow-[0_0_40px_rgba(16,185,129,0.35)]"
      },
      duplicate: {
        title: name ? `⚠ ${name}` : "Duplicate Scan",
        sub: "Already Checked In",
        email,
        icon: Clock3,
        tone: "border-amber-500/40 bg-amber-500/10 shadow-[0_0_40px_rgba(245,158,11,0.35)]"
      },
      invalid: {
        title: "Invalid QR",
        sub: "Not Authorized",
        icon: AlertTriangle,
        tone: "border-rose-500/40 bg-rose-500/10 shadow-[0_0_40px_rgba(244,63,94,0.35)]"
      },
      ready: {
        title: cameraStatus === "live" ? "Ready to Scan" : "Starting…",
        sub: "No attendee scanned yet",
        icon: ScanLine,
        tone: "border-fuchsia-500/20 bg-white/[0.035] shadow-[0_0_34px_rgba(217,70,239,0.12)]"
      },
    };
    return stateMap[scannerState];
  }, [cameraStatus, scannerState, lastScanned]);



  const MobileUI = (
    <div className="fixed inset-0 bg-black overflow-hidden select-none">
      <style>{`
        #${SCANNER_ELEMENT_ID} { 
          position: absolute !important; 
          inset: 0 !important; 
          z-index: 1 !important;
          background: #000 !important;
          display: block !important;
        }
        #${SCANNER_ELEMENT_ID} video {
          display: block !important;
          visibility: visible !important;
          opacity: 1 !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
        }
      `}</style>

      {/* Raw Video Layer */}
      <CameraStream videoRef={videoRef} id={SCANNER_ELEMENT_ID} />

      {/* Mobile Overlays (Safe Z-Index) */}
      <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4">
        {/* Top bar: Back | Status & Restart */}
        <div className="flex items-center justify-between pointer-events-auto">
          {/* Back button — top-left, glass style */}
          <button
            onClick={handleBack}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-2 text-[11px] font-semibold text-white backdrop-blur-md transition-all active:scale-95 hover:shadow-[0_0_12px_rgba(255,255,255,0.15)]"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/25 bg-black/60 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-100 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className={cn("absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75", cameraStatus === "live" && "animate-ping")} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
            </span>
            {cameraStatus === "live" ? "Live" : "Offline"}
          </div>
          <button
            onClick={() => void startScanner()}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white active:scale-95 transition-transform"
          >
            <RefreshCcw className={cn("h-5 w-5", cameraStatus === "starting" && "animate-spin")} />
          </button>
        </div>

        {/* Bottom bar: HUD & Helper */}
        <div className="flex flex-col gap-3 pointer-events-auto">
          <div className="pointer-events-auto">
            <OfflineStatusBar
              isOnline={isOnline}
              isSyncing={isSyncing}
              selectedCached={cachedStats.selected}
              presentCached={cachedStats.present}
              totalCached={cachedStats.total}
              pendingCount={pendingCount}
              lastDownloadTime={lastDownloadTime}
              lastSyncTime={lastSyncTime}
              onSyncNow={() => void performSync(true)}
              scannerName={admin.name}
            />
          </div>

          <motion.div
            key={`${scannerState}-${cameraStatus}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("rounded-2xl border p-4 backdrop-blur-md bg-black/50", statusCopy.tone)}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-white">
                <statusCopy.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-0.5">
                  <StatusBadge status={scannerState} />
                </div>
                <h2 className="truncate text-base font-bold text-white">{statusCopy.title}</h2>
                <p className="truncate text-[10px] text-zinc-300">{statusCopy.sub}</p>
                {(scannerState === "success" || scannerState === "duplicate") && statusCopy.email && (
                  <p className="truncate text-[9px] text-zinc-500 mt-0.5">{statusCopy.email}</p>
                )}
              </div>
            </div>
          </motion.div>

          <div className="rounded-xl border border-white/8 bg-black/40 p-3 text-center">
            <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">Scanner: {admin.name}</p>
            <p className="text-[9px] text-zinc-500 mt-0.5">Scan BANDHILKI QR codes for fast entry.</p>
          </div>
        </div>
      </div>
    </div>
  );

  const DesktopUI = (
    <DashboardLayout
      title="Scanner"
      subtitle="Backend-verified QR entry — production-grade, token-based attendance."
    >
      <style>{`
        #${SCANNER_ELEMENT_ID} { 
          position: absolute !important; 
          inset: 0 !important; 
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          background: transparent !important;
          z-index: 10 !important;
        }
      `}</style>

      <div className="flex flex-col gap-5 max-w-5xl mx-auto">
        <OfflineStatusBar
          isOnline={isOnline}
          isSyncing={isSyncing}
          selectedCached={cachedStats.selected}
          presentCached={cachedStats.present}
          totalCached={cachedStats.total}
          pendingCount={pendingCount}
          lastDownloadTime={lastDownloadTime}
          lastSyncTime={lastSyncTime}
          onSyncNow={() => void performSync(true)}
          scannerName={admin.name}
        />

        <AnalyticsCard title="Live Scanner" subtitle="Event Mode: Backend-verified token entry." className="w-full">
          <div className="flex flex-col gap-6">
            <div className="scanner-frame relative isolate h-[500px] md:h-[450px] lg:h-[600px] w-full overflow-hidden md:overflow-visible rounded-[32px] md:rounded-none border border-rose-500/30 bg-black md:bg-transparent shadow-[0_0_60px_rgba(244,63,94,0.18)]">
              <CameraStream videoRef={videoRef} id={SCANNER_ELEMENT_ID} />

              <div className="pointer-events-none absolute inset-8 sm:inset-10 rounded-[28px] border border-dashed border-white/20 z-20" />

              {/* Back button — top-left inside scanner card */}
              <button
                onClick={handleBack}
                className="absolute left-6 top-6 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-4 py-2 text-[11px] font-semibold text-white backdrop-blur-xl transition-all hover:bg-black/70 hover:shadow-[0_0_16px_rgba(255,255,255,0.12)] active:scale-95"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </button>

              <div className="absolute right-6 top-6 z-30 flex flex-col items-end gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/25 bg-black/60 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-rose-100 backdrop-blur-xl">
                  <span className="relative flex h-2 w-2">
                    <span className={cn("absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75", cameraStatus === "live" && "animate-ping")} />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
                  </span>
                  {cameraStatus === "live" ? "Live" : "Offline"}
                </div>
                <button
                  onClick={() => void startScanner()}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition hover:bg-black/60 active:scale-95"
                >
                  <RefreshCcw className={cn("h-4 w-4", cameraStatus === "starting" && "animate-spin")} />
                </button>
              </div>

              <div className="absolute bottom-6 left-6 right-6 z-30">
                <motion.div
                  key={`${scannerState}-${cameraStatus}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("rounded-[28px] border p-6 backdrop-blur-xl", statusCopy.tone)}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/40 text-white">
                      <statusCopy.icon className="h-7 w-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex items-center gap-3">
                        <StatusBadge status={scannerState} />
                      </div>
                      <h2 className="truncate text-2xl lg:text-3xl font-bold tracking-tight text-white">{statusCopy.title}</h2>
                      <p className="mt-1 line-clamp-1 text-sm font-medium text-zinc-300 uppercase tracking-wide">{statusCopy.sub}</p>
                      {(scannerState === "success" || scannerState === "duplicate") && statusCopy.email && (
                        <p className="mt-1 text-xs text-zinc-500">{statusCopy.email}</p>
                      )}
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-[28px] border border-white/8 bg-white/[0.03] p-6">
              <div className="flex-1">
                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Scanner Assistant</p>
                <p className="mt-1 text-xs text-zinc-400">Point your camera at the QR code. If the feed freezes, use the reset button.</p>
              </div>
              <PremiumButton variant="outline" size="sm" className="px-8" onClick={() => void startScanner()}>Restart Scanner</PremiumButton>
            </div>
          </div>
        </AnalyticsCard>
      </div>
    </DashboardLayout>
  );

  return (
    <>
      {isMobile ? MobileUI : DesktopUI}
      <AnimatePresence>
        {toast && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm">
            <Toast message={toast.message} type={toast.type} onDismiss={dismissToast} />
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function OfflineStatusBar({
  isOnline,
  isSyncing,
  selectedCached,
  presentCached,
  totalCached,
  pendingCount,
  lastDownloadTime,
  lastSyncTime,
  onSyncNow,
  scannerName,
}: {
  isOnline: boolean;
  isSyncing: boolean;
  selectedCached: number;
  presentCached: number;
  totalCached: number;
  pendingCount: number;
  lastDownloadTime: string | null;
  lastSyncTime: string | null;
  onSyncNow: () => void;
  scannerName: string;
}) {
  const getIndicatorColor = () => {
    if (isSyncing) return "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]";
    if (isOnline) return "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]";
    return "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]";
  };

  const getBorderColor = () => {
    if (isSyncing) return "border-amber-500/20 bg-amber-500/5";
    if (isOnline) return "border-emerald-500/20 bg-emerald-500/5";
    return "border-rose-500/20 bg-rose-500/5";
  };

  const formatTime = (timeStr: string | null) => {
    if (!timeStr) return "Never";
    return new Date(timeStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div
      className={cn(
        "rounded-[24px] border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300 pointer-events-auto",
        getBorderColor()
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {isOnline && (
              <span className={cn(
                "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
                isSyncing ? "bg-amber-400" : "bg-emerald-400"
              )} />
            )}
            <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", getIndicatorColor())} />
          </span>
          <span className="font-bold text-xs uppercase tracking-wider text-white">
            {isSyncing ? "SYNCING MODE" : isOnline ? "ONLINE MODE" : "OFFLINE MODE"}
          </span>
        </div>
        <span className="text-zinc-700 hidden sm:inline">|</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
          <span>Selected Cached: <strong className="text-white">{selectedCached}</strong></span>
          <span>•</span>
          <span>Present Cached: <strong className="text-white">{presentCached}</strong></span>
          <span>•</span>
          <span>Total Cached: <strong className="text-white">{totalCached}</strong></span>
          <span>•</span>
          <span>Pending Sync: <strong className={cn(pendingCount > 0 ? "text-rose-300" : "text-zinc-400")}>{pendingCount}</strong></span>
          <span>•</span>
          <span>Last Download: <strong className="text-white">{formatTime(lastDownloadTime)}</strong></span>
          <span>•</span>
          <span>Last Sync: <strong className="text-white">{formatTime(lastSyncTime)}</strong></span>
        </div>
      </div>

      <div className="flex items-center justify-between md:justify-end gap-4">
        <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider hidden lg:inline">
          Scanner: {scannerName}
        </span>
        <PremiumButton
          variant="outline"
          size="sm"
          className="h-9 px-4 text-xs font-semibold"
          onClick={onSyncNow}
          disabled={isSyncing || pendingCount === 0}
        >
          <RefreshCcw className={cn("h-3 w-3", isSyncing && "animate-spin")} />
          Sync Now
        </PremiumButton>
      </div>
    </div>
  );
}

// Keep unused import happy — Download is used in SelectedPage QR modal
export { Download };

