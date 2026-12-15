<?php

namespace App\Service;

use App\Mail\AccountActivationMail;
use App\Mail\VerifyNewEmailMail;
use App\Models\Client;
use App\Models\CustomerActivity;
use App\Models\Inquiry;
use App\Models\Property;
use App\Models\Role;
use App\Models\Seller;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class UserService
{
    /**
     * Create a new employee account via activation email or temporary password (US 5.2 & US 6.2).
     *
     * @param  array<string, mixed>  $data
     * @throws ValidationException
     */
    public function createUser(array $data): string
    {
        $phone = $this->formatPhone((string) $data['phone']);
        $this->ensureUniquePhone($phone);

        $credentialMode = $data['credential_mode'] ?? 'activation_email';

        $attributes = [
            'name'                 => $data['name'],
            'email'                => strtolower(trim((string) $data['email'])),
            'email_verified_at'    => null,
            'phone'                => $phone,
            'role_id'              => $data['role_id'],
            'status'               => $data['status'],
            'permission_overrides' => $data['permission_overrides'] ?? null,
        ];

        if ($credentialMode === 'temporary_password') {
            User::create([
                ...$attributes,
                'password'              => Hash::make((string) $data['password']),
                'activation_token_hash' => null,
                'must_change_password'  => true,
            ]);

            return 'Akun karyawan berhasil dibuat dengan Temporary Password. Karyawan wajib mengganti password saat login pertama.';
        }

        // Primary Path (US 6.2): Send 72-hour Single-Email Activation & Verification Link
        $rawToken = Str::random(40);

        $user = User::create([
            ...$attributes,
            'password'              => Hash::make(Str::random(40)),
            'activation_token_hash' => hash('sha256', $rawToken),
            'must_change_password'  => false,
        ]);

        $this->sendActivationEmail($user, $rawToken);

        return 'Akun karyawan berhasil dibuat. Email aktivasi & verifikasi (berlaku 72 jam) telah dikirim ke ' . $user->email . '.';
    }

    /**
     * Update an existing employee account, enforcing owner protection and safe email change (US 5.2 & US 6.2).
     *
     * @param  array<string, mixed>  $data
     * @return array{type: 'success'|'error', message: string}
     * @throws ValidationException
     */
    public function updateUser(string $id, array $data, ?string $actingUserId): array
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return [
                'type'    => 'error',
                'message' => 'Akun Super Admin tidak dapat diubah.',
            ];
        }

        $role = Role::find($data['role_id']);
        if ($role && $role->is_system && $user->id !== $actingUserId) {
            return [
                'type'    => 'error',
                'message' => 'Role Super Admin tidak dapat di-assign ke user lain.',
            ];
        }

        $phone = $this->formatPhone((string) $data['phone']);
        $this->ensureUniquePhone($phone, $user->id);

        $newEmail = strtolower(trim((string) $data['email']));
        $emailChanged = $newEmail !== strtolower($user->email);
        $hasNewPassword = ! empty($data['password']);

        $payload = [
            'name'                 => $data['name'],
            'phone'                => $phone,
            'role_id'              => $data['role_id'],
            'status'               => $data['status'],
            'permission_overrides' => $data['permission_overrides'] ?? null,
        ];

        if ($hasNewPassword) {
            $payload['password']              = Hash::make((string) $data['password']);
            $payload['must_change_password']  = true;
            $payload['activation_token_hash'] = null;
        }

        $message = 'Data karyawan berhasil diperbarui.';

        if ($emailChanged) {
            if ($user->isPendingActivation() && ! $hasNewPassword) {
                $rawToken                         = Str::random(40);
                $payload['email']                 = $newEmail;
                $payload['activation_token_hash'] = hash('sha256', $rawToken);
                $user->update($payload);

                $this->sendActivationEmail($user, $rawToken);

                $message = 'Data karyawan diperbarui dan email aktivasi baru telah dikirim ke ' . $newEmail . '.';
            } else {
                // US 6.2 Rule 5: Keep old login email active until the new address is verified
                $rawToken                            = Str::random(40);
                $payload['pending_email']            = $newEmail;
                $payload['pending_email_token_hash'] = hash('sha256', $rawToken);
                $user->update($payload);

                $this->sendVerifyNewEmail($user, $newEmail, $rawToken);

                $message = 'Data karyawan diperbarui. Link verifikasi telah dikirim ke ' . $newEmail . ' (email login lama tetap aktif hingga diverifikasi).';
            }
        } else {
            $user->update($payload);
        }

        if ($data['status'] === 'suspended' || $hasNewPassword) {
            $this->revokeUserSessions($user->id);
        }

        return [
            'type'    => 'success',
            'message' => $message,
        ];
    }

    /**
     * Issue a fresh 72-hour activation link for an unverified user (US 6.2 Rule 3).
     *
     * @return array{type: 'success'|'error', message: string}
     */
    public function resendActivation(string $id): array
    {
        $user = User::findOrFail($id);

        if ($user->email_verified_at !== null) {
            return [
                'type'    => 'error',
                'message' => 'Akun ini sudah terverifikasi dan aktif.',
            ];
        }

        $rawToken = Str::random(40);

        $user->forceFill([
            'activation_token_hash' => hash('sha256', $rawToken),
        ])->save();

        $this->sendActivationEmail($user, $rawToken);

        return [
            'type'    => 'success',
            'message' => 'Email aktivasi baru (berlaku 72 jam) berhasil dikirim ulang ke ' . $user->email . '.',
        ];
    }

    /**
     * Toggle an employee account between active and suspended, revoking sessions on suspend (US 5.2).
     *
     * @return array{type: 'success'|'error', message: string}
     */
    public function toggleStatus(string $id): array
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return [
                'type'    => 'error',
                'message' => 'Akun Super Admin tidak dapat dinonaktifkan.',
            ];
        }

        $newStatus = $user->status === 'active' ? 'suspended' : 'active';
        $user->update(['status' => $newStatus]);

        if ($newStatus === 'suspended') {
            $this->revokeUserSessions($user->id);
        }

        $message = $newStatus === 'suspended'
            ? 'Akun berhasil dinonaktifkan.'
            : 'Akun berhasil diaktifkan.';

        return [
            'type'    => 'success',
            'message' => $message,
        ];
    }

    /**
     * Return active assigned asset counts per category for a single employee (US 5.4).
     *
     * @return array{
     *     user_id: string,
     *     counts: array{properties: int, sellers: int, customers: int, inquiries: int, total: int}
     * }
     */
    public function getAssignmentSummary(string $userId): array
    {
        $user = User::findOrFail($userId);

        $properties = $this->activePropertiesQuery($user->id)->count();
        $sellers    = $this->activeSellersQuery($user->id)->count();
        $customers  = $this->activeCustomersQuery($user->id)->count();
        $inquiries  = $this->activeInquiriesQuery($user->id)->count();

        return [
            'user_id' => $user->id,
            'counts'  => [
                'properties' => $properties,
                'sellers'    => $sellers,
                'customers'  => $customers,
                'inquiries'  => $inquiries,
                'total'      => $properties + $sellers + $customers + $inquiries,
            ],
        ];
    }

    /**
     * Precompute active assigned asset counts keyed by user UUID using 4 grouped queries (no N+1).
     *
     * @return array<string, array{properties: int, sellers: int, customers: int, inquiries: int, total: int}>
     */
    public function getAssignmentCountsByUser(): array
    {
        $queries = [
            'properties' => $this->activePropertiesQuery()->whereNotNull('assigned_to_user_id'),
            'sellers'    => $this->activeSellersQuery()->whereNotNull('assigned_to_user_id'),
            'customers'  => $this->activeCustomersQuery()->whereNotNull('assigned_to_user_id'),
            'inquiries'  => $this->activeInquiriesQuery()->whereNotNull('assigned_to_user_id'),
        ];

        $byUser = [];

        foreach ($queries as $category => $query) {
            $rows = $query
                ->selectRaw('assigned_to_user_id, COUNT(*) as aggregate')
                ->groupBy('assigned_to_user_id')
                ->pluck('aggregate', 'assigned_to_user_id');

            foreach ($rows as $userId => $count) {
                $uid = (string) $userId;
                if (! isset($byUser[$uid])) {
                    $byUser[$uid] = [
                        'properties' => 0,
                        'sellers'    => 0,
                        'customers'  => 0,
                        'inquiries'  => 0,
                        'total'      => 0,
                    ];
                }
                $intCount = (int) $count;
                $byUser[$uid][$category] = $intCount;
                $byUser[$uid]['total'] += $intCount;
            }
        }

        return $byUser;
    }

    /**
     * Atomically transfer active assigned records from source user to an active target user (US 5.4).
     *
     * @param  array<string, mixed>  $data
     * @return array{
     *     type: 'success'|'error',
     *     message: string,
     *     moved?: array{properties: int, sellers: int, customers: int, inquiries: int},
     *     total_moved?: int,
     *     suspended?: bool
     * }
     * @throws ValidationException
     */
    public function reassignUserData(string $sourceUserId, array $data, ?User $actor = null): array
    {
        $sourceUser = User::with('role:id,is_system')->findOrFail($sourceUserId);
        $targetUser = User::where('status', 'active')->findOrFail((string) $data['target_user_id']);

        if ($sourceUser->id === $targetUser->id) {
            throw ValidationException::withMessages([
                'target_user_id' => 'User penerima tidak boleh sama dengan user asal.',
            ]);
        }

        $suspendSource = (bool) ($data['suspend_source'] ?? false);
        if ($suspendSource && $sourceUser->isSuperAdmin()) {
            return [
                'type'    => 'error',
                'message' => 'Akun Super Admin tidak dapat dinonaktifkan.',
            ];
        }

        $categories = array_values(array_unique($data['categories'] ?? []));
        $actorName  = $actor?->name ?? 'Owner';

        $moved = [
            'properties' => 0,
            'sellers'    => 0,
            'customers'  => 0,
            'inquiries'  => 0,
        ];
        $didSuspend = false;

        DB::transaction(function () use (
            $sourceUser,
            $targetUser,
            $categories,
            $suspendSource,
            $actor,
            $actorName,
            &$moved,
            &$didSuspend
        ): void {
            $now          = now();
            $activityRows = [];

            if (in_array('properties', $categories, true)) {
                $moved['properties'] = $this->activePropertiesQuery($sourceUser->id)
                    ->update([
                        'assigned_to_user_id' => $targetUser->id,
                        'updated_at'          => $now,
                    ]);
            }

            if (in_array('sellers', $categories, true)) {
                $moved['sellers'] = $this->activeSellersQuery($sourceUser->id)
                    ->update([
                        'assigned_to_user_id' => $targetUser->id,
                        'updated_at'          => $now,
                    ]);
            }

            if (in_array('customers', $categories, true)) {
                $customerQuery = $this->activeCustomersQuery($sourceUser->id);
                $customerIds   = (clone $customerQuery)->pluck('id');

                if ($customerIds->isNotEmpty()) {
                    $moved['customers'] = $customerQuery->update([
                        'assigned_to_user_id' => $targetUser->id,
                        'updated_at'          => $now,
                    ]);

                    $oldJson = json_encode([
                        'assigned_to_user_id' => $sourceUser->id,
                        'assignee_name'       => $sourceUser->name,
                    ], JSON_UNESCAPED_UNICODE);
                    $newJson = json_encode([
                        'title'               => 'Pengalihan Penanggung Jawab',
                        'assigned_to_user_id' => $targetUser->id,
                        'assignee_name'       => $targetUser->name,
                    ], JSON_UNESCAPED_UNICODE);

                    foreach ($customerIds as $customerId) {
                        $activityRows[] = [
                            'customer_id' => $customerId,
                            'inquiry_id'  => null,
                            'action_type' => 'reassignment',
                            'description' => "Tanggung jawab dialihkan dari {$sourceUser->name} ke {$targetUser->name} oleh {$actorName} (Bulk Re-assignment).",
                            'old_values'  => $oldJson,
                            'new_values'  => $newJson,
                            'created_at'  => $now,
                            'updated_at'  => $now,
                        ];
                    }
                }
            }

            if (in_array('inquiries', $categories, true)) {
                $inquiryQuery = $this->activeInquiriesQuery($sourceUser->id);
                $inquiries    = (clone $inquiryQuery)
                    ->with('property:id,title')
                    ->get(['id', 'customer_id', 'property_id']);

                if ($inquiries->isNotEmpty()) {
                    $moved['inquiries'] = $inquiryQuery->update([
                        'assigned_to_user_id' => $targetUser->id,
                        'updated_at'          => $now,
                    ]);

                    $oldJson = json_encode([
                        'assigned_to_user_id' => $sourceUser->id,
                        'assignee_name'       => $sourceUser->name,
                    ], JSON_UNESCAPED_UNICODE);
                    $newJson = json_encode([
                        'title'               => 'Pengalihan Penanggung Jawab Prospek',
                        'assigned_to_user_id' => $targetUser->id,
                        'assignee_name'       => $targetUser->name,
                    ], JSON_UNESCAPED_UNICODE);

                    foreach ($inquiries as $inquiry) {
                        if (! $inquiry->customer_id) {
                            continue;
                        }

                        $propTitle = $inquiry->property?->title;
                        $suffix    = $propTitle ? " ({$propTitle})" : '';

                        $activityRows[] = [
                            'customer_id' => $inquiry->customer_id,
                            'inquiry_id'  => $inquiry->id,
                            'action_type' => 'reassignment',
                            'description' => "Tanggung jawab prospek{$suffix} dialihkan dari {$sourceUser->name} ke {$targetUser->name} oleh {$actorName} (Bulk Re-assignment).",
                            'old_values'  => $oldJson,
                            'new_values'  => $newJson,
                            'created_at'  => $now,
                            'updated_at'  => $now,
                        ];
                    }
                }
            }

            if (! empty($activityRows)) {
                foreach (array_chunk($activityRows, 500) as $chunk) {
                    CustomerActivity::insert($chunk);
                }
            }

            if ($suspendSource && $sourceUser->status !== 'suspended') {
                $sourceUser->update(['status' => 'suspended']);
                $this->revokeUserSessions($sourceUser->id);
                $didSuspend = true;
            }

            Log::info('Bulk data re-assignment completed.', [
                'actor_id'       => $actor?->id,
                'source_user_id' => $sourceUser->id,
                'target_user_id' => $targetUser->id,
                'categories'     => $categories,
                'moved'          => $moved,
                'suspended'      => $didSuspend,
            ]);
        });

        $totalMoved = array_sum($moved);
        $breakdown  = collect([
            $moved['properties'] > 0 ? "{$moved['properties']} Properti" : null,
            $moved['sellers'] > 0 ? "{$moved['sellers']} Seller" : null,
            $moved['customers'] > 0 ? "{$moved['customers']} Customer" : null,
            $moved['inquiries'] > 0 ? "{$moved['inquiries']} Inquiry" : null,
        ])->filter()->implode(', ');

        if ($totalMoved === 0 && ! $didSuspend) {
            return [
                'type'        => 'error',
                'message'     => 'User ini tidak memiliki aset aktif pada kategori terpilih untuk dipindahkan.',
                'moved'       => $moved,
                'total_moved' => 0,
                'suspended'   => false,
            ];
        }

        if ($totalMoved > 0) {
            $message = "{$totalMoved} data berhasil dipindahkan ke {$targetUser->name} ({$breakdown}).";
        } else {
            $message = 'Tidak ada data aktif pada kategori terpilih untuk dipindahkan.';
        }

        if ($didSuspend) {
            $message .= " Akun {$sourceUser->name} dinonaktifkan.";
        }

        return [
            'type'        => 'success',
            'message'     => $message,
            'moved'       => $moved,
            'total_moved' => $totalMoved,
            'suspended'   => $didSuspend,
        ];
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /** @return Builder<Property> */
    private function activePropertiesQuery(?string $userId = null): Builder
    {
        $query = Property::query()
            ->where(function (Builder $q): void {
                $q->whereNull('status')->orWhere('status', '!=', 'sold');
            })
            ->where(function (Builder $q): void {
                $q->whereNull('seller_pipeline_status')->orWhere('seller_pipeline_status', '!=', 'rejected');
            });

        if ($userId !== null) {
            $query->where('assigned_to_user_id', $userId);
        }

        return $query;
    }

    /** @return Builder<Seller> */
    private function activeSellersQuery(?string $userId = null): Builder
    {
        $query = Seller::query();

        if ($userId !== null) {
            $query->where('assigned_to_user_id', $userId);
        }

        return $query;
    }

    /** @return Builder<Client> */
    private function activeCustomersQuery(?string $userId = null): Builder
    {
        $query = Client::query();

        if ($userId !== null) {
            $query->where('assigned_to_user_id', $userId);
        }

        return $query;
    }

    /** @return Builder<Inquiry> */
    private function activeInquiriesQuery(?string $userId = null): Builder
    {
        $query = Inquiry::query()->where(function (Builder $q): void {
            $q->whereNull('pipeline_status')->orWhereNotIn('pipeline_status', ['won', 'lost']);
        });

        if ($userId !== null) {
            $query->where('assigned_to_user_id', $userId);
        }

        return $query;
    }

    /**
     * @throws ValidationException
     */
    private function ensureUniquePhone(string $phone, ?string $ignoreUserId = null): void
    {
        $query = User::where('phone', $phone);

        if ($ignoreUserId !== null) {
            $query->where('id', '!=', $ignoreUserId);
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'phone' => 'Nomor WhatsApp sudah terdaftar pada akun lain.',
            ]);
        }
    }

    private function revokeUserSessions(string $userId): void
    {
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $userId)
                ->delete();
        }
    }

    private function sendActivationEmail(User $user, string $rawToken): void
    {
        $user->loadMissing('role:id,name');

        $activationUrl = URL::temporarySignedRoute(
            'account.activation.show',
            now()->addHours(72),
            [
                'user'  => $user->id,
                'token' => $rawToken,
            ]
        );

        Mail::to($user->email)->send(new AccountActivationMail($user, $activationUrl));
    }

    private function sendVerifyNewEmail(User $user, string $newEmail, string $rawToken): void
    {
        $verificationUrl = URL::temporarySignedRoute(
            'account.verify-new-email',
            now()->addHours(72),
            [
                'user'  => $user->id,
                'token' => $rawToken,
            ]
        );

        Mail::to($newEmail)->send(new VerifyNewEmailMail($user, $newEmail, $verificationUrl));
    }

    /** Normalise phone: strip non-digits, convert 08xx → 628xx. */
    private function formatPhone(string $phone): string
    {
        $clean = preg_replace('/\D/', '', $phone) ?? '';

        if (str_starts_with($clean, '08')) {
            $clean = '628' . substr($clean, 2);
        } elseif (str_starts_with($clean, '8') && strlen($clean) <= 12) {
            $clean = '628' . substr($clean, 1);
        }

        return $clean;
    }
}
