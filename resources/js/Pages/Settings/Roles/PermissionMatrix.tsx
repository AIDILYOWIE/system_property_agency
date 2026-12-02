import { memo } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────

export type Permissions = Record<string, boolean>;

interface PermissionGroup {
    label: string;
    prefix: string;
    keys: { key: string; label: string; critical?: boolean }[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const PERMISSION_GROUPS: PermissionGroup[] = [
    {
        label: 'Inventory',
        prefix: 'inventory',
        keys: [
            { key: 'inventory.view_all', label: 'View All Properties' },
            { key: 'inventory.view_detail', label: 'View Property Detail' },
            { key: 'inventory.create', label: 'Create Property' },
            { key: 'inventory.edit', label: 'Edit Property' },
            { key: 'inventory.toggle_visibility', label: 'Toggle Publish / Draft', critical: true },
            { key: 'inventory.relist', label: 'Re-list Rented Property', critical: true },
            { key: 'inventory.generate_dossier', label: 'Generate Private Dossier' },
        ],
    },
    {
        label: 'CRM & Buyer Pipeline',
        prefix: 'crm',
        keys: [
            { key: 'crm.view_all', label: 'View All Customers' },
            { key: 'crm.view_detail', label: 'View Customer Detail' },
            { key: 'crm.create_manual', label: 'Add Lead Manually' },
            { key: 'crm.edit', label: 'Edit Customer Profile' },
            { key: 'crm.move_pipeline', label: 'Move Pipeline Stage' },
            { key: 'crm.execute_deal', label: 'Execute WON / LOST', critical: true },
            { key: 'crm.one_click_wa', label: 'One-Click WhatsApp' },
        ],
    },
    {
        label: 'Seller Pipeline',
        prefix: 'seller',
        keys: [
            { key: 'seller.view_all', label: 'View All Sellers' },
            { key: 'seller.view_detail', label: 'View Seller Detail' },
            { key: 'seller.create_contact', label: 'Create Seller Contact' },
            { key: 'seller.edit_profile', label: 'Edit Seller Profile' },
            { key: 'seller.add_property', label: 'Add Seller Property' },
            { key: 'seller.move_pipeline', label: 'Move Pipeline Stage' },
            { key: 'seller.execute_listed', label: 'Execute Listed → Inventory', critical: true },
            { key: 'seller.execute_rejected', label: 'Reject Property Offer', critical: true },
            { key: 'seller.one_click_wa', label: 'One-Click WhatsApp' },
        ],
    },
];

// ─── Empty Permissions ────────────────────────────────────────────────────────

export function buildEmptyPermissions(value = false): Permissions {
    const result: Permissions = {};
    PERMISSION_GROUPS.forEach(g => g.keys.forEach(k => (result[k.key] = value)));
    return result;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
    permissions: Permissions;
    onChange: (key: string, value: boolean) => void;
    /** If true, all toggles are greyed-out (view-only) */
    readonly?: boolean;
    /** Optional per-key override indicator (used in UserFormModal) */
    overrides?: Permissions;
    onOverrideChange?: (key: string, value: boolean | null) => void;
}

const PermissionMatrix = memo(({ permissions, onChange, readonly = false, overrides, onOverrideChange }: Props) => {
    return (
        <div className="space-y-5">
            {PERMISSION_GROUPS.map(group => (
                <div key={group.prefix}>
                    {/* Group header */}
                    <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
                        {group.label}
                    </p>

                    <div className="grid grid-cols-1 gap-1">
                        {group.keys.map(({ key, label, critical }) => {
                            const isOn = overrides ? (overrides[key] ?? permissions[key]) : permissions[key];
                            const hasOverride = overrides && key in overrides;

                            return (
                                <div
                                    key={key}
                                    className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-canvas hover:bg-gray-50 transition-colors"
                                >
                                    <div className="flex items-center flex-wrap gap-1.5 min-w-0 flex-1">
                                        <span className="text-xs sm:text-sm text-text-primary">{label}</span>
                                        {critical && (
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-error/10 text-error whitespace-nowrap">
                                                Critical
                                            </span>
                                        )}
                                        {hasOverride && (
                                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-info/10 text-info whitespace-nowrap">
                                                Override
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isOn}
                                        disabled={readonly}
                                        onClick={() => {
                                            if (readonly) return;
                                            if (onOverrideChange) {
                                                // In override mode: toggle cycles on → off → inherit
                                                if (!hasOverride) onOverrideChange(key, !permissions[key]);
                                                else if (overrides![key] !== permissions[key]) onOverrideChange(key, null);
                                                else onOverrideChange(key, !overrides![key]);
                                            } else {
                                                onChange(key, !permissions[key]);
                                            }
                                        }}
                                        className={`
                                            relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full
                                            transition-colors duration-200 focus:outline-none cursor-pointer
                                            disabled:opacity-40 disabled:cursor-not-allowed
                                            ${isOn ? 'bg-primary' : 'bg-gray-200'}
                                        `}
                                    >
                                        <span
                                            className={`
                                                inline-block h-3.5 w-3.5 rounded-full bg-white shadow
                                                transition-transform duration-200
                                                ${isOn ? 'translate-x-4.5' : 'translate-x-0.5'}
                                            `}
                                        />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}
        </div>
    );
});

PermissionMatrix.displayName = 'PermissionMatrix';

export default PermissionMatrix;
