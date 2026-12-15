<?php

namespace App\Http\Resources;

use App\Support\Assignment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class PropertyDetailResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $categoryMap = [
            'villas' => 'Villas',
            'premium_houses' => 'Premium Houses',
            'strategic_land' => 'Strategic Land',
            'commercial' => 'Commercial'
        ];

        // Format images
        $mainImage = $this->images->where('is_main_thumbnail', true)->first();
        $galleryImages = $this->images->where('is_main_thumbnail', false)->sortBy('sort_order')->values();

        $mainImageUrl = $mainImage ? Storage::url($mainImage->image_path) : null;

        $imageUrls = [];
        if ($mainImageUrl) {
            $imageUrls[] = $mainImageUrl;
        }
        foreach ($galleryImages as $img) {
            $imageUrls[] = Storage::url($img->image_path);
        }


        $leadsCount = $this->inquiries_count ?? 0;
        $isNormal = !($this->days_on_market >= 30 && $leadsCount === 0);
        $facilitiesGroups = [];
        if ($this->relationLoaded('facilities')) {
            foreach ($this->facilities as $facility) {
                if (!isset($facilitiesGroups[$facility->category])) {
                    $facilitiesGroups[$facility->category] = [];
                }
                $facilitiesGroups[$facility->category][] = [
                    'id' => $facility->id,
                    'name' => $facility->name,
                    'icon_name' => $facility->icon_name,
                ];
            }
        }

        return [
            'id' => $this->id,
            'title' => $this->title,
            'location' => $this->location_area,
            'full_address' => $this->full_address,
            'price' => $this->price,
            'currency' => $this->currency,
            'category' => $categoryMap[$this->category] ?? ucfirst(str_replace('_', ' ', $this->category)),
            'listingType' => $this->listing_type === 'sale' ? 'For Sale' : 'For Rent',
            'listing_type_raw' => $this->listing_type,
            'status' => $this->status,
            'visibility' => $this->visibility,
            'assigned_to_user_id' => $this->assigned_to_user_id,
            'assignee' => Assignment::formatUser($this->assignedUser),
            'normal' => [
                'leads' => $leadsCount,
                'days_on_market' => $this->days_on_market,
                'is_normal' => $isNormal
            ],
            'added_date' => $this->created_at ? $this->created_at->toDateTimeString() : null,
            'added_date_human' => $this->created_at ? $this->created_at->diffForHumans() : '',
            'views' => 42,
            'images' => $imageUrls,
            'social_media_1' => $this->social_media_1,
            'social_media_2' => $this->social_media_2,
            'marketing_start_date' => $this->marketing_start_date ? $this->marketing_start_date->format('Y-m-d') : null,
            'description' => $this->description ?? 'No description provided.',
            'specification' => [
                'bedrooms' => $this->bedrooms ?? 0,
                'bathrooms' => $this->bathrooms ?? 0,
                'land_size' => $this->land_size_sqm ?? 0,
                'building_size' => $this->building_size_sqm ?? 0,
            ],
            'dossier' => [
                'token' => $this->dossier_token,
                'tenure' => $this->tenure_type === 'leasehold' ? 'Leasehold (' . $this->leasehold_years . ' Years)' : 'Freehold',
                'roi' => $this->projected_roi ? $this->projected_roi : 0,
                'zoning' => 'Yellow (Residential)',
            ],
            'rental' => $this->whenLoaded('rentalDetail', function () {
                return [
                    'rent_period'            => $this->rentalDetail->rent_period,
                    'rent_period_label'      => $this->rentalDetail->rent_period_label,
                    'min_lease_duration'     => $this->rentalDetail->min_lease_duration,
                    'min_lease_duration_label' => $this->rentalDetail->min_lease_duration_label,
                    'lease_end_date'         => $this->rentalDetail->lease_end_date?->format('Y-m-d'),
                    'days_until_lease_ends'  => $this->rentalDetail->days_until_lease_ends,
                ];
            }),
            'facilities' => $facilitiesGroups,
            'clients' => $this->relationLoaded('inquiries') ? $this->inquiries->map(function ($inquiry) {
                return [
                    'id' => $inquiry->customer->id ?? $inquiry->id,
                    'name' => $inquiry->customer->full_name ?? '-',
                    'phone' => $inquiry->customer->phone ?? '-',
                    'email' => $inquiry->customer->email ?? null,
                    'customer_type' => $inquiry->customer->type ?? 'buyer',
                    'pipeline_status' => $inquiry->pipeline_status ?? 'new_lead',
                    'interested_property' => $this->title,
                    'source' => $inquiry->customer->source ?? 'organic',
                    'notes' => $inquiry->customer->notes ?? null,
                    'assigned_to_user_id' => $inquiry->assigned_to_user_id,
                    'assignee' => Assignment::formatUser($inquiry->assignedUser),
                    'created_at' => intval(substr($inquiry->created_at, 0, 4)) > 1970
                        ? $inquiry->created_at->toIso8601String()
                        : now()->toIso8601String(),
                    'last_contacted' => $inquiry->updated_at ? $inquiry->updated_at->toIso8601String() : null,
                ];
            }) : [],
        ];
    }
}
