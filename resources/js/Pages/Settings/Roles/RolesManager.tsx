import { useState, useMemo, memo, useCallback } from "react";
import { router } from "@inertiajs/react";
import { Plus, Shield, ShieldCheck, Users } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { DataTable } from "@/Components/ui/data-table";
import {
    getColumns,
    Role,
    RoleActionsMenu,
    RolesContext,
    RoleScopeBadge,
    RoleTypeBadge,
} from "./column";
import RoleFormModal from "./RoleFormModal";

const RoleMobileCard = memo(function RoleMobileCard({ role }: { role: Role }) {
    return (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
            {/* Primary Identity: Icon + Role Name + Badges + Description + Mobile Actions */}
            <div className="flex items-start justify-between gap-3 sm:min-w-0 sm:flex-1 sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                            role.is_system
                                ? "bg-primary/10 text-primary border-primary/20"
                                : "bg-canvas text-text-muted border-border-base"
                        }`}
                    >
                        {role.is_system ? (
                            <ShieldCheck size={18} aria-hidden="true" />
                        ) : (
                            <Shield size={18} aria-hidden="true" />
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text-primary line-clamp-1">
                            {role.name}
                        </p>

                        {role.description && (
                            <p className="mt-0.5 text-xs text-text-muted line-clamp-2">
                                {role.description}
                            </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <RoleScopeBadge scope={role.data_scope} />
                            <RoleTypeBadge isSystem={role.is_system} />
                        </div>
                    </div>
                </div>

                <div className="flex-shrink-0 sm:hidden">
                    <RoleActionsMenu role={role} />
                </div>
            </div>

            {/* Users Count & Tablet Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border-base/60 pt-3 sm:border-t-0 sm:pt-0 sm:flex-shrink-0 sm:gap-4">
                <p className="flex items-center gap-1.5 text-xs font-medium text-text-primary">
                    <Users size={12} className="text-text-muted flex-shrink-0" aria-hidden="true" />
                    <span>{role.users_count} Users</span>
                </p>

                <div className="hidden sm:block flex-shrink-0">
                    <RoleActionsMenu role={role} />
                </div>
            </div>
        </div>
    );
});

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

    const renderMobileCard = useCallback(
        (role: Role) => <RoleMobileCard role={role} />,
        []
    );

    return (
        <RolesContext.Provider value={contextValue}>
            <div className="bg-white p-4 sm:p-6 border border-border-base shadow-card rounded-2xl">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary">
                        Daftar Role
                    </h2>
                    <button
                        id="btn-add-role"
                        type="button"
                        onClick={handleAdd}
                        className="btn btn-primary text-xs sm:text-sm flex items-center gap-1.5"
                    >
                        <Plus className="w-4 h-4" /> Add
                    </button>
                </div>

                <DataTable
                    columns={columns}
                    data={roles}
                    mobileBreakpoint="lg"
                    renderMobileCard={renderMobileCard}
                />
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
