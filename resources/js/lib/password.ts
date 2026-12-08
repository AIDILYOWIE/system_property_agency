const LETTER_REGEX = /[a-zA-Z]/;
const DIGIT_REGEX = /\d/;
const LOWER_REGEX = /[a-z]/;
const UPPER_REGEX = /[A-Z]/;
const SYMBOL_REGEX = /[^a-zA-Z0-9]/;

export interface PasswordEvaluation {
    hasMinLength: boolean;
    hasLetter: boolean;
    hasDigit: boolean;
    isPolicyCompliant: boolean;
    score: 0 | 1 | 2 | 3;
    label: 'Lemah' | 'Sedang' | 'Kuat';
}

/**
 * Evaluates password complexity and policy compliance (min 8 chars + letter + digit).
 */
export function evaluatePassword(password: string): PasswordEvaluation {
    const hasMinLength = password.length >= 8;
    const hasLetter = LETTER_REGEX.test(password);
    const hasDigit = DIGIT_REGEX.test(password);
    const isPolicyCompliant = hasMinLength && hasLetter && hasDigit;

    if (!password) {
        return {
            hasMinLength: false,
            hasLetter: false,
            hasDigit: false,
            isPolicyCompliant: false,
            score: 0,
            label: 'Lemah',
        };
    }

    if (!isPolicyCompliant) {
        return {
            hasMinLength,
            hasLetter,
            hasDigit,
            isPolicyCompliant: false,
            score: 1,
            label: 'Lemah',
        };
    }

    const hasMixedCase = LOWER_REGEX.test(password) && UPPER_REGEX.test(password);
    const hasSymbol = SYMBOL_REGEX.test(password);
    const hasExtraComplexity =
        password.length >= 12 || hasMixedCase || hasSymbol;

    if (hasExtraComplexity && password.length >= 10) {
        return {
            hasMinLength,
            hasLetter,
            hasDigit,
            isPolicyCompliant: true,
            score: 3,
            label: 'Kuat',
        };
    }

    return {
        hasMinLength,
        hasLetter,
        hasDigit,
        isPolicyCompliant: true,
        score: 2,
        label: 'Sedang',
    };
}

export function meetsPasswordPolicy(password: string): boolean {
    return evaluatePassword(password).isPolicyCompliant;
}
