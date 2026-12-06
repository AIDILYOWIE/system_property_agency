<?php

namespace App\Listeners;

use App\Events\NewLeadCreated;
use App\Mail\NewLeadAlert;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;

class SendNewLeadEmailNotification implements ShouldQueue
{
    use InteractsWithQueue;

    private const MAX_EMAILS_PER_MINUTE = 5;
    private const RATE_LIMIT_DECAY_SECONDS = 60;

    /**
     * Create the event listener.
     */
    public function __construct()
    {
        //
    }

    /**
     * Handle the event (US 3.3 Rule 2: max 5 email alerts per minute).
     */
    public function handle(NewLeadCreated $event): void
    {
        $ownerEmail = config('mail.from.address') ?: 'admin@azanproperti.com';
        $rateLimitKey = 'new-lead-email-alert:' . strtolower((string) $ownerEmail);

        $sent = RateLimiter::attempt(
            $rateLimitKey,
            self::MAX_EMAILS_PER_MINUTE,
            function () use ($ownerEmail, $event): void {
                Mail::to($ownerEmail)->send(new NewLeadAlert($event->inquiry, $event->client));
            },
            self::RATE_LIMIT_DECAY_SECONDS
        );

        if (! $sent) {
            Log::warning('NewLeadAlert email rate-limited (max 5 emails per minute).', [
                'inquiry_id' => $event->inquiry->id,
                'client_id'  => $event->client->id,
            ]);
        }
    }
}
