<?php

namespace App\Http\Controllers;

use App\Http\Requests\Facility\FacilityRequest;
use App\Service\FacilityService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class FacilityController extends Controller
{
    public function __construct(
        protected FacilityService $facilityService
    ) {}

    /**
     * Display the Settings dashboard with facilities, roles, and users.
     */
    public function index(): Response
    {
        return Inertia::render('Settings/Index', $this->facilityService->getSettingsData());
    }

    /**
     * Store a new master facility item.
     */
    public function store(FacilityRequest $request): RedirectResponse
    {
        $this->facilityService->createFacility($request->validated());

        return redirect()->back()->with('success', 'Fasilitas berhasil ditambahkan.');
    }

    /**
     * Update an existing master facility item.
     */
    public function update(FacilityRequest $request, $id): RedirectResponse
    {
        $this->facilityService->updateFacility($id, $request->validated());

        return redirect()->back()->with('success', 'Fasilitas berhasil diperbarui.');
    }

    /**
     * Remove a master facility item.
     */
    public function destroy($id): RedirectResponse
    {
        $this->facilityService->deleteFacility($id);

        return redirect()->back()->with('success', 'Fasilitas berhasil dihapus.');
    }
}
