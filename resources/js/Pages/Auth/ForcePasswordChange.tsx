import { useState, useCallback, type FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { AlertTriangle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import GuestLayout from '@/Layouts/GuestLayout';
import PasswordStrengthIndicator from '@/Components/PasswordStrengthIndicator';
import { Button } from '@/Components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';

interface ForcePasswordChangeProps {
    userName: string;
    userEmail: string;
}

export default function ForcePasswordChange({
    userName,
    userEmail,
}: ForcePasswordChangeProps) {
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
            post(route('account.force-password.update'), {
                onFinish: () => reset('password', 'password_confirmation'),
            });
        },
        [post, reset],
    );

    return (
        <GuestLayout
            title="Wajib Ganti Password"
            subtitle={`Halo ${userName}, Anda login menggunakan Temporary Password. Buat password pribadi Anda sebelum mengakses dashboard.`}
        >
            <Head title="Ganti Password" />

            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-amber-800">
                <AlertTriangle size={15} className="mt-0.5 flex-shrink-0 text-warning" aria-hidden="true" />
                <span>
                    Akun <strong>{userEmail}</strong> memerlukan password baru untuk menjaga keamanan akses internal.
                </span>
            </div>

            <form onSubmit={submit} noValidate>
                <FieldGroup>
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
                        <PasswordStrengthIndicator password={data.password} />
                        {errors.password ? (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password}
                            </FieldError>
                        ) : (
                            <FieldDescription className="text-xs text-text-muted">
                                Password baru tidak boleh sama dengan Temporary Password.
                            </FieldDescription>
                        )}
                    </Field>

                    <Field data-invalid={Boolean(errors.password_confirmation)}>
                        <FieldLabel htmlFor="password_confirmation" required>
                            Konfirmasi Password Baru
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
                                <span>Menyimpan Password...</span>
                            </>
                        ) : (
                            <span>Simpan Password & Lanjutkan</span>
                        )}
                    </Button>

                    <div className="text-center">
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="text-xs text-text-muted hover:text-danger transition-colors"
                        >
                            Keluar dari akun
                        </Link>
                    </div>
                </FieldGroup>
            </form>
        </GuestLayout>
    );
}
