<?php

namespace App\Http\Controllers;

use App\Http\Requests\SellerPropertyRequest;
use App\Http\Requests\SellerRequest;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\Seller;
use App\Service\SellerService;
use App\Support\Assignment;

class SellerController extends Controller
{
    protected SellerService $sellerService;

    public function __construct(SellerService $sellerService)
    {
        $this->sellerService = $sellerService;
    }

    public function index()
    {
        $sellers = Seller::with('assignedUser:id,name')->withCount([
            'properties',
            'properties as active_properties_count' => function ($query) {
                $query->where(function ($subQuery) {
                    $subQuery->whereNull('seller_pipeline_status')
                        ->orWhereNotIn('seller_pipeline_status', ['listed', 'rejected']);
                });
            },
        ])->latest()->get();

        return Inertia::render('Seller/Seller', [
            'sellers' => $sellers
        ]);
    }

    public function create()
    {
        return Inertia::render('Seller/AddSeller', [
            'assigneeOptions' => Assignment::activeUsers(),
        ]);
    }

    public function store(SellerRequest $request)
    {
        // 1. HTTP Validation (Handled by SellerRequest)
        $validated = $request->validated();

        // 2. Delegate to Service Layer
        $seller = $this->sellerService->createSeller($validated);

        // 3. Output / Response
        return redirect()->route('seller.show', $seller->id)
            ->with('success', 'Seller berhasil ditambahkan. Tambahkan properti pertama?');
    }

    // Placeholder for US 4.3 (Seller Detail) — loads seller + their properties
    public function show(Seller $seller)
    {
        $seller->load([
            'assignedUser:id,name',
            'properties.images' => function ($query) {
                $query->where('is_main_thumbnail', true);
            },
        ]);

        return Inertia::render('Seller/DetailSeller', [
            'seller'     => $seller,
            'properties' => $seller->properties,
        ]);
    }

    /**
     * Render the Edit Seller form pre-populated with seller data and active assignees.
     */
    public function edit(Seller $seller)
    {
        $seller->load('assignedUser:id,name');

        return Inertia::render('Seller/EditSeller', [
            'seller'          => $seller,
            'assigneeOptions' => Assignment::activeUsers(),
        ]);
    }

    /**
     * Update an existing seller's profile and PIC assignee.
     */
    public function update(SellerRequest $request, Seller $seller)
    {
        $this->sellerService->updateSeller($seller, $request->validated());

        return redirect()->route('seller.show', $seller->id)
            ->with('success', 'Profil seller berhasil diperbarui.');
    }

    /**
     * Update inline notes from Seller Detail page.
     */
    public function updateNotes(Request $request, Seller $seller)
    {
        $validated = $request->validate([
            'notes' => 'nullable|string',
        ]);

        $this->sellerService->updateNotes($seller, $validated['notes'] ?? null);

        return redirect()->route('seller.show', $seller->id)
            ->with('success', 'Catatan seller berhasil diperbarui.');
    }

    /**
     * Return properties that have no seller assigned yet (seller_id IS NULL).
     * Used by the "Assign Property" picker modal in Seller Detail page.
     */
    public function unassignedProperties()
    {
        $properties = $this->sellerService->getUnassignedProperties();

        return response()->json(
            $properties->map(fn($p) => (new PropertyResource($p))->resolve())
        );
    }

    /**
     * Assign an existing (unassigned) property to a seller.
     * Sets seller_id and seller_pipeline_status = 'incoming'.
     */
    public function assignProperty(Seller $seller, Property $property)
    {
        $this->sellerService->assignProperty($seller, $property);

        return redirect()->route('seller.show', $seller->id)
            ->with('success', 'Properti berhasil ditautkan ke seller.');
    }

    /**
     * US 4.2 — Store a new pra-listing property for a seller via modal.
     * Seller ID is auto-assigned from context — not chosen by the user.
     */
    public function storeProperty(SellerPropertyRequest $request, Seller $seller)
    {
        $validated  = $request->validated();
        $this->sellerService->addProperty($seller, $validated);

        return redirect()->route('seller.show', $seller->id)
            ->with('success', 'Properti berhasil ditambahkan ke pipeline.');
    }
}
