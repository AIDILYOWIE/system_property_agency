<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(Request $request): Response
    {
        $status = $request->session()->get('status');

        if ($status !== null) {
            $request->session()->forget('login_lockout');
        }

        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => $status,
            'lockout' => $this->resolveActiveLockout($request),
        ]);
    }

    /**
     * Resolve active rate-limit lockout state from session, purging stale entries.
     *
     * @return array{seconds: int, email: string|null}|null
     */
    private function resolveActiveLockout(Request $request): ?array
    {
        $lockout = $request->session()->get('login_lockout');

        if (! is_array($lockout)) {
            return null;
        }

        $remainingSeconds = (int) ($lockout['expires_at'] ?? 0) - now()->timestamp;

        if ($remainingSeconds <= 0) {
            $request->session()->forget('login_lockout');

            return null;
        }

        $email = isset($lockout['email']) && is_string($lockout['email']) && $lockout['email'] !== ''
            ? $lockout['email']
            : null;

        return [
            'seconds' => $remainingSeconds,
            'email' => $email,
        ];
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        return redirect()->intended(route('dashboard', absolute: false));
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
