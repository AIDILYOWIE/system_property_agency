import { memo, useMemo } from 'react';
import { Check, Circle } from 'lucide-react';
import { evaluatePassword } from '@/lib/password';
import { cn } from '@/lib/utils';

const BAR_COLORS: Record<0 | 1 | 2 | 3, string> = {
    0: 'bg-border-base',
    1: 'bg-danger',
    2: 'bg-warning',
    3: 'bg-primary',
};

const LABEL_COLORS: Record<0 | 1 | 2 | 3, string> = {
    0: 'text-text-muted',
    1: 'text-danger',
    2: 'text-amber-700',
    3: 'text-primary',
};

interface PasswordStrengthIndicatorProps {
    password: string;
    className?: string;
}

/**
 * Compact visual password strength indicator and requirement checklist
 * aligned with DESIGN.md color tokens and US 6.2/6.3/6.4 password policy.
 */
const PasswordStrengthIndicator = memo(function PasswordStrengthIndicator({
    password,
    className,
}: PasswordStrengthIndicatorProps) {
    const evalResult = useMemo(() => evaluatePassword(password), [password]);
    const hasInput = password.length > 0;
    const hasLetterAndDigit = evalResult.hasLetter && evalResult.hasDigit;

    const checks = useMemo(
        () => [
            { key: 'length', label: 'Min. 8 karakter', met: evalResult.hasMinLength },
            { key: 'mix', label: 'Huruf & angka', met: hasLetterAndDigit },
        ],
        [evalResult.hasMinLength, hasLetterAndDigit],
    );

    return (
        <div className={cn('space-y-2 pt-1', className)}>
            {hasInput ? (
                <div className="flex items-center gap-2">
                    <div className="grid flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
                        {[1, 2, 3].map((step) => (
                            <div
                                key={step}
                                className={cn(
                                    'h-1.5 rounded-full transition-colors duration-200',
                                    evalResult.score >= step
                                        ? BAR_COLORS[evalResult.score]
                                        : 'bg-border-base',
                                )}
                            />
                        ))}
                    </div>
                    <span
                        className={cn(
                            'text-xs font-medium whitespace-nowrap',
                            LABEL_COLORS[evalResult.score],
                        )}
                    >
                        {evalResult.label}
                    </span>
                </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                {checks.map(({ key, label, met }) => (
                    <span
                        key={key}
                        className={cn(
                            'inline-flex items-center gap-1 text-xs transition-colors',
                            met ? 'font-medium text-primary' : 'text-text-muted',
                        )}
                    >
                        {met ? (
                            <Check size={12} className="flex-shrink-0" aria-hidden="true" />
                        ) : (
                            <Circle size={10} className="flex-shrink-0" aria-hidden="true" />
                        )}
                        {label}
                    </span>
                ))}
            </div>
        </div>
    );
});

PasswordStrengthIndicator.displayName = 'PasswordStrengthIndicator';
export default PasswordStrengthIndicator;
