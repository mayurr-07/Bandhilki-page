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
  SectionHeading,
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
      rightPanel={
        <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 lg:flex lg:flex-col">
          <ActivitySummaryCard 
            icon={<UsersRound className="h-5 w-5" />} 
            title="Queue Depth" 
            value={String(users.length)} 
            caption="Users waiting for selection" 
          />
          <AnalyticsCard title="Bulk Promotions" subtitle="Fast-track queue processing.">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <PremiumButton 
                size="sm"
                className="justify-center" 
                onClick={handleQuickSelect}
                disabled={users.length === 0}
              >
                Top {QUICK_SELECT_COUNT}
              </PremiumButton>
              <PremiumButton 
                size="sm"
                className="justify-center" 
                variant="outline" 
                onClick={handleDeleteLast}
                disabled={users.length === 0}
              >
                Pop Last
              </PremiumButton>
            </div>
          </AnalyticsCard>
        </div>
      }
    >
      <AnalyticsCard title="Waiting List Table" subtitle="Same premium visual system, focused on queue management.">
        <SectionHeading title="Waiting List" subtitle="Promote or remove entries from the holding stage." />
        {users.length > 0 ? (
          <DataTable data={users} columns={columns} />
        ) : (
          <div className="rounded-[28px] border border-white/8 bg-white/[0.03] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-zinc-500 shadow-[0_0_24px_rgba(255,255,255,0.02)]">
              <UsersRound className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-semibold text-white">No Waiting Users</h3>
            <p className="mt-2 text-sm text-zinc-500">All attendees are already processed.</p>
          </div>
        )}
      </AnalyticsCard>
    </DashboardLayout>
  );
}
