<?php

namespace App\Http\Controllers;

use App\Http\Requests\Profile\LogoutOtherDevicesRequest;
use App\Service\ProfileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function __construct(
        protected ProfileService $profileService
    ) {}

    /**
     * Display the authenticated user's read-only profile and security controls (US 6.4).
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('Profile/Edit', [
            'status'  => session('status'),
            'profile' => $this->profileService->getProfileMeta($request->user()),
        ]);
    }

    /**
     * Invalidate all active sessions on other browsers/devices while keeping current session active (US 6.4).
     */
    public function logoutOtherDevices(LogoutOtherDevicesRequest $request): RedirectResponse
    {
        $this->profileService->logoutOtherDevices(
            $request->user(),
            (string) $request->validated('current_password'),
            $request->session()->getId(),
        );

        return back()->with('success', 'Seluruh sesi di perangkat lain berhasil dihentikan.');
    }
}
