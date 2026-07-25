import { useMemo } from "react";
import { useBandhilkiStore } from "../store/useBandhilkiStore";

/**
 * Hook for computing live dashboard metrics from real user data.
 * Replaces hardcoded metrics with live calculations that update automatically.
 */
export function useDashboardMetrics() {
  const users = useBandhilkiStore((state) => state.users);
  const lastScanned = useBandhilkiStore((state) => state.lastScanned);

  return useMemo(() => {
    // Live metrics calculated from users array
    const totalRegistrations = users.length;
    const selectedUsers = users.filter((u) => u.status === "selected").length;
    const waitingUsers = users.filter((u) => u.status === "waiting").length;
    const presentUsers = users.filter((u) => u.status === "present").length;
    
    const attendanceRate = (presentUsers + selectedUsers) > 0 
      ? ((presentUsers / (presentUsers + selectedUsers)) * 100).toFixed(1) 
      : "0.0";

    // Dynamic selection breakdown based on real data
    const dynamicSelectionBreakdown = [
      { label: "Selected", value: selectedUsers, color: "#ef4444" },
      { label: "Waiting", value: waitingUsers, color: "#7c3aed" },
      { label: "Present", value: presentUsers, color: "#10b981" },
    ];

    // Dynamic cumulative line series for the last 7 days
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    let baselineTotal = 0;
    const dateCounts: Record<string, number> = {};

    users.forEach((u) => {
      let d: Date;
      if (u.registeredAt) {
        d = new Date(u.registeredAt);
      } else if (u.importedAt) {
        d = new Date(u.importedAt);
      } else {
        return;
      }
      
      if (isNaN(d.getTime())) return;
      
      if (d.getTime() < sevenDaysAgo.getTime()) {
        baselineTotal++;
      } else if (d.getTime() <= today.getTime()) {
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        dateCounts[label] = (dateCounts[label] || 0) + 1;
      }
    });

    const dynamicLineSeries = [];
    let runningTotal = baselineTotal;

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      
      runningTotal += (dateCounts[label] || 0);
      
      dynamicLineSeries.push({
        label,
        value: runningTotal
      });
    }

    return {
      metrics: {
        totalRegistrations,
        selectedUsers,
        waitingUsers,
        presentUsers,
      },
      lineSeries: dynamicLineSeries,
      selectionBreakdown: dynamicSelectionBreakdown,
      recentRegistrations: users.slice(0, 5),
      lastScanned,
      cityOptions: Array.from(new Set(users.map((user) => user.city))),
      attendanceRate,
    };
  }, [lastScanned, users]);
}
