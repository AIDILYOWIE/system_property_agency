<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    // ─── Store (Create User) ──────────────────────────────────────────────────

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name'                 => 'required|string|max:255',
            'email'                => 'required|email|unique:users,email',
            'phone'                => 'nullable|string|max:20|unique:users,phone',
            'role_id'              => 'required|exists:roles,id',
            'status'               => 'required|in:active,suspended',
            'password'             => 'required|string|min:8',
            'permission_overrides' => 'nullable|array',
        ]);

        $phone = $request->filled('phone')
            ? $this->formatPhone($request->input('phone'))
            : null;

        User::create([
            'name'                 => $validated['name'],
            'email'                => $validated['email'],
            'phone'                => $phone,
            'role_id'              => $validated['role_id'],
            'status'               => $validated['status'],
            'password'             => Hash::make($validated['password']),
            'permission_overrides' => $validated['permission_overrides'] ?? null,
        ]);

        return redirect()->back()->with('success', 'Akun karyawan berhasil dibuat.');
    }

    // ─── Update (Edit User) ───────────────────────────────────────────────────

    public function update(Request $request, string $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        // Super Admin cannot be edited (role/status protection)
        if ($user->isSuperAdmin()) {
            return redirect()->back()->with('error', 'Akun Super Admin tidak dapat diubah.');
        }

        $validated = $request->validate([
            'name'                 => 'required|string|max:255',
            'email'                => 'required|email|unique:users,email,' . $id,
            'phone'                => 'nullable|string|max:20|unique:users,phone,' . $id,
            'role_id'              => 'required|exists:roles,id',
            'status'               => 'required|in:active,suspended',
            'password'             => 'nullable|string|min:8',
            'permission_overrides' => 'nullable|array',
        ]);

        // Prevent assigning Super Admin role to another user
        $role = Role::find($validated['role_id']);
        if ($role && $role->is_system && $user->id !== Auth::id()) {
            return redirect()->back()->with('error', 'Role Super Admin tidak dapat di-assign ke user lain.');
        }

        $phone = $request->filled('phone')
            ? $this->formatPhone($request->input('phone'))
            : null;

        $data = [
            'name'                 => $validated['name'],
            'email'                => $validated['email'],
            'phone'                => $phone,
            'role_id'              => $validated['role_id'],
            'status'               => $validated['status'],
            'permission_overrides' => $validated['permission_overrides'] ?? null,
        ];

        if ($request->filled('password')) {
            $data['password'] = Hash::make($validated['password']);
        }

        $user->update($data);

        return redirect()->back()->with('success', 'Data karyawan berhasil diperbarui.');
    }

    // ─── Toggle Status (Suspend / Activate) ───────────────────────────────────

    public function toggleStatus(string $id): RedirectResponse
    {
        $user = User::findOrFail($id);

        if ($user->isSuperAdmin()) {
            return redirect()->back()->with('error', 'Akun Super Admin tidak dapat dinonaktifkan.');
        }

        $newStatus = $user->status === 'active' ? 'suspended' : 'active';
        $user->update(['status' => $newStatus]);

        // Immediately revoke all sessions for suspended users
        if ($newStatus === 'suspended') {
            DB::table('sessions')->where('user_id', $user->id)->delete();
        }

        $msg = $newStatus === 'suspended' ? 'Akun berhasil dinonaktifkan.' : 'Akun berhasil diaktifkan.';

        return redirect()->back()->with('success', $msg);
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    /** Normalise phone: strip non-digits, convert 08xx → 628xx. */
    private function formatPhone(string $phone): string
    {
        $clean = preg_replace('/\D/', '', $phone);

        if (str_starts_with($clean, '08')) {
            $clean = '628' . substr($clean, 2);
        } elseif (str_starts_with($clean, '8') && strlen($clean) <= 12) {
            $clean = '628' . substr($clean, 1);
        }

        return $clean;
    }
}
