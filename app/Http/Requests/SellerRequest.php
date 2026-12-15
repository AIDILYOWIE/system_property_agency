<?php

namespace App\Http\Requests;

use App\Models\Seller;
use App\Support\Assignment;
use Illuminate\Foundation\Http\FormRequest;

class SellerRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $sellerParam = $this->route('seller');
        $currentAssigneeId = $sellerParam instanceof Seller
            ? $sellerParam->assigned_to_user_id
            : ($sellerParam ? Seller::whereKey($sellerParam)->value('assigned_to_user_id') : null);

        return [
            'name' => 'required|string|max:255',
            'phone' => 'required|string|max:255',    // DB uniqueness is enforced strictly inside SellerService
            'email' => 'nullable|email|max:255',
            'source' => 'required|string|max:255',
            'notes' => 'nullable|string',
            'assigned_to_user_id' => Assignment::activeUserRule($currentAssigneeId),
            'assigned_to_role_id' => Assignment::roleRule(),
        ];
    }
}
