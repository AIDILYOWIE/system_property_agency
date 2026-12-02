<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    /**
     * Display the authenticated user's read-only profile and security controls (US 6.4).
     * Identity fields are locked so changes remain centralized under Owner control (US 5.2).
     */
    public function edit(Request $request): Response
    {
        $user = $request->user();
        $user->loadMissing('role:id,name,data_scope,is_system');

        return Inertia::render('Profile/Edit', [
            'status'  => session('status'),
            'profile' => [
                'pending_email' => $user->pending_email,
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ],
        ]);
    }
}
