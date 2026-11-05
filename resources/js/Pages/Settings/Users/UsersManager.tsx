import { useState, useMemo, memo, useCallback } from "react";
import { router } from "@inertiajs/react";
import { Plus } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { DataTable } from "@/Components/ui/data-table";
import { getColumns, AppUser, RoleOption, UsersContext } from "./column";
import UserFormModal from "./UserFormModal";
import type { Role } from "../Roles/RoleFormModal";

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    users: AppUser[];
    roles: Role[];
}

const UsersManager = memo(({ users, roles }: Props) => {
    const [isAdding, setIsAdding] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [sheetUser, setSheetUser] = useState<AppUser | null>(null);

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        role_id: null as number | null,
        status: "active" as "active" | "suspended",
    });

    const resetForm = () => {
        setForm({ name: "", email: "", phone: "", role_id: null, status: "active" });
        setIsAdding(false);
        setEditId(null);
    };

    const handleOpenModal = useCallback((user: AppUser) => {
        setSheetUser(user);
        setSheetOpen(true);
    }, []);

    const closeModal = useCallback(() => setSheetOpen(false), []);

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

    // Prepend empty row when adding (id = "__new__" sentinel)
    const tableData = useMemo(() => {
        if (isAdding) {
            const emptyRow: AppUser = {
                id: "__new__",
                name: "",
                email: "",
                phone: null,
                status: "active",
                role_id: null,
                role: null,
                permission_overrides: null,
                last_login_at: null,
                created_at: "",
            };
            return [emptyRow, ...users];
        }
        return users;
    }, [isAdding, users]);

    const columns = useMemo(() => getColumns(), []);

    const roleOptions: RoleOption[] = useMemo(
        () => roles.map((r) => ({ id: r.id, name: r.name, is_system: r.is_system })),
        [roles]
    );

    const contextValue = {
        editId,
        form,
        setForm,
        roles: roleOptions,
        handleOpenModal,
        handleToggleStatus,
        resetForm,
        setIsAdding,
        setEditId,
    };

    return (
        <UsersContext.Provider value={contextValue}>
            <div className="bg-white p-6 shadow-sm rounded-xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-800">Daftar User</h2>
                    {!isAdding && !editId && (
                        <button
                            id="btn-add-user"
                            onClick={() => {
                                setIsAdding(true);
                                setForm({ name: "", email: "", phone: "", role_id: null, status: "active" });
                                setEditId(null);
                            }}
                            className="btn btn-primary text-sm flex items-center gap-1"
                        >
                            <Plus className="w-4 h-4" /> Add User
                        </button>
                    )}
                </div>

                <DataTable columns={columns} data={tableData} />
            </div>

            {/* Sheet — always mounted so close animation works */}
            <UserFormModal open={sheetOpen} user={sheetUser} roles={roles} onClose={closeModal} />
        </UsersContext.Provider>
    );
});

UsersManager.displayName = "UsersManager";
export default UsersManager;
