<?php

namespace App\Http\Controllers;

use App\Service\BuyerPipelineService;
use App\Service\PropertyPipelineService;
use App\Support\Access;
use App\Support\Assignment;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PipelineController extends Controller
{
    protected $buyerPipelineService;
    protected $propertyPipelineService;

    public function __construct(
        BuyerPipelineService $buyerPipelineService,
        PropertyPipelineService $propertyPipelineService
    ) {
        $this->buyerPipelineService = $buyerPipelineService;
        $this->propertyPipelineService = $propertyPipelineService;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        ['activeTab' => $activeTab, 'canBuyer' => $canBuyer, 'canProperty' => $canProperty] =
            Access::resolvePipelineView($user, $request->query('tab', 'buyer'));

        return Inertia::render('Pipelines/Index', [
            'activeTab'       => $activeTab,
            'assigneeOptions' => Access::hasAllDataScope($user) ? Assignment::activeUsers() : [],
            'buyerLeads'      => ! $canBuyer
                ? []
                : ($activeTab === 'buyer'
                    ? fn() => $this->buyerPipelineService->getLeads($user)
                    : Inertia::lazy(fn() => $this->buyerPipelineService->getLeads($user))),
            'propertyLeads'   => ! $canProperty
                ? []
                : ($activeTab === 'property'
                    ? fn() => $this->propertyPipelineService->getKanbanData($user)
                    : Inertia::lazy(fn() => $this->propertyPipelineService->getKanbanData($user))),
        ]);
    }
}
