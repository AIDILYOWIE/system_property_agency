import { memo, useCallback, useMemo, type ReactNode } from 'react';
import { usePage } from '@inertiajs/react';
import { toast } from '@/Components/ui/toast';
import type { PageProps, User } from '@/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PermissionRule = string | string[];
export type PipelineKind = 'buyer' | 'property';

interface PipelineTransitionRule {
    permission: string;
    deniedMessage: string;
}

// ─── Constants (Single Source of Truth) ───────────────────────────────────────

export const SUPER_ADMIN_RULE = 'super_admin';

const PIPELINE_TRANSITION_RULES: Record<
    PipelineKind,
    {
        default: PipelineTransitionRule;
        special: Record<string, PipelineTransitionRule>;
    }
> = {
    buyer: {
        default: {
            permission: 'crm.move_pipeline',
            deniedMessage: 'Anda tidak memiliki izin untuk memindahkan tahapan pipeline.',
        },
        special: {
            won: {
                permission: 'crm.execute_deal',
                deniedMessage: 'Hanya pemegang izin Execute WON / LOST yang dapat menutup transaksi.',
            },
            lost: {
                permission: 'crm.execute_deal',
                deniedMessage: 'Hanya pemegang izin Execute WON / LOST yang dapat menutup transaksi.',
            },
        },
    },
    property: {
        default: {
            permission: 'seller.move_pipeline',
            deniedMessage: 'Anda tidak memiliki izin untuk memindahkan tahapan pipeline seller.',
        },
        special: {
            listed: {
                permission: 'seller.execute_listed',
                deniedMessage: 'Anda tidak memiliki izin untuk memindahkan properti ke Inventory (Listed).',
            },
            rejected: {
                permission: 'seller.execute_rejected',
                deniedMessage: 'Anda tidak memiliki izin untuk menolak penawaran properti (Rejected).',
            },
        },
    },
};

// ─── Pure Access Evaluators ───────────────────────────────────────────────────

export function evaluateAccess(
    user: User | null | undefined,
    rule?: PermissionRule,
    mode: 'any' | 'all' = 'any',
): boolean {
    if (!user) return false;
    if (user.is_super_admin || user.role?.is_system) return true;
    if (!rule) return true;

    const permissions = user.permissions ?? {};
    const keys = Array.isArray(rule) ? rule : [rule];

    if (mode === 'all') {
        return keys.every((k) => k !== SUPER_ADMIN_RULE && Boolean(permissions[k]));
    }

    return keys.some((k) => k !== SUPER_ADMIN_RULE && Boolean(permissions[k]));
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAccess() {
    const { auth } = usePage<PageProps>().props;
    const user = auth?.user;

    const can = useCallback(
        (rule?: PermissionRule): boolean => evaluateAccess(user, rule, 'any'),
        [user],
    );

    const canAll = useCallback(
        (keys: string[]): boolean => evaluateAccess(user, keys, 'all'),
        [user],
    );

    const when = useCallback(
        <T,>(rule: PermissionRule, value: T): T | undefined => {
            return evaluateAccess(user, rule, 'any') ? value : undefined;
        },
        [user],
    );

    const filterNavSections = useCallback(
        <
            TItem extends { key: string; permission?: PermissionRule; badge?: number | string },
            TSection extends { items: TItem[] },
        >(
            sections: TSection[],
            badgeOverrides: Partial<Record<string, number>> = {},
        ): TSection[] => {
            return sections
                .map((section) => {
                    const items = section.items
                        .filter((item) => evaluateAccess(user, item.permission, 'any'))
                        .map((item) => ({
                            ...item,
                            badge: badgeOverrides[item.key] ?? item.badge,
                        }));

                    return { ...section, items };
                })
                .filter((section) => section.items.length > 0);
        },
        [user],
    );

    const getPipelineStages = useCallback(
        <S extends string>(kind: PipelineKind, stages: readonly S[]): S[] => {
            const config = PIPELINE_TRANSITION_RULES[kind];
            return stages.filter((stage) => {
                const rule = config.special[stage] ?? config.default;
                return evaluateAccess(user, rule.permission, 'any');
            });
        },
        [user],
    );

    const guardPipelineMove = useCallback(
        (kind: PipelineKind, targetStage: string): boolean => {
            const config = PIPELINE_TRANSITION_RULES[kind];
            const rule = config.special[targetStage] ?? config.default;

            if (evaluateAccess(user, rule.permission, 'any')) {
                return true;
            }

            toast.add({
                title: 'Akses Dibatasi',
                description: rule.deniedMessage,
                type: 'error',
            });

            return false;
        },
        [user],
    );

    return useMemo(
        () => ({
            user,
            can,
            canAll,
            when,
            filterNavSections,
            getPipelineStages,
            guardPipelineMove,
        }),
        [user, can, canAll, when, filterNavSections, getPipelineStages, guardPipelineMove],
    );
}

// ─── Declarative Component ────────────────────────────────────────────────────

interface CanProps {
    do?: PermissionRule;
    all?: string[];
    fallback?: ReactNode;
    children: ReactNode;
}

export const Can = memo(({ do: rule, all, fallback = null, children }: CanProps) => {
    const { can, canAll } = useAccess();
    const allowed = all ? canAll(all) : can(rule);

    return <>{allowed ? children : fallback}</>;
});

Can.displayName = 'Can';
