import React, { createContext, useContext } from "react";
import { CheckCircle2, Clock, Edit2, MailPlus, MoreHorizontal, UserCheck, UserX } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu";

// ─── Types ────────────────────────────────────────────────────────────────────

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
    last_login_at: string | null;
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
    handleToggleStatus: (user: AppUser) => void;
    handleResendActivation: (user: AppUser) => void;
}

export const UsersContext = createContext<UsersContextValue | null>(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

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
                    {isVerified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary-light text-primary">
                            <CheckCircle2 size={10} />
                            Terverifikasi
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700">
                            <Clock size={10} />
                            Belum Terverifikasi
                        </span>
                    )}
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
            {user.role ? (
                <span className={`
                    inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                    ${user.role.is_system ? "bg-primary text-white" : "bg-primary-light text-primary"}
                `}>
                    {user.role.name}
                </span>
            ) : (
                <span className="text-xs text-text-muted">—</span>
            )}
        </div>
    );
};

const StatusCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;

    if (user.status === "suspended") {
        return (
            <div className="px-6 py-4">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-danger/10 text-danger">
                    <UserX size={10} />
                    Suspended
                </span>
            </div>
        );
    }

    if (user.is_pending_activation) {
        return (
            <div className="px-6 py-4">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                    <Clock size={10} />
                    Menunggu Aktivasi
                </span>
            </div>
        );
    }

    return (
        <div className="px-6 py-4">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-success/10 text-success">
                <UserCheck size={10} />
                Active
            </span>
        </div>
    );
};

const LastLoginCell = ({ row }: { row: any }) => {
    const user: AppUser = row.original;
    return (
        <div className="px-6 py-4">
            <span className="text-[13px] text-gray-500">{formatDate(user.last_login_at)}</span>
        </div>
    );
};

const ActionsCell = ({ row }: { row: any }) => {
    const ctx = useContext(UsersContext);
    const user: AppUser = row.original;

    if (!ctx) return null;
    const { handleOpenModal, handleToggleStatus, handleResendActivation } = ctx;

    const isSuperAdmin = user.role?.is_system === true;
    const canResendActivation = !user.email_verified_at && !isSuperAdmin;

    return (
        <div
            className="flex items-center justify-end gap-3 px-6 py-4 w-max h-full ml-auto"
            onClick={(e) => e.stopPropagation()}
        >
            <DropdownMenu>
                <DropdownMenuTrigger
                    className="w-8 h-8 rounded-lg border border-border-base flex items-center justify-center text-text-muted transition-colors focus:outline-none data-[state=open]:bg-primary-50 data-[state=open]:text-primary outline-none"
                    title="More Options"
                >
                    <MoreHorizontal size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 font-sans">
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={(e: any) => { e.stopPropagation(); handleOpenModal(user); }}
                    >
                        <Edit2 className="mr-2 h-4 w-4" />
                        <span>Edit User</span>
                    </DropdownMenuItem>
                    {canResendActivation && (
                        <DropdownMenuItem
                            className="cursor-pointer text-primary focus:text-primary focus:bg-primary-light"
                            onClick={(e: any) => { e.stopPropagation(); handleResendActivation(user); }}
                        >
                            <MailPlus className="mr-2 h-4 w-4" />
                            <span>Kirim Ulang Aktivasi</span>
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className={`cursor-pointer ${isSuperAdmin ? "opacity-40 pointer-events-none" : user.status === "active" ? "text-red-600 focus:text-red-700 focus:bg-red-50" : "text-green-600 focus:text-green-700 focus:bg-green-50"}`}
                        onClick={(e: any) => { e.stopPropagation(); if (!isSuperAdmin) handleToggleStatus(user); }}
                    >
                        {user.status === "active"
                            ? <><UserX className="mr-2 h-4 w-4" /><span>Suspend User</span></>
                            : <><UserCheck className="mr-2 h-4 w-4" /><span>Activate User</span></>
                        }
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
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
