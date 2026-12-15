<?php

namespace App\Http\Controllers;

use App\Http\Requests\BuyerPipeline\BuyerPipelineRequest;
use App\Service\BuyerPipelineService;
use App\Support\Access;
use App\Support\Assignment;
use Illuminate\Http\Request;
use Inertia\Inertia;

class BuyerPipelineController extends Controller
{
    protected $pipelineService;

    public function __construct(BuyerPipelineService $pipelineService)
    {
        $this->pipelineService = $pipelineService;
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $leads = $this->pipelineService->getLeads($user);

        return Inertia::render('Pipelines/BuyerPipeline/BuyerPipeline', [
            'leads'           => $leads,
            'assigneeOptions' => Access::hasAllDataScope($user) ? Assignment::activeUsers() : [],
        ]);
    }

    public function updateStatus(BuyerPipelineRequest $request, $id)
    {
        $this->pipelineService->updateLeadStatus(
            $id,
            $request->input('status'),
            $request->input('status_reason'),
            $request->user()
        );

        return redirect()->back();
    }
}
