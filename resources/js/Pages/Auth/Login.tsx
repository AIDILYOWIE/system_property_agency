import { useState, useCallback, type FormEventHandler } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from '@/Components/ui/input-group';
import { Label } from '@/Components/ui/label';
import { Switch } from '@/Components/ui/switch';
import type { PageProps } from '@/types';

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const { flash } = usePage<PageProps>().props;
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const togglePassword = useCallback(() => {
        setShowPassword((prev) => !prev);
    }, []);

    const handleRememberChange = useCallback(
        (checked: boolean) => {
            setData('remember', Boolean(checked));
        },
        [setData],
    );

    const submit: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();

            post(route('login'), {
                onFinish: () => reset('password'),
            });
        },
        [post, reset],
    );

    const flashError = flash?.error;
    const flashSuccess = status || flash?.success;

    return (
        <GuestLayout
            title="Masuk ke Dashboard"
            subtitle="Gunakan akun internal agensi Anda untuk melanjutkan."
        >
            <Head title="Log in" />

            {/* Status / Flash Banners */}
            {flashSuccess && (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary-light px-3.5 py-2.5 text-sm text-primary"
                >
                    <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{flashSuccess}</span>
                </div>
            )}

            {flashError && (
                <div
                    role="alert"
                    className="mb-5 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
                >
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{flashError}</span>
                </div>
            )}

            <form onSubmit={submit} noValidate>
                <FieldGroup>
                    {/* Email */}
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
                                autoComplete="email"
                                autoFocus
                                required
                                placeholder="nama@chrisproperty.com"
                                aria-invalid={Boolean(errors.email)}
                                onChange={(e) => setData('email', e.target.value)}
                                className="!bg-canvas py-2.5"
                            />
                        </InputGroup>
                        {errors.email && (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.email}
                            </FieldError>
                        )}
                    </Field>

                    {/* Password */}
                    <Field data-invalid={Boolean(errors.password)}>
                        <FieldLabel htmlFor="password" required>
                            Password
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
                                autoComplete="current-password"
                                required
                                placeholder="Masukkan password"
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
                        {errors.password && (
                            <FieldError className="text-xs font-medium text-danger">
                                {errors.password}
                            </FieldError>
                        )}
                    </Field>

                    {/* Remember Me Switch & Forgot Password */}
                    <div className="flex items-center justify-between pt-0.5">
                        <div className="flex items-center gap-2.5">
                            <Switch
                                id="remember"
                                name="remember"
                                checked={data.remember}
                                onCheckedChange={handleRememberChange}
                            />
                            <Label
                                htmlFor="remember"
                                className="text-sm font-normal text-text-secondary cursor-pointer"
                            >
                                Ingat Saya
                            </Label>
                        </div>

                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="text-sm font-medium text-primary hover:text-primary-hover transition-colors focus:outline-none focus-visible:underline"
                            >
                                Lupa Password?
                            </Link>
                        )}
                    </div>

                    {/* Primary CTA Button */}
                    <Button
                        type="submit"
                        size="lg"
                        disabled={processing}
                        className="w-full h-10 bg-primary text-white hover:bg-primary-hover font-medium"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Memproses...</span>
                            </>
                        ) : (
                            <span>Masuk</span>
                        )}
                    </Button>
                </FieldGroup>
            </form>
        </GuestLayout>
    );
}
