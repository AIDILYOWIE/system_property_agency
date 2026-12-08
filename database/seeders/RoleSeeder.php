<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;

class RoleSeeder extends Seeder
{
    // ─── Full permission map (all ON = Super Admin) ───────────────────────────

    private static function allPermissions(bool $value = true): array
    {
        $keys = [
            'inventory.view_all',
            'inventory.view_detail',
            'inventory.create',
            'inventory.edit',
            'inventory.toggle_visibility',
            'inventory.relist',
            'inventory.generate_dossier',
            'crm.view_all',
            'crm.view_detail',
            'crm.create_manual',
            'crm.edit',
            'crm.move_pipeline',
            'crm.execute_deal',
            'crm.one_click_wa',
            'seller.view_all',
            'seller.view_detail',
            'seller.create_contact',
            'seller.edit_profile',
            'seller.add_property',
            'seller.move_pipeline',
            'seller.execute_listed',
            'seller.execute_rejected',
            'seller.one_click_wa',
        ];

        return array_fill_keys($keys, $value);
    }

    public function run(): void
    {
        // ── 1. Super Admin (system-locked) ────────────────────────────────────
        Role::updateOrCreate(['name' => 'Super Admin'], [
            'description' => 'Akses mutlak ke seluruh sistem. Tidak dapat diubah.',
            'data_scope'  => 'all_data',
            'is_system'   => true,
            'permissions' => self::allPermissions(true),
        ]);

        // ── 2. Sales Agent (preset) ───────────────────────────────────────────
        Role::updateOrCreate(['name' => 'Sales Agent'], [
            'description' => 'Agen lapangan — fokus pada prospek dan interaksi klien.',
            'data_scope'  => 'assigned_only',
            'is_system'   => false,
            'permissions' => [
                // Inventory — view & dossier only
                'inventory.view_all'          => true,
                'inventory.view_detail'       => true,
                'inventory.create'            => false,
                'inventory.edit'              => false,
                'inventory.toggle_visibility' => false,
                'inventory.relist'            => false,
                'inventory.generate_dossier'  => true,
                // CRM — full except execute deal
                'crm.view_all'      => true,
                'crm.view_detail'   => true,
                'crm.create_manual' => true,
                'crm.edit'          => true,
                'crm.move_pipeline' => true,
                'crm.execute_deal'  => false,
                'crm.one_click_wa'  => true,
                // Seller — no access
                'seller.view_all'         => false,
                'seller.view_detail'      => false,
                'seller.create_contact'   => false,
                'seller.edit_profile'     => false,
                'seller.add_property'     => false,
                'seller.move_pipeline'    => false,
                'seller.execute_listed'   => false,
                'seller.execute_rejected' => false,
                'seller.one_click_wa'     => false,
            ],
        ]);

        // ── 3. Admin Staff (preset) ───────────────────────────────────────────
        Role::updateOrCreate(['name' => 'Admin Staff'], [
            'description' => 'Staf back-office — manajemen inventaris dan data pra-listing.',
            'data_scope'  => 'all_data',
            'is_system'   => false,
            'permissions' => [
                // Inventory — full except toggle visibility & relist
                'inventory.view_all'          => true,
                'inventory.view_detail'       => true,
                'inventory.create'            => true,
                'inventory.edit'              => true,
                'inventory.toggle_visibility' => false,
                'inventory.relist'            => false,
                'inventory.generate_dossier'  => true,
                // CRM — no access
                'crm.view_all'      => false,
                'crm.view_detail'   => false,
                'crm.create_manual' => false,
                'crm.edit'          => false,
                'crm.move_pipeline' => false,
                'crm.execute_deal'  => false,
                'crm.one_click_wa'  => false,
                // Seller — full
                'seller.view_all'         => true,
                'seller.view_detail'      => true,
                'seller.create_contact'   => true,
                'seller.edit_profile'     => true,
                'seller.add_property'     => true,
                'seller.move_pipeline'    => true,
                'seller.execute_listed'   => true,
                'seller.execute_rejected' => true,
                'seller.one_click_wa'     => true,
            ],
        ]);
    }
}
