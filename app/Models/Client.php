<?php

namespace App\Models;

use App\Models\Concerns\HasAssignment;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    use HasAssignment, HasUuids;

    protected $table = 'customers';

    protected $fillable = [
        'full_name',
        'phone',
        'email',
        'source',
        'utm_source',
        'notes',
        'extra_data',
        'last_active_at',
        'utm_medium',
        'referrer',
        'assigned_to_user_id',
        'assigned_to_role_id',
    ];

    protected $casts = [
        'extra_data' => 'array',
        'last_active_at' => 'datetime',
    ];

    public function inquiries(): HasMany
    {
        return $this->hasMany(Inquiry::class, 'customer_id');
    }
}
