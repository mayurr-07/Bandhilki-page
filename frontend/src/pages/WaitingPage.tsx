import { type ColumnDef } from "@tanstack/react-table";
import { Trash2, UserCheck, UsersRound } from "lucide-react";
import { useCallback, useMemo } from "react";
import {
  ActionButton,
  ActivitySummaryCard,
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px] 2xl:grid-cols-[minmax(0,1fr)_300px] items-start">
          {/* Left Content */}
          <AnalyticsCard title="Waiting List Table" subtitle="Manage and promote entries from the holding queue.">
            <DataTable data={users} columns={columns} />
          </AnalyticsCard>

          {/* Right Sidebar */}
          <div className="flex flex-col gap-4">
            <div className="hidden lg:contents">
              <div className="sticky top-0 space-y-4">
                <ActivitySummaryCard icon={<UsersRound className="h-5 w-5" />} title="Queue Depth" value={String(users.length)} caption="Users waiting" />
                <AnalyticsCard title="Bulk Actions" subtitle="Fast-track queue" compact>
                  <div className="grid grid-cols-1 gap-3">
                    <PremiumButton size="sm" className="justify-center" onClick={handleQuickSelect} disabled={users.length === 0}>
                      Top {QUICK_SELECT_COUNT}
                    </PremiumButton>
                    <PremiumButton size="sm" className="justify-center" variant="outline" onClick={handleDeleteLast} disabled={users.length === 0}>
                      Pop Last
                    </PremiumButton>
                  </div>
                </AnalyticsCard>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
              <ActivitySummaryCard icon={<UsersRound className="h-5 w-5" />} title="Queue Depth" value={String(users.length)} caption="Users waiting" />
              <AnalyticsCard title="Bulk Actions" subtitle="Queue" compact>
                <div className="grid grid-cols-1 gap-3">
                  <PremiumButton size="sm" className="justify-center" onClick={handleQuickSelect}>
                    Top {QUICK_SELECT_COUNT}
                  </PremiumButton>
                </div>
              </AnalyticsCard>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
