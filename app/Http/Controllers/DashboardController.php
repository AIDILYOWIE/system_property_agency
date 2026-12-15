<?php

namespace App\Http\Controllers;

use App\Service\DashboardService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        protected DashboardService $dashboardService
    ) {}

    /**
     * Display the overview dashboard with actionable metrics scoped to the current user.
     * PRD Section 5 & SCRUM-13: 6 core KPIs + Role-Based Filtering (all_data vs assigned_only).
     */
    public function index(Request $request): Response
    {
        $metrics = $this->dashboardService->getDashboardMetrics($request->user());

        return Inertia::render('Dashboard', [
            'metrics' => $metrics,
        ]);
    }
}
