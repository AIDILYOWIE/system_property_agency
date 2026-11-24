<?php

namespace App\Http\Controllers;

use App\Models\Facility;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FacilityController extends Controller
{
    public function index()
    {
        $facilities = Facility::all();

        $roles = Role::withCount('users')
            ->orderBy('is_system', 'desc')
            ->orderBy('name')
            ->get()
            ->map(fn($r) => [
                'id'          => $r->id,
                'name'        => $r->name,
                'description' => $r->description,
                'data_scope'  => $r->data_scope,
                'is_system'   => $r->is_system,
                'permissions' => $r->permissions,
                'users_count' => $r->users_count,
            ]);

        $users = User::with('role:id,name,is_system')
            ->orderBy('name')
            ->get()
            ->map(fn($u) => [
                'id'                    => $u->id,
                'name'                  => $u->name,
                'email'                 => $u->email,
                'email_verified_at'     => $u->email_verified_at?->toDateTimeString(),
                'pending_email'         => $u->pending_email,
                'is_pending_activation' => $u->isPendingActivation(),
                'must_change_password'  => (bool) $u->must_change_password,
                'phone'                 => $u->phone,
                'status'                => $u->status,
                'role_id'               => $u->role_id,
                'role'                  => $u->role ? ['id' => $u->role->id, 'name' => $u->role->name, 'is_system' => $u->role->is_system] : null,
                'permission_overrides'  => $u->permission_overrides,
                'last_login_at'         => $u->last_login_at?->toDateTimeString(),
                'created_at'            => $u->created_at->toDateString(),
            ]);

        return Inertia::render('Settings/Index', [
            'facilities' => $facilities,
            'roles'      => $roles,
            'users'      => $users,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'category'  => 'required|string|max:100',
            'name'      => 'required|string|max:100',
            'icon_name' => 'required|string|max:100',
        ]);

        Facility::create($validated);

        return redirect()->back()->with('success', 'Fasilitas berhasil ditambahkan.');
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'category'  => 'required|string|max:100',
            'name'      => 'required|string|max:100',
            'icon_name' => 'required|string|max:100',
        ]);

        $facility = Facility::findOrFail($id);
        $facility->update($validated);

        return redirect()->back()->with('success', 'Fasilitas berhasil diperbarui.');
    }

    public function destroy($id)
    {
        $facility = Facility::findOrFail($id);
        $facility->delete();

        return redirect()->back()->with('success', 'Fasilitas berhasil dihapus.');
    }
}
