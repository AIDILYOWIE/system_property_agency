import { useState, useMemo, memo, useCallback } from "react";
import { router } from "@inertiajs/react";
import { Plus } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { DataTable } from "@/Components/ui/data-table";
import { getColumns, Role, RolesContext } from "./column";
import RoleFormModal from "./RoleFormModal";

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    roles: Role[];
}

const RolesManager = memo(({ roles }: Props) => {
    const [isAdding, setIsAdding] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [sheetRole, setSheetRole] = useState<Role | null>(null);

    const [form, setForm] = useState({
        name: "",
        description: "",
        data_scope: "all_data" as "all_data" | "assigned_only",
        permissions: {} as Record<string, boolean>,
    });

    const resetForm = () => {
        setForm({ name: "", description: "", data_scope: "all_data", permissions: {} });
        setIsAdding(false);
        setEditId(null);
    };

    const handleSave = () => {
        if (!form.name.trim()) {
            toast.add({ title: "Error", description: "Role name wajib diisi.", type: "error" });
            return;
        }

        const payload = {
            name: form.name.trim(),
            description: form.description.trim() || null,
            data_scope: form.data_scope,
            permissions: form.permissions,
        };

        if (editId) {
            router.put(route("settings.roles.update", editId), payload, {
                onSuccess: () => resetForm(),
                onError: (err) => {
                    const msg = Object.values(err)[0] as string ?? "Terjadi kesalahan.";
                    toast.add({ title: "Error", description: msg, type: "error" });
                },
            });
        } else {
            router.post(route("settings.roles.store"), payload, {
                onSuccess: () => resetForm(),
                onError: (err) => {
                    const msg = Object.values(err)[0] as string ?? "Terjadi kesalahan.";
                    toast.add({ title: "Error", description: msg, type: "error" });
                },
            });
        }
    };

    const handleDelete = useCallback((role: Role) => {
        if (role.is_system) {
            toast.add({ title: "Error", description: "Role sistem tidak dapat dihapus.", type: "error" });
            return;
        }
        if (!confirm(`Hapus role "${role.name}"? Aksi ini tidak bisa dibatalkan.`)) return;

        router.delete(route("settings.roles.destroy", role.id), {
            onError: (err) => {
                const msg = Object.values(err)[0] as string ?? "Terjadi kesalahan.";
                toast.add({ title: "Error", description: msg, type: "error" });
            },
        });
    }, []);

    // Open Sheet panel for permission matrix editing
    const handleOpenModal = useCallback((role: Role) => {
        setSheetRole(role);
        setSheetOpen(true);
    }, []);

    const closeModal = useCallback(() => setSheetOpen(false), []);

    // Prepend empty row when adding
    const tableData = useMemo(() => {
        return isAdding
            ? [{ id: -1, name: "", description: "", data_scope: "all_data", is_system: false, permissions: {}, users_count: 0 } as Role, ...roles]
            : roles;
    }, [isAdding, roles]);

    const columns = useMemo(() => getColumns(), []);

    const contextValue = {
        editId,
        form,
        setForm,
        handleSave,
        resetForm,
        setIsAdding,
        setEditId,
        handleDelete,
        handleOpenModal,
    };

    return (
        <RolesContext.Provider value={contextValue}>
            <div className="bg-white p-6 shadow-sm rounded-xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-800">Daftar Role</h2>
                    {!isAdding && !editId && (
                        <button
                            id="btn-add-role"
                            onClick={() => {
                                setIsAdding(true);
                                setForm({ name: "", description: "", data_scope: "all_data", permissions: {} });
                                setEditId(null);
                            }}
                            className="btn btn-primary text-sm flex items-center gap-1"
                        >
                            <Plus className="w-4 h-4" /> Add Role
                        </button>
                    )}
                </div>

                <DataTable columns={columns} data={tableData} />
            </div>

            {/* Sheet — always mounted so close animation works */}
            <RoleFormModal open={sheetOpen} role={sheetRole} onClose={closeModal} />
        </RolesContext.Provider>
    );
});

RolesManager.displayName = "RolesManager";
export default RolesManager;
