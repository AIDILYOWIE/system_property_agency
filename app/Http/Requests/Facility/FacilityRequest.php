<?php

namespace App\Http\Requests\Facility;

use Illuminate\Foundation\Http\FormRequest;

class FacilityRequest extends FormRequest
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
        return [
            'category'  => ['required', 'string', 'max:100'],
            'name'      => ['required', 'string', 'max:100'],
            'icon_name' => ['required', 'string', 'max:100'],
        ];
    }
}
