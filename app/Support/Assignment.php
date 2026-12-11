<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class Assignment
{
    /**
     * Active user options for Create/Edit Assignee (PIC) dropdowns (US 5.3 Part 1).
     *
     * @return array<int, array{id: string, name: string, role_name: string|null}>
     */
    public static function activeUsers(): array
    {
        return User::query()
            ->where('status', 'active')
            ->with('role:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'role_id'])
            ->map(static fn (User $user): array => [
                'id'        => $user->id,
                'name'      => $user->name,
                'role_name' => $user->role?->name,
            ])
            ->values()
            ->all();
    }

    /**
     * Validation rules for assigned_to_user_id, preserving unchanged legacy assignees on edit.
     *
     * @return array<int, mixed>
     */
    public static function activeUserRule(?string $preserveUserId = null): array
    {
        $existsRule = Rule::exists('users', 'id')->where(function ($query) use ($preserveUserId) {
            if ($preserveUserId !== null && $preserveUserId !== '') {
                $query->where(function ($subQuery) use ($preserveUserId) {
                    $subQuery->where('status', 'active')
                        ->orWhere('id', $preserveUserId);
                });

                return;
            }

            $query->where('status', 'active');
        });

        return ['nullable', 'uuid', $existsRule];
    }

    /**
     * Validation rules for assigned_to_role_id.
     *
     * @return array<int, string>
     */
    public static function roleRule(): array
    {
        return ['nullable', 'integer', 'exists:roles,id'];
    }

    /**
     * Resolve effective assignee user ID on create, falling back to inherited PIC or Auth::id()
     * when the creator belongs to a role with data_scope = assigned_only.
     */
    public static function resolveInitialUserId(
        ?User $actor,
        mixed $requestedUserId,
        ?string $inheritedUserId = null,
    ): ?string {
        if (is_string($requestedUserId) && trim($requestedUserId) !== '') {
            return trim($requestedUserId);
        }

        if (is_string($inheritedUserId) && trim($inheritedUserId) !== '') {
            return trim($inheritedUserId);
        }

        if ($actor && ! $actor->isSuperAdmin() && $actor->role?->data_scope === 'assigned_only') {
            return $actor->id;
        }

        return null;
    }

    /**
     * Apply optional PIC/assignee filtering safely for all_data users,
     * guarding PostgreSQL uuid columns against sentinel or malformed strings.
     *
     * @template TModel of Model
     * @param  Builder<TModel>|Relation<TModel, Model, mixed>  $query
     */
    public static function applyAssigneeFilter(
        Builder|Relation $query,
        ?User $actor,
        mixed $assignee,
        string $column = 'assigned_to_user_id',
    ): void {
        if (! Access::hasAllDataScope($actor) || ! is_string($assignee)) {
            return;
        }

        $value = trim($assignee);
        if ($value === '' || $value === 'All PICs' || strcasecmp($value, 'all') === 0) {
            return;
        }

        if ($value === 'unassigned') {
            $query->whereNull($column);

            return;
        }

        if (! Str::isUuid($value)) {
            $query->whereRaw('1 = 0');

            return;
        }

        $query->where($column, $value);
    }

    /**
     * Format an assigned user relation cleanly for JSON/Inertia payloads.
     *
     * @return array{id: string, name: string}|null
     */
    public static function formatUser(?User $user): ?array
    {
        if (! $user) {
            return null;
        }

        return [
            'id'   => $user->id,
            'name' => $user->name,
        ];
    }
}
