import React, { createContext, useContext } from "react";
import { Edit2, Trash2, MoreHorizontal, X, CheckCircle2, Shield, ShieldCheck } from "lucide-react";
import { Input } from "@/Components/ui/input";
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

export const RolesContext = createContext<any>(null);

// ─── Cells ────────────────────────────────────────────────────────────────────

const NameCell = ({ row }: { row: any }) => {
    const { editId, form, setForm } = useContext(RolesContext);
    const role: Role = row.original;
    const isEditing = editId === role.id || role.id === -1;

    return (
        <div className="px-6 py-4">
            {isEditing ? (
                <Input
                    className="!bg-canvas w-full"
                    placeholder="e.g. Marketing Manager"
                    value={form.name}
                    onChange={(e: any) => setForm((prev: any) => ({ ...prev, name: e.target.value }))}
                />
            ) : (
                <div className="flex items-center gap-2">
                    {role.is_system
                        ? <ShieldCheck size={14} className="text-primary flex-shrink-0" />
                        : <Shield size={14} className="text-text-muted flex-shrink-0" />
                    }
                    <span className="font-medium text-[13px] text-gray-800">{role.name}</span>
                </div>
            )}
        </div>
    );
};

const DescriptionCell = ({ row }: { row: any }) => {
    const { editId, form, setForm } = useContext(RolesContext);
    const role: Role = row.original;
    const isEditing = editId === role.id || role.id === -1;

    return (
        <div className="px-6 py-4">
            {isEditing ? (
                <Input
                    className="!bg-canvas w-full"
                    placeholder="Deskripsi singkat role (opsional)"
                    value={form.description ?? ""}
                    onChange={(e: any) => setForm((prev: any) => ({ ...prev, description: e.target.value }))}
                />
            ) : (
                <span className="text-gray-500 text-[13px]">{role.description ?? "—"}</span>
            )}
        </div>
    );
};

const ScopeCell = ({ row }: { row: any }) => {
    const { editId, form, setForm } = useContext(RolesContext);
    const role: Role = row.original;
    const isEditing = editId === role.id || role.id === -1;

    if (isEditing) {
        return (
            <div className="px-6 py-4">
                <select
                    value={form.data_scope}
                    onChange={(e) => setForm((prev: any) => ({ ...prev, data_scope: e.target.value }))}
                    className="h-9 w-full px-2 text-sm rounded-lg border border-border-base bg-white focus:outline-none focus:border-primary/60 transition-colors"
                >
                    <option value="all_data">All Data</option>
                    <option value="assigned_only">Assigned Only</option>
                </select>
            </div>
        );
    }

    return (
        <div className="px-6 py-4">
            <span className={`
                inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                ${role.data_scope === "all_data"
                    ? "bg-primary-light text-primary"
                    : "bg-amber-50 text-amber-700"
                }
            `}>
                {role.data_scope === "all_data" ? "All Data" : "Assigned Only"}
            </span>
        </div>
    );
};

const TypeCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            {role.is_system ? (
                <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500">
                    System
                </span>
            ) : (
                <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-primary-light text-primary">
                    Custom
                </span>
            )}
        </div>
    );
};

const UsersCell = ({ row }: { row: any }) => {
    const role: Role = row.original;
    return (
        <div className="px-6 py-4">
            <span className="text-[13px] text-gray-600 font-medium">{role.users_count}</span>
        </div>
    );
};

const ActionsCell = ({ row }: { row: any }) => {
    const { editId, form, handleSave, resetForm, setEditId, handleDelete, handleOpenModal } = useContext(RolesContext);
    const role: Role = row.original;
    const isEditing = editId === role.id || role.id === -1;

    return (
        <div
            className="flex items-center justify-end gap-3 px-6 py-4 w-max h-full ml-auto"
            onClick={(e) => e.stopPropagation()}
        >
            {isEditing ? (
                <>
                    <button
                        onClick={(e: any) => { e.stopPropagation(); handleSave(); }}
                        className="w-8 h-8 flex items-center justify-center text-green-600 hover:text-green-700 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 transition-colors"
                        title="Save"
                    >
                        <CheckCircle2 size={16} />
                    </button>
                    <button
                        onClick={(e: any) => { e.stopPropagation(); resetForm(); }}
                        className="w-8 h-8 flex items-center justify-center text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-colors"
                        title="Cancel"
                    >
                        <X size={16} />
                    </button>
                </>
            ) : (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        disabled={role.is_system}
                        className="w-8 h-8 rounded-lg border border-border-base flex items-center justify-center text-text-muted transition-colors focus:outline-none data-[state=open]:bg-primary-50 data-[state=open]:text-primary outline-none disabled:opacity-30 disabled:cursor-not-allowed"
                        title={role.is_system ? "Role sistem tidak dapat diubah" : "More Options"}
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
            )}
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
