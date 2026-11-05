<?php

namespace App\Http\Controllers;

use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;

class RoleController extends Controller
{
    // ─── All permission keys (used for validation) ────────────────────────────

    private const PERMISSION_KEYS = [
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

    // ─── Store (Create) ───────────────────────────────────────────────────────

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:100|unique:roles,name',
            'description' => 'nullable|string|max:255',
            'data_scope'  => 'required|in:all_data,assigned_only',
            'permissions' => 'required|array',
        ]);

        $permissions = $this->buildPermissions($request->input('permissions', []));

        Role::create([
            'name'        => $validated['name'],
            'description' => $validated['description'] ?? null,
            'data_scope'  => $validated['data_scope'],
            'is_system'   => false,
            'permissions' => $permissions,
        ]);

        return redirect()->back()->with('success', 'Role berhasil dibuat.');
    }

    // ─── Update (Edit) ────────────────────────────────────────────────────────

    public function update(Request $request, int $id): RedirectResponse
    {
        $role = Role::findOrFail($id);

        // Block editing system roles
        if ($role->is_system) {
            return redirect()->back()->with('error', 'Role sistem tidak dapat diubah.');
        }

        $validated = $request->validate([
            'name'        => 'required|string|max:100|unique:roles,name,' . $id,
            'description' => 'nullable|string|max:255',
            'data_scope'  => 'required|in:all_data,assigned_only',
            'permissions' => 'required|array',
        ]);

        $permissions = $this->buildPermissions($request->input('permissions', []));

        $role->update([
            'name'        => $validated['name'],
            'description' => $validated['description'] ?? null,
            'data_scope'  => $validated['data_scope'],
            'permissions' => $permissions,
        ]);

        return redirect()->back()->with('success', 'Role berhasil diperbarui.');
    }

    // ─── Destroy (Delete) ─────────────────────────────────────────────────────

    public function destroy(int $id): RedirectResponse
    {
        $role = Role::withCount('users')->findOrFail($id);

        if ($role->is_system) {
            return redirect()->back()->with('error', 'Role sistem tidak dapat dihapus.');
        }

        if ($role->users_count > 0) {
            return redirect()->back()->with(
                'error',
                'Role ini masih digunakan oleh ' . $role->users_count . ' karyawan. Pindahkan mereka ke role lain terlebih dahulu.'
            );
        }

        $role->delete();

        return redirect()->back()->with('success', 'Role berhasil dihapus.');
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /** Normalise incoming permission toggles into a keyed boolean map. */
    private function buildPermissions(array $incoming): array
    {
        $result = [];
        foreach (self::PERMISSION_KEYS as $key) {
            $result[$key] = (bool) ($incoming[$key] ?? false);
        }
        return $result;
    }
}
