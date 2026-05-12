import { useMemo } from "react";
import { useBandhilkiStore } from "../store/useBandhilkiStore";

/**
 * Hook for computing live metrics from Zustand users array.
 * 
 * Removes fake hardcoded metrics and derives everything from real data.
 * Automatically updates when users change (via polling or actions).
 */
export function useLiveMetrics() {
  const allUsers = useBandhilkiStore((state) => state.users);

  const metrics = useMemo(() => {
    const totalRegistrations = allUsers.length;
    const selectedUsers = allUsers.filter((u) => u.status === "selected").length;
    const waitingUsers = allUsers.filter((u) => u.status === "waiting").length;
    const presentUsers = allUsers.filter((u) => u.status === "present").length;
    
    // Attendance % = present / selected (only selected can attend)
    const attendanceRate = selectedUsers > 0 
      ? ((presentUsers / selectedUsers) * 100).toFixed(1)
      : "0.0";

    // QR and email coverage
    const qrGeneratedCount = allUsers.filter((u) => u.qrGenerated).length;
    const emailSentCount = allUsers.filter((u) => u.emailSent).length;

    // Pending actions
    const pendingQrCount = selectedUsers - allUsers.filter((u) => u.status === "selected" && u.qrGenerated).length;
    const pendingEmailCount = selectedUsers - allUsers.filter((u) => u.status === "selected" && u.emailSent).length;

    return {
      totalRegistrations,
      selectedUsers,
      waitingUsers,
      presentUsers,
      attendanceRate,
      qrGeneratedCount,
      emailSentCount,
      pendingQrCount,
      pendingEmailCount,
      // Derived percentages
      qrCoveragePercent: selectedUsers > 0 
        ? ((allUsers.filter((u) => u.status === "selected" && u.qrGenerated).length / selectedUsers) * 100).toFixed(0)
        : "0",
      emailCoveragePercent: selectedUsers > 0
        ? ((allUsers.filter((u) => u.status === "selected" && u.emailSent).length / selectedUsers) * 100).toFixed(0)
        : "0",
    };
  }, [allUsers]);

  return metrics;
}

/**
 * Hook for getting filtered user lists by status.
 * Updates automatically when users change.
 */
export function useUsersByStatus() {
  const allUsers = useBandhilkiStore((state) => state.users);

  return useMemo(
    () => ({
      all: allUsers,
      registrations: allUsers.filter((u) => u.status === "registration"),
      selected: allUsers.filter((u) => u.status === "selected"),
      waiting: allUsers.filter((u) => u.status === "waiting"),
      present: allUsers.filter((u) => u.status === "present"),
    }),
    [allUsers]
  );
}
