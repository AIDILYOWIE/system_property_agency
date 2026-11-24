import { useState, useMemo, memo, useCallback } from "react";
import { router } from "@inertiajs/react";
import { Plus } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { DataTable } from "@/Components/ui/data-table";
import { getColumns, AppUser, UsersContext } from "./column";
import UserFormModal from "./UserFormModal";
import type { Role } from "../Roles/RoleFormModal";

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    users: AppUser[];
    roles: Role[];
}

const UsersManager = memo(({ users, roles }: Props) => {
    // Drawer state — null = create mode, AppUser object = edit mode
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeUser, setActiveUser] = useState<AppUser | null>(null);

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

    const handleToggleStatus = useCallback((user: AppUser) => {
        if (user.role?.is_system) {
            toast.add({ title: "Error", description: "Akun Super Admin tidak dapat dinonaktifkan.", type: "error" });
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
    }, []);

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
            handleToggleStatus,
            handleResendActivation,
        }),
        [handleOpenModal, handleToggleStatus, handleResendActivation]
    );

    return (
        <UsersContext.Provider value={contextValue}>
            <div className="bg-white p-6 shadow-sm rounded-xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-800">Daftar User</h2>
                    <button
                        id="btn-add-user"
                        onClick={handleAdd}
                        className="btn btn-primary text-sm flex items-center gap-1"
                    >
                        <Plus className="w-4 h-4" /> Add User
                    </button>
                </div>

                <DataTable columns={columns} data={users} />
            </div>

            {/* Drawer — always mounted so close animation plays correctly */}
            <UserFormModal
                open={drawerOpen}
                user={activeUser}
                roles={roles}
                onClose={handleClose}
            />
        </UsersContext.Provider>
    );
});

UsersManager.displayName = "UsersManager";
export default UsersManager;
