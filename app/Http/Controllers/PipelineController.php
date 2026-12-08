<?php

namespace App\Http\Controllers;

use App\Service\BuyerPipelineService;
use App\Service\PropertyPipelineService;
use App\Support\Access;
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
        ['activeTab' => $activeTab, 'canBuyer' => $canBuyer, 'canProperty' => $canProperty] =
            Access::resolvePipelineView($request->user(), $request->query('tab', 'buyer'));

        return Inertia::render('Pipelines/Index', [
            'activeTab'     => $activeTab,
            'buyerLeads'    => ! $canBuyer
                ? []
                : ($activeTab === 'buyer'
                    ? fn() => $this->buyerPipelineService->getLeads()
                    : Inertia::lazy(fn() => $this->buyerPipelineService->getLeads())),
            'propertyLeads' => ! $canProperty
                ? []
                : ($activeTab === 'property'
                    ? fn() => $this->propertyPipelineService->getKanbanData()
                    : Inertia::lazy(fn() => $this->propertyPipelineService->getKanbanData())),
        ]);
    }
}
