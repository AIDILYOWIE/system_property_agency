import { memo, useCallback, useRef, type FormEventHandler } from 'react';
import { useForm } from '@inertiajs/react';
import { Check, KeyRound, Loader2, Lock } from 'lucide-react';
import SectionCard from '@/Components/SectionCard';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from '@/Components/ui/input-group';

type PasswordFieldName = 'current_password' | 'password' | 'password_confirmation';

interface PasswordFieldConfig {
    name: PasswordFieldName;
    label: string;
    autoComplete: string;
    placeholder: string;
}

const PASSWORD_FIELDS: readonly PasswordFieldConfig[] = [
    {
        name: 'current_password',
        label: 'Password Saat Ini',
        autoComplete: 'current-password',
        placeholder: 'Masukkan password saat ini',
    },
    {
        name: 'password',
        label: 'Password Baru',
        autoComplete: 'new-password',
        placeholder: 'Minimal 8 karakter',
    },
    {
        name: 'password_confirmation',
        label: 'Konfirmasi Password Baru',
        autoComplete: 'new-password',
        placeholder: 'Ulangi password baru',
    },
];

const UpdatePasswordForm = memo(function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const inputRefs = useRef<Partial<Record<PasswordFieldName, HTMLInputElement | null>>>({});

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();

            put(route('password.update'), {
                preserveScroll: true,
                onSuccess: () => reset(),
                onError: (err) => {
                    if (err.password) {
                        reset('password', 'password_confirmation');
                        inputRefs.current.password?.focus();
                    }

                    if (err.current_password) {
                        reset('current_password');
                        inputRefs.current.current_password?.focus();
                    }
                },
            });
        },
        [put, reset],
    );

    return (
        <SectionCard
            icon={<KeyRound size={18} />}
            title="Ubah Password"
            subtitle="Gunakan kata sandi yang kuat untuk keamanan akun"
            className={className}
        >
            <form onSubmit={updatePassword} className="space-y-4">
                <FieldGroup className="gap-4">
                    {PASSWORD_FIELDS.map(({ name, label, autoComplete, placeholder }) => {
                        const fieldError = errors[name];
                        return (
                            <Field key={name} data-invalid={Boolean(fieldError)}>
                                <FieldLabel htmlFor={name} required>
                                    {label}
                                </FieldLabel>
                                <InputGroup className="bg-canvas">
                                    <InputGroupAddon align="inline-start" className="pl-3">
                                        <Lock size={16} aria-hidden="true" />
                                    </InputGroupAddon>
                                    <InputGroupInput
                                        id={name}
                                        ref={(el) => {
                                            inputRefs.current[name] = el;
                                        }}
                                        value={data[name]}
                                        onChange={(e) => setData(name, e.target.value)}
                                        type="password"
                                        autoComplete={autoComplete}
                                        placeholder={placeholder}
                                        aria-invalid={Boolean(fieldError)}
                                        className="!bg-canvas py-2.5"
                                    />
                                </InputGroup>
                                {fieldError ? (
                                    <FieldError className="text-xs font-medium text-danger">
                                        {fieldError}
                                    </FieldError>
                                ) : null}
                            </Field>
                        );
                    })}
                </FieldGroup>

                <div className="flex items-center gap-3 pt-2">
                    <Button
                        type="submit"
                        disabled={processing}
                        className="h-10 bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
                    >
                        {processing ? (
                            <>
                                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                                <span>Menyimpan...</span>
                            </>
                        ) : (
                            <span>Simpan Password</span>
                        )}
                    </Button>

                    {recentlySuccessful ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                            <Check size={14} aria-hidden="true" />
                            Tersimpan
                        </span>
                    ) : null}
                </div>
            </form>
        </SectionCard>
    );
});

UpdatePasswordForm.displayName = 'UpdatePasswordForm';
export default UpdatePasswordForm;
