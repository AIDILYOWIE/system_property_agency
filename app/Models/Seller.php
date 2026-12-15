<?php

namespace App\Models;

use App\Models\Concerns\HasAssignment;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Seller extends Model
{
    use HasAssignment, HasUuids;

    protected $fillable = [
        'name',
        'phone',
        'email',
        'source',
        'notes',
        'assigned_to_user_id',
        'assigned_to_role_id',
    ];

    public function properties()
    {
        return $this->hasMany(Property::class, 'seller_id');
    }
}
