import { type ColumnDef } from "@tanstack/react-table";
import { Trash2, UserCheck } from "lucide-react";
import { useCallback, useMemo } from "react";
import {
  ActionButton,
  AnalyticsCard,
  AvatarCell,
  DataTable,
  PremiumButton,
  StatusBadge,
} from "../components/BandhilkiUI";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { useBandhilkiStore } from "../store/useBandhilkiStore";
import type { BandhilkiUser } from "../types";

const QUICK_SELECT_COUNT = 10;

export function WaitingPage() {
  const allUsers = useBandhilkiStore((state) => state.users);
  const selectUser = useBandhilkiStore((state) => state.selectUser);
  const deleteUser = useBandhilkiStore((state) => state.deleteUser);

  const users = useMemo(
    () => allUsers.filter((user) => user.status === "waiting"),
    [allUsers]
  );

  const handleSafeDelete = useCallback((user: BandhilkiUser) => {
    // Safeguard: only allow deletion of waiting users
    if (user.status !== "waiting") return;
    deleteUser(user.id);
  }, [deleteUser]);

  const columns = useMemo<ColumnDef<BandhilkiUser>[]>(
    () => [
      { accessorKey: "name", header: "Name", cell: ({ row }) => <AvatarCell user={row.original} /> },
      { accessorKey: "mobile", header: "Mobile" },
      { accessorKey: "email", header: "Email" },
      { accessorKey: "city", header: "City" },
      { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      { accessorKey: "registeredAt", header: "Date" },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <ActionButton 
              icon={<UserCheck className="h-4 w-4" />} 
              tooltip="Select User" 
              onClick={() => selectUser(row.original.id)} 
              variant="primary" 
            />
            <ActionButton 
              icon={<Trash2 className="h-4 w-4" />} 
              tooltip="Delete Entry" 
              onClick={() => handleSafeDelete(row.original)} 
              variant="danger" 
            />
          </div>
        ),
      },
    ],
    [handleSafeDelete, selectUser]
  );

  const handleQuickSelect = useCallback(() => {
    users
      .slice(0, Math.min(QUICK_SELECT_COUNT, users.length))
      .forEach((user) => selectUser(user.id));
  }, [selectUser, users]);

  const handleDeleteLast = useCallback(() => {
    const lastUser = users[users.length - 1];
    if (lastUser) handleSafeDelete(lastUser);
  }, [handleSafeDelete, users]);

  return (
    <DashboardLayout
      title="Waiting List"
      subtitle="Manage and promote entries from the holding queue."
    >
      <div className="flex flex-col gap-6">
        {/* Left Content */}
        <AnalyticsCard 
          title={
            <span className="inline-flex items-center gap-3">
              <span>Waiting List Table</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                {users.length} in queue
              </span>
            </span>
          }
          subtitle="Manage and promote entries from the holding queue."
          action={
            <div className="flex items-center gap-2 sm:gap-3">
              <PremiumButton size="sm" onClick={handleQuickSelect} disabled={users.length === 0}>
                Top {QUICK_SELECT_COUNT}
              </PremiumButton>
              <PremiumButton size="sm" variant="outline" onClick={handleDeleteLast} disabled={users.length === 0}>
                Pop Last
              </PremiumButton>
            </div>
          }
        >
          <DataTable data={users} columns={columns} />
        </AnalyticsCard>
      </div>
    </DashboardLayout>
  );
}
