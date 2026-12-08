<?php

namespace App\Http\Controllers;

use App\Http\Requests\PublicLead\StorePublicLeadRequest;
use App\Service\PublicLeadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;

class PublicLeadController extends Controller
{
    private const MAX_ATTEMPTS_PER_MINUTE = 5;
    private const RATE_LIMIT_DECAY_SECONDS = 60;

    private const SUCCESS_RESPONSE = [
        'message' => 'Thank you. Our agent will contact you shortly.',
    ];

    public function __construct(
        protected PublicLeadService $publicLeadService,
    ) {}

    /**
     * Handle incoming public lead submissions with honeypot filtering and IP rate limiting.
     */
    public function store(Request $request): JsonResponse
    {
        // US 2.1 Rule 1: Silent discard when hidden honeypot field is filled by bots
        $honeypotPayload = $request->only(PublicLeadService::honeypotFields());

        if ($this->publicLeadService->hasTriggeredHoneypot($honeypotPayload)) {
            Log::info('Public lead honeypot triggered; submission silently discarded.', [
                'ip' => $request->ip(),
            ]);

            return response()->json(self::SUCCESS_RESPONSE, 200);
        }

        // IP-based Rate Limiting (5 per minute) before executing DB validation queries
        $executed = RateLimiter::attempt(
            'new-lead:' . $request->ip(),
            self::MAX_ATTEMPTS_PER_MINUTE,
            function () use ($request): void {
                $validated = $request->validate(StorePublicLeadRequest::payloadRules());

                $this->publicLeadService->captureLead($validated);
            },
            self::RATE_LIMIT_DECAY_SECONDS
        );

        if (! $executed) {
            return response()->json(['message' => 'Too many requests. Please try again later.'], 429);
        }

        return response()->json(self::SUCCESS_RESPONSE, 200);
    }
}
