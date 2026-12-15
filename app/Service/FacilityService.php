<?php

namespace App\Service;

use App\Models\Facility;
use App\Models\Role;
use App\Models\User;

class FacilityService
{
    public function __construct(
        protected ?UserService $userService = null
    ) {
        $this->userService ??= app(UserService::class);
    }

    /**
     * Aggregate facilities, roles, and users payload for the Settings page.
     *
     * @return array{
     *     facilities: \Illuminate\Database\Eloquent\Collection<int, Facility>,
     *     roles: \Illuminate\Support\Collection<int, array<string, mixed>>,
     *     users: \Illuminate\Support\Collection<int, array<string, mixed>>
     * }
     */
    public function getSettingsData(): array
    {
        $facilities = Facility::all();

        $roles = Role::withCount('users')
            ->orderBy('is_system', 'desc')
            ->orderBy('name')
            ->get()
            ->map(fn (Role $role) => [
                'id'          => $role->id,
                'name'        => $role->name,
                'description' => $role->description,
                'data_scope'  => $role->data_scope,
                'is_system'   => $role->is_system,
                'permissions' => $role->permissions,
                'users_count' => $role->users_count,
            ]);

        $assignmentCounts = $this->userService->getAssignmentCountsByUser();

        $users = User::with('role:id,name,is_system')
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => [
                'id'                    => $user->id,
                'name'                  => $user->name,
                'email'                 => $user->email,
                'email_verified_at'     => $user->email_verified_at?->toDateTimeString(),
                'pending_email'         => $user->pending_email,
                'is_pending_activation' => $user->isPendingActivation(),
                'must_change_password'  => (bool) $user->must_change_password,
                'phone'                 => $user->phone,
                'status'                => $user->status,
                'role_id'               => $user->role_id,
                'role'                  => $user->role ? [
                    'id'        => $user->role->id,
                    'name'      => $user->role->name,
                    'is_system' => $user->role->is_system,
                ] : null,
                'permission_overrides'  => $user->permission_overrides,
                'assigned_counts'       => $assignmentCounts[$user->id] ?? [
                    'properties' => 0,
                    'sellers'    => 0,
                    'customers'  => 0,
                    'inquiries'  => 0,
                    'total'      => 0,
                ],
                'last_login_at'         => $user->last_login_at?->toIso8601String(),
                'last_login_ip'         => $user->last_login_ip,
                'created_at'            => $user->created_at->toDateString(),
            ]);

        return [
            'facilities' => $facilities,
            'roles'      => $roles,
            'users'      => $users,
        ];
    }

    /**
     * Create a new master facility item.
     *
     * @param  array<string, mixed>  $data
     */
    public function createFacility(array $data): Facility
    {
        return Facility::create($data);
    }

    /**
     * Update an existing master facility item.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateFacility(int|string $id, array $data): Facility
    {
        $facility = Facility::findOrFail($id);
        $facility->update($data);

        return $facility;
    }

    /**
     * Delete a master facility item.
     */
    public function deleteFacility(int|string $id): void
    {
        $facility = Facility::findOrFail($id);
        $facility->delete();
    }
}
