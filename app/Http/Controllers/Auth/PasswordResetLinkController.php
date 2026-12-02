<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetLinkController extends Controller
{
    private const GENERIC_RESET_STATUS = 'Jika email terdaftar, link reset telah dikirim.';

    /**
     * Display the password reset link request view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming password reset link request (US 6.3 Rules 1 & 2).
     * Always returns an identical response regardless of account existence or suspension status.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate(
            [
                'email' => ['required', 'email'],
            ],
            [
                'email.required' => 'Email wajib diisi.',
                'email.email'    => 'Format email tidak valid.',
            ],
        );

        $normalizedEmail = strtolower(trim($validated['email']));
        $user = User::whereRaw('LOWER(email) = ?', [$normalizedEmail])->first();

        // US 6.3 Rule 2: Never issue recovery links for suspended users
        if ($user && $user->status !== 'suspended') {
            Password::sendResetLink(['email' => $user->email]);
        }

        return back()->with('status', self::GENERIC_RESET_STATUS);
    }
}
