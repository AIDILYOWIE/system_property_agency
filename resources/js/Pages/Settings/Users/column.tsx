import React, { createContext, memo, useContext } from "react";
import { ArrowRightLeft, CheckCircle2, Clock, Edit2, MailPlus, MoreHorizontal, UserCheck, UserX } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserAssignedCounts {
    properties: number;
    sellers: number;
    customers: number;
    inquiries: number;
    total: number;
}

export interface AppUser {
    id: string;
    name: string;
    email: string;
    email_verified_at: string | null;
    pending_email?: string | null;
    is_pending_activation?: boolean;
    must_change_password?: boolean;
    phone: string | null;
    status: "active" | "suspended";
    role_id: number | null;
    role: { id: number; name: string; is_system: boolean } | null;
    permission_overrides: Record<string, boolean> | null;
    assigned_counts?: UserAssignedCounts;
    last_login_at: string | null;
    last_login_ip?: string | null;
    created_at: string;
}

export interface RoleOption {
    id: number;
    name: string;
    is_system: boolean;
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface UsersContextValue {
    handleOpenModal: (user: AppUser) => void;
    handleOpenReassign: (user: AppUser, intent?: "transfer" | "suspend") => void;
    handleToggleStatus: (user: AppUser) => void;
    handleResendActivation: (user: AppUser) => void;
}

export const UsersContext = createContext<UsersContextValue | null>(null);

// ─── Helpers & Shared Badges ──────────────────────────────────────────────────

export function formatUserDate(iso: string | null): string {
    if (!iso) return "—";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export function formatUserDateTime(iso: string | null): string {
    if (!iso) return "Belum login";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Belum login";
    return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export const UserVerificationBadge = memo(function UserVerificationBadge({
    isVerified,
}: {
    isVerified: boolean;
}) {
    return isVerified ? (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-primary-light text-primary whitespace-nowrap">
            <CheckCircle2 size={10} aria-hidden="true" />
            Terverifikasi
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/70 whitespace-nowrap">
            <Clock size={10} aria-hidden="true" />
            Belum Terverifikasi
        </span>
    );
});

export const UserRoleBadge = memo(function UserRoleBadge({
    role,
}: {
    role: AppUser["role"];
}) {
    if (!role) {
        return <span className="text-xs text-text-muted">—</span>;
    }

    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${role.is_system
                ? "bg-primary text-white"
                : "bg-canvas text-text-primary border border-border-base"
                }`}
        >
            {role.name}
        </span>
    );
});

export const UserStatusBadge = memo(function UserStatusBadge({
    user,
}: {
    user: AppUser;
}) {
    if (user.status === "suspended") {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-danger/10 text-danger whitespace-nowrap">
                <UserX size={10} aria-hidden="true" />
                Suspended
            </span>
        );
    }

    if (user.is_pending_activation) {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/70 whitespace-nowrap">
                <Clock size={10} aria-hidden="true" />
                Menunggu Aktivasi
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-success/10 text-success whitespace-nowrap">
            <UserCheck size={10} aria-hidden="true" />
            Active
        </span>
    );
});

export const UserActionsMenu = memo(function UserActionsMenu({
    user,
}: {
    user: AppUser;
}) {
    const ctx = useContext(UsersContext);
    if (!ctx) return null;
    const { handleOpenModal, handleOpenReassign, handleToggleStatus, handleResendActivation } = ctx;

    const isSuperAdmin = user.role?.is_system === true;
    const canResendActivation = !user.email_verified_at && !isSuperAdmin;
    const hasAssignedAssets = (user.assigned_counts?.total ?? 0) > 0;

    return (
        <div
            className="flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
        >
            <DropdownMenu>
                <DropdownMenuTrigger
                    className="w-8 h-8 rounded-lg border border-border-base flex items-center justify-center text-text-muted transition-colors focus:outline-none data-[state=open]:bg-primary-50 data-[state=open]:text-primary outline-none"
                    title="More Options"
                    aria-label={`Aksi untuk ${user.name}`}
                >
                    <MoreHorizontal size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 font-sans">
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={(e: any) => {
                            e.stopPropagation();
                            handleOpenModal(user);
                        }}
                    >
                        <Edit2 className="mr-2 h-4 w-4" />
                        <span>Edit User</span>
                    </DropdownMenuItem>
                    {hasAssignedAssets && (
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={(e: any) => {
                                e.stopPropagation();
                                handleOpenReassign(user, "transfer");
                            }}
                        >
                            <ArrowRightLeft className="mr-2 h-4 w-4" />
                            <span>Transfer / Re-assign Data</span>
                        </DropdownMenuItem>
                    )}
                    {canResendActivation && (
                        <DropdownMenuItem
                            className="cursor-pointer text-primary focus:text-primary focus:bg-primary-light"
                            onClick={(e: any) => {
                                e.stopPropagation();
                                handleResendActivation(user);
                            }}
                        >
                            <MailPlus className="mr-2 h-4 w-4" />
                            <span>Kirim Ulang Aktivasi</span>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className={`cursor-pointer ${isSuperAdmin
                            ? "opacity-40 pointer-events-none"
                            : user.status === "active"
                                ? "text-red-600 focus:text-red-700 focus:bg-red-50"
                                : "text-green-600 focus:text-green-700 focus:bg-green-50"
                            }`}
                        onClick={(e: any) => {
                            e.stopPropagation();
                            if (!isSuperAdmin) handleToggleStatus(user);
                        }}
                    >
                        {user.status === "active" ? (
                            <>
                                <UserX className="mr-2 h-4 w-4" />
                                <span>Suspend User</span>
                            </>
                        ) : (
                            <>
                                <UserCheck className="mr-2 h-4 w-4" />
                                <span>Activate User</span>
                            </>
                        )}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
});

// ─── Cells ────────────────────────────────────────────────────────────────────

const NameCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;

    return (
        <div className="px-6 py-4">
            <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-primary-light text-primary flex items-center justify-center text-xs font-bold flex-shrink-0 select-none">
                    {user.name?.[0]?.toUpperCase() ?? "?"}
                </div>
                <span className="font-medium text-[13px] text-gray-800">{user.name}</span>
            </div>
        </div>
    );
};

const EmailCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;
    const isVerified = Boolean(user.email_verified_at);

    return (
        <div className="px-6 py-4">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] text-gray-600">{user.email}</span>
                    <UserVerificationBadge isVerified={isVerified} />
                </div>
                {user.pending_email && (
                    <span className="text-[11px] text-amber-700">
                        Menunggu verifikasi email baru: <strong>{user.pending_email}</strong>
                    </span>
                )}
            </div>
        </div>
    );
};

const RoleCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;

    return (
        <div className="px-6 py-4">
            <UserRoleBadge role={user.role} />
        </div>
    );
};

const StatusCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;

    return (
        <div className="px-6 py-4">
            <UserStatusBadge user={user} />
        </div>
    );
};

const AssignedAssetsCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;
    const ctx = useContext(UsersContext);
    const total = user.assigned_counts?.total ?? 0;

    if (total === 0) {
        return (
            <div className="px-6 py-4">
                <span className="font-mono tabular-nums text-xs text-text-muted">0</span>
            </div>
        );
    }

    return (
        <div className="px-6 py-4">
            <button
                type="button"
                onClick={(e) => {
                    e.stopPropagation();
                    ctx?.handleOpenReassign(user, "transfer");
                }}
                title="Klik untuk transfer data aktif"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium font-mono tabular-nums bg-canvas border border-border-base text-text-primary hover:border-primary hover:bg-primary-light/50 hover:text-primary transition-colors whitespace-nowrap"
            >
                <span>{total}</span>
            </button>
        </div>
    );
};

const LastLoginCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;
    return (
        <div className="px-6 py-4">
            <div className="flex flex-col gap-0.5 font-mono tabular-nums">
                <span className="text-[13px] text-text-primary whitespace-nowrap">
                    {formatUserDateTime(user.last_login_at)}
                </span>
                {user.last_login_ip ? (
                    <span className="text-[11px] text-text-muted">
                        IP: {user.last_login_ip}
                    </span>
                ) : null}
            </div>
        </div>
    );
};

const ActionsCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;

    return (
        <div className="flex items-center justify-end gap-3 px-6 py-4 w-max h-full ml-auto">
            <UserActionsMenu user={user} />
        </div>
    );
};

// ─── Column Definitions ───────────────────────────────────────────────────────

export const getColumns = (): any[] => [
    {
        accessorKey: "name",
        header: "Nama",
        cell: ({ row }: any) => <NameCell row={row} />,
    },
    {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }: any) => <EmailCell row={row} />,
    },
    {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }: any) => <RoleCell row={row} />,
    },
    {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }: any) => <StatusCell row={row} />,
    },
    {
        id: "assigned_counts",
        header: "Aset Aktif",
        cell: ({ row }: any) => <AssignedAssetsCell row={row} />,
    },
    {
        accessorKey: "last_login_at",
        header: "Last Login",
        cell: ({ row }: any) => <LastLoginCell row={row} />,
    },
    {
        id: "actions",
        header: () => <div className="w-max ml-auto">Action</div>,
        cell: ({ row }: any) => <ActionsCell row={row} />,
    },
];
