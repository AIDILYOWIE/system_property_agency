import { useState, useMemo, memo, useCallback } from "react";
import { router } from "@inertiajs/react";
import { Mail, Plus } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { DataTable } from "@/Components/ui/data-table";
import {
    AppUser,
    formatUserDateTime,
    getColumns,
    UserActionsMenu,
    UserRoleBadge,
    UsersContext,
    UserStatusBadge,
    UserVerificationBadge,
} from "./column";
import BulkReassignModal, { type ReassignIntent } from "./BulkReassignModal";
import UserFormModal from "./UserFormModal";
import type { Role } from "../Roles/RoleFormModal";

const UserMobileCard = memo(function UserMobileCard({ user }: { user: AppUser }) {
    const isVerified = Boolean(user.email_verified_at);
    const lastLogin = formatUserDateTime(user.last_login_at);

    return (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
            {/* Primary Identity: Avatar + Name + Email + Badges + Mobile Actions */}
            <div className="flex items-start justify-between gap-3 sm:min-w-0 sm:flex-1 sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <div className="w-10 h-10 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center flex-shrink-0 font-bold text-sm select-none">
                        {user.name?.[0]?.toUpperCase() ?? "?"}
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text-primary line-clamp-1">
                            {user.name}
                        </p>

                        <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted truncate">
                            <Mail size={12} className="flex-shrink-0" aria-hidden="true" />
                            <span className="truncate">{user.email}</span>
                        </p>

                        {user.pending_email && (
                            <p className="mt-1 text-[11px] text-amber-700 truncate">
                                Pending: <strong>{user.pending_email}</strong>
                            </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <UserRoleBadge role={user.role} />
                            <UserStatusBadge user={user} />
                            <UserVerificationBadge isVerified={isVerified} />
                            {(user.assigned_counts?.total ?? 0) > 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold font-mono tabular-nums bg-canvas text-text-primary border border-border-base whitespace-nowrap">
                                    {user.assigned_counts!.total} Aset
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex-shrink-0 sm:hidden">
                    <UserActionsMenu user={user} />
                </div>
            </div>

            {/* Phone, Last Login & Tablet Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border-base/60 pt-3 sm:border-t-0 sm:pt-0 sm:flex-shrink-0 sm:gap-4">
                <div className="flex flex-1 items-center justify-between gap-2 min-w-0 sm:flex-initial sm:flex-col sm:items-end sm:gap-0.5 font-mono tabular-nums">
                    <p className="text-xs text-text-muted font-medium whitespace-nowrap flex-shrink-0">
                        Login:
                        <span className="text-text-primary ml-1">
                            {lastLogin}
                        </span>
                    </p>
                    {user.last_login_ip ? (
                        <p className="text-[11px] text-text-muted whitespace-nowrap">
                            IP: {user.last_login_ip}
                        </p>
                    ) : null}
                </div>

                <div className="hidden sm:block flex-shrink-0">
                    <UserActionsMenu user={user} />
                </div>
            </div>
        </div>
    );
});

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    users: AppUser[];
    roles: Role[];
}

const UsersManager = memo(({ users, roles }: Props) => {
    // Drawer state — null = create mode, AppUser object = edit mode
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeUser, setActiveUser] = useState<AppUser | null>(null);
    const [reassignOpen, setReassignOpen] = useState(false);
    const [reassignUser, setReassignUser] = useState<AppUser | null>(null);
    const [reassignIntent, setReassignIntent] = useState<ReassignIntent>("transfer");

    // Open drawer for create (user = null)
    const handleAdd = useCallback(() => {
        setActiveUser(null);
        setDrawerOpen(true);
    }, []);

    // Open drawer for edit (user = selected user)
    const handleOpenModal = useCallback((user: AppUser) => {
        setActiveUser(user);
        setDrawerOpen(true);
    }, []);

    const handleClose = useCallback(() => {
        setDrawerOpen(false);
    }, []);

    const handleOpenReassign = useCallback(
        (user: AppUser, intent: ReassignIntent = "transfer") => {
            if ((user.assigned_counts?.total ?? 0) <= 0) {
                return;
            }
            setReassignUser(user);
            setReassignIntent(intent);
            setReassignOpen(true);
        },
        [],
    );

    const handleCloseReassign = useCallback(() => {
        setReassignOpen(false);
    }, []);

    const handleToggleStatus = useCallback((user: AppUser) => {
        if (user.role?.is_system) {
            toast.add({ title: "Error", description: "Akun Super Admin tidak dapat dinonaktifkan.", type: "error" });
            return;
        }
        if (user.status === "active" && (user.assigned_counts?.total ?? 0) > 0) {
            handleOpenReassign(user, "suspend");
            return;
        }
        const action = user.status === "active" ? "nonaktifkan" : "aktifkan";
        if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} akun "${user.name}"?`)) return;

        router.patch(route("settings.users.toggle-status", user.id), {}, {
            onError: (err) => {
                const msg = Object.values(err)[0] as string ?? "Terjadi kesalahan.";
                toast.add({ title: "Error", description: msg, type: "error" });
            },
        });
    }, [handleOpenReassign]);

    const handleResendActivation = useCallback((user: AppUser) => {
        router.post(route("settings.users.resend-activation", user.id), {}, {
            preserveScroll: true,
            onError: (err) => {
                const msg = Object.values(err)[0] as string ?? "Gagal mengirim ulang email aktivasi.";
                toast.add({ title: "Error", description: msg, type: "error" });
            },
        });
    }, []);

    const columns = useMemo(() => getColumns(), []);

    const contextValue = useMemo(
        () => ({
            handleOpenModal,
            handleOpenReassign,
            handleToggleStatus,
            handleResendActivation,
        }),
        [handleOpenModal, handleOpenReassign, handleToggleStatus, handleResendActivation]
    );

    const renderMobileCard = useCallback(
        (user: AppUser) => <UserMobileCard user={user} />,
        []
    );

    return (
        <UsersContext.Provider value={contextValue}>
            <div className="bg-white p-4 sm:p-6 border border-border-base shadow-card rounded-2xl">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary">
                        Daftar User
                    </h2>
                    <button
                        id="btn-add-user"
                        type="button"
                        onClick={handleAdd}
                        className="btn btn-primary text-xs sm:text-sm flex items-center gap-1.5"
                    >
                        <Plus className="w-4 h-4" /> Add
                    </button>
                </div>

                <DataTable
                    columns={columns}
                    data={users}
                    mobileBreakpoint="lg"
                    renderMobileCard={renderMobileCard}
                />
            </div>

            {/* Drawer — always mounted so close animation plays correctly */}
            <UserFormModal
                open={drawerOpen}
                user={activeUser}
                roles={roles}
                onClose={handleClose}
            />

            <BulkReassignModal
                open={reassignOpen}
                user={reassignUser}
                users={users}
                initialIntent={reassignIntent}
                onClose={handleCloseReassign}
            />
        </UsersContext.Provider>
    );
});

UsersManager.displayName = "UsersManager";
export default UsersManager;
