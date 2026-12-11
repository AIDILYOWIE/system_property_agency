<?php

namespace App\Service;

use App\Models\Client;
use App\Models\Inquiry;
use App\Models\Property;
use App\Models\CustomerActivity;
use App\Models\User;
use App\Support\Access;
use App\Support\Assignment;
use Exception;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ClientService
{
    /**
     * Create a new class instance.
     */
    public function __construct()
    {
        //
    }

    public function getAllCustomers(?User $user = null)
    {
        $query = Client::with(['inquiries.property', 'assignedUser:id,name'])
            ->orderBy('last_active_at', 'desc');

        Access::scopeVisibleTo($query, $user ?? Auth::user(), 'customers');

        return $query->get()->map(function ($client) {
            $statusWeight = [
                'lost' => -1,
                'new_lead' => 0,
                'contacted' => 1,
                'viewing' => 2,
                'negotiation' => 3,
                'won' => 4,
            ];

            $primaryInquiry = $client->inquiries->sortByDesc(function ($inq) use ($statusWeight) {
                return $statusWeight[$inq->pipeline_status] ?? 0;
            })->first();

            $property = $primaryInquiry ? $primaryInquiry->property : null;

            return [
                'id' => $client->id,
                'name' => $client->full_name,
                'phone' => $client->phone,
                'email' => $client->email,
                'customer_type' => $property ? ($property->listing_type === 'sale' ? 'buyer' : 'renter') : 'buyer',
                'pipeline_status' => $primaryInquiry ? $primaryInquiry->pipeline_status : 'new_lead',
                'interested_property' => $property ? $property->title : null,
                'source' => $client->source,
                'notes' => $client->notes,
                'assigned_to_user_id' => $client->assigned_to_user_id,
                'assignee' => Assignment::formatUser($client->assignedUser),
                'created_at' => $client->created_at->toIso8601String(),
                'last_contacted' => $client->last_active_at ? $client->last_active_at->toIso8601String() : null,
            ];
        });
    }
    public function storeManualLead(array $data)
    {
        return DB::transaction(function () use ($data) {
            // 1. Format Phone
            $phone = preg_replace('/[^0-9]/', '', $data['phone']);
            if (str_starts_with($phone, '08')) {
                $phone = '628' . substr($phone, 2);
            } elseif (str_starts_with($phone, '8')) {
                $phone = '628' . substr($phone, 1);
            }

            // 2. Check Client & resolve PIC assignee (US 5.3 Part 1)
            $assignedUserId = Assignment::resolveInitialUserId(
                Auth::user(),
                $data['assigned_to_user_id'] ?? null
            );
            $assignedRoleId = $data['assigned_to_role_id'] ?? null;

            $client = Client::where('phone', $phone)->first();

            if (!$client) {
                $client = Client::create([
                    'full_name' => $data['fullName'],
                    'phone' => $phone,
                    'email' => $data['email'] ?? null,
                    'source' => $data['source'],
                    'notes' => $data['note'] ?? null,
                    'last_active_at' => now(),
                    'assigned_to_user_id' => $assignedUserId,
                    'assigned_to_role_id' => $assignedRoleId,
                ]);

                CustomerActivity::create([
                    'customer_id' => $client->id,
                    'action_type' => 'created',
                    'description' => 'Klien dimasukkan ke dalam sistem CRM melalui sumber ' . ucwords(str_replace('-', ' ', $client->source)) . '.',
                    'new_values' => ['title' => 'Lead masuk dari ' . ucwords(str_replace('-', ' ', $client->source))]
                ]);
            } else {
                Access::authorizeRecord(Auth::user(), $client);

                $updates = ['last_active_at' => now()];
                if (!empty($data['note'])) {
                    $updates['notes'] = $client->notes ? $client->notes . "\n" . $data['note'] : $data['note'];
                }
                if (!empty($data['assigned_to_user_id']) || ($client->assigned_to_user_id === null && $assignedUserId !== null)) {
                    $updates['assigned_to_user_id'] = $assignedUserId;
                }
                $client->update($updates);
            }

            // 3. Process Property Interests
            if (!empty($data['property_ids'])) {
                foreach ($data['property_ids'] as $propertyId) {
                    $exists = Inquiry::where('customer_id', $client->id)
                        ->where('property_id', $propertyId)
                        ->exists();

                    if ($exists) {
                        throw new Exception("Pelanggan ini sudah terdaftar untuk salah satu properti yang dipilih.");
                    }

                    // Manual CRM entries do not trigger NewLeadAlert emails (US 3.3 Rule 1)
                    Inquiry::create([
                        'customer_id' => $client->id,
                        'property_id' => $propertyId,
                        'pipeline_status' => 'new_lead',
                        'assigned_to_user_id' => $client->assigned_to_user_id,
                        'assigned_to_role_id' => $client->assigned_to_role_id,
                    ]);
                }
            }

            if ($client->inquiries()->count() === 0) {
                Inquiry::create([
                    'customer_id' => $client->id,
                    'property_id' => null,
                    'pipeline_status' => 'new_lead',
                    'assigned_to_user_id' => $client->assigned_to_user_id,
                    'assigned_to_role_id' => $client->assigned_to_role_id,
                ]);
            }

            return $client;
        });
    }

    public function getCustomerDetail($id, ?User $user = null)
    {
        $client = Client::with(['inquiries.property', 'inquiries.property.mainImage', 'assignedUser:id,name'])->findOrFail($id);

        Access::authorizeRecord($user ?? Auth::user(), $client);

        $statusWeight = [
            'lost' => -1,
            'new_lead' => 0,
            'contacted' => 1,
            'viewing' => 2,
            'negotiation' => 3,
            'won' => 4,
        ];

        $primaryInquiry = $client->inquiries->sortByDesc(function ($inq) use ($statusWeight) {
            return $statusWeight[$inq->pipeline_status] ?? 0;
        })->first();

        $primaryProperty = $primaryInquiry ? $primaryInquiry->property : null;

        $properties = $client->inquiries->map(function ($inq) {
            $prop = $inq->property;
            if (!$prop) return null;
            return [
                'id' => $prop->id,
                'title' => $prop->title,
                'full_address' => $prop->full_address,
                'price' => (float)$prop->price,
                'currency' => $prop->currency,
                'thumbnail' => $prop->mainImage ? Storage::url($prop->mainImage->image_path) : null,
                'listingType' => $prop->listing_type === 'sale' ? 'For Sale' : 'For Rent',
                'status' => $prop->status,
                'pipelineStatus' => $inq->pipeline_status,
            ];
        })->filter()->values();

        $timeline = CustomerActivity::where('customer_id', $client->id)
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($log) {
                return [
                    'id' => (string)$log->id,
                    'date' => $log->created_at->translatedFormat('d M Y'),
                    'time' => $log->created_at->format('H:i'),
                    'event' => $log->new_values['title'] ?? 'Aktivitas Klien',
                    'detail' => $log->description,
                    'type' => $log->action_type,
                ];
            })->values();

        $total_interaction = CustomerActivity::where('customer_id', $client->id)->count();

        return [
            'id' => $client->id,
            'name' => $client->full_name,
            'phone' => $client->phone,
            'email' => $client->email,
            'customer_type' => $primaryProperty ? ($primaryProperty->listing_type === 'sale' ? 'buyer' : 'renter') : 'buyer',
            'pipeline_status' => $primaryInquiry ? $primaryInquiry->pipeline_status : 'new_lead',
            'source' => ucwords(str_replace('-', ' ', $client->source)),
            'notes' => $client->notes ?? '',
            'utm_source' => $client->utm_source,
            'utm_medium' => $client->utm_medium,
            'referrer' => $client->referrer,
            'assigned_to_user_id' => $client->assigned_to_user_id,
            'assignee' => Assignment::formatUser($client->assignedUser),
            'created_at' => $client->created_at->toIso8601String(),
            'last_contacted' => $client->last_active_at ? $client->last_active_at->toIso8601String() : null,
            'properties' => $properties,
            'timeline' => $timeline,
            'total_interaction' => $total_interaction,
        ];
    }
    public function getAvailableProperties(?User $user = null)
    {
        $query = Property::with('mainImage')
            ->where('status', 'available')
            ->where('seller_pipeline_status', 'listed');

        Access::scopeVisibleTo($query, $user ?? Auth::user(), 'properties');

        return $query->get()
            ->map(function ($prop) {
                return [
                    'id' => $prop->id,
                    'title' => $prop->title,
                    'full_address' => $prop->full_address,
                    'category' => $prop->category ?? 'Property',
                    'price' => (float)$prop->price,
                    'currency' => $prop->currency,
                    'listingType' => $prop->listing_type === 'sale' ? 'For Sale' : 'For Rent',
                    'status' => $prop->status,
                    'thumbnail' => $prop->mainImage ? Storage::url($prop->mainImage->image_path) : null
                ];
            });
    }

    public function updateCustomerNotes($id, $notes)
    {
        return DB::transaction(function () use ($id, $notes) {
            $client = Client::findOrFail($id);
            Access::authorizeRecord(Auth::user(), $client);
            $oldNotes = $client->notes;

            if ($oldNotes !== $notes) {
                $client->update(['notes' => $notes]);

                CustomerActivity::create([
                    'customer_id' => $client->id,
                    'action_type' => 'note',
                    'description' => $notes ? Str::limit($notes, 50) : 'Catatan dihapus',
                    'new_values' => ['title' => 'Catatan klien diperbarui']
                ]);
            }
            return $client;
        });
    }

    public function updateCustomer($id, array $data)
    {
        return DB::transaction(function () use ($id, $data) {
            $client = Client::findOrFail($id);
            Access::authorizeRecord(Auth::user(), $client);

            // 1. Format Phone
            $phone = preg_replace('/[^0-9]/', '', $data['phone']);
            if (str_starts_with($phone, '08')) {
                $phone = '628' . substr($phone, 2);
            } elseif (str_starts_with($phone, '8')) {
                $phone = '628' . substr($phone, 1);
            }

            // 2. Update Client Details
            $oldData = $client->only(['full_name', 'phone', 'email', 'source']);
            $hasAssigneeUpdate = array_key_exists('assigned_to_user_id', $data);
            $assignedUserId = $hasAssigneeUpdate
                ? ($data['assigned_to_user_id'] ?: null)
                : $client->assigned_to_user_id;
            $assignedRoleId = array_key_exists('assigned_to_role_id', $data)
                ? ($data['assigned_to_role_id'] ?: null)
                : $client->assigned_to_role_id;

            $client->update([
                'full_name' => $data['fullName'],
                'phone' => $phone,
                'email' => $data['email'] ?? null,
                'source' => $data['source'],
                'notes' => $data['note'] ?? null,
                'assigned_to_user_id' => $assignedUserId,
                'assigned_to_role_id' => $assignedRoleId,
            ]);

            if ($hasAssigneeUpdate) {
                $client->inquiries()->update([
                    'assigned_to_user_id' => $assignedUserId,
                    'assigned_to_role_id' => $assignedRoleId,
                ]);
            }

            $changedFields = [];
            if ($oldData['full_name'] !== $client->full_name) $changedFields[] = 'nama';
            if ($oldData['phone'] !== $client->phone) $changedFields[] = 'nomor WA';
            if ($oldData['email'] !== $client->email) $changedFields[] = 'email';
            if ($oldData['source'] !== $client->source) $changedFields[] = 'sumber prospek';

            if (!empty($changedFields)) {
                $descList = implode(', ', $changedFields);
                $descList = preg_replace('/,([^,]*)$/', ' dan$1', $descList); // proper indonesian "dan"
                CustomerActivity::create([
                    'customer_id' => $client->id,
                    'action_type' => 'contact',
                    'description' => 'Terdapat perubahan pada ' . $descList . ' pelanggan.',
                    'new_values' => ['title' => 'Profil informasi diperbarui'],
                    'old_values' => $oldData
                ]);
            }

            // 3. Sync Properties (Inquiries)
            if (!empty($data['property_ids'])) {
                $deletedObj = Inquiry::with('property')
                    ->where('customer_id', $client->id)
                    ->whereNotIn('property_id', $data['property_ids'])
                    ->get();

                foreach ($deletedObj as $delInq) {
                    if ($delInq->property) {
                        CustomerActivity::create([
                            'customer_id' => $client->id,
                            'action_type' => 'property',
                            'description' => 'Menghapus properti: ' . $delInq->property->title . ' dari daftar minat.',
                            'new_values' => ['title' => 'Minat pada properti dibatalkan']
                        ]);
                    }
                }

                Inquiry::where('customer_id', $client->id)
                    ->whereNotIn('property_id', $data['property_ids'])
                    ->delete();

                foreach ($data['property_ids'] as $propertyId) {
                    $exists = Inquiry::where('customer_id', $client->id)
                        ->where('property_id', $propertyId)
                        ->exists();

                    if (!$exists) {
                        $newInq = Inquiry::create([
                            'customer_id' => $client->id,
                            'property_id' => $propertyId,
                            'pipeline_status' => 'new_lead',
                            'assigned_to_user_id' => $assignedUserId,
                            'assigned_to_role_id' => $assignedRoleId,
                        ]);
                        $prop = Property::find($propertyId);
                        if ($prop) {
                            CustomerActivity::create([
                                'customer_id' => $client->id,
                                'action_type' => 'property',
                                'description' => 'Menambahkan properti: ' . $prop->title . ' ke daftar minat.',
                                'new_values' => ['title' => 'Klien menunjukkan minat baru']
                            ]);
                        }
                    }
                }
            } else {
                // No properties
                Inquiry::where('customer_id', $client->id)->whereNotNull('property_id')->delete();
                if ($client->inquiries()->count() === 0) {
                    Inquiry::create([
                        'customer_id' => $client->id,
                        'property_id' => null,
                        'pipeline_status' => 'new_lead',
                        'assigned_to_user_id' => $assignedUserId,
                        'assigned_to_role_id' => $assignedRoleId,
                    ]);
                }
            }

            return $client;
        });
    }

    public function followUpCustomer($id, array $propertyIds)
    {
        return DB::transaction(function () use ($id, $propertyIds) {
            $client = Client::findOrFail($id);
            Access::authorizeRecord(Auth::user(), $client);
            $client->update(['last_active_at' => now()]);

            $query = Inquiry::where('customer_id', $id)->where('pipeline_status', 'new_lead');

            if (empty($propertyIds)) {
                $query->whereNull('property_id');
            } else {
                $query->whereIn('property_id', $propertyIds);
            }

            $query->update(['pipeline_status' => 'contacted']);

            // Get property titles for detail log
            $propertyNames = Property::whereIn('id', $propertyIds)->pluck('title')->toArray();
            $propString = empty($propertyNames) ? 'Minat Properti Umum' : implode(', ', $propertyNames);

            // Note: Not assigning inquiry_id here because this could span multiple inquiries.
            // (One follow-up action might touch 2 inquiries). The table structure has nullable inquiry_id.
            CustomerActivity::create([
                'customer_id' => $client->id,
                'action_type' => 'contact',
                'description' => 'Agen mengirimkan pesan kepada pelanggan terkait: ' . $propString,
                'new_values' => ['title' => 'Follow-up awal dilakukan via WhatsApp']
            ]);

            CustomerActivity::create([
                'customer_id' => $client->id,
                'action_type' => 'status_change',
                'description' => 'Status klien berubah dari New Lead menjadi Contacted.',
                'new_values' => ['title' => 'Status Pipeline bergerak maju']
            ]);

            return true;
        });
    }
}
