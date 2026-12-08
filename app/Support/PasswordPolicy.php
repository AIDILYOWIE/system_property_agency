<?php

namespace App\Support;

final class PasswordPolicy
{
    public const COMPLEXITY_REGEX = '/^(?=.*[a-zA-Z])(?=.*\d).+$/';

    /**
     * Unified validation rules for passwords across User creation, Activation,
     * Reset Password, Force Password Change, and Profile Password Update (US 5.2, 6.2, 6.3, 6.4).
     *
     * @return array<int, string>
     */
    public static function rules(bool $confirmed = true, bool $required = true): array
    {
        $rules = [
            $required ? 'required' : 'nullable',
            'string',
            'min:8',
            'regex:' . self::COMPLEXITY_REGEX,
        ];

        if ($confirmed) {
            $rules[] = 'confirmed';
        }

        return $rules;
    }

    /**
     * Standardized Indonesian validation messages for password rules.
     *
     * @return array<string, string>
     */
    public static function messages(string $field = 'password', string $requiredMessage = 'Password wajib diisi.'): array
    {
        return [
            "{$field}.required"  => $requiredMessage,
            "{$field}.min"       => 'Password wajib minimal 8 karakter.',
            "{$field}.regex"     => 'Password wajib mengandung kombinasi huruf dan angka.',
            "{$field}.confirmed" => 'Konfirmasi password tidak cocok.',
        ];
    }
}
