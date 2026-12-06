<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Support\PasswordPolicy;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class NewPasswordController extends Controller
{
    private const INVALID_RESET_MESSAGE = 'Tautan reset password tidak valid atau telah kedaluwarsa.';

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
                'token.required' => self::INVALID_RESET_MESSAGE,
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
                'email' => [self::INVALID_RESET_MESSAGE],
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
                    'password'              => Hash::make((string) $request->input('password')),
                    'remember_token'        => Str::random(60),
                    'must_change_password'  => false,
                    'activation_token_hash' => null,
                ])->save();

                // US 6.3 Rule 4: Invalidate all active sessions on other devices after password reset
                if (config('session.driver') === 'database') {
                    DB::table(config('session.table', 'sessions'))
                        ->where('user_id', $user->id)
                        ->delete();
                }

                // Clear login lockout counter for this email + client IP upon successful recovery
                RateLimiter::clear(LoginRequest::throttleKeyFor($user->email, $request->ip()));

                event(new PasswordReset($user));
            }
        );

        if ($status === Password::PASSWORD_RESET) {
            return redirect()->route('login')->with(
                'status',
                'Password Anda berhasil direset. Silakan masuk dengan password baru.'
            );
        }

        $errorMessage = $status === Password::RESET_THROTTLED
            ? 'Terlalu banyak percobaan reset password. Coba lagi beberapa saat.'
            : self::INVALID_RESET_MESSAGE;

        throw ValidationException::withMessages([
            'email' => [$errorMessage],
        ]);
    }
}
