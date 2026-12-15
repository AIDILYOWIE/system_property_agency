<?php

namespace App\Http\Requests\User;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReassignUserDataRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $sourceUserId = (string) $this->route('id');

        return [
            'target_user_id' => [
                'required',
                'uuid',
                Rule::notIn([$sourceUserId]),
                Rule::exists('users', 'id')->where('status', 'active'),
            ],
            'categories'     => ['required', 'array', 'min:1'],
            'categories.*'   => ['required', 'string', 'in:properties,sellers,customers,inquiries'],
            'suspend_source' => ['nullable', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'target_user_id.required' => 'User penerima wajib dipilih.',
            'target_user_id.uuid'     => 'Format user penerima tidak valid.',
            'target_user_id.not_in'   => 'User penerima tidak boleh sama dengan user asal.',
            'target_user_id.exists'   => 'User penerima harus merupakan akun yang berstatus active.',
            'categories.required'     => 'Pilih minimal satu kategori data untuk dipindahkan.',
            'categories.min'          => 'Pilih minimal satu kategori data untuk dipindahkan.',
            'categories.*.in'         => 'Kategori data tidak valid.',
        ];
    }
}
