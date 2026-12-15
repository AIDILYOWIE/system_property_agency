<?php

namespace App\Http\Controllers;

use App\Http\Requests\User\ReassignUserDataRequest;
use App\Http\Requests\User\StoreUserRequest;
use App\Http\Requests\User\UpdateUserRequest;
use App\Service\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;

class UserController extends Controller
{
    public function __construct(
        protected UserService $userService
    ) {}

    /**
     * Create a new employee account (US 5.2 & US 6.2).
     */
    public function store(StoreUserRequest $request): RedirectResponse
    {
        $message = $this->userService->createUser($request->validated());

        return redirect()->back()->with('success', $message);
    }

    /**
     * Update an employee account (US 5.2 & US 6.2 Rule 5).
     */
    public function update(UpdateUserRequest $request, string $id): RedirectResponse
    {
        $result = $this->userService->updateUser(
            $id,
            $request->validated(),
            $request->user()?->id,
        );

        return redirect()->back()->with($result['type'], $result['message']);
    }

    /**
     * Resend the 72-hour activation email to a pending user (US 6.2 Rule 3).
     */
    public function resendActivation(string $id): RedirectResponse
    {
        $result = $this->userService->resendActivation($id);

        return redirect()->back()->with($result['type'], $result['message']);
    }

    /**
     * Toggle employee account status between active and suspended (US 5.2).
     */
    public function toggleStatus(string $id): RedirectResponse
    {
        $result = $this->userService->toggleStatus($id);

        return redirect()->back()->with($result['type'], $result['message']);
    }

    /**
     * Return active assigned record counts for an employee prior to bulk transfer (US 5.4).
     */
    public function assignmentSummary(string $id): JsonResponse
    {
        return response()->json($this->userService->getAssignmentSummary($id));
    }

    /**
     * Atomically transfer assigned records from one user to an active colleague (US 5.4).
     */
    public function reassignData(ReassignUserDataRequest $request, string $id): RedirectResponse
    {
        $result = $this->userService->reassignUserData(
            $id,
            $request->validated(),
            $request->user(),
        );

        return redirect()->back()->with($result['type'], $result['message']);
    }
}
