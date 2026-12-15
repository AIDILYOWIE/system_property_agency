<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;

final class Access
{
    public const SUPER_ADMIN = 'super_admin';

    /**
     * Canonical list of all granular permission keys across modules.
     */
    public const PERMISSION_KEYS = [
        'inventory.view_all',
        'inventory.view_detail',
        'inventory.create',
        'inventory.edit',
        'inventory.toggle_visibility',
        'inventory.relist',
        'inventory.generate_dossier',
        'crm.view_all',
        'crm.view_detail',
        'crm.create_manual',
        'crm.edit',
        'crm.move_pipeline',
        'crm.execute_deal',
        'crm.one_click_wa',
        'seller.view_all',
        'seller.view_detail',
        'seller.create_contact',
        'seller.edit_profile',
        'seller.add_property',
        'seller.move_pipeline',
        'seller.execute_listed',
        'seller.execute_rejected',
        'seller.one_click_wa',
    ];

    /**
     * Centralized route-name to required permission mapping.
     * Supports string (single rule or 'super_admin') or string[] (any-of).
     */
    private const ROUTE_RULES = [
        // Inventory
        'inventory'            => 'inventory.view_all',
        'inventory.detail'     => 'inventory.view_detail',
        'inventory.add'        => 'inventory.create',
        'inventory.store'      => 'inventory.create',
        'inventory.edit'       => 'inventory.edit',
        'inventory.update'     => 'inventory.edit',
        'inventory.visibility' => 'inventory.toggle_visibility',
        'inventory.relist'     => 'inventory.relist',

        // CRM / Customers
        'customer'              => 'crm.view_all',
        'customer.add'          => 'crm.create_manual',
        'customer.store'        => 'crm.create_manual',
        'customer.detail'       => 'crm.view_detail',
        'customer.edit'         => 'crm.edit',
        'customer.update'       => 'crm.edit',
        'customer.update-notes' => 'crm.edit',
        'customer.follow-up'    => 'crm.one_click_wa',

        // Pipelines
        'pipelines.index'            => ['crm.view_all', 'seller.view_all'],
        'buyer-pipeline.index'       => 'crm.view_all',
        'property-pipeline.index'    => 'seller.view_all',
        'property-pipeline.surveyed' => 'seller.one_click_wa',

        // Seller
        'seller.index'                 => 'seller.view_all',
        'seller.create'                => 'seller.create_contact',
        'seller.store'                 => 'seller.create_contact',
        'seller.show'                  => 'seller.view_detail',
        'seller.edit'                  => 'seller.edit_profile',
        'seller.update'                => 'seller.edit_profile',
        'seller.update-notes'          => 'seller.edit_profile',
        'seller.properties.unassigned' => 'seller.add_property',
        'seller.property.assign'       => 'seller.add_property',
        'seller.property.store'        => 'seller.add_property',

        // Settings & Admin-only routes
        'settings.index'                    => self::SUPER_ADMIN,
        'settings.facilities.store'         => self::SUPER_ADMIN,
        'settings.facilities.update'        => self::SUPER_ADMIN,
        'settings.facilities.destroy'       => self::SUPER_ADMIN,
        'settings.roles.store'              => self::SUPER_ADMIN,
        'settings.roles.update'             => self::SUPER_ADMIN,
        'settings.roles.destroy'            => self::SUPER_ADMIN,
        'settings.users.store'              => self::SUPER_ADMIN,
        'settings.users.update'             => self::SUPER_ADMIN,
        'settings.users.toggle-status'      => self::SUPER_ADMIN,
        'settings.users.resend-activation'  => self::SUPER_ADMIN,
        'settings.users.assignments'        => self::SUPER_ADMIN,
        'settings.users.reassign'           => self::SUPER_ADMIN,
        'new-lead'                          => self::SUPER_ADMIN,
    ];

    /**
     * Resolve effective permissions for a user (role permissions + individual overrides).
     *
     * @return array<string, bool>
     */
    public static function resolvePermissions(?User $user): array
    {
        if (! $user) {
            return array_fill_keys(self::PERMISSION_KEYS, false);
        }

        $user->loadMissing('role:id,name,data_scope,is_system,permissions');

        if ($user->isSuperAdmin()) {
            return array_fill_keys(self::PERMISSION_KEYS, true);
        }

        $defaults  = array_fill_keys(self::PERMISSION_KEYS, false);
        $base      = $user->role?->permissions ?? [];
        $overrides = $user->permission_overrides ?? [];

        $merged = array_merge($defaults, $base, $overrides);

        foreach ($merged as $key => $val) {
            $merged[$key] = (bool) $val;
        }

        return $merged;
    }

    /**
     * Evaluate whether the given user satisfies a permission rule ('super_admin', key, or any-of keys).
     *
     * @param  string|array<int, string>  $rule
     */
    public static function can(?User $user, string|array $rule): bool
    {
        if (! $user) {
            return false;
        }

        $user->loadMissing('role:id,name,data_scope,is_system,permissions');

        if ($user->isSuperAdmin()) {
            return true;
        }

        if ($rule === self::SUPER_ADMIN) {
            return false;
        }

        $permissions = self::resolvePermissions($user);

        if (is_array($rule)) {
            foreach ($rule as $key) {
                if ((bool) ($permissions[$key] ?? false)) {
                    return true;
                }
            }

            return false;
        }

        return (bool) ($permissions[$rule] ?? false);
    }

    /**
     * Determine the required permission rule for an incoming HTTP request.
     *
     * @return string|array<int, string>|null
     */
    public static function requiredForRequest(Request $request): string|array|null
    {
        $routeName = $request->route()?->getName();

        if (! $routeName) {
            return null;
        }

        if ($routeName === 'buyer-pipeline.status') {
            return in_array($request->input('status'), ['won', 'lost'], true)
                ? 'crm.execute_deal'
                : 'crm.move_pipeline';
        }

        if ($routeName === 'property-pipeline.status') {
            return match ($request->input('status')) {
                'listed'   => 'seller.execute_listed',
                'rejected' => 'seller.execute_rejected',
                default    => 'seller.move_pipeline',
            };
        }

        return self::ROUTE_RULES[$routeName] ?? null;
    }

    /**
     * Resolve allowed Pipeline tabs and default active tab for the current user.
     *
     * @return array{activeTab: string, canBuyer: bool, canProperty: bool}
     */
    public static function resolvePipelineView(?User $user, string $requestedTab): array
    {
        $canBuyer    = self::can($user, 'crm.view_all');
        $canProperty = self::can($user, 'seller.view_all');

        if ($requestedTab === 'property' && $canProperty) {
            $activeTab = 'property';
        } elseif ($requestedTab === 'buyer' && $canBuyer) {
            $activeTab = 'buyer';
        } else {
            $activeTab = $canBuyer ? 'buyer' : 'property';
        }

        return [
            'activeTab'   => $activeTab,
            'canBuyer'    => $canBuyer,
            'canProperty' => $canProperty,
        ];
    }

    /**
     * Build the Inertia shared auth user payload.
     *
     * @return array<string, mixed>|null
     */
    public static function sharedUser(?User $user): ?array
    {
        if (! $user) {
            return null;
        }

        $user->loadMissing('role:id,name,data_scope,is_system,permissions');

        return [
            'id'                => $user->id,
            'name'              => $user->name,
            'email'             => $user->email,
            'phone'             => $user->phone,
            'status'            => $user->status,
            'role_id'           => $user->role_id,
            'email_verified_at' => $user->email_verified_at?->toDateTimeString(),
            'role'              => $user->role ? [
                'id'         => $user->role->id,
                'name'       => $user->role->name,
                'data_scope' => $user->role->data_scope,
                'is_system'  => (bool) $user->role->is_system,
            ] : null,
            'is_super_admin'    => $user->isSuperAdmin(),
            'data_scope'        => $user->isSuperAdmin() ? 'all_data' : ($user->role?->data_scope ?? 'assigned_only'),
            'permissions'       => self::resolvePermissions($user),
        ];
    }

    /**
     * Determine whether the given user can view agency-wide data across all PICs.
     */
    public static function hasAllDataScope(?User $user): bool
    {
        if (! $user) {
            return false;
        }

        $user->loadMissing('role:id,name,data_scope,is_system,permissions');

        if ($user->isSuperAdmin()) {
            return true;
        }

        return $user->role?->data_scope === 'all_data';
    }

    /**
     * Restrict an Eloquent query or relation to records assigned to the given user or their role
     * whenever the user's role data_scope is assigned_only (US 5.3 Part 2).
     *
     * @template TModel of Model
     * @param  Builder<TModel>|Relation<TModel, Model, mixed>  $query
     * @return Builder<TModel>|Relation<TModel, Model, mixed>
     */
    public static function scopeVisibleTo(Builder|Relation $query, ?User $user, ?string $table = null): Builder|Relation
    {
        if (! $user) {
            return $query->whereRaw('1 = 0');
        }

        if (self::hasAllDataScope($user)) {
            return $query;
        }

        $prefix = $table ? "{$table}." : '';
        $roleId = $user->role_id;

        return $query->where(function (Builder $subQuery) use ($user, $roleId, $prefix): void {
            $subQuery->where("{$prefix}assigned_to_user_id", $user->id);

            if ($roleId !== null) {
                $subQuery->orWhere("{$prefix}assigned_to_role_id", $roleId);
            }
        });
    }

    /**
     * Check whether the given user is allowed to view or mutate a specific assigned record.
     */
    public static function canAccessRecord(?User $user, Model $record): bool
    {
        if (! $user) {
            return false;
        }

        if (self::hasAllDataScope($user)) {
            return true;
        }

        $assignedUserId = $record->getAttribute('assigned_to_user_id');
        if ($assignedUserId !== null && (string) $assignedUserId === (string) $user->id) {
            return true;
        }

        $assignedRoleId = $record->getAttribute('assigned_to_role_id');
        if ($user->role_id !== null && $assignedRoleId !== null && (int) $assignedRoleId === (int) $user->role_id) {
            return true;
        }

        return false;
    }

    /**
     * Abort with HTTP 403 Forbidden if an assigned_only user tries to access another user's record (anti-IDOR).
     */
    public static function authorizeRecord(?User $user, Model $record): void
    {
        if (! self::canAccessRecord($user, $record)) {
            abort(403, 'Anda tidak memiliki akses ke data yang bukan penugasan Anda.');
        }
    }
}
