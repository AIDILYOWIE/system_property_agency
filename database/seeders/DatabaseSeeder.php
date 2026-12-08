<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Seed preset roles first (Super Admin, Sales Agent, Admin Staff)
        $this->call(RoleSeeder::class);

        // 2. Retrieve Super Admin role for Owner account
        $superAdminRole = Role::where('name', 'Super Admin')
            ->where('is_system', true)
            ->first();

        // 3. Seed Owner (Super Admin) account
        User::updateOrCreate(
            ['email' => 'owner@chrisproperty.com'],
            [
                'name'                  => 'Owner',
                'phone'                 => '6281234567890',
                'password'              => Hash::make('password123'),
                'role_id'               => $superAdminRole?->id,
                'status'                => 'active',
                'email_verified_at'     => now(),
                'activation_token_hash' => null,
                'must_change_password'  => false,
                'permission_overrides'  => null,
            ]
        );
    }
}
