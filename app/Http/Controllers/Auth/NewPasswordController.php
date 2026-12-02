<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\PasswordPolicy;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class NewPasswordController extends Controller
{
    /**
     * Display the password reset view.
     */
    public function create(Request $request): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'email' => $request->email,
            'token' => $request->route('token'),
        ]);
    }

    /**
     * Handle an incoming new password request (US 6.3 Rules 2 & 4).
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->validate(
            [
                'token'    => ['required'],
                'email'    => ['required', 'email'],
                'password' => PasswordPolicy::rules(),
            ],
            [
                'email.required' => 'Email wajib diisi.',
                'email.email'    => 'Format email tidak valid.',
                ...PasswordPolicy::messages('password', 'Password baru wajib diisi.'),
            ],
        );

        $normalizedEmail = strtolower(trim((string) $request->input('email')));
        $targetUser = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();

        // US 6.3 Rule 2: Block suspended users from executing token-based reset
        if ($targetUser && $targetUser->status === 'suspended') {
            throw ValidationException::withMessages([
                'email' => ['Tautan reset password tidak valid atau telah kedaluwarsa.'],
            ]);
        }

        $credentials = [
            'token'                 => $request->input('token'),
            'email'                 => $targetUser?->email ?? $normalizedEmail,
            'password'              => $request->input('password'),
            'password_confirmation' => $request->input('password_confirmation'),
        ];

        $status = Password::reset(
            $credentials,
            function (User $user) use ($request) {
                $user->forceFill([
                    'password'             => Hash::make((string) $request->input('password')),
                    'remember_token'       => Str::random(60),
                    'must_change_password' => false,
                ])->save();

                // US 6.3 Rule 4: Invalidate all active sessions on other devices after password reset
                if (config('session.driver') === 'database') {
                    DB::table(config('session.table', 'sessions'))
                        ->where('user_id', $user->id)
                        ->delete();
                }

                event(new PasswordReset($user));
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('login')->with(
                'status',
                'Password Anda berhasil direset. Silakan masuk dengan password baru.'
            );
        }

        throw ValidationException::withMessages([
            'email' => [trans($status)],
        ]);
    }
}
