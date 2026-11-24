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
    // Drawer state — null = create mode, Role object = edit mode
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeRole, setActiveRole] = useState<Role | null>(null);

    // Open drawer for create (role = null)
    const handleAdd = useCallback(() => {
        setActiveRole(null);
        setDrawerOpen(true);
    }, []);

    // Open drawer for edit (role = selected role)
    const handleOpenModal = useCallback((role: Role) => {
        setActiveRole(role);
        setDrawerOpen(true);
    }, []);

    const handleClose = useCallback(() => {
        setDrawerOpen(false);
    }, []);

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

    const columns = useMemo(() => getColumns(), []);

    const contextValue = useMemo(
        () => ({
            handleOpenModal,
            handleDelete,
        }),
        [handleOpenModal, handleDelete]
    );

    return (
        <RolesContext.Provider value={contextValue}>
            <div className="bg-white p-6 shadow-sm rounded-xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-800">Daftar Role</h2>
                    <button
                        id="btn-add-role"
                        onClick={handleAdd}
                        className="btn btn-primary text-sm flex items-center gap-1"
                    >
                        <Plus className="w-4 h-4" /> Add Role
                    </button>
                </div>

                <DataTable columns={columns} data={roles} />
            </div>

            {/* Drawer — always mounted so close animation plays correctly */}
            <RoleFormModal
                open={drawerOpen}
                role={activeRole}
                onClose={handleClose}
            />
        </RolesContext.Provider>
    );
});

RolesManager.displayName = "RolesManager";
export default RolesManager;
