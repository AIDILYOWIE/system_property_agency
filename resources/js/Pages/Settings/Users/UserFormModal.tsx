import { useState, useCallback, useEffect, useMemo, memo } from 'react';
import { router } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Mail,
    MailCheck,
    Phone,
    X,
} from 'lucide-react';
import { toast } from '@/Components/ui/toast';
import { Button } from '@/Components/ui/button';
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerDescription,
    DrawerFooter,
} from '@/Components/ui/drawer';
import {
    Field,
    FieldDescription,
    FieldGroup,
    FieldLabel,
} from '@/Components/ui/field';
import { Input } from '@/Components/ui/input';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/Components/ui/select';
import PermissionMatrix, { Permissions, buildEmptyPermissions } from '../Roles/PermissionMatrix';
import PasswordStrengthIndicator from '@/Components/PasswordStrengthIndicator';
import { meetsPasswordPolicy } from '@/lib/password';
import type { AppUser } from './column';
import type { Role } from '../Roles/RoleFormModal';

// ─── Types ────────────────────────────────────────────────────────────────────

type CredentialMode = 'activation_email' | 'temporary_password';

interface Props {
    open: boolean;
    user: AppUser | null; // null = create mode
    roles: Role[];
    onClose: () => void;
}

const CREDENTIAL_OPTIONS: {
    mode: CredentialMode;
    title: string;
    description: string;
    icon: typeof MailCheck;
}[] = [
    {
        mode: 'activation_email',
        title: 'Email Aktivasi (Direkomendasikan)',
        description: 'Kirim tautan 72 jam untuk verifikasi & buat password.',
        icon: MailCheck,
    },
    {
        mode: 'temporary_password',
        title: 'Password Sementara',
        description: 'Wajib ganti password saat login pertama.',
        icon: KeyRound,
    },
];

// ─── Component ────────────────────────────────────────────────────────────────

const UserFormModal = memo(({ open, user, roles, onClose }: Props) => {
    const isEdit = user !== null;

    const [name, setName] = useState(user?.name ?? '');
    const [email, setEmail] = useState(user?.email ?? '');
    const [phone, setPhone] = useState(user?.phone ?? '');
    const [roleId, setRoleId] = useState<number | ''>(user?.role_id ?? '');
    const [status, setStatus] = useState<'active' | 'suspended'>(user?.status ?? 'active');
    const [credentialMode, setCredentialMode] = useState<CredentialMode>('activation_email');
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
            setCredentialMode('activation_email');
            setPassword('');
            setShowPw(false);
            setOverrides(user?.permission_overrides ?? {});
            setShowOverride(false);
            setSubmitting(false);
        }
    }, [user, open]);

    const roleItems = useMemo(
        () => roles.map((r) => ({ value: String(r.id), label: r.name })),
        [roles],
    );

    const selectedRole = useMemo(
        () => roles.find((r) => r.id === roleId),
        [roles, roleId],
    );

    const basePerms: Permissions = useMemo(
        () => selectedRole?.permissions ?? buildEmptyPermissions(false),
        [selectedRole],
    );

    const overrideCount = Object.keys(overrides).length;

    const handleOverrideChange = useCallback((key: string, value: boolean | null) => {
        setOverrides((prev) => {
            const next = { ...prev };
            if (value === null) delete next[key];
            else next[key] = value;
            return next;
        });
    }, []);

    const toggleShowPassword = useCallback(() => {
        setShowPw((prev) => !prev);
    }, []);

    const toggleShowOverride = useCallback(() => {
        setShowOverride((prev) => !prev);
    }, []);

    const handleSubmit = () => {
        if (!name.trim() || !email.trim() || !phone.trim() || !roleId) {
            toast.add({
                title: 'Error',
                description: 'Nama, Email, WhatsApp, dan Role wajib diisi.',
                type: 'error',
            });
            return;
        }

        if (!isEdit && credentialMode === 'temporary_password') {
            if (!meetsPasswordPolicy(password)) {
                toast.add({
                    title: 'Error',
                    description: 'Password sementara wajib minimal 8 karakter huruf dan angka.',
                    type: 'error',
                });
                return;
            }
        }

        if (isEdit && password && !meetsPasswordPolicy(password)) {
            toast.add({
                title: 'Error',
                description: 'Password baru wajib minimal 8 karakter huruf dan angka.',
                type: 'error',
            });
            return;
        }

        setSubmitting(true);

        const payload = {
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            role_id: roleId,
            status,
            credential_mode: credentialMode,
            permission_overrides: overrideCount > 0 ? overrides : null,
            ...(password ? { password } : {}),
        };

        const opts = {
            onSuccess: () => {
                setSubmitting(false);
                onClose();
            },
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

    const emailChangedOnVerifiedUser =
        isEdit &&
        Boolean(user?.email_verified_at) &&
        email.trim().toLowerCase() !== (user?.email ?? '').toLowerCase();

    return (
        <Drawer
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose();
            }}
            modal={true}
            swipeDirection="right"
        >
            <DrawerContent
                style={{ '--drawer-content-width': '26rem' } as React.CSSProperties}
                className="flex flex-col w-full sm:w-[26rem] max-w-full p-0 rounded-none border-l border-border-base bg-surface"
            >
                {/* Header */}
                <DrawerHeader className="flex-row items-center justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-border-base flex-shrink-0">
                    <div>
                        <DrawerTitle className="text-base font-semibold text-text-primary">
                            {isEdit ? 'Edit User' : 'New User'}
                        </DrawerTitle>
                        <DrawerDescription className="text-xs text-text-muted mt-1">
                            {isEdit ? user!.name : 'Tambah akun karyawan baru'}
                        </DrawerDescription>
                    </div>
                    <DrawerClose
                        render={
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Tutup panel"
                                className="size-8 rounded-lg text-text-muted hover:text-text-primary hover:bg-canvas"
                            />
                        }
                    >
                        <X size={16} />
                    </DrawerClose>
                </DrawerHeader>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    <FieldGroup className="gap-4">
                        {/* Full Name */}
                        <Field>
                            <FieldLabel htmlFor="u-name" required>
                                Nama Lengkap
                            </FieldLabel>
                            <Input
                                id="u-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Nama lengkap karyawan"
                                className="!bg-canvas py-2"
                            />
                        </Field>

                        {/* Email */}
                        <Field>
                            <FieldLabel htmlFor="u-email" required>
                                Email
                            </FieldLabel>
                            <InputGroup className="bg-canvas">
                                <InputGroupInput
                                    id="u-email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="nama@chrisproperty.com"
                                    className="!bg-canvas py-2"
                                />
                                <InputGroupAddon align="inline-end" className="pr-3">
                                    <Mail size={16} aria-hidden="true" />
                                </InputGroupAddon>
                            </InputGroup>
                            {emailChangedOnVerifiedUser && (
                                <FieldDescription className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                    Tautan verifikasi dikirim ke email baru. Email lama tetap aktif hingga dikonfirmasi.
                                </FieldDescription>
                            )}
                        </Field>

                        {/* Phone / WhatsApp */}
                        <Field>
                            <FieldLabel htmlFor="u-phone" required>
                                WhatsApp
                            </FieldLabel>
                            <InputGroup className="bg-canvas">
                                <InputGroupInput
                                    id="u-phone"
                                    type="text"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="08xxxxxxxxxx"
                                    className="!bg-canvas py-2"
                                />
                                <InputGroupAddon align="inline-end" className="pr-3">
                                    <Phone size={16} aria-hidden="true" />
                                </InputGroupAddon>
                            </InputGroup>
                        </Field>

                        {/* Role */}
                        <Field>
                            <FieldLabel htmlFor="u-role" required>
                                Role
                            </FieldLabel>
                            <Select
                                items={roleItems}
                                value={roleId ? String(roleId) : ''}
                                onValueChange={(val) => setRoleId(val ? Number(val) : '')}
                            >
                                <SelectTrigger id="u-role" className="!bg-canvas py-2">
                                    <SelectValue placeholder="Pilih role" />
                                </SelectTrigger>
                                <SelectContent className="font-sans">
                                    <SelectGroup>
                                        {roleItems.map((item) => (
                                            <SelectItem key={item.value} value={item.value}>
                                                {item.label}
                                            </SelectItem>
                                        ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                        </Field>

                        {/* Status */}
                        <Field>
                            <FieldLabel>Status</FieldLabel>
                            <div className="grid grid-cols-2 gap-2">
                                {(['active', 'suspended'] as const).map((s) => {
                                    const isSelected = status === s;
                                    return (
                                        <Button
                                            key={s}
                                            type="button"
                                            variant="outline"
                                            onClick={() => setStatus(s)}
                                            className={`h-9 rounded-lg text-sm font-medium ${
                                                isSelected
                                                    ? s === 'active'
                                                        ? 'border-primary bg-primary-light text-primary hover:bg-primary-light hover:text-primary'
                                                        : 'border-danger bg-danger/10 text-danger hover:bg-danger/15 hover:text-danger'
                                                    : 'border-border-base bg-surface text-text-secondary hover:bg-canvas'
                                            }`}
                                        >
                                            {s === 'active' ? 'Active' : 'Suspended'}
                                        </Button>
                                    );
                                })}
                            </div>
                        </Field>

                        {/* Initial Credential Option (Create Mode — US 5.2 & US 6.2) */}
                        {!isEdit && (
                            <Field>
                                <FieldLabel>Kredensial Awal</FieldLabel>
                                <div className="flex flex-col gap-2">
                                    {CREDENTIAL_OPTIONS.map(({ mode, title, description, icon: Icon }) => {
                                        const isSelected = credentialMode === mode;
                                        return (
                                            <Button
                                                key={mode}
                                                type="button"
                                                variant="outline"
                                                onClick={() => {
                                                    setCredentialMode(mode);
                                                    if (mode === 'activation_email') {
                                                        setPassword('');
                                                    }
                                                }}
                                                className={`w-full h-auto p-3 rounded-lg justify-start items-start gap-3 whitespace-normal text-left ${
                                                    isSelected
                                                        ? 'border-primary bg-primary-light text-primary hover:bg-primary-light hover:text-primary'
                                                        : 'border-border-base bg-surface text-text-secondary hover:bg-canvas'
                                                }`}
                                            >
                                                <Icon size={16} className="mt-0.5 flex-shrink-0" />
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs font-semibold leading-none">
                                                        {title}
                                                    </span>
                                                    <span className="text-xs font-normal opacity-80 leading-snug">
                                                        {description}
                                                    </span>
                                                </div>
                                            </Button>
                                        );
                                    })}
                                </div>
                            </Field>
                        )}

                        {/* Password Input (Temporary Password in Create mode, or optional reset in Edit mode) */}
                        {(isEdit || credentialMode === 'temporary_password') && (
                            <Field>
                                <FieldLabel
                                    htmlFor="u-password"
                                    required={!isEdit}
                                    optional={isEdit}
                                >
                                    Password Sementara
                                </FieldLabel>
                                <InputGroup className="bg-canvas">
                                    <InputGroupInput
                                        id="u-password"
                                        type={showPw ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Min. 8 karakter (huruf & angka)"
                                        className="!bg-canvas py-2"
                                    />
                                    <InputGroupAddon align="inline-end" className="pr-2">
                                        <InputGroupButton
                                            type="button"
                                            size="icon-xs"
                                            variant="ghost"
                                            onClick={toggleShowPassword}
                                            aria-label={
                                                showPw ? 'Sembunyikan password' : 'Tampilkan password'
                                            }
                                            className="text-text-muted hover:text-text-primary"
                                        >
                                            {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </InputGroupButton>
                                    </InputGroupAddon>
                                </InputGroup>
                                {(password.length > 0 || !isEdit) ? (
                                    <PasswordStrengthIndicator password={password} />
                                ) : null}
                                {isEdit ? (
                                    <FieldDescription className="text-xs text-text-muted">
                                        Kosongkan jika tidak ingin mereset password.
                                    </FieldDescription>
                                ) : null}
                            </Field>
                        )}

                        {/* Permission Override (accordion) */}
                        {roleId && (
                            <div className="border border-border-base rounded-lg overflow-hidden">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={toggleShowOverride}
                                    className="flex items-center justify-between w-full h-11 px-4 rounded-none text-sm font-medium text-text-primary hover:bg-canvas"
                                >
                                    <div className="flex items-center gap-2">
                                        <span>Izin Kustom</span>
                                        {overrideCount > 0 && (
                                            <span className="font-mono tabular-nums text-xs px-2 py-0.5 rounded-full bg-primary-light text-primary font-semibold">
                                                {overrideCount}
                                            </span>
                                        )}
                                    </div>
                                    {showOverride ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                </Button>
                                {showOverride && (
                                    <div className="p-4 border-t border-border-base">
                                        <FieldDescription className="text-xs text-text-muted mb-3">
                                            Mengesampingkan izin bawaan role khusus untuk user ini.
                                        </FieldDescription>
                                        <PermissionMatrix
                                            permissions={basePerms}
                                            onChange={() => {}}
                                            overrides={overrides}
                                            onOverrideChange={handleOverrideChange}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                    </FieldGroup>
                </div>

                {/* Footer */}
                <DrawerFooter className="flex-row justify-end gap-2 px-4 py-3.5 sm:px-6 sm:py-4 border-t border-border-base flex-shrink-0">
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={onClose}
                        className="flex-1 sm:flex-initial h-10 px-4 border-border-base bg-surface text-text-primary hover:bg-canvas"
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        size="lg"
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex-1 sm:flex-initial h-10 px-4 bg-primary text-white hover:bg-primary-hover font-semibold"
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={16} className="animate-spin" />
                                <span>Menyimpan...</span>
                            </>
                        ) : isEdit ? (
                            'Simpan Perubahan'
                        ) : credentialMode === 'activation_email' ? (
                            'Buat & Kirim Aktivasi'
                        ) : (
                            'Buat Akun'
                        )}
                    </Button>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
});

UserFormModal.displayName = 'UserFormModal';
export default UserFormModal;
