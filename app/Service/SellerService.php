<?php

namespace App\Service;

use App\Models\Property;
use App\Models\Seller;
use App\Models\User;
use App\Support\Access;
use App\Support\Assignment;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class SellerService
{
    /**
     * Retrieve sellers visible to the current user based on role data_scope.
     *
     * @return Collection<int, Seller>
     */
    public function getAllSellers(?User $user = null): Collection
    {
        $query = Seller::with('assignedUser:id,name')->withCount([
            'properties',
            'properties as active_properties_count' => function ($subQuery) {
                $subQuery->where(function ($nested) {
                    $nested->whereNull('seller_pipeline_status')
                        ->orWhereNotIn('seller_pipeline_status', ['listed', 'rejected']);
                });
            },
        ])->latest();

        Access::scopeVisibleTo($query, $user ?? Auth::user(), 'sellers');

        return $query->get();
    }
    /**
     * Create a new seller with specific business logic.
     *
     * @param array $data
     * @return Seller
     * @throws ValidationException
     */
    public function createSeller(array $data): Seller
    {
        $cleanPhone = $this->formatPhone($data['phone'] ?? '');

        // Re-check uniqueness after formatting
        if (Seller::where('phone', $cleanPhone)->exists()) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor ini sudah terdaftar.'
            ]);
        }

        $data['phone'] = $cleanPhone;
        $data['assigned_to_user_id'] = Assignment::resolveInitialUserId(
            Auth::user(),
            $data['assigned_to_user_id'] ?? null
        );

        return Seller::create($data);
    }

    /**
     * Update an existing seller profile and assignee configuration.
     *
     * @param Seller $seller
     * @param array  $data
     * @return Seller
     * @throws ValidationException
     */
    public function updateSeller(Seller $seller, array $data): Seller
    {
        Access::authorizeRecord(Auth::user(), $seller);

        $cleanPhone = $this->formatPhone($data['phone'] ?? '');

        if (Seller::where('phone', $cleanPhone)->where('id', '!=', $seller->id)->exists()) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor ini sudah terdaftar.'
            ]);
        }

        $hasAssigneeUpdate = array_key_exists('assigned_to_user_id', $data);
        $assignedUserId = $hasAssigneeUpdate
            ? ($data['assigned_to_user_id'] ?: null)
            : $seller->assigned_to_user_id;
        $assignedRoleId = array_key_exists('assigned_to_role_id', $data)
            ? ($data['assigned_to_role_id'] ?: null)
            : $seller->assigned_to_role_id;

        $seller->update([
            'name'                => $data['name'],
            'phone'               => $cleanPhone,
            'email'               => $data['email'] ?? null,
            'source'              => $data['source'],
            'notes'               => $data['notes'] ?? null,
            'assigned_to_user_id' => $assignedUserId,
            'assigned_to_role_id' => $assignedRoleId,
        ]);

        return $seller->fresh();
    }

    /**
     * Update seller inline notes from detail view.
     */
    public function updateNotes(Seller $seller, ?string $notes): Seller
    {
        Access::authorizeRecord(Auth::user(), $seller);

        $seller->update(['notes' => $notes]);

        return $seller;
    }

    /**
     * Normalize WhatsApp phone string to canonical digits starting with 628.
     */
    private function formatPhone(?string $phone): string
    {
        $cleanPhone = preg_replace('/[^0-9]/', '', $phone ?? '');
        if (str_starts_with($cleanPhone, '08')) {
            return '628' . substr($cleanPhone, 2);
        }

        return $cleanPhone;
    }

    /**
     * Add a property (pra-listing) to a seller.
     * Auto-assigns seller_id, pipeline status, and validates duplicate.
     *
     * @param Seller $seller
     * @param array  $data
     * @return \App\Models\Property
     * @throws ValidationException
     */
    public function addProperty(Seller $seller, array $data): Property
    {
        Access::authorizeRecord(Auth::user(), $seller);

        // Duplicate check: same seller + same title
        $exists = $seller->properties()
            ->whereRaw('LOWER(title) = ?', [strtolower($data['title'])])
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'title' => 'Properti dengan judul yang sama sudah ada untuk seller ini.'
            ]);
        }

        return $seller->properties()->create([
            'title'                   => $data['title'],
            'category'                => $data['category'],
            'listing_type'            => $data['listing_type'],
            'price'                   => $data['price'] ?? null,
            'location_area'           => $data['location_area'] ?? null,
            'description'             => $data['notes'] ?? null, // Use notes as initial description
            'seller_pipeline_status'  => 'incoming',
            'status'                  => 'available',
            'visibility'              => 'draft',
            'currency'                => 'IDR',
            'assigned_to_user_id'     => Assignment::resolveInitialUserId(
                Auth::user(),
                $data['assigned_to_user_id'] ?? null,
                $seller->assigned_to_user_id
            ),
            'assigned_to_role_id'     => $data['assigned_to_role_id'] ?? $seller->assigned_to_role_id,
        ]);
    }

    /**
     * Return properties that have no seller assigned yet (seller_id IS NULL).
     *
     * @return \Illuminate\Database\Eloquent\Collection
     */
    public function getUnassignedProperties(?User $user = null)
    {
        $query = Property::whereNull('seller_id')
            ->with(['mainImage', 'assignedUser:id,name'])
            ->withCount('inquiries')
            ->latest();

        Access::scopeVisibleTo($query, $user ?? Auth::user(), 'properties');

        return $query->get();
    }

    /**
     * Assign an existing (unassigned) property to a seller.
     * Sets seller_id and seller_pipeline_status = 'incoming'.
     *
     * @param Seller $seller
     * @param Property $property
     * @return Property
     */
    public function assignProperty(Seller $seller, Property $property): Property
    {
        $actor = Auth::user();
        Access::authorizeRecord($actor, $seller);
        Access::authorizeRecord($actor, $property);

        abort_if($property->seller_id !== null, 422, 'Properti ini sudah memiliki seller.');

        $property->update([
            'seller_id'               => $seller->id,
            'seller_pipeline_status'  => 'incoming',
        ]);

        return $property;
    }
}
