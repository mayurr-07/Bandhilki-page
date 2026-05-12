import { type ColumnDef } from "@tanstack/react-table";
import { BarChart3, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import {
  ActivitySummaryCard,
  AnalyticsCard,
  AvatarCell,
  DataTable,
  SectionHeading,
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
      { accessorKey: "scanTime", header: "Scan Time", cell: ({ row }) => <span>{row.original.scanTime ?? "—"}</span> },
    ],
    []
  );

  return (
    <DashboardLayout
      title="Attendance"
      subtitle="Track verified entries and real-time occupancy."
      rightPanel={
        <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:flex lg:flex-col">
          <ActivitySummaryCard icon={<ShieldCheck className="h-5 w-5" />} title="Present" value={String(presentCount)} caption="Verified entries" />
          <ActivitySummaryCard icon={<BarChart3 className="h-5 w-5" />} title="Coverage" value={`${attendance}%`} caption="Total progress" />
        </div>
      }
    >
      <AnalyticsCard title="Attendance Analytics" subtitle="Track every successful entry with premium clarity.">
        <SectionHeading title="Present Attendees" subtitle="Columns include name, mobile, city, email, and scan time." />
        {users.length > 0 ? (
          <DataTable data={users} columns={columns} />
        ) : (
          <div className="rounded-[28px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-emerald-500 shadow-[0_0_24px_rgba(16,185,129,0.08)]">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-white">No Present Users</h3>
            <p className="mt-2 text-sm text-zinc-500">No attendees have been scanned yet.</p>
          </div>
        )}
      </AnalyticsCard>
    </DashboardLayout>
  );
}
