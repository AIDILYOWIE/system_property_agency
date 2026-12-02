<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Support\PasswordPolicy;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class PasswordController extends Controller
{
    /**
     * Update the authenticated user's password (US 6.4).
     */
    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate(
            [
                'current_password' => ['required', 'current_password'],
                'password'         => PasswordPolicy::rules(),
            ],
            [
                'current_password.required'         => 'Password saat ini wajib diisi.',
                'current_password.current_password' => 'Password saat ini tidak sesuai.',
                ...PasswordPolicy::messages('password', 'Password baru wajib diisi.'),
            ],
        );

        $user = $request->user();

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Purge other database sessions; AuthenticateSession updates current session hash on response
        if (config('session.driver') === 'database') {
            DB::table(config('session.table', 'sessions'))
                ->where('user_id', $user->id)
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }

        return back()->with('success', 'Password Anda berhasil diperbarui.');
    }
}
