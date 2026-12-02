import { memo, useMemo } from 'react';
import {
    CheckCircle2,
    Clock,
    Lock,
    Mail,
    Phone,
    ShieldCheck,
    User as UserIcon,
    type LucideIcon,
} from 'lucide-react';
import SectionCard from '@/Components/SectionCard';
import { Field, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/Components/ui/input-group';
import { cn } from '@/lib/utils';
import type { User } from '@/types';

// ─── Module-Scope Helpers & Static Elements ───────────────────────────────────

function getInitials(name?: string): string {
    if (!name) return 'U';
    return (
        name
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase() || 'U'
    );
}

function formatPhoneDisplay(phone?: string | null): string {
    if (!phone) return '—';
    const clean = phone.replace(/\D/g, '');
    if (clean.startsWith('62') && clean.length > 2) {
        const local = clean.slice(2);
        const parts = [local.slice(0, 3), local.slice(3, 7), local.slice(7)].filter(Boolean);
        return `+62 ${parts.join('-')}`;
    }
    return phone;
}


interface IdentityFieldItem {
    id: string;
    label: string;
    value: string;
    icon: LucideIcon;
    mono?: boolean;
}

interface ProfileInformationCardProps {
    user: User;
    pendingEmail?: string | null;
}

/**
 * Displays locked identity fields (Name, Email, Phone/WA, Role) without
 * self-service mutation controls, enforcing PRD US 6.4 Rule 5.
 */
const ProfileInformationCard = memo(function ProfileInformationCard({
    user,
    pendingEmail,
}: ProfileInformationCardProps) {
    const initials = useMemo(() => getInitials(user.name), [user.name]);
    const isEmailVerified = Boolean(user.email_verified_at);

    const fields: IdentityFieldItem[] = useMemo(
        () => [
            {
                id: 'profile-full-name',
                label: 'Nama Lengkap',
                value: user.name || '—',
                icon: UserIcon,
            },
            {
                id: 'profile-email',
                label: 'Email',
                value: user.email || '—',
                icon: Mail,
            },
            {
                id: 'profile-phone',
                label: 'No. WhatsApp',
                value: formatPhoneDisplay(user.phone),
                icon: Phone,
            },
            {
                id: 'profile-role',
                label: 'Role',
                value: user.role?.name ?? 'Belum Ditentukan',
                icon: ShieldCheck,
            },
        ],
        [user.name, user.email, user.phone, user.role?.name],
    );

    return (
        <SectionCard
            icon={<UserIcon size={18} />}
            title="Informasi Profil"
            subtitle="Data identitas akun bersifat tetap"
        >
            {/* Identity Summary Row */}
            <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-border-base bg-canvas p-4">
                <div
                    className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary-light text-base font-bold text-primary select-none"
                    aria-hidden="true"
                >
                    {initials}
                </div>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-text-primary">
                        {user.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        {user.role?.name ? (
                            <span
                                className={cn(
                                    'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                                    user.is_super_admin || user.role.is_system
                                        ? 'bg-primary text-white'
                                        : 'border border-border-base bg-surface text-text-primary',
                                )}
                            >
                                {user.role.name}
                            </span>
                        ) : null}

                        {isEmailVerified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                <CheckCircle2 size={12} aria-hidden="true" />
                                Terverifikasi
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                                <Clock size={12} aria-hidden="true" />
                                Belum Terverifikasi
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Locked Read-Only Identity Fields */}
            <FieldGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {fields.map(({ id, label, value, icon: Icon, }) => (
                    <Field key={id}>
                        <FieldLabel htmlFor={id}>{label}</FieldLabel>
                        <InputGroup className="bg-canvas cursor-default">
                            <InputGroupAddon align="inline-start" className="pl-3">
                                <Icon size={16} aria-hidden="true" />
                            </InputGroupAddon>
                            <InputGroupInput
                                id={id}
                                type="text"
                                value={value}
                                readOnly
                                aria-readonly="true"
                                className={cn(
                                    '!bg-canvas py-2.5 text-text-primary cursor-default',
                                )}
                            />
                            <InputGroupAddon align="inline-end" className="pr-3">
                                <Lock
                                    size={14}
                                    className="text-text-muted"
                                    aria-hidden="true"
                                />
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>
                ))}
            </FieldGroup>

            {/* Pending Email Verification Notice (US 6.2 Rule 5) */}
            {pendingEmail ? (
                <div
                    role="status"
                    className="mt-4 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800"
                >
                    <Clock size={14} className="mt-0.5 flex-shrink-0 text-warning" aria-hidden="true" />
                    <span>
                        Menunggu verifikasi email baru: <strong>{pendingEmail}</strong>. Email
                        login lama tetap aktif hingga dikonfirmasi.
                    </span>
                </div>
            ) : null}

            {/* Policy Notice */}
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border-base bg-canvas px-4 py-3 text-xs text-text-secondary">
                <Lock size={14} className="mt-0.5 flex-shrink-0 text-text-muted" aria-hidden="true" />
                <span>
                    Identitas akun hanya dapat diperbarui oleh Owner untuk menjaga akuntabilitas
                    sistem.
                </span>
            </div>
        </SectionCard>
    );
});

ProfileInformationCard.displayName = 'ProfileInformationCard';
export default ProfileInformationCard;
