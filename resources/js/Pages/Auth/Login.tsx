import { useCallback, useEffect, useRef, useState, type FormEventHandler } from 'react';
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

interface LoginLockout {
    seconds: number;
    email?: string | null;
}

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
    lockout?: LoginLockout | null;
}

const LOCKOUT_SECONDS_PATTERN = /(?:dalam|in)\s+(\d+)\s+(?:detik|seconds)/i;

function parseLockoutSeconds(message?: string): number {
    if (!message) {
        return 0;
    }

    const match = LOCKOUT_SECONDS_PATTERN.exec(message);
    if (!match) {
        return 0;
    }

    const parsed = Number.parseInt(match[1], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export default function Login({ status, canResetPassword, lockout = null }: LoginProps) {
    const { flash } = usePage<PageProps>().props;
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        email: lockout?.email ?? '',
        password: '',
        remember: false,
    });

    const initialLockoutSeconds =
        lockout && lockout.seconds > 0
            ? lockout.seconds
            : parseLockoutSeconds(errors.email);

    const [lockoutDeadline, setLockoutDeadline] = useState<number | null>(() =>
        initialLockoutSeconds > 0 ? Date.now() + initialLockoutSeconds * 1000 : null,
    );
    const [remainingSeconds, setRemainingSeconds] = useState<number>(initialLockoutSeconds);

    const lastHandledLockoutRef = useRef<LoginLockout | null | undefined>(lockout);
    const lastHandledErrorRef = useRef<string | undefined>(errors.email);

    useEffect(() => {
        const lockoutChanged = lockout !== lastHandledLockoutRef.current;
        const errorChanged = errors.email !== lastHandledErrorRef.current;

        if (!lockoutChanged && !errorChanged) {
            return;
        }

        if (lockoutChanged) {
            lastHandledLockoutRef.current = lockout;
        }
        if (errorChanged) {
            lastHandledErrorRef.current = errors.email;
        }

        const parsedErrorSeconds = parseLockoutSeconds(errors.email);
        const nextSeconds =
            lockoutChanged && lockout && lockout.seconds > 0
                ? lockout.seconds
                : errorChanged && parsedErrorSeconds > 0
                  ? parsedErrorSeconds
                  : 0;

        if (nextSeconds > 0) {
            setLockoutDeadline(Date.now() + nextSeconds * 1000);
            setRemainingSeconds(nextSeconds);
            return;
        }

        if (lockoutChanged && lockout === null && parsedErrorSeconds === 0) {
            setLockoutDeadline(null);
            setRemainingSeconds(0);
        }
    }, [lockout, errors.email]);

    useEffect(() => {
        if (lockoutDeadline === null) {
            return;
        }

        const syncRemainingTime = () => {
            const nextRemaining = Math.max(0, Math.ceil((lockoutDeadline - Date.now()) / 1000));

            if (nextRemaining <= 0) {
                setLockoutDeadline(null);
                setRemainingSeconds(0);
                clearErrors('email');
                return;
            }

            setRemainingSeconds((prev) => (prev === nextRemaining ? prev : nextRemaining));
        };

        syncRemainingTime();
        const intervalId = window.setInterval(syncRemainingTime, 250);

        return () => window.clearInterval(intervalId);
    }, [lockoutDeadline, clearErrors]);

    const isLockedOut = remainingSeconds > 0;
    const isFormDisabled = processing || isLockedOut;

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

            if (processing || isLockedOut) {
                return;
            }

            post(route('login'), {
                onFinish: () => reset('password'),
            });
        },
        [processing, isLockedOut, post, reset],
    );

    const flashError = flash?.error;
    const flashSuccess = status || flash?.success;
    const hasEmailError = Boolean(errors.email) || isLockedOut;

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
                    <Field data-invalid={hasEmailError}>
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
                                disabled={isFormDisabled}
                                placeholder="nama@chrisproperty.com"
                                aria-invalid={hasEmailError}
                                onChange={(e) => setData('email', e.target.value)}
                                className="!bg-canvas py-2.5 disabled:cursor-not-allowed"
                            />
                        </InputGroup>
                        {hasEmailError && (
                            <FieldError
                                aria-live={isLockedOut ? 'polite' : undefined}
                                className="text-xs font-medium text-danger"
                            >
                                {isLockedOut ? (
                                    <>
                                        Terlalu banyak percobaan. Coba lagi dalam{' '}
                                        <span className="tabular-nums">{remainingSeconds}</span> detik.
                                    </>
                                ) : (
                                    errors.email
                                )}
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
                                disabled={isFormDisabled}
                                placeholder="Masukkan password"
                                aria-invalid={Boolean(errors.password)}
                                onChange={(e) => setData('password', e.target.value)}
                                className="!bg-canvas py-2.5 disabled:cursor-not-allowed"
                            />
                            <InputGroupAddon align="inline-end" className="pr-2.5">
                                <InputGroupButton
                                    type="button"
                                    size="icon-xs"
                                    variant="ghost"
                                    disabled={isFormDisabled}
                                    onClick={togglePassword}
                                    aria-label={
                                        showPassword ? 'Sembunyikan password' : 'Tampilkan password'
                                    }
                                    className="text-text-muted hover:text-text-primary disabled:cursor-not-allowed"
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
                                disabled={isFormDisabled}
                                onCheckedChange={handleRememberChange}
                            />
                            <Label
                                htmlFor="remember"
                                className={`text-sm font-normal text-text-secondary ${
                                    isFormDisabled
                                        ? 'cursor-not-allowed opacity-50'
                                        : 'cursor-pointer'
                                }`}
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
                        disabled={isFormDisabled}
                        className="w-full h-10 bg-primary text-white hover:bg-primary-hover font-medium disabled:cursor-not-allowed"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Memproses...</span>
                            </>
                        ) : isLockedOut ? (
                            <span className="tabular-nums">Coba lagi dalam {remainingSeconds} detik</span>
                        ) : (
                            <span>Masuk</span>
                        )}
                    </Button>
                </FieldGroup>
            </form>
        </GuestLayout>
    );
}
