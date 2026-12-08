<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Support\Access;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class RoleController extends Controller
{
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
        foreach (Access::PERMISSION_KEYS as $key) {
            $result[$key] = (bool) ($incoming[$key] ?? false);
        }
        return $result;
    }
}
