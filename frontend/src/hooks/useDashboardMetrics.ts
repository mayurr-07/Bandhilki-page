import { useMemo } from "react";
import { useBandhilkiStore } from "../store/useBandhilkiStore";

/**
 * Hook for computing live dashboard metrics from real user data.
 * Replaces hardcoded metrics with live calculations that update automatically.
 */
export function useDashboardMetrics() {
  const lineSeries = useBandhilkiStore((state) => state.lineSeries);
  const recentActivity = useBandhilkiStore((state) => state.recentActivity);
  const users = useBandhilkiStore((state) => state.users);
  const lastScanned = useBandhilkiStore((state) => state.lastScanned);

  return useMemo(() => {
    // Live metrics calculated from users array
    const totalRegistrations = users.length;
    const selectedUsers = users.filter((u) => u.status === "selected").length;
    const waitingUsers = users.filter((u) => u.status === "waiting").length;
    const presentUsers = users.filter((u) => u.status === "present").length;
    
    const attendanceRate = selectedUsers > 0 
      ? ((presentUsers / selectedUsers) * 100).toFixed(1) 
      : "0.0";

    // Dynamic selection breakdown based on real data
    const dynamicSelectionBreakdown = [
      { label: "Selected", value: selectedUsers, color: "#ef4444" },
      { label: "Waiting", value: waitingUsers, color: "#7c3aed" },
      { label: "Present", value: presentUsers, color: "#10b981" },
    ];

    return {
      metrics: {
        totalRegistrations,
        selectedUsers,
        waitingUsers,
        presentUsers,
      },
      lineSeries,
      selectionBreakdown: dynamicSelectionBreakdown,
      recentActivity,
      recentRegistrations: users.slice(0, 5),
      lastScanned,
      cityOptions: Array.from(new Set(users.map((user) => user.city))),
      attendanceRate,
    };
  }, [lastScanned, lineSeries, recentActivity, users]);
}
