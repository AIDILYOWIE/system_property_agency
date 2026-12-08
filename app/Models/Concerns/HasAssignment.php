<?php

namespace App\Models\Concerns;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait HasAssignment
{
    /**
     * Individual staff member assigned as PIC for this record.
     */
    public function assignedUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to_user_id');
    }

    /**
     * Role group assigned as PIC for this record.
     */
    public function assignedRole(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'assigned_to_role_id');
    }
}
