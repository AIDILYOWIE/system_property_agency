<?php

namespace App\Http\Controllers;

use App\Http\Requests\Client\StoreClientRequest;
use App\Http\Requests\Client\UpdateClientRequest;
use App\Models\Client;
use App\Models\Inquiry;
use App\Service\ClientService;
use App\Support\Access;
use App\Support\Assignment;
use Exception;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

class ClientController extends Controller
{
    public function index(Request $request, ClientService $service)
    {
        $user = $request->user();
        $customers = $service->getAllCustomers($user);

        return Inertia::render('Customer/Customer', [
            'customers'       => $customers,
            'assigneeOptions' => Access::hasAllDataScope($user) ? Assignment::activeUsers() : [],
        ]);
    }

    public function create(ClientService $service)
    {
        $properties = $service->getAvailableProperties();
        return Inertia::render('Customer/AddCustomer', [
            'properties'      => $properties,
            'assigneeOptions' => Assignment::activeUsers(),
        ]);
    }

    public function show(Request $request, $id, ClientService $service)
    {
        $customer = $service->getCustomerDetail($id, $request->user());
        $properties = $service->getAvailableProperties();

        return Inertia::render('Customer/DetailCustomer', [
            'customer' => $customer,
            'properties' => $properties
        ]);
    }

    public function edit(Request $request, $id, ClientService $service)
    {
        $customer = $service->getCustomerDetail($id, $request->user());
        $properties = $service->getAvailableProperties();

        return Inertia::render('Customer/EditCustomer', [
            'customer'        => $customer,
            'properties'      => $properties,
            'assigneeOptions' => Assignment::activeUsers(),
        ]);
    }

    public function update(UpdateClientRequest $request, $id, ClientService $service)
    {
        try {
            $service->updateCustomer($id, $request->validated());
            return redirect()->route('customer.detail', $id)->with('success', 'Customer berhasil diperbarui!');
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Exception $e) {
            return redirect()->back()->withErrors(['error' => $e->getMessage()]);
        }
    }

    public function store(StoreClientRequest $request, ClientService $service)
    {
        try {
            $service->storeManualLead($request->validated());
            return redirect()->route('customer')->with('success', 'Customer berhasil ditambahkan!');
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Exception $e) {
            return redirect()->back()->withErrors(['error' => $e->getMessage()]);
        }
    }

    public function updateNotes(Request $request, $id, ClientService $service)
    {
        $request->validate([
            'notes' => 'nullable|string'
        ]);

        try {
            $service->updateCustomerNotes($id, $request->notes);
            return redirect()->back()->with('success', 'Catatan berhasil diperbarui.');
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (Exception $e) {
            return redirect()->back()->withErrors(['error' => 'Gagal memperbarui catatan: ' . $e->getMessage()]);
        }
    }

    public function followUp(Request $request, $id, ClientService $service)
    {
        $request->validate(['property_ids' => 'nullable|array']);
        $service->followUpCustomer($id, $request->property_ids ?? []);
        return redirect()->back()->with('success', 'Status pipeline diperbarui ke contacted!');
    }

    public function trackEmailFollowUp($inquiryId, ClientService $service)
    {
        $inquiry = Inquiry::with(['customer', 'property'])->findOrFail($inquiryId);

        if ($inquiry->pipeline_status === 'new_lead') {
            $service->followUpCustomer($inquiry->customer_id, [$inquiry->property_id]);
        }

        $phone = preg_replace('/[^0-9]/', '', $inquiry->customer->phone);
        if (str_starts_with($phone, '08')) {
            $phone = '628' . substr($phone, 2);
        } elseif (str_starts_with($phone, '8')) {
            $phone = '628' . substr($phone, 1);
        }
        if (!str_starts_with($phone, '628')) {
            $phone = $phone; // Fallback
        }

        $agent = "Chris Property Signature";
        $clientName = $inquiry->customer->full_name;

        if ($inquiry->property) {
            $msg = "Halo {$clientName}, saya {$agent}. Terima kasih atas ketertarikan Anda pada {$inquiry->property->title}. Apakah ada waktu untuk berdiskusi lebih lanjut?";
        } else {
            $msg = "Halo {$clientName}, saya {$agent}. Apakah ada waktu untuk berdiskusi lebih lanjut mengenai kebutuhan properti Anda?";
        }

        $url = "https://wa.me/{$phone}?text=" . urlencode($msg);

        return redirect()->away($url);
    }
}
