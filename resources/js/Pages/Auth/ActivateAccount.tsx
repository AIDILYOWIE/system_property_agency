import { useState, useCallback, type FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail, User as UserIcon } from 'lucide-react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Button } from '@/Components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';

interface ActivateAccountProps {
    valid: boolean;
    userName: string;
    userEmail: string;
    postUrl: string;
}

export default function ActivateAccount({
    valid,
    userName,
    userEmail,
    postUrl,
}: ActivateAccountProps) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    const togglePassword = useCallback(() => {
        setShowPassword((prev) => !prev);
    }, []);

    const toggleConfirmPassword = useCallback(() => {
        setShowConfirmPassword((prev) => !prev);
    }, []);

    const submit: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();
            post(postUrl, {
                onFinish: () => reset('password', 'password_confirmation'),
            });
        },
        [post, postUrl, reset],
    );

    if (!valid) {
        return (
            <GuestLayout
                title="Tautan Aktivasi Tidak Berlaku"
                subtitle="Tautan aktivasi ini sudah pernah digunakan atau telah melewati batas waktu 72 jam."
            >
                <Head title="Tautan Aktivasi Kedaluwarsa" />

                <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 px-3.5 py-3 text-sm text-danger"
                >
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <div>
                        <p className="font-medium">Aktivasi tidak dapat dilanjutkan</p>
                        <p className="text-xs mt-1 opacity-90">
                            Silakan hubungi Owner atau Administrator untuk menekan tombol{' '}
                            <strong>"Kirim Ulang Aktivasi"</strong> pada menu Settings → Users.
                        </p>
                    </div>
                </div>

                <Link
                    href={route('login')}
                    className="w-full h-10 inline-flex items-center justify-center rounded-lg border border-border-base bg-surface text-sm font-medium text-text-primary hover:bg-canvas transition-colors"
                >
                    Kembali ke Halaman Login
                </Link>
            </GuestLayout>
        );
    }

    return (
        <GuestLayout
            title="Aktivasi Akun & Buat Password"
            subtitle="Verifikasi email Anda dan buat password untuk masuk ke dashboard."
        >
            <Head title="Aktivasi Akun" />

            {/* Account Summary Banner */}
            <div className="mb-5 rounded-lg border border-primary/20 bg-primary-light p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <CheckCircle2 size={14} className="flex-shrink-0" aria-hidden="true" />
                    <span>Email Terkonfirmasi</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-text-primary">
                    <UserIcon size={13} className="text-text-secondary flex-shrink-0" />
                    <span className="font-medium">{userName}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-text-secondary">
                    <Mail size={13} className="flex-shrink-0" />
                    <span>{userEmail}</span>
                </div>
            </div>

            <form onSubmit={submit} noValidate>
                <FieldGroup>
                    {/* New Password */}
                    <Field data-invalid={Boolean(errors.password)}>
                        <FieldLabel htmlFor="password" required>
                            Password Baru
                        </FieldLabel>
                        <InputGroup className="bg-canvas">
                            <InputGroupAddon align="inline-start" className="pl-3">
                                <Lock size={16} aria-hidden="true" />
                            </InputGroupAddon>
                            <InputGroupInput
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                autoComplete="new-password"
                                autoFocus
                                required
                                placeholder="Min. 8 karakter (huruf & angka)"
                                aria-invalid={Boolean(errors.password)}
                                onChange={(e) => setData('password', e.target.value)}
                                className="!bg-canvas py-2.5"
                            />
                            <InputGroupAddon align="inline-end" className="pr-2.5">
                                <InputGroupButton
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    onClick={togglePassword}
                                    aria-label={
                                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                                    }
                                    className="text-text-muted hover:text-text-primary"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </InputGroupButton>
                            </InputGroupAddon>
                        </InputGroup>
                        {errors.password ? (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password}
                            </FieldError>
                        ) : (
                            <FieldDescription className="text-xs text-text-muted">
                                Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.
                            </FieldDescription>
                        )}
                    </Field>

                    {/* Confirm Password */}
                    <Field data-invalid={Boolean(errors.password_confirmation)}>
                        <FieldLabel htmlFor="password_confirmation" required>
                            Konfirmasi Password
                        </FieldLabel>
                        <InputGroup className="bg-canvas">
                            <InputGroupAddon align="inline-start" className="pl-3">
                                <Lock size={16} aria-hidden="true" />
                            </InputGroupAddon>
                            <InputGroupInput
                                id="password_confirmation"
                                type={showConfirmPassword ? 'text' : 'password'}
                                name="password_confirmation"
                                value={data.password_confirmation}
                                autoComplete="new-password"
                                required
                                placeholder="Ulangi password baru"
                                aria-invalid={Boolean(errors.password_confirmation)}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="!bg-canvas py-2.5"
                            />
                            <InputGroupAddon align="inline-end" className="pr-2.5">
                                <InputGroupButton
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    onClick={toggleConfirmPassword}
                                    aria-label={
                                        showConfirmPassword
                                            ? 'Sembunyikan konfirmasi password'
                                            : 'Tampilkan konfirmasi password'
                                    }
                                    className="text-text-muted hover:text-text-primary"
                                >
                                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </InputGroupButton>
                            </InputGroupAddon>
                        </InputGroup>
                        {errors.password_confirmation && (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password_confirmation}
                            </FieldError>
                        )}
                    </Field>

                    <Button
                        type="submit"
                        size="lg"
                        disabled={processing}
                        className="w-full h-10 bg-primary text-white hover:bg-primary-hover font-medium"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Mengaktifkan Akun...</span>
                            </>
                        ) : (
                            <span>Aktifkan Akun & Masuk Dashboard</span>
                        )}
                    </Button>
                </FieldGroup>
            </form>
        </GuestLayout>
    );
}
