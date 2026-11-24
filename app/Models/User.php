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
        'password',
        'role_id',
        'phone',
        'status',
        'permission_overrides',
        'last_login_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at'    => 'datetime',
            'last_login_at'        => 'datetime',
            'password'             => 'hashed',
            'permission_overrides' => 'array',
        ];
    }

    // ─── Relations ────────────────────────────────────────────────────────────

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class);
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────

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
