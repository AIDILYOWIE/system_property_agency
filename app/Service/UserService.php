<?php

namespace App\Service;

use App\Mail\AccountActivationMail;
use App\Mail\VerifyNewEmailMail;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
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

    // ─── Private Helpers ──────────────────────────────────────────────────────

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
