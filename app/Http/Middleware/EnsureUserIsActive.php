<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    /**
     * Immediately revoke the active session if the authenticated user is suspended,
     * and enforce first-time password change when logged in with a Temporary Password.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return $next($request);
        }

        if ($user->status === 'suspended') {
            Auth::guard('web')->logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with(
                'error',
                'Akun Anda telah dinonaktifkan. Hubungi Administrator.'
            );
        }

        if (
            $user->must_change_password
            && ! $request->routeIs('account.force-password.*', 'logout')
        ) {
            return redirect()->route('account.force-password.show');
        }

        return $next($request);
    }
}
