import React, { createContext, memo, useContext } from "react";
import { Edit2, Trash2, MoreHorizontal, ShieldCheck, Shield } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Role {
    id: number;
    name: string;
    description: string | null;
    data_scope: "all_data" | "assigned_only";
    is_system: boolean;
    permissions: Record<string, boolean>;
    users_count: number;
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface RolesContextValue {
    handleOpenModal: (role: Role) => void;
    handleDelete: (role: Role) => void;
}

export const RolesContext = createContext<RolesContextValue | null>(null);

// ─── Shared Badges & Actions ──────────────────────────────────────────────────

export const RoleScopeBadge = memo(function RoleScopeBadge({
    scope,
}: {
    scope: Role["data_scope"];
}) {
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap ${
                scope === "all_data"
                    ? "bg-primary-light text-primary"
                    : "bg-amber-50 text-amber-700 border border-amber-200/70"
            }`}
        >
            {scope === "all_data" ? "All Data" : "Assigned Only"}
        </span>
    );
});

export const RoleTypeBadge = memo(function RoleTypeBadge({
    isSystem,
}: {
    isSystem: boolean;
}) {
    return isSystem ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-gray-100 text-gray-500 border border-border-base whitespace-nowrap">
            System
        </span>
    ) : (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider bg-canvas text-text-primary border border-border-base whitespace-nowrap">
            Custom
        </span>
    );
});

export const RoleActionsMenu = memo(function RoleActionsMenu({
    role,
}: {
    role: Role;
}) {
    const ctx = useContext(RolesContext);
    if (!ctx) return null;
    const { handleOpenModal, handleDelete } = ctx;

    return (
        <div
            className="flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
        >
            <DropdownMenu>
                <DropdownMenuTrigger
                    disabled={role.is_system}
                    className="w-8 h-8 rounded-lg border border-border-base flex items-center justify-center text-text-muted transition-colors focus:outline-none data-[state=open]:bg-primary-50 data-[state=open]:text-primary outline-none disabled:opacity-30 disabled:cursor-not-allowed"
                    title={role.is_system ? "Role sistem tidak dapat diubah" : "More Options"}
                    aria-label={`Aksi untuk role ${role.name}`}
                >
                    <MoreHorizontal size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 font-sans">
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={(e: any) => {
                            e.stopPropagation();
                            handleOpenModal(role);
                        }}
                    >
                        <Edit2 className="mr-2 h-4 w-4" />
                        <span>Edit Role</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                        onClick={(e: any) => {
                            e.stopPropagation();
                            handleDelete(role);
                        }}
                    >
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Delete Role</span>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
});

// ─── Cells ────────────────────────────────────────────────────────────────────

const NameCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4 flex items-center gap-2">
            {role.is_system
                ? <ShieldCheck size={14} className="text-primary flex-shrink-0" />
                : <Shield size={14} className="text-text-muted flex-shrink-0" />
            }
            <span className="font-medium text-[13px] text-gray-800">{role.name}</span>
        </div>
    );
};

const DescriptionCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            <span className="text-gray-500 text-[13px]">{role.description ?? "—"}</span>
        </div>
    );
};

const ScopeCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            <RoleScopeBadge scope={role.data_scope} />
        </div>
    );
};

const TypeCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            <RoleTypeBadge isSystem={role.is_system} />
        </div>
    );
};

const UsersCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            <span className="text-[13px] text-gray-600 font-medium font-mono tabular-nums">
                {role.users_count}
            </span>
        </div>
    );
};

const ActionsCell = ({ row }: { row: any }) => {
    const role: Role = row.original;

    return (
        <div className="flex items-center justify-end gap-3 px-6 py-4 w-max h-full ml-auto">
            <RoleActionsMenu role={role} />
        </div>
    );
};

// ─── Column Definitions ───────────────────────────────────────────────────────

export const getColumns = (): any[] => [
    {
        accessorKey: "name",
        header: "Role Name",
        cell: ({ row }: any) => <NameCell row={row} />,
    },
    {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }: any) => <DescriptionCell row={row} />,
    },
    {
        accessorKey: "data_scope",
        header: "Data Scope",
        cell: ({ row }: any) => <ScopeCell row={row} />,
    },
    {
        accessorKey: "users_count",
        header: "Users",
        cell: ({ row }: any) => <UsersCell row={row} />,
    },
    {
        accessorKey: "is_system",
        header: "Type",
        cell: ({ row }: any) => <TypeCell row={row} />,
    },
    {
        id: "actions",
        header: () => <div className="w-max ml-auto">Action</div>,
        cell: ({ row }: any) => <ActionsCell row={row} />,
    },
];
