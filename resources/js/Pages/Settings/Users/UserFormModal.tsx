import { useState, useCallback, useEffect, memo } from 'react';
import { router } from '@inertiajs/react';
import { ChevronDown, ChevronUp, Eye, EyeOff, X } from 'lucide-react';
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
import PermissionMatrix, { Permissions, buildEmptyPermissions } from '../Roles/PermissionMatrix';
import type { AppUser } from './column';
import type { Role } from '../Roles/RoleFormModal';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Props {
    open: boolean;
    user: AppUser | null;   // null = create mode
    roles: Role[];
    onClose: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function applyOverrides(base: Permissions, overrides: Permissions | null): Permissions {
    return { ...base, ...(overrides ?? {}) };
}

// ─── Component ────────────────────────────────────────────────────────────────

const UserFormModal = memo(({ open, user, roles, onClose }: Props) => {
    const isEdit = user !== null;

    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [phone, setPhone] = useState(user?.phone ?? '');
    const [roleId, setRoleId] = useState<number | ''>(user?.role_id ?? '');
    const [status, setStatus] = useState<'active' | 'suspended'>(user?.status ?? 'active');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw] = useState(false);
    const [overrides, setOverrides] = useState<Permissions>(user?.permission_overrides ?? {});
    const [showOverride, setShowOverride] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setName(user?.name ?? '');
            setEmail(user?.email ?? '');
            setPhone(user?.phone ?? '');
            setRoleId(user?.role_id ?? '');
            setStatus(user?.status ?? 'active');
            setPassword('');
            setShowPw(false);
            setOverrides(user?.permission_overrides ?? {});
            setShowOverride(false);
            setSubmitting(false);
        }
    }, [user, open]);

    const selectedRole = roles.find(r => r.id === roleId);
    const basePerms: Permissions = selectedRole?.permissions ?? buildEmptyPermissions(false);

    const handleOverrideChange = useCallback((key: string, value: boolean | null) => {
        setOverrides(prev => {
            const next = { ...prev };
            if (value === null) delete next[key];
            else next[key] = value;
            return next;
        });
    }, []);

    const handleSubmit = () => {
        if (!name.trim() || !email.trim() || !roleId) {
            toast.add({ title: 'Error', description: 'Nama, Email, dan Role wajib diisi.', type: 'error' });
            return;
        }
        if (!isEdit && !password) {
            toast.add({ title: 'Error', description: 'Password wajib diisi untuk user baru.', type: 'error' });
            return;
        }

        setSubmitting(true);

        const payload = {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim() || null,
            role_id: roleId,
            status,
            permission_overrides: Object.keys(overrides).length > 0 ? overrides : null,
            ...(password ? { password } : {}),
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
            router.put(route('settings.users.update', user!.id), payload as any, opts);
        } else {
            router.post(route('settings.users.store'), payload as any, opts);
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
                style={{ '--drawer-content-width': '400px', width: '400px' } as React.CSSProperties}
                className="flex flex-col w-[400px] max-w-full p-0 rounded-none border-l border-border-base bg-white"
            >
                {/* Header */}
                <DrawerHeader className="flex-row items-center justify-between px-6 py-4 border-b border-border-base flex-shrink-0">
                    <div>
                        <DrawerTitle className="text-base font-semibold text-text-primary">
                            {isEdit ? 'Edit User' : 'New User'}
                        </DrawerTitle>
                        <DrawerDescription className="text-xs text-text-muted mt-0.5">
                            {isEdit ? `Editing "${user!.name}"` : 'Tambah akun karyawan baru'}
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
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

                    {/* Name */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="u-name">
                            Full Name <span className="text-error">*</span>
                        </label>
                        <input id="u-name" type="text" value={name} onChange={e => setName(e.target.value)}
                            placeholder="Nama lengkap karyawan"
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors" />
                    </div>

                    {/* Email */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="u-email">
                            Email <span className="text-error">*</span>
                        </label>
                        <input id="u-email" type="email" value={email} onChange={e => setEmail(e.target.value)}
                            placeholder="email@example.com"
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors" />
                    </div>

                    {/* Phone */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="u-phone">
                            Phone / WhatsApp
                        </label>
                        <input id="u-phone" type="text" value={phone} onChange={e => setPhone(e.target.value)}
                            placeholder="08xxxxxxxxxx"
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors" />
                    </div>

                    {/* Role */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="u-role">
                            Role <span className="text-error">*</span>
                        </label>
                        <select id="u-role" value={roleId} onChange={e => setRoleId(Number(e.target.value) || '')}
                            className="w-full h-9 px-3 text-sm rounded-lg border border-border-base focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors bg-white">
                            <option value="">Pilih role...</option>
                            {roles.map(r => (
                                <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Status */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-2">Status Akun</label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['active', 'suspended'] as const).map(s => (
                                <button key={s} type="button" onClick={() => setStatus(s)}
                                    className={`px-3 py-2 rounded-lg border text-sm font-medium transition-all
                                        ${status === s
                                            ? s === 'active'
                                                ? 'border-success bg-success/10 text-success'
                                                : 'border-error bg-error/10 text-error'
                                            : 'border-border-base text-text-muted hover:border-border-base/80'
                                        }`}
                                >
                                    {s === 'active' ? 'Active' : 'Suspended'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Password */}
                    <div>
                        <label className="block text-sm font-medium text-text-primary mb-1" htmlFor="u-password">
                            Password {isEdit && <span className="text-xs text-text-muted font-normal">(kosongkan jika tidak diganti)</span>}
                            {!isEdit && <span className="text-error">*</span>}
                        </label>
                        <div className="relative">
                            <input
                                id="u-password"
                                type={showPw ? 'text' : 'password'}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Min. 8 karakter"
                                className="w-full h-9 pl-3 pr-10 text-sm rounded-lg border border-border-base focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition-colors"
                            />
                            <button type="button" onClick={() => setShowPw(v => !v)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary">
                                {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                        </div>
                    </div>

                    {/* Permission Override (accordion) */}
                    {roleId && (
                        <div className="border border-border-base rounded-lg overflow-hidden">
                            <button type="button" onClick={() => setShowOverride(v => !v)}
                                className="flex items-center justify-between w-full px-4 py-3 text-sm font-medium text-text-primary hover:bg-canvas transition-colors">
                                <div className="flex items-center gap-2">
                                    <span>Custom Permission Override</span>
                                    {Object.keys(overrides).length > 0 && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-info/10 text-info font-semibold">
                                            {Object.keys(overrides).length} override
                                        </span>
                                    )}
                                </div>
                                {showOverride ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                            {showOverride && (
                                <div className="px-4 pb-4 pt-1 border-t border-border-base">
                                    <p className="text-xs text-text-muted mb-3">
                                        Override mengesampingkan izin dari role — berlaku khusus untuk user ini.
                                    </p>
                                    <PermissionMatrix
                                        permissions={basePerms}
                                        onChange={() => { }}
                                        overrides={overrides}
                                        onOverrideChange={handleOverrideChange}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <DrawerFooter className="flex-row justify-end gap-2 px-6 py-4 border-t border-border-base flex-shrink-0">
                    <button type="button" onClick={onClose}
                        className="px-4 py-2 text-sm font-medium rounded-lg border border-border-base text-text-primary hover:bg-canvas transition-colors">
                        Cancel
                    </button>
                    <button type="button" onClick={handleSubmit} disabled={submitting}
                        className="px-4 py-2 text-sm font-semibold rounded-lg bg-primary text-white hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                        {submitting ? 'Menyimpan...' : isEdit ? 'Save Changes' : 'Create User'}
                    </button>
                </DrawerFooter>

            </DrawerContent>
        </Drawer>
    );
});

UserFormModal.displayName = 'UserFormModal';
export default UserFormModal;
