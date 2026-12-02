import { useCallback, type FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import GuestLayout from '@/Layouts/GuestLayout';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/Components/ui/input-group';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();
            post(route('password.email'));
        },
        [post],
    );

    return (
        <GuestLayout
            title="Lupa Password"
            subtitle="Masukkan alamat email akun Anda untuk menerima tautan pemulihan kata sandi."
        >
            <Head title="Lupa Password" />

            {status ? (
                <div
                    role="status"
                    className="mb-5 flex items-start gap-2.5 rounded-lg border border-primary/20 bg-primary-light px-3.5 py-2.5 text-sm text-primary"
                >
                    <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    <span>{status}</span>
                </div>
            ) : null}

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
                                autoComplete="email"
                                autoFocus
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

                    <Button
                        type="submit"
                        size="lg"
                        disabled={processing}
                        className="h-10 w-full bg-primary font-medium text-white hover:bg-primary-hover"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Mengirim...</span>
                            </>
                        ) : (
                            <span>Kirim Tautan Reset Password</span>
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
