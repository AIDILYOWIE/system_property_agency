<?php

namespace App\Http\Requests\User;

use App\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;

class StoreUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('email')) {
            $this->merge([
                'email' => strtolower(trim((string) $this->input('email'))),
            ]);
        }
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $credentialMode = $this->input('credential_mode', 'activation_email');

        $rules = [
            'name'                 => ['required', 'string', 'max:255'],
            'email'                => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone'                => ['required', 'string', 'max:20'],
            'role_id'              => ['required', 'exists:roles,id'],
            'status'               => ['required', 'in:active,suspended'],
            'credential_mode'      => ['nullable', 'in:activation_email,temporary_password'],
            'permission_overrides' => ['nullable', 'array'],
        ];

        if ($credentialMode === 'temporary_password') {
            $rules['password'] = PasswordPolicy::rules(confirmed: false);
        }

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required'     => 'Nama lengkap wajib diisi.',
            'email.required'    => 'Email wajib diisi.',
            'email.email'       => 'Format email tidak valid.',
            'email.unique'      => 'Email sudah digunakan oleh akun lain.',
            'phone.required'    => 'Nomor WhatsApp wajib diisi.',
            'role_id.required'  => 'Role wajib dipilih.',
            ...PasswordPolicy::messages('password', 'Temporary password wajib diisi.'),
        ];
    }
}
