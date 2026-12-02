<?php

namespace App\Service;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class ProfileService
{
    /**
     * Build read-only metadata and active session summary for the Profile page (US 6.4).
     *
     * @return array{
     *     pending_email: string|null,
     *     last_login_at: string|null,
     *     last_login_ip: string|null,
     *     active_sessions_count: int
     * }
     */
    public function getProfileMeta(User $user): array
    {
        $user->loadMissing('role:id,name,data_scope,is_system');

        $activeSessionsCount = config('session.driver') === 'database'
            ? DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->count()
            : 1;

        return [
            'pending_email'         => $user->pending_email,
            'last_login_at'         => $user->last_login_at?->toIso8601String(),
            'last_login_ip'         => $user->last_login_ip,
            'active_sessions_count' => max(1, $activeSessionsCount),
        ];
    }

    /**
     * Invalidate all active sessions on other devices while preserving the current session (US 6.4).
     */
    public function logoutOtherDevices(User $user, string $currentPassword, string $currentSessionId): void
    {
        Auth::guard('web')->logoutOtherDevices($currentPassword);

        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $currentSessionId)
                ->delete();
        }
    }
}
