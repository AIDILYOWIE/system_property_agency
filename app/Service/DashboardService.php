<?php

namespace App\Service;

use App\Models\Inquiry;
use App\Models\Property;
use App\Models\User;
use App\Support\Access;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class DashboardService
{
    /**
     * Get "Money on the Table" metrics.
     * PRD Section 5 Metric 1 & US 2.2 Rule 4:
     * Leads currently in Viewing or Negotiation status with their estimated property values.
     *
     * @return array{
     *     totalLeads: int,
     *     totalValue: float,
     *     viewingLeads: int,
     *     viewingValue: float,
     *     negotiationLeads: int,
     *     negotiationValue: float
     * }
     */
    public function getMoneyOnTableMetrics(?User $user = null): array
    {
        $actor = $user ?? Auth::user();
        $query = Inquiry::query()
            ->whereIn('inquiries.pipeline_status', ['viewing', 'negotiation'])
            ->leftJoin('properties', 'inquiries.property_id', '=', 'properties.id');

        Access::scopeVisibleTo($query, $actor, 'inquiries');

        $stats = $query
            ->selectRaw("
                COUNT(*) as total_leads,
                COALESCE(SUM(properties.price), 0) as total_value,
                COUNT(CASE WHEN inquiries.pipeline_status = 'viewing' THEN 1 END) as viewing_leads,
                COALESCE(SUM(CASE WHEN inquiries.pipeline_status = 'viewing' THEN properties.price ELSE 0 END), 0) as viewing_value,
                COUNT(CASE WHEN inquiries.pipeline_status = 'negotiation' THEN 1 END) as negotiation_leads,
                COALESCE(SUM(CASE WHEN inquiries.pipeline_status = 'negotiation' THEN properties.price ELSE 0 END), 0) as negotiation_value
            ")
            ->first();

        return [
            'totalLeads'        => (int) ($stats->total_leads ?? 0),
            'totalValue'        => (float) ($stats->total_value ?? 0),
            'viewingLeads'      => (int) ($stats->viewing_leads ?? 0),
            'viewingValue'      => (float) ($stats->viewing_value ?? 0),
            'negotiationLeads'  => (int) ($stats->negotiation_leads ?? 0),
            'negotiationValue'  => (float) ($stats->negotiation_value ?? 0),
        ];
    }

    /**
     * Get "New Leads Today" metrics (PRD Section 5 Metric 2 & SCRUM-13 AC 1).
     * Counts inquiries created today plus pending uncontacted leads (pipeline_status = 'new_lead')
     * within the user's data scope.
     *
     * @return array{
     *     totalToday: int,
     *     todayNewLeadCount: int,
     *     uncontactedCount: int
     * }
     */
    public function getNewLeadsTodayMetrics(?User $user = null): array
    {
        $actor      = $user ?? Auth::user();
        $todayStart = Carbon::today()->startOfDay()->toDateTimeString();
        $todayEnd   = Carbon::today()->endOfDay()->toDateTimeString();

        $query = Inquiry::query();
        Access::scopeVisibleTo($query, $actor, 'inquiries');

        $stats = $query
            ->selectRaw(
                "COUNT(CASE WHEN created_at >= ? AND created_at <= ? THEN 1 END) as total_today,
                 COUNT(CASE WHEN created_at >= ? AND created_at <= ? AND pipeline_status = 'new_lead' THEN 1 END) as today_new_lead_count,
                 COUNT(CASE WHEN pipeline_status = 'new_lead' THEN 1 END) as uncontacted_count",
                [$todayStart, $todayEnd, $todayStart, $todayEnd]
            )
            ->first();

        return [
            'totalToday'        => (int) ($stats->total_today ?? 0),
            'todayNewLeadCount' => (int) ($stats->today_new_lead_count ?? 0),
            'uncontactedCount'  => (int) ($stats->uncontacted_count ?? 0),
        ];
    }

    /**
     * Get "Incoming Inventory" metrics (PRD Section 5 Metric 3 & SCRUM-13 AC 2).
     * Counts seller supply properties currently in 'surveyed' or 'agreed' stages
     * awaiting listing verification within the user's data scope.
     *
     * @return array{
     *     total: int,
     *     surveyedCount: int,
     *     agreedCount: int
     * }
     */
    public function getIncomingInventoryMetrics(?User $user = null): array
    {
        $actor = $user ?? Auth::user();
        $query = Property::query()
            ->whereNotNull('seller_id')
            ->whereIn('seller_pipeline_status', ['surveyed', 'agreed']);

        Access::scopeVisibleTo($query, $actor, 'properties');

        $stats = $query
            ->selectRaw("
                COUNT(*) as total_incoming,
                COUNT(CASE WHEN seller_pipeline_status = 'surveyed' THEN 1 END) as surveyed_count,
                COUNT(CASE WHEN seller_pipeline_status = 'agreed' THEN 1 END) as agreed_count
            ")
            ->first();

        return [
            'total'         => (int) ($stats->total_incoming ?? 0),
            'surveyedCount' => (int) ($stats->surveyed_count ?? 0),
            'agreedCount'   => (int) ($stats->agreed_count ?? 0),
        ];
    }

    /**
     * Get expiring lease metrics (PRD Section 5 Metric 4).
     * Rental properties with status 'rented' whose lease ends within the next 30 days.
     *
     * @return array{
     *     leaseExpiringSoon: int,
     *     expiringLeasesList: array<int, array{
     *         id: string,
     *         name: string,
     *         address: string|null,
     *         type: string,
     *         sellerName: string,
     *         sellerPhone: string|null,
     *         leaseEndDate: string|null,
     *         daysRemaining: int
     *     }>
     * }
     */
    public function getLeaseExpiringMetrics(?User $user = null): array
    {
        $actor    = $user ?? Auth::user();
        $today    = now()->toDateString();
        $in30Days = now()->addDays(30)->toDateString();

        $baseQuery = Property::query()
            ->where('properties.status', 'rented')
            ->join('property_rentals', 'properties.id', '=', 'property_rentals.property_id')
            ->whereNotNull('property_rentals.lease_end_date')
            ->whereDate('property_rentals.lease_end_date', '>=', $today)
            ->whereDate('property_rentals.lease_end_date', '<=', $in30Days);

        Access::scopeVisibleTo($baseQuery, $actor, 'properties');

        $leaseExpiringSoon = (clone $baseQuery)->count();

        $expiringLeases = (clone $baseQuery)
            ->orderBy('property_rentals.lease_end_date', 'asc')
            ->select('properties.*')
            ->with(['rentalDetail', 'seller'])
            ->take(5)
            ->get()
            ->map(function ($property) {
                return [
                    'id'            => $property->id,
                    'name'          => $property->title,
                    'address'       => $property->full_address ?? $property->location_area ?? null,
                    'type'          => $this->mapPropertyCategoryType($property->category),
                    'sellerName'    => $property->seller->name ?? 'Unknown Seller',
                    'sellerPhone'   => $property->seller->phone ?? null,
                    'leaseEndDate'  => $property->rentalDetail->lease_end_date
                        ? $property->rentalDetail->lease_end_date->format('j M Y')
                        : null,
                    'daysRemaining' => max(0, $property->rentalDetail->days_until_lease_ends ?? 0),
                ];
            })
            ->toArray();

        return [
            'leaseExpiringSoon'  => $leaseExpiringSoon,
            'expiringLeasesList' => $expiringLeases,
        ];
    }

    /**
     * Get Conversion Snapshot metrics (PRD Section 5 Metric 6).
     * Simple WON vs LOST ratio for inquiries closed in the last 30 days.
     *
     * Uses closed_at (not updated_at) for a reliable, immutable timestamp.
     *
     * @return array{
     *     wonCount: int,
     *     lostCount: int,
     *     totalClosed: int,
     *     conversionRate: float,   // 0-100 percentage
     *     displayLabel: string,    // e.g. "68%" or "0%"
     * }
     */
    public function getConversionSnapshotMetrics(?User $user = null): array
    {
        $actor = $user ?? Auth::user();
        $since = now()->subDays(30)->toDateTimeString();

        $query = Inquiry::query()
            ->whereIn('pipeline_status', ['won', 'lost'])
            ->where('closed_at', '>=', $since);

        Access::scopeVisibleTo($query, $actor, 'inquiries');

        $stats = $query
            ->selectRaw("
                COUNT(*) as total_closed,
                COUNT(CASE WHEN pipeline_status = 'won' THEN 1 END) as won_count,
                COUNT(CASE WHEN pipeline_status = 'lost' THEN 1 END) as lost_count
            ")
            ->first();

        $totalClosed    = (int) ($stats->total_closed ?? 0);
        $wonCount       = (int) ($stats->won_count ?? 0);
        $lostCount      = (int) ($stats->lost_count ?? 0);
        $conversionRate = $totalClosed > 0
            ? round(($wonCount / $totalClosed) * 100, 1)
            : 0.0;

        return [
            'wonCount'       => $wonCount,
            'lostCount'      => $lostCount,
            'totalClosed'    => $totalClosed,
            'conversionRate' => $conversionRate,
            'displayLabel'   => $totalClosed > 0 ? $conversionRate . '%' : '0%',
        ];
    }

    /**
     * Get Inventory Health metrics (PRD Section 5 Metric 5).
     *
     * A "Stale Listing" is an Available property that has been on the market
     * for more than 60 days and has received zero buyer inquiries.
     * PRD US 1.2 AC & US 1.4 Rule 2 reference the 60-day / 0-lead threshold.
     *
     * @return array{
     *     staleCount: int,
     *     staleListings: array<int, array{
     *         id: string,
     *         title: string,
     *         category: string,
     *         daysOnMarket: int,
     *         marketingStartDate: string|null,
     *         href: string
     *     }>
     * }
     */
    public function getInventoryHealthMetrics(?User $user = null): array
    {
        $actor       = $user ?? Auth::user();
        $staleCutoff = Carbon::today()->subDays(60)->toDateString();

        // Base query: Available properties on market >60 days with 0 inquiries.
        // We use doesntHave() for the zero-leads check — it emits a NOT EXISTS
        // subquery which is index-friendly and avoids a GROUP BY aggregation.
        $baseQuery = Property::query()
            ->where('status', 'available')
            ->whereNotNull('marketing_start_date')
            ->whereDate('marketing_start_date', '<=', $staleCutoff)
            ->doesntHave('inquiries');

        Access::scopeVisibleTo($baseQuery, $actor, 'properties');

        $staleCount = (clone $baseQuery)->count();

        // Fetch the 5 most stale listings (oldest marketing_start_date first)
        // for the dashboard detail view — to keep page weight minimal.
        $staleListings = (clone $baseQuery)
            ->orderBy('marketing_start_date', 'asc')
            ->take(5)
            ->get()
            ->map(function (Property $property) {
                return [
                    'id'                 => $property->id,
                    'title'              => $property->title,
                    'category'           => $property->category,
                    'daysOnMarket'       => $property->days_on_market,
                    'marketingStartDate' => $property->marketing_start_date
                        ? $property->marketing_start_date->format('j M Y')
                        : null,
                    'href'               => route('inventory.detail', $property->id),
                ];
            })
            ->toArray();

        return [
            'staleCount'    => $staleCount,
            'staleListings' => $staleListings,
        ];
    }

    /**
     * Get Performance Transaction metrics for the current ISO week (Mon–Sun).
     *
     * Shows daily WON vs LOST count for each day of the current week.
     *
     * @return array<int, array{label: string, won: int, lost: int, type: string}>
     */
    public function getPerformanceTransactionMetrics(?User $user = null): array
    {
        $actor     = $user ?? Auth::user();
        $today     = Carbon::now();
        $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $weekEnd   = $today->copy()->endOfWeek(Carbon::SUNDAY);
        $dowExpr   = $this->dayOfWeekExpression('closed_at');

        $query = Inquiry::query()
            ->whereIn('pipeline_status', ['won', 'lost'])
            ->whereNotNull('closed_at')
            ->whereDate('closed_at', '>=', $weekStart->toDateString())
            ->whereDate('closed_at', '<=', $weekEnd->toDateString());

        Access::scopeVisibleTo($query, $actor, 'inquiries');

        $rows = $query
            ->selectRaw("{$dowExpr} AS dow, pipeline_status, COUNT(*) AS cnt")
            ->groupByRaw('dow, pipeline_status')
            ->get()
            ->groupBy('dow');

        return $this->buildWeeklySeries($weekStart, $today, function (int $dow, string $label, string $type) use ($rows): array {
            $dayRows = $rows->get($dow) ?? collect();

            return [
                'label' => $label,
                'won'   => (int) ($dayRows->firstWhere('pipeline_status', 'won')?->cnt ?? 0),
                'lost'  => (int) ($dayRows->firstWhere('pipeline_status', 'lost')?->cnt ?? 0),
                'type'  => $type,
            ];
        });
    }

    /**
     * Get New Listings metrics.
     * Returns the 5 most recently listed/published properties,
     * ordered by marketing_start_date descending.
     *
     * @return array<int, array{
     *     id: string,
     *     name: string,
     *     address: string,
     *     type: string,
     *     daysListed: int,
     *     leads: int,
     *     href: string
     * }>
     */
    public function getNewListingsMetrics(?User $user = null): array
    {
        $actor = $user ?? Auth::user();
        $query = Property::query()
            ->whereIn('status', ['available', 'rented', 'sold'])
            ->whereNotNull('marketing_start_date')
            ->withCount('inquiries')
            ->orderBy('marketing_start_date', 'desc')
            ->take(5);

        Access::scopeVisibleTo($query, $actor, 'properties');

        return $query
            ->get()
            ->map(function (Property $property) {
                return [
                    'id'         => $property->id,
                    'name'       => $property->title,
                    'address'    => $property->full_address ?? '-',
                    'type'       => $this->mapPropertyCategoryType($property->category),
                    'daysListed' => $property->days_on_market,
                    'leads'      => (int) ($property->inquiries_count ?? 0),
                    'href'       => route('inventory.detail', $property->id),
                ];
            })
            ->toArray();
    }

    /**
     * Get Inventory Status breakdown (rented / sold / available / draft).
     *
     * Uses a single conditional aggregation query for minimal DB round-trips.
     *
     * @return array{rented: int, sold: int, available: int, draft: int}
     */
    public function getInventoryStatusMetrics(?User $user = null): array
    {
        $actor = $user ?? Auth::user();
        $query = Property::query();

        Access::scopeVisibleTo($query, $actor, 'properties');

        $row = $query
            ->selectRaw("
                COUNT(CASE WHEN visibility != 'draft' AND status = 'available' THEN 1 END) as available_count,
                COUNT(CASE WHEN visibility != 'draft' AND status = 'rented' THEN 1 END) as rented_count,
                COUNT(CASE WHEN visibility != 'draft' AND status = 'sold' THEN 1 END) as sold_count,
                COUNT(CASE WHEN visibility = 'draft' THEN 1 END) as draft_count
            ")
            ->first();

        return [
            'available' => (int) ($row->available_count ?? 0),
            'rented'    => (int) ($row->rented_count ?? 0),
            'sold'      => (int) ($row->sold_count ?? 0),
            'draft'     => (int) ($row->draft_count ?? 0),
        ];
    }

    /**
     * Get Property Lead metrics for the current ISO week (Mon–Sun).
     *
     * Counts all new inquiries (leads) created per day of the current week
     * within the user's data scope.
     *
     * @return array<int, array{day: string, leads: int, type: string}>
     */
    public function getPropertyLeadMetrics(?User $user = null): array
    {
        $actor     = $user ?? Auth::user();
        $today     = Carbon::now();
        $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $weekEnd   = $today->copy()->endOfWeek(Carbon::SUNDAY);
        $dowExpr   = $this->dayOfWeekExpression('created_at');

        $query = Inquiry::query()
            ->whereDate('created_at', '>=', $weekStart->toDateString())
            ->whereDate('created_at', '<=', $weekEnd->toDateString());

        Access::scopeVisibleTo($query, $actor, 'inquiries');

        $rows = $query
            ->selectRaw("{$dowExpr} AS dow, COUNT(*) AS cnt")
            ->groupByRaw('dow')
            ->pluck('cnt', 'dow');

        return $this->buildWeeklySeries($weekStart, $today, function (int $dow, string $label, string $type) use ($rows): array {
            return [
                'day'   => $label,
                'leads' => (int) ($rows->get($dow) ?? 0),
                'type'  => $type,
            ];
        });
    }

    /**
     * Aggregate all overview dashboard metrics strictly filtered by the user's
     * granular module permissions and role data_scope (all_data vs assigned_only).
     */
    public function getDashboardMetrics(?User $user = null): array
    {
        $actor        = $user ?? Auth::user();
        $canCrm       = Access::can($actor, 'crm.view_all');
        $canInventory = Access::can($actor, 'inventory.view_all');
        $canSeller    = Access::can($actor, 'seller.view_all');

        $leaseMetrics = $canInventory
            ? $this->getLeaseExpiringMetrics($actor)
            : ['leaseExpiringSoon' => 0, 'expiringLeasesList' => []];

        return [
            'moneyOnTable'           => $canCrm ? $this->getMoneyOnTableMetrics($actor) : null,
            'newLeadsToday'          => $canCrm ? $this->getNewLeadsTodayMetrics($actor) : null,
            'incomingInventory'      => $canSeller ? $this->getIncomingInventoryMetrics($actor) : null,
            'leaseExpiringSoon'      => $leaseMetrics['leaseExpiringSoon'],
            'expiringLeasesList'     => $leaseMetrics['expiringLeasesList'],
            'conversionSnapshot'     => $canCrm ? $this->getConversionSnapshotMetrics($actor) : null,
            'inventoryHealth'        => $canInventory ? $this->getInventoryHealthMetrics($actor) : null,
            'performanceTransaction' => $canCrm ? $this->getPerformanceTransactionMetrics($actor) : [],
            'newListings'            => $canInventory ? $this->getNewListingsMetrics($actor) : [],
            'inventoryStatus'        => $canInventory ? $this->getInventoryStatusMetrics($actor) : null,
            'propertyLead'           => $canInventory ? $this->getPropertyLeadMetrics($actor) : [],
        ];
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    private function mapPropertyCategoryType(?string $category): string
    {
        return match ($category) {
            'villas'         => 'villa',
            'premium_houses' => 'house',
            'commercial'     => 'commercial',
            'strategic_land' => 'land',
            default          => 'house',
        };
    }

    /**
     * Driver-portable SQL expression returning 0 (Sunday) through 6 (Saturday).
     */
    private function dayOfWeekExpression(string $column): string
    {
        return match (DB::getDriverName()) {
            'sqlite'           => "CAST(strftime('%w', {$column}) AS INTEGER)",
            'mysql', 'mariadb' => "(DAYOFWEEK({$column}) - 1)",
            default            => "EXTRACT(DOW FROM {$column})::int",
        };
    }

    /**
     * Build a 7-slot Sun..Sat series aligned to the current ISO week (Mon..Sun).
     *
     * @template TSlot
     * @param  callable(int, string, string): TSlot  $formatter
     * @return array<int, TSlot>
     */
    private function buildWeeklySeries(Carbon $weekStart, Carbon $today, callable $formatter): array
    {
        $labels      = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        $displayDows = [0, 1, 2, 3, 4, 5, 6];
        $todayStart  = $today->copy()->startOfDay();

        $result = [];
        foreach ($displayDows as $i => $dow) {
            $dayOffset = $dow === 0 ? 6 : $dow - 1;
            $dayDate   = $weekStart->copy()->addDays($dayOffset);

            if ($dayDate->isSameDay($today)) {
                $type = 'today';
            } elseif ($dayDate->lt($todayStart)) {
                $type = 'actual';
            } else {
                $type = 'projected';
            }

            $result[] = $formatter($dow, $labels[$i], $type);
        }

        return $result;
    }
}
