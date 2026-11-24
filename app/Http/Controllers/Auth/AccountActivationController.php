<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class AccountActivationController extends Controller
{
    /**
     * Display the account activation & initial password creation page (US 6.2).
     */
    public function show(Request $request, User $user): Response
    {
        $isValid = $this->hasValidActivationToken($request, $user);

        return Inertia::render('Auth/ActivateAccount', [
            'valid'     => $isValid,
            'userName'  => $user->name,
            'userEmail' => $user->email,
            'postUrl'   => $request->getRequestUri(),
        ]);
    }

    /**
     * Activate account, verify email ownership, set password, and log in (US 6.2).
     */
    public function store(Request $request, User $user): RedirectResponse
    {
        if (! $this->hasValidActivationToken($request, $user)) {
            return redirect()->back()->withErrors([
                'password' => 'Tautan aktivasi tidak valid, sudah pernah digunakan, atau telah melewati batas 72 jam.',
            ]);
        }

        $validated = $request->validate(
            [
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'regex:/^(?=.*[a-zA-Z])(?=.*\d).+$/',
                    'confirmed',
                ],
            ],
            [
                'password.required'  => 'Password wajib diisi.',
                'password.min'       => 'Password wajib minimal 8 karakter.',
                'password.regex'     => 'Password wajib mengandung kombinasi huruf dan angka.',
                'password.confirmed' => 'Konfirmasi password tidak cocok.',
            ]
        );

        $user->forceFill([
            'password'              => Hash::make($validated['password']),
            'email_verified_at'     => now(),
            'status'                => 'active',
            'activation_token_hash' => null,
            'must_change_password'  => false,
            'last_login_at'         => now(),
        ])->save();

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->route('dashboard')->with(
            'success',
            'Akun Anda berhasil diaktifkan dan email telah terverifikasi.'
        );
    }

    /**
     * Verify and activate a pending new email address changed by Owner (US 6.2 Rule 5).
     */
    public function verifyNewEmail(Request $request, User $user): RedirectResponse
    {
        $token = (string) $request->query('token', '');
        $isValid = $request->hasValidSignature()
            && ! empty($user->pending_email)
            && ! empty($user->pending_email_token_hash)
            && $token !== ''
            && hash_equals($user->pending_email_token_hash, hash('sha256', $token));

        if (! $isValid) {
            $targetRoute = Auth::check() ? 'dashboard' : 'login';

            return redirect()->route($targetRoute)->with(
                'error',
                'Tautan verifikasi email baru tidak valid, sudah digunakan, atau telah kedaluwarsa.'
            );
        }

        $newEmail = $user->pending_email;

        $emailTaken = User::where('email', $newEmail)
            ->where('id', '!=', $user->id)
            ->exists();

        if ($emailTaken) {
            return redirect()->route(Auth::check() ? 'dashboard' : 'login')->with(
                'error',
                'Alamat email tersebut sudah digunakan oleh akun lain.'
            );
        }

        $user->forceFill([
            'email'                    => $newEmail,
            'email_verified_at'        => now(),
            'pending_email'            => null,
            'pending_email_token_hash' => null,
        ])->save();

        if (Auth::check()) {
            return redirect()->route('dashboard')->with(
                'success',
                'Alamat email login Anda berhasil diperbarui dan diverifikasi.'
            );
        }

        return redirect()->route('login')->with(
            'status',
            'Alamat email baru Anda berhasil diverifikasi. Silakan masuk menggunakan email baru Anda.'
        );
    }

    /**
     * Display the Force Password Change screen for first-time Temporary Password login (US 6.2).
     */
    public function showForcePasswordChange(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! $user || ! $user->must_change_password) {
            return redirect()->route('dashboard');
        }

        return Inertia::render('Auth/ForcePasswordChange', [
            'userName'  => $user->name,
            'userEmail' => $user->email,
        ]);
    }

    /**
     * Handle forced password update on first login with Temporary Password (US 6.2).
     */
    public function updateForcedPassword(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user || ! $user->must_change_password) {
            return redirect()->route('dashboard');
        }

        $validated = $request->validate(
            [
                'password' => [
                    'required',
                    'string',
                    'min:8',
                    'regex:/^(?=.*[a-zA-Z])(?=.*\d).+$/',
                    'confirmed',
                ],
            ],
            [
                'password.required'  => 'Password baru wajib diisi.',
                'password.min'       => 'Password wajib minimal 8 karakter.',
                'password.regex'     => 'Password wajib mengandung kombinasi huruf dan angka.',
                'password.confirmed' => 'Konfirmasi password tidak cocok.',
            ]
        );

        if (Hash::check($validated['password'], $user->password)) {
            return redirect()->back()->withErrors([
                'password' => 'Password baru tidak boleh sama dengan Temporary Password.',
            ]);
        }

        // Note: email_verified_at remains null per US 6.2 Fallback Path Rule 3
        $user->forceFill([
            'password'             => Hash::make($validated['password']),
            'must_change_password' => false,
        ])->save();

        return redirect()->route('dashboard')->with(
            'success',
            'Password Anda berhasil diperbarui. Selamat bekerja!'
        );
    }

    /**
     * Validate cryptographic signed URL (72h expiry) and single-use token hash.
     */
    private function hasValidActivationToken(Request $request, User $user): bool
    {
        if (! $request->hasValidSignature()) {
            return false;
        }

        $token = (string) $request->query('token', '');

        if ($token === '' || empty($user->activation_token_hash) || $user->email_verified_at !== null) {
            return false;
        }

        return hash_equals($user->activation_token_hash, hash('sha256', $token));
    }
}
