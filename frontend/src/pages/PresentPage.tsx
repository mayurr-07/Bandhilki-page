import { type ColumnDef } from "@tanstack/react-table";
import { BarChart3, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import {
  ActivitySummaryCard,
  AnalyticsCard,
  AvatarCell,
  DataTable,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import type { BandhilkiUser } from "../types";

export function PresentPage() {
  const allUsers = useBandhilkiStore((state) => state.users);

  // Derive all metrics directly from live user array — never stale
  const users = useMemo(
    () => allUsers.filter((user) => user.status === "present"),
    [allUsers]
  );

  const presentCount = users.length;

  const selectedCount = useMemo(
    () => allUsers.filter((user) => user.status === "selected").length,
    [allUsers]
  );

  // Safe attendance: guards against division by zero — never NaN or Infinity
  const attendance = useMemo(() => {
    if (selectedCount > 0) {
      return ((presentCount / selectedCount) * 100).toFixed(1);
    }
    return "0.0";
  }, [presentCount, selectedCount]);

  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => [
      { accessorKey: "name", header: "Name", cell: ({ row }) => <AvatarCell user={row.original} /> },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "city", header: "City" },
      { accessorKey: "email", header: "Email" },
      { accessorKey: "scannedByName", header: "Scanned By", cell: ({ row }) => <span className="font-medium text-white/80">{row.original.scannedByName ?? "—"}</span> },
      { 
        accessorKey: "scanTime", 
        header: "Time", 
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="text-white font-medium">{row.original.scanTime ?? "—"}</span>
            {row.original.scannedAt && (
              <span className="text-[10px] text-zinc-500 uppercase">
                {new Date(row.original.scannedAt).toLocaleDateString()}
              </span>
            )}
          </div>
        ) 
      },
    ],
    []
  );

  return (
    <DashboardLayout
      title="Attendance"
      subtitle="Track verified entries and real-time occupancy."
    >
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_300px] items-start">
          {/* Left Content */}
          <AnalyticsCard title="Attendance Analytics" subtitle="Track every successful entry with premium clarity.">
            <DataTable data={users} columns={columns} />
          </AnalyticsCard>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-4">
            <div className="hidden xl:contents">
              <div className="sticky top-0 space-y-4">
                <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Present" value={String(presentCount)} caption="Verified entries" />
                <ActivitySummaryCard icon={<BarChart3 className="h-5 w-5" />} title="Coverage" value={`${attendance}%`} caption="Total progress" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:hidden">
              <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Present" value={String(presentCount)} caption="Verified entries" />
              <ActivitySummaryCard icon={<BarChart3 className="h-5 w-5" />} title="Coverage" value={`${attendance}%`} caption="Total progress" />
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
