<?php

namespace App\Service;

use App\Events\NewLeadCreated;
use App\Models\Client;
use App\Models\CustomerActivity;
use App\Models\Inquiry;
use App\Models\Property;
use Illuminate\Support\Facades\DB;

class PublicLeadService
{
    /** Hidden trap fields checked before processing to silently drop bot submissions. */
    private const HONEYPOT_FIELDS = ['honeypot', '_honeypot', 'website'];

    /** Allowed enum values on customers.source column. */
    private const ALLOWED_SOURCES = ['website', 'walk-in', 'instagram', 'tiktok', 'other'];

    /**
     * Return hidden honeypot field names inspected on incoming public payloads.
     *
     * @return array<int, string>
     */
    public static function honeypotFields(): array
    {
        return self::HONEYPOT_FIELDS;
    }

    /**
     * Determine whether a bot filled any hidden honeypot trap field.
     *
     * @param  array<string, mixed>  $payload
     */
    public function hasTriggeredHoneypot(array $payload): bool
    {
        foreach (self::HONEYPOT_FIELDS as $field) {
            $value = $payload[$field] ?? null;

            if (is_array($value) && $value !== []) {
                return true;
            }

            if (! is_array($value) && $value !== null && trim((string) $value) !== '') {
                return true;
            }
        }

        return false;
    }

    /**
     * Persist public lead intake, deduplicate client/inquiry, and notify owner on new inquiries.
     *
     * @param  array<string, mixed>  $validated
     */
    public function captureLead(array $validated): Inquiry
    {
        return DB::transaction(function () use ($validated): Inquiry {
            $property = Property::published()
                ->select(['id', 'title', 'assigned_to_user_id', 'assigned_to_role_id'])
                ->find((string) $validated['property_id']);

            $client = $this->upsertClient($validated, $property);

            return $this->upsertInquiry($client, (string) $validated['property_id'], $property);
        });
    }

    /**
     * Create a new CRM client or refresh activity and campaign attribution on an existing one.
     *
     * @param  array<string, mixed>  $validated
     */
    private function upsertClient(array $validated, ?Property $property): Client
    {
        $phone = $this->normalizePhone((string) $validated['phone']);
        $channelSource = $this->resolveChannelSource($validated['source'] ?? null);
        $attribution = $this->extractAttribution($validated);

        $client = Client::where('phone', $phone)->first();

        if (! $client) {
            $client = Client::create([
                'full_name'           => trim((string) $validated['fullName']),
                'phone'               => $phone,
                'email'               => $validated['email'] ?? null,
                'source'              => $channelSource,
                'last_active_at'      => now(),
                'assigned_to_user_id' => $property?->assigned_to_user_id,
                'assigned_to_role_id' => $property?->assigned_to_role_id,
                ...$attribution,
            ]);

            $sourceLabel = ucwords(str_replace('-', ' ', $channelSource));

            CustomerActivity::create([
                'customer_id' => $client->id,
                'action_type' => 'created',
                'description' => "Klien submit form via {$sourceLabel}.",
                'new_values'  => ['title' => "New Lead dari {$sourceLabel}"],
            ]);

            return $client;
        }

        $updates = ['last_active_at' => now()];

        foreach ($attribution as $key => $value) {
            if ($value !== null) {
                $updates[$key] = $value;
            }
        }

        $client->update($updates);

        return $client;
    }

    /**
     * Create a new property inquiry or touch an existing one without re-sending email alerts.
     */
    private function upsertInquiry(Client $client, string $propertyId, ?Property $property): Inquiry
    {
        $inquiry = Inquiry::where('customer_id', $client->id)
            ->where('property_id', $propertyId)
            ->first();

        if ($inquiry) {
            // Returning inquiry on the same property: update timestamp without duplicate alert
            $inquiry->touch();

            return $inquiry;
        }

        $inquiry = Inquiry::create([
            'customer_id'         => $client->id,
            'property_id'         => $propertyId,
            'pipeline_status'     => 'new_lead',
            'assigned_to_user_id' => $property?->assigned_to_user_id ?? $client->assigned_to_user_id,
            'assigned_to_role_id' => $property?->assigned_to_role_id ?? $client->assigned_to_role_id,
        ]);

        if ($property) {
            CustomerActivity::create([
                'customer_id' => $client->id,
                'action_type' => 'property',
                'description' => 'Klien menanyakan properti: ' . $property->title . ' via website.',
                'new_values'  => ['title' => 'Pertanyaan properti baru'],
            ]);
        }

        // Dispatch alert only for NEW public inquiries (US 3.3 Rule 1)
        event(new NewLeadCreated($inquiry, $client));

        return $inquiry;
    }

    private function normalizePhone(string $rawPhone): string
    {
        $phone = preg_replace('/[^0-9]/', '', $rawPhone) ?? '';

        if (str_starts_with($phone, '08')) {
            return '628' . substr($phone, 2);
        }

        if (str_starts_with($phone, '8')) {
            return '628' . substr($phone, 1);
        }

        return $phone;
    }

    private function resolveChannelSource(?string $rawSource): string
    {
        $normalized = strtolower(trim((string) $rawSource));

        if ($normalized === 'ig') {
            return 'instagram';
        }

        if (in_array($normalized, self::ALLOWED_SOURCES, true)) {
            return $normalized;
        }

        return 'website';
    }

    /**
     * Extract trimmed UTM and referrer attribution values independently of CRM source enum.
     *
     * @param  array<string, mixed>  $validated
     * @return array{utm_source: string|null, utm_medium: string|null, referrer: string|null}
     */
    private function extractAttribution(array $validated): array
    {
        $trimOrNull = static fn (string $key): ?string => isset($validated[$key]) && trim((string) $validated[$key]) !== ''
            ? trim((string) $validated[$key])
            : null;

        return [
            'utm_source' => $trimOrNull('utm_source'),
            'utm_medium' => $trimOrNull('utm_medium'),
            'referrer'   => $trimOrNull('referrer'),
        ];
    }
}
