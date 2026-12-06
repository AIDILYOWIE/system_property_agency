import { useCallback, useState, type FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import GuestLayout from '@/Layouts/GuestLayout';
import PasswordStrengthMeter from '@/Components/PasswordStrengthMeter';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';

export default function ResetPassword({
    token,
    email,
}: {
    token: string;
    email: string;
}) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email: email ?? '',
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
            post(route('password.store'), {
                onFinish: () => reset('password', 'password_confirmation'),
            });
        },
        [post, reset],
    );

    return (
        <GuestLayout
            title="Buat Password Baru"
            subtitle="Atur ulang kata sandi akun Anda. Sesi aktif di perangkat lain akan otomatis terputus."
        >
            <Head title="Reset Password" />

            <form onSubmit={submit} noValidate>
                <FieldGroup>
                    <Field data-invalid={Boolean(errors.email)}>
                        <FieldLabel htmlFor="email" required>
                            Email
                        </FieldLabel>
                        <InputGroup className="bg-canvas">
                            <InputGroupAddon align="inline-start" className="pl-3">
                                <Mail size={16} aria-hidden="true" />
                            </InputGroupAddon>
                            <InputGroupInput
                                id="email"
                                type="email"
                                name="email"
                                value={data.email}
                                autoComplete="username"
                                required
                                placeholder="nama@chrisproperty.com"
                                aria-invalid={Boolean(errors.email)}
                                onChange={(e) => setData('email', e.target.value)}
                                className="!bg-canvas py-2.5"
                            />
                        </InputGroup>
                        {errors.email ? (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.email}
                            </FieldError>
                        ) : null}
                    </Field>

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
                        <PasswordStrengthMeter password={data.password} />
                        {errors.password ? (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password}
                            </FieldError>
                        ) : null}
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
                        {errors.password_confirmation ? (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password_confirmation}
                            </FieldError>
                        ) : null}
                    </Field>

                    <Button
                        type="submit"
                        size="lg"
                        disabled={processing}
                        className="h-10 w-full bg-primary font-medium text-white hover:bg-primary-hover"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Menyimpan...</span>
                            </>
                        ) : (
                            <span>Simpan Password Baru</span>
                        )}
                    </Button>

                    <div className="text-center">
                        <Link
                            href={route('login')}
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-text-secondary transition-colors hover:text-primary"
                        >
                            <ArrowLeft size={14} aria-hidden="true" />
                            Kembali ke Login
                        </Link>
                    </div>
                </FieldGroup>
            </form>
        </GuestLayout>
    );
}
