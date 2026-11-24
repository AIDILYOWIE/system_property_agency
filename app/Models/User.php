<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasUuids, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'email_verified_at',
        'password',
        'role_id',
        'phone',
        'status',
        'permission_overrides',
        'last_login_at',
        'activation_token_hash',
        'must_change_password',
        'pending_email',
        'pending_email_token_hash',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'activation_token_hash',
        'pending_email_token_hash',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at'    => 'datetime',
            'last_login_at'        => 'datetime',
            'password'             => 'hashed',
            'permission_overrides' => 'array',
            'must_change_password' => 'boolean',
        ];
    }

    // ─── Relations ────────────────────────────────────────────────────────────

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

    /** Whether the user is waiting to complete email activation & password setup. */
    public function isPendingActivation(): bool
    {
        return $this->activation_token_hash !== null && $this->email_verified_at === null;
    }

    /** Resolve effective permissions: role base merged with individual overrides. */
    public function resolvedPermissions(): array
    {
        $base      = $this->role?->permissions ?? [];
        $overrides = $this->permission_overrides ?? [];

        return array_merge($base, $overrides);
    }

    public function can_do(string $permission): bool
    {
        return (bool) ($this->resolvedPermissions()[$permission] ?? false);
    }

    public function isSuperAdmin(): bool
    {
        return $this->role?->is_system === true;
    }
}
