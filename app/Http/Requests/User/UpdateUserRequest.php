<?php

namespace App\Http\Requests\User;

use App\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUserRequest extends FormRequest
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
        $userId = (string) $this->route('id');

        return [
            'name'                 => ['required', 'string', 'max:255'],
            'email'                => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($userId)],
            'phone'                => ['required', 'string', 'max:20'],
            'role_id'              => ['required', 'exists:roles,id'],
            'status'               => ['required', 'in:active,suspended'],
            'password'             => PasswordPolicy::rules(confirmed: false, required: false),
            'permission_overrides' => ['nullable', 'array'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required'    => 'Nama lengkap wajib diisi.',
            'email.required'   => 'Email wajib diisi.',
            'email.email'      => 'Format email tidak valid.',
            'email.unique'     => 'Email sudah digunakan oleh akun lain.',
            'phone.required'   => 'Nomor WhatsApp wajib diisi.',
            'role_id.required' => 'Role wajib dipilih.',
            ...PasswordPolicy::messages(),
        ];
    }
}
