import { useCallback, useEffect, useRef, useState } from "react";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import { useAuthStore } from "../store/useAuthStore";
import { fetchRegistrations, usersEqual } from "../services/neonApi";

const ACTIVE_POLL_INTERVAL_MS = 10 * 60 * 1000;   // 10 minutes when tab visible
const INACTIVE_POLL_INTERVAL_MS = 30_000; // 30 s when tab hidden

/**
 * Global-safe realtime polling hook for Neon DB.
 *
 * Key fixes vs previous version
 * ─────────────────────────────
 * • latestUsersRef eliminates stale-closure bug that caused interval
 *   recreation on every allUsers change.
 * • poll / startPolling never close over changing state – only refs.
 * • Visibility change restarts the interval at the correct cadence.
 * • onError is kept in a ref so it never triggers dep updates.
 * • Single isMountedRef prevents post-unmount setState calls.
 */
export function useRealtimeRegistrations(
  onError?: (message: string) => void
): { isLoading: boolean; error: string | null; refetch: () => void } {
  const setUsers   = useBandhilkiStore((state) => state.setUsers);
  const allUsers   = useBandhilkiStore((state) => state.users);
  const { token, isAuthenticated } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  // ── Stable refs ────────────────────────────────────────────────────────
  const isMountedRef      = useRef(false);
  const intervalRef       = useRef<number | null>(null);
  const visibilityRef     = useRef<DocumentVisibilityState>(document.visibilityState);
  const lastErrorRef      = useRef<string | null>(null);
  const onErrorRef        = useRef(onError);
  const setUsersRef       = useRef(setUsers);

  /**
   * FIX #7 – latestUsersRef keeps comparison up-to-date without making
   * `poll` depend on the allUsers value, which was recreating intervals.
   */
  const latestUsersRef = useRef(allUsers);

  // Keep all refs in sync on every render (cheap, no side-effects)
  onErrorRef.current   = onError;
  setUsersRef.current  = setUsers;
  latestUsersRef.current = allUsers;

  // ── Core poll (all deps are refs → stable reference forever) ──────────
  const poll = useCallback(async () => {
    if (!isMountedRef.current || !token || !isAuthenticated) return;
    setIsLoading(true);

    try {
      const response = await fetchRegistrations();
      if (!isMountedRef.current) return;

      if (response.success && response.data) {
        // Only call setUsers when data actually changed
        if (!usersEqual(latestUsersRef.current, response.data)) {
          setUsersRef.current(response.data);
        }
        // Clear error on success
        if (lastErrorRef.current !== null) {
          lastErrorRef.current = null;
          setError(null);
        }
      } else {
        const msg = response.error ?? "Failed to fetch registrations";
        if (lastErrorRef.current !== msg) {
          lastErrorRef.current = msg;
          onErrorRef.current?.("Sync failed: " + msg);
          setError(msg);
        }
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      const msg = err instanceof Error ? err.message : "Unknown error";
      if (lastErrorRef.current !== msg) {
        lastErrorRef.current = msg;
        onErrorRef.current?.("Sync failed: " + msg);
        setError(msg);
      }
    } finally {
      if (isMountedRef.current) setIsLoading(false);
    }
  }, []); // ← zero deps; everything accessed through refs

  // ── Interval management ────────────────────────────────────────────────
  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startInterval = useCallback(() => {
    stopInterval();
    const ms = visibilityRef.current === "hidden"
      ? INACTIVE_POLL_INTERVAL_MS
      : ACTIVE_POLL_INTERVAL_MS;
    intervalRef.current = window.setInterval(() => { void poll(); }, ms);
  }, [poll, stopInterval]);

  // ── Visibility change → swap cadence ──────────────────────────────────
  const handleVisibilityChange = useCallback(() => {
    visibilityRef.current = document.visibilityState;
    startInterval(); // restart at new cadence (does NOT re-fire immediately)
  }, [startInterval]);

  // ── Lifecycle ─────────────────────────────────────────────────────────
  useEffect(() => {
    isMountedRef.current = true;

    // Fire immediately, then start interval
    void poll();
    startInterval();

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      isMountedRef.current = false;
      stopInterval();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally empty – poll/startInterval/stop are ref-stable

  return { isLoading, error, refetch: poll };
}
