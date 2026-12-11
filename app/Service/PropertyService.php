<?php

namespace App\Service;

use App\Models\Property;
use App\Models\PropertyRental;
use App\Models\Seller;
use App\Models\User;
use App\Support\Access;
use App\Support\Assignment;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Exception;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PropertyService
{
    /**
     * Create a new class instance.
     */
    public function __construct()
    {
        //
    }

    /**
     * Retrieve paginated properties applying filters and logic (US 1.4)
     *
     * @param array $params
     * @return \Illuminate\Pagination\LengthAwarePaginator
     */
    public function getAllProperties(array $params, ?User $user = null)
    {
        $actor = $user ?? Auth::user();
        $query = Property::query()->with(['mainImage', 'rentalDetail', 'assignedUser:id,name']);

        Access::scopeVisibleTo($query, $actor, 'properties');

        $this->applySearchAndFilters($query, $params, $actor);
        $this->applySorting($query, $params);

        return $query->withCount('inquiries')->paginate(10);
    }

    /**
     * Apply search query and multi-dimensional filters
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param array $params
     * @return void
     */
    private function applySearchAndFilters($query, array $params, ?User $actor = null): void
    {
        if (!empty($params['search'])) {
            $searchTerm = '%' . $params['search'] . '%';
            $query->where(function ($q) use ($searchTerm) {
                $q->where('title', 'ilike', $searchTerm)
                    ->orWhere('location_area', 'ilike', $searchTerm);
            });
        }

        if (!empty($params['category']) && $params['category'] !== 'All Categories') {
            $query->where('category', strtolower($params['category']));
        }

        if (!empty($params['listingType']) && $params['listingType'] !== 'All Listing Types') {
            $mappedType = $params['listingType'] === 'For Sale' ? 'sale' : 'rent';
            $query->where('listing_type', $mappedType);
        }

        if (!empty($params['status']) && $params['status'] !== 'All Status') {
            $query->where('status', strtolower($params['status']));
        }

        if (!empty($params['visibility']) && $params['visibility'] !== 'All Visibilities') {
            $query->where('visibility', strtolower($params['visibility']));
        }

        Assignment::applyAssigneeFilter(
            $query,
            $actor,
            $params['assignee'] ?? null,
            'properties.assigned_to_user_id'
        );

        // Stale listing filter (PRD US 1.4 Rule 2 / Inventory Health deeplink)
        // Triggered via ?stale=true from the dashboard KPI card.
        if (!empty($params['stale']) && $params['stale'] === 'true') {
            $staleCutoff = \Illuminate\Support\Carbon::today()->subDays(60)->toDateString();
            $query->where('status', 'available')
                ->whereNotNull('marketing_start_date')
                ->whereDate('marketing_start_date', '<=', $staleCutoff)
                ->doesntHave('inquiries');
        }
    }

    /**
     * Apply sorting logic with specific business rules
     *
     * @param \Illuminate\Database\Eloquent\Builder $query
     * @param array $params
     * @return void
     */
    private function applySorting($query, array $params): void
    {
        $sortBy = $params['sort'] ?? 'created_at';
        $sortDir = $params['direction'] ?? 'desc';

        if ($sortBy === 'days_on_market') {
            $query->orderBy('published_at', $sortDir === 'desc' ? 'asc' : 'desc');
        } elseif ($sortBy === 'leads') {
            $query->orderBy('inquiries_count', $sortDir);
        } else {
            $query->orderBy($sortBy, $sortDir);
        }

        // Rule 1: Newest First is default.
        if ($sortBy === 'created_at') {
            $query->orderBy('id', 'desc'); // Fallback sequence
        }
    }

    /**
     * Retrieve detailed data of a single property (US 1.2)
     *
     * @param string|int $id
     * @return Property
     */
    public function getPropertyDetails($id, ?User $user = null): Property
    {
        $actor = $user ?? Auth::user();
        $isAllData = Access::hasAllDataScope($actor);

        $property = Property::with([
            'images',
            'inquiries' => function ($query) use ($actor, $isAllData): void {
                if (! $isAllData) {
                    Access::scopeVisibleTo($query, $actor, 'inquiries');
                }
            },
            'inquiries.customer',
            'inquiries.assignedUser:id,name',
            'facilities',
            'rentalDetail',
            'assignedUser:id,name',
        ])
            ->withCount('inquiries')
            ->findOrFail($id);

        Access::authorizeRecord($actor, $property);

        return $property;
    }

    /**
     * Store a new property with its images.
     *
     * @param array $data
     * @param UploadedFile $mainThumbnail
     * @param array<UploadedFile>|null $gallery
     * @return Property
     */
    public function storeProperty(array $data, ?UploadedFile $mainThumbnail, ?array $gallery = []): Property
    {
        try {
            DB::beginTransaction();


            // Generate UUID for private dossier (US 3.2 logic base)
            $data['dossier_token'] = Str::uuid()->toString();

            if (isset($data['status']) && in_array($data['status'], ['sold', 'rented'])) {
                $data['sold_at'] = now();
            }

            if (isset($data['action_type']) && $data['action_type'] === 'draft') {
                $data['visibility'] = 'draft';
                $data['published_at'] = null;
                $data['marketing_start_date'] = null; // Fix: Stop Days on Market logic from running during draft
            } else {
                $data['visibility'] = 'published';
                $data['published_at'] = now();
            }

            // Assign seller specific pipeline status & inherit PIC if seller_id is present (US 5.3 Rule 2)
            $inheritedUserId = null;
            if (!empty($data['seller_id'])) {
                $data['seller_pipeline_status'] = isset($data['action_type']) && $data['action_type'] === 'publish'
                    ? 'listed'
                    : 'incoming';

                $seller = Seller::select(['id', 'assigned_to_user_id', 'assigned_to_role_id'])
                    ->find($data['seller_id']);

                if ($seller) {
                    Access::authorizeRecord(Auth::user(), $seller);
                }

                $inheritedUserId = $seller?->assigned_to_user_id;

                if (empty($data['assigned_to_role_id']) && $seller?->assigned_to_role_id) {
                    $data['assigned_to_role_id'] = $seller->assigned_to_role_id;
                }
            }

            $data['assigned_to_user_id'] = Assignment::resolveInitialUserId(
                Auth::user(),
                $data['assigned_to_user_id'] ?? null,
                $inheritedUserId
            );

            // Create property
            $property = Property::create($data);

            if (isset($data['facilities'])) {
                $property->facilities()->sync($data['facilities']);
            }

            // Process and store main thumbnail
            if ($mainThumbnail) {
                $mainImagePath = $this->uploadAndProcessImage($mainThumbnail, 'properties/' . $property->id);
                $property->images()->create([
                    'image_path' => $mainImagePath,
                    'is_main_thumbnail' => true,
                    'sort_order' => 0
                ]);
            }

            // Process and store gallery images if any
            if (!empty($gallery)) {
                foreach ($gallery as $index => $image) {
                    $imagePath = $this->uploadAndProcessImage($image, 'properties/' . $property->id);
                    $property->images()->create([
                        'image_path' => $imagePath,
                        'is_main_thumbnail' => false,
                        'sort_order' => $index + 1
                    ]);
                }
            }

            DB::commit();

            // Create PropertyRental detail if listing_type is 'rent'
            if (($data['listing_type'] ?? '') === 'rent' && !empty($data['rent_period'])) {
                $property->rentalDetail()->create([
                    'rent_period'        => $data['rent_period'],
                    'min_lease_duration' => (int) ($data['min_lease_duration'] ?? 1),
                ]);
            }

            return $property;
        } catch (Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Update a property with its images.
     *
     * @param string|int $id
     * @param array $data
     * @param UploadedFile|null $mainThumbnail
     * @param array<UploadedFile>|null $gallery
     * @param array $deletedImages Paths of images to drop
     * @return Property
     */
    public function updateProperty($id, array $data, ?UploadedFile $mainThumbnail, ?array $gallery = [], array $deletedImages = []): Property
    {
        try {
            DB::beginTransaction();

            $property = Property::findOrFail($id);

            Access::authorizeRecord(Auth::user(), $property);

            if (isset($data['category']) && $data['category'] === 'strategic_land') {
                $data['bedrooms'] = null;
                $data['bathrooms'] = null;
            }

            if (isset($data['status'])) {
                if (in_array($data['status'], ['sold', 'rented'])) {
                    $data['sold_at'] = $property->sold_at ?? now();
                } else if ($data['status'] === 'available') {
                    $data['sold_at'] = null;
                }
            }

            if (isset($data['action_type'])) {
                if ($data['action_type'] === 'draft') {
                    $data['visibility'] = 'draft';
                    $data['published_at'] = null;
                    $data['marketing_start_date'] = null;
                } else if ($data['action_type'] === 'publish' && $property->visibility !== 'published') {
                    $data['visibility'] = 'published';
                    $data['published_at'] = now();
                }
            }

            $property->update($data);

            if (isset($data['facilities'])) {
                $property->facilities()->sync($data['facilities']);
            }

            if ($mainThumbnail) {
                $oldMain = $property->images()->where('is_main_thumbnail', true)->first();
                if ($oldMain) {
                    Storage::disk('public')->delete($oldMain->image_path);
                    $oldMain->delete();
                }

                $mainImagePath = $this->uploadAndProcessImage($mainThumbnail, 'properties/' . $property->id);
                $property->images()->create([
                    'image_path' => $mainImagePath,
                    'is_main_thumbnail' => true,
                    'sort_order' => 0
                ]);
            }

            if (!empty($deletedImages)) {
                $imagesToDelete = $property->images()
                    ->whereIn('image_path', $deletedImages)
                    ->where('is_main_thumbnail', false) // Safety rule 3: never delete main
                    ->get();

                foreach ($imagesToDelete as $img) {
                    Storage::disk('public')->delete($img->image_path);
                    $img->delete();
                }
            }

            if (!empty($gallery)) {
                $maxSortOrder = $property->images()->max('sort_order') ?? 0;
                foreach ($gallery as $index => $image) {
                    if ($image instanceof UploadedFile) {
                        $imagePath = $this->uploadAndProcessImage($image, 'properties/' . $property->id);
                        $property->images()->create([
                            'image_path' => $imagePath,
                            'is_main_thumbnail' => false,
                            'sort_order' => $maxSortOrder + $index + 1
                        ]);
                    }
                }
            }

            DB::commit();

            // Sync PropertyRental detail based on listing_type
            $effectiveListingType = $data['listing_type'] ?? $property->listing_type;
            if ($effectiveListingType === 'rent' && !empty($data['rent_period'])) {
                $property->rentalDetail()->updateOrCreate(
                    ['property_id' => $property->id],
                    [
                        'rent_period'        => $data['rent_period'],
                        'min_lease_duration' => (int) ($data['min_lease_duration'] ?? 1),
                    ]
                );
            } elseif ($effectiveListingType === 'sale') {
                // If switched from rent to sale, remove any existing rental detail
                $property->rentalDetail()->delete();
            }

            return $property;
        } catch (Exception $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Process image upload (Storage + Pseudo Compression/Auto-Crop)
     */
    private function uploadAndProcessImage(UploadedFile $file, string $directory): string
    {
        // TODO: Implement actual image compression and crop (e.g. using Spatie Image or Intervention Image)
        // For now, we utilize the standard storage.
        return $file->store($directory, 'public');
    }

    /**
     * Toggle property visibility (US 1.5)
     *
     * @param string|int $id
     * @param string $visibility ('published' or 'draft')
     * @return array
     */
    public function toggleVisibility($id, string $visibility): array
    {
        $property = Property::findOrFail($id);

        Access::authorizeRecord(Auth::user(), $property);

        if (!$property) {
            Log::error('Property not found');
            throw new Exception('Property not found');
        }

        $property->visibility = $visibility;
        $property->save();

        // Check for active leads based on pipeline_status
        $activeLeadsCount = $property->inquiries()
            ->whereIn('pipeline_status', ['viewing', 'negotiation'])
            ->count();

        return [
            'property' => $property,
            'active_leads_count' => $activeLeadsCount
        ];
    }
    /**
     * Mark a property as Rented following a WON deal in Buyer Pipeline.
     * Calculates and persists lease_end_date and rented_at on PropertyRental.
     * Freezes DOM calculation via rented_at.
     * US 1.6 Rule 5 (Lease End Date Calculation for Rent)
     *
     * @param Property $property The property being rented.
     * @param string   $wonDate  ISO date string of when the WON deal was confirmed.
     * @return Property
     */
    public function markAsRented(Property $property, string $wonDate): Property
    {
        if ($property->listing_type !== 'rent') {
            throw new Exception('markAsRented called on a non-rent property.');
        }

        $rental = $property->rentalDetail;
        if (!$rental) {
            throw new Exception('PropertyRental detail not found. Ensure listing_type=rent properties always have a rental record.');
        }

        $wonCarbon = Carbon::parse($wonDate);

        // Calculate lease_end_date using rent_period as the unit for min_lease_duration
        $leaseEndDate = $rental->rent_period === 'monthly'
            ? $wonCarbon->copy()->addMonths($rental->min_lease_duration)
            : $wonCarbon->copy()->addYears($rental->min_lease_duration);

        DB::transaction(function () use ($property, $rental, $wonCarbon, $leaseEndDate) {
            // Update property status
            $property->update([
                'status'     => 'rented',
                'visibility' => 'published', // stays visible with RENTED badge
            ]);

            // Persist lease dates on the rental record to freeze DOM
            $rental->update([
                'lease_end_date' => $leaseEndDate->toDateString(),
                'rented_at'      => $wonCarbon,
            ]);
        });

        return $property->fresh(['rentalDetail']);
    }

    /**
     * Re-list a rented property back to Available/Draft status.
     * Resets marketing_start_date for fresh DOM, clears lease dates.
     * US 1.7 Re-list Rented Property
     *
     * @param Property $property
     * @return Property
     */
    public function reListProperty(Property $property): Property
    {
        if ($property->status !== 'rented') {
            throw ValidationException::withMessages([
                'status' => 'Hanya properti berstatus Rented yang dapat di-relist.'
            ]);
        }

        DB::transaction(function () use ($property) {
            // Reset property back to available, draft for review
            $property->update([
                'status'               => 'available',
                'visibility'           => 'draft',
                'marketing_start_date' => Carbon::today()->toDateString(),
            ]);

            // Clear rental deal dates so DOM calculation resets to 0
            if ($property->rentalDetail) {
                $property->rentalDetail->update([
                    'lease_end_date' => null,
                    'rented_at'      => null,
                ]);
            }
        });

        return $property->fresh(['rentalDetail']);
    }
}
