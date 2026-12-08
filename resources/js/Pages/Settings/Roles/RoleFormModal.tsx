import { useState, useCallback, useEffect, memo } from 'react';
import { router } from '@inertiajs/react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { toast } from '@/Components/ui/toast';
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerDescription,
    DrawerFooter,
} from '@/Components/ui/drawer';
import PermissionMatrix, { Permissions, buildEmptyPermissions, PERMISSION_GROUPS } from './PermissionMatrix';
import type { Role } from './column';

// re-export for consumers that import Role from this file
export type { Role };

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
    open: boolean;
    role: Role | null;   // null = create mode
    onClose: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

const RoleFormModal = memo(({ open, role, onClose }: Props) => {
    const isEdit = role !== null;

    const [name, setName] = useState(role?.name ?? '');
    const [desc, setDesc] = useState(role?.description ?? '');
    const [scope, setScope] = useState<'all_data' | 'assigned_only'>(role?.data_scope ?? 'all_data');
    const [perms, setPerms] = useState<Permissions>(role?.permissions ?? buildEmptyPermissions(false));
    const [showPerms, setShowPerms] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setName(role?.name ?? '');
            setDesc(role?.description ?? '');
            setScope(role?.data_scope ?? 'all_data');
            setPerms(role?.permissions ?? buildEmptyPermissions(false));
            setSubmitting(false);
        }
    }, [role, open]);

    const handlePermChange = useCallback((key: string, value: boolean) => {
        setPerms(prev => ({ ...prev, [key]: value }));
    }, []);

    const handleSetAll = useCallback((groupPrefix: string, value: boolean) => {
        const group = PERMISSION_GROUPS.find(g => g.prefix === groupPrefix);
        if (!group) return;
        const updates: Permissions = {};
        group.keys.forEach(k => (updates[k.key] = value));
        setPerms(prev => ({ ...prev, ...updates }));
    }, []);

    const handleSubmit = () => {
        if (!name.trim()) {
            toast.add({ title: 'Error', description: 'Role name wajib diisi.', type: 'error' });
            return;
        }
        setSubmitting(true);

        const payload = {
            name: name.trim(),
            description: desc.trim() || null,
            data_scope: scope,
            permissions: perms,
        };

        const opts = {
            onSuccess: () => { setSubmitting(false); onClose(); },
            onError: (err: Record<string, string>) => {
                setSubmitting(false);
                const msg = Object.values(err)[0] ?? 'Terjadi kesalahan.';
                toast.add({ title: 'Error', description: msg, type: 'error' });
            },
        };

        if (isEdit) {
            router.put(route('settings.roles.update', role!.id), payload, opts);
        } else {
            router.post(route('settings.roles.store'), payload, opts);
        }
    };

    return (
        <Drawer
            open={open}
            onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}
            modal={true}
            swipeDirection="right"
        >
            <DrawerContent
                style={{ '--drawer-content-width': '32rem' } as React.CSSProperties}
                className="flex flex-col w-full sm:w-[32rem] max-w-full p-0 rounded-none border-l border-border-base bg-white"
            >
                {/* Header */}
                <DrawerHeader className="flex-row items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-border-base flex-shrink-0">
                    <div>
                        <DrawerTitle className="text-base font-semibold text-text-primary">
                            {isEdit ? 'Edit Role' : 'New Role'}
                        </DrawerTitle>
                        <DrawerDescription className="text-xs text-text-muted mt-0.5">
                            {isEdit ? `Editing "${role!.name}"` : 'Buat role kustom baru'}
                        </DrawerDescription>
                    </div>
                    <DrawerClose
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-canvas transition-colors"
                        aria-label="Close drawer"
                    >
                        <X size={16} />
                    </DrawerClose>
                </DrawerHeader>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-5">

                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="role-name">
                            Role Name <span className="text-error">*</span>
                        </label>
                        <input
                            id="role-name"
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. Marketing Manager"
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base
                                       focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors"
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="role-desc">
                            Description
                        </label>
                        <input
                            id="role-desc"
                            type="text"
                            value={desc}
                            onChange={e => setDesc(e.target.value)}
                            placeholder="Opsional — deskripsi singkat role ini"
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base
                                       focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors"
                        />
                    </div>

                    {/* Data Scope */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-2">Data Scope</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {(['all_data', 'assigned_only'] as const).map(s => (
                                <button
                                    key={s}
                                    type="button"
                                    onClick={() => setScope(s)}
                                    className={`
                                        px-3 py-2.5 rounded-lg border text-sm text-left transition-all
                                        ${scope === s
                                            ? 'border-primary bg-primary-light text-primary font-semibold'
                                            : 'border-border-base text-text-muted hover:border-primary/40'
                                        }
                                    `}
                                >
                                    <span className="block font-medium">
                                        {s === 'all_data' ? 'All Data' : 'Assigned Only'}
                                    </span>
                                    <span className="text-xs opacity-70">
                                        {s === 'all_data' ? 'Akses seluruh data' : 'Hanya data yang di-assign'}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Permission Matrix */}
                    <div>
                        <button
                            type="button"
                            onClick={() => setShowPerms(v => !v)}
                            className="flex items-center justify-between w-full text-sm font-medium text-text-primary mb-3"
                        >
                            <span>Permission Matrix</span>
                            {showPerms ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        {showPerms && (
                            <>
                                {/* Quick group toggles */}
                                <div className="flex flex-wrap gap-1.5 mb-3">
                                    {PERMISSION_GROUPS.map(g => (
                                        <div key={g.prefix} className="flex gap-1">
                                            <button
                                                type="button"
                                                onClick={() => handleSetAll(g.prefix, true)}
                                                className="text-[11px] px-2 py-0.5 rounded border border-border-base hover:border-primary/50 hover:text-primary transition-colors"
                                            >
                                                {g.label} ON
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleSetAll(g.prefix, false)}
                                                className="text-[11px] px-2 py-0.5 rounded border border-border-base hover:border-error/50 hover:text-error transition-colors"
                                            >
                                                OFF
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                <PermissionMatrix permissions={perms} onChange={handlePermChange} />
                            </>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <DrawerFooter className="flex-row justify-end gap-2 px-4 py-3.5 sm:px-6 sm:py-4 border-t border-border-base flex-shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 sm:flex-initial px-4 py-2 text-sm font-medium rounded-lg border border-border-base
                                   text-text-primary hover:bg-canvas transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex-1 sm:flex-initial px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white
                                   hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {submitting ? 'Menyimpan...' : isEdit ? 'Save Changes' : 'Create Role'}
                    </button>
                </DrawerFooter>

            </DrawerContent>
        </Drawer>
    );
});

RoleFormModal.displayName = 'RoleFormModal';
export default RoleFormModal;
