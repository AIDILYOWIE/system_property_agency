import { memo, useCallback, useRef, useState, type FormEventHandler } from 'react';
import { useForm } from '@inertiajs/react';
import { Check, Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import SectionCard from '@/Components/SectionCard';
import PasswordStrengthIndicator from '@/Components/PasswordStrengthIndicator';
import { Button } from '@/Components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/Components/ui/field';
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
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
        placeholder: 'Min. 8 karakter (huruf & angka)',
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
    const [visibleFields, setVisibleFields] = useState<Partial<Record<PasswordFieldName, boolean>>>({});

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

    const toggleVisibility = useCallback((field: PasswordFieldName) => {
        setVisibleFields((prev) => ({ ...prev, [field]: !prev[field] }));
    }, []);

    const updatePassword: FormEventHandler = useCallback(
        (e) => {
            e.preventDefault();

            put(route('password.update'), {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    setVisibleFields({});
                },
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
            subtitle="Minimal 8 karakter kombinasi huruf dan angka"
            className={className}
        >
            <form onSubmit={updatePassword} className="space-y-4">
                <FieldGroup className="gap-4">
                    {PASSWORD_FIELDS.map(({ name, label, autoComplete, placeholder }) => {
                        const fieldError = errors[name];
                        const isVisible = Boolean(visibleFields[name]);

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
                                        type={isVisible ? 'text' : 'password'}
                                        autoComplete={autoComplete}
                                        placeholder={placeholder}
                                        aria-invalid={Boolean(fieldError)}
                                        className="!bg-canvas py-2.5"
                                    />
                                    <InputGroupAddon align="inline-end" className="pr-2.5">
                                        <InputGroupButton
                                            type="button"
                                            size="icon-xs"
                                            variant="ghost"
                                            onClick={() => toggleVisibility(name)}
                                            aria-label={
                                                isVisible
                                                    ? `Sembunyikan ${label}`
                                                    : `Tampilkan ${label}`
                                            }
                                            className="text-text-muted hover:text-text-primary"
                                        >
                                            {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </InputGroupButton>
                                    </InputGroupAddon>
                                </InputGroup>

                                {name === 'password' ? (
                                    <PasswordStrengthIndicator password={data.password} />
                                ) : null}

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
                            <span>Simpan</span>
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
