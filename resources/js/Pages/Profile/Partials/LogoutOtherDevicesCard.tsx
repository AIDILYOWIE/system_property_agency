import { memo, useCallback, useRef, useState, type FormEventHandler } from 'react';
import { useForm } from '@inertiajs/react';
import {
    Clock,
    Eye,
    EyeOff,
    Globe,
    Loader2,
    Lock,
    LogOut,
    ShieldAlert,
} from 'lucide-react';
import SectionCard from '@/Components/SectionCard';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';

function formatLoginDateTime(iso?: string | null): string {
    if (!iso) return 'Belum tercatat';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Belum tercatat';
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

interface LogoutOtherDevicesCardProps {
    lastLoginAt?: string | null;
    lastLoginIp?: string | null;
    activeSessionsCount?: number;
}

/**
 * Security session control card allowing authenticated users to review their
 * latest login audit timestamp/IP and terminate sessions on other devices (US 6.4).
 */
const LogoutOtherDevicesCard = memo(function LogoutOtherDevicesCard({
    lastLoginAt,
    lastLoginIp,
    activeSessionsCount = 1,
}: LogoutOtherDevicesCardProps) {
    const [dialogOpen, setDialogOpen] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const passwordRef = useRef<HTMLInputElement>(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        current_password: '',
    });

    const handleOpen = useCallback(() => {
        clearErrors();
        reset();
        setShowPassword(false);
        setDialogOpen(true);
    }, [clearErrors, reset]);

    const handleDialogChange = useCallback(
        (isOpen: boolean) => {
            setDialogOpen(isOpen);
            if (!isOpen) {
                clearErrors();
                reset();
                setShowPassword(false);
            }
        },
        [clearErrors, reset],
    );

    const toggleShowPassword = useCallback(() => {
        setShowPassword((prev) => !prev);
    }, []);

    const handleSubmit: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();

            post(route('profile.logout-other-devices'), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setDialogOpen(false);
                },
                onError: () => {
                    passwordRef.current?.focus();
                },
            });
        },
        [post, reset],
    );

    return (
        <SectionCard
            icon={<ShieldAlert size={18} />}
            title="Sesi & Keamanan"
            subtitle="Putuskan sesi login pada browser atau perangkat lain"
            action={
                <span className="inline-flex items-center rounded-full border border-border-base bg-canvas px-2.5 py-1 font-mono text-xs font-medium text-text-secondary tabular-nums">
                    {activeSessionsCount} sesi
                </span>
            }
        >
            {/* Last Login Summary */}
            <div className="mb-4 space-y-2.5 rounded-xl border border-border-base bg-canvas p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-text-secondary">
                        <Clock size={13} aria-hidden="true" />
                        Login Terakhir
                    </span>
                    <span className=" font-medium text-text-primary tabular-nums">
                        {formatLoginDateTime(lastLoginAt)}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-text-secondary">
                        <Globe size={13} aria-hidden="true" />
                        Alamat IP
                    </span>
                    <span className=" font-medium text-text-primary tabular-nums">
                        {lastLoginIp || '—'}
                    </span>
                </div>
            </div>

            <p className="mb-4 text-xs leading-relaxed text-text-secondary">
                Gunakan aksi ini jika Anda lupa keluar di perangkat lain atau perangkat hilang.
                Perangkat yang sedang Anda pakai saat ini akan tetap masuk.
            </p>

            <Button
                type="button"
                variant="outline"
                onClick={handleOpen}
                className="h-10 w-full justify-center gap-2 border-danger/30 bg-surface text-danger hover:bg-danger/10 hover:text-danger"
            >
                <LogOut size={16} aria-hidden="true" />
                <span>Keluar dari Semua Perangkat</span>
            </Button>

            <AlertDialog open={dialogOpen} onOpenChange={handleDialogChange}>
                <AlertDialogContent className="border border-border-base bg-surface shadow-dropdown sm:max-w-md">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <AlertDialogHeader>
                            <AlertDialogTitle className="text-base font-bold text-text-primary">
                                Keluar dari Semua Perangkat Lain?
                            </AlertDialogTitle>
                            <AlertDialogDescription className="text-xs leading-relaxed text-text-secondary">
                                Masukkan password Anda saat ini untuk menghentikan seluruh sesi aktif
                                di browser dan perangkat lain.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <Field data-invalid={Boolean(errors.current_password)}>
                            <FieldLabel htmlFor="logout_devices_password" required>
                                Password Saat Ini
                            </FieldLabel>
                            <InputGroup className="bg-canvas">
                                <InputGroupAddon align="inline-start" className="pl-3">
                                    <Lock size={16} aria-hidden="true" />
                                </InputGroupAddon>
                                <InputGroupInput
                                    id="logout_devices_password"
                                    ref={passwordRef}
                                    type={showPassword ? 'text' : 'password'}
                                    value={data.current_password}
                                    onChange={(e) => setData('current_password', e.target.value)}
                                    autoComplete="current-password"
                                    autoFocus
                                    required
                                    placeholder="Konfirmasi dengan password Anda"
                                    aria-invalid={Boolean(errors.current_password)}
                                    className="!bg-canvas py-2.5"
                                />
                                <InputGroupAddon align="inline-end" className="pr-2.5">
                                    <InputGroupButton
                                        type="button"
                                        size="icon-xs"
                                        variant="ghost"
                                        onClick={toggleShowPassword}
                                        aria-label={
                                            showPassword
                                                ? 'Sembunyikan password'
                                                : 'Tampilkan password'
                                        }
                                        className="text-text-muted hover:text-text-primary"
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </InputGroupButton>
                                </InputGroupAddon>
                            </InputGroup>
                            {errors.current_password ? (
                                <FieldError className="text-xs font-medium text-danger">
                                    {errors.current_password}
                                </FieldError>
                            ) : null}
                        </Field>

                        <AlertDialogFooter>
                            <AlertDialogCancel
                                type="button"
                                disabled={processing}
                                className="border-border-base bg-surface text-text-primary hover:bg-canvas"
                            >
                                Batal
                            </AlertDialogCancel>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="bg-danger text-white hover:bg-danger/90"
                            >
                                {processing ? (
                                    <>
                                        <Loader2
                                            size={15}
                                            className="animate-spin"
                                            aria-hidden="true"
                                        />
                                        <span>Memproses...</span>
                                    </>
                                ) : (
                                    <span>Hentikan</span>
                                )}
                            </Button>
                        </AlertDialogFooter>
                    </form>
                </AlertDialogContent>
            </AlertDialog>
        </SectionCard>
    );
});

LogoutOtherDevicesCard.displayName = 'LogoutOtherDevicesCard';
export default LogoutOtherDevicesCard;
