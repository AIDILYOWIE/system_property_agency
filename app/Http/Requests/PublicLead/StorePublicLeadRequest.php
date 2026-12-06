<?php

namespace App\Http\Requests\PublicLead;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePublicLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the public lead capture request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return self::payloadRules();
    }

    /**
     * Validation rule set executed after honeypot and rate-limit guards.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public static function payloadRules(): array
    {
        return [
            'fullName'    => ['required', 'string', 'max:255'],
            'phone'       => ['required', 'string', 'max:20'],
            'email'       => ['nullable', 'email', 'max:255'],
            'property_id' => [
                'required',
                'uuid',
                Rule::exists('properties', 'id')->where('visibility', 'published'),
            ],
            'source'      => ['nullable', 'string', 'max:100'],
            'utm_source'  => ['nullable', 'string', 'max:255'],
            'utm_medium'  => ['nullable', 'string', 'max:255'],
            'referrer'    => ['nullable', 'string', 'max:2000'],
        ];
    }
}
