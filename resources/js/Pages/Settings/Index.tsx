import { useState } from 'react';
import DashboardLayout from "@/Layouts/DashboardLayout";
import { Head } from "@inertiajs/react";
import { Settings, Building2, Shield, Users } from "lucide-react";
import FacilitiesManager from "./Facilities/FacilitiesManager";
import RolesManager from "./Roles/RolesManager";
import UsersManager from "./Users/UsersManager";
import { Facility } from "./Facilities/column";
import type { Role } from "./Roles/RoleFormModal";
import type { AppUser } from "./Users/column";

// ─── Tab definition ───────────────────────────────────────────────────────────

type TabKey = 'general' | 'facilities' | 'roles' | 'users';

const TABS: { key: TabKey; label: string; icon: typeof Settings; disabled?: boolean }[] = [
    { key: 'general', label: 'General', icon: Settings, disabled: true },
    { key: 'facilities', label: 'Facilities', icon: Building2 },
    { key: 'roles', label: 'Roles', icon: Shield },
    { key: 'users', label: 'Users', icon: Users },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

interface Props {
    facilities: Facility[];
    roles: Role[];
    users: AppUser[];
}

export default function SettingsIndex({ facilities, roles, users }: Props) {
    const [activeTab, setActiveTab] = useState<TabKey>('facilities');

    return (
        <DashboardLayout
            pageTitle="Settings"
            pageDescription="Pengaturan sistem dan manajemen konfigurasi"
        >
            <Head title="Settings" />

            {/* ── Tab nav ───────────────────────────────────────────── */}
            <div className="mb-4 border-b border-border-base overflow-x-auto custom-scrollbar">
                <nav className="flex items-end gap-1 sm:gap-2 mt-2 min-w-max" aria-label="Settings tabs">
                    {TABS.map(({ key, label, icon: Icon, disabled }) => {
                        const isActive = activeTab === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                disabled={disabled}
                                onClick={() => !disabled && setActiveTab(key)}
                                aria-selected={isActive}
                                role="tab"
                                className={`
                                    relative flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold
                                    border-b-2 -mb-px transition-colors duration-150 focus:outline-none whitespace-nowrap shrink-0 cursor-pointer
                                    disabled:opacity-30 disabled:pointer-events-none
                                    ${isActive
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-text-muted hover:text-text-primary'
                                    }
                                `}
                            >
                                <Icon size={15} aria-hidden="true" />
                                {label}
                            </button>
                        );
                    })}
                </nav>
            </div>

            {/* ── Content ───────────────────────────────────────────── */}
            <div role="tabpanel">
                {activeTab === 'general' && (
                    <div className="bg-white rounded-2xl border border-border-base shadow-card p-4 sm:p-6 flex items-center justify-center min-h-[240px] sm:min-h-[300px]">
                        <p className="text-sm text-text-muted text-center">Pengaturan General dalam tahap pengembangan.</p>
                    </div>
                )}

                {activeTab === 'facilities' && (
                    <FacilitiesManager facilities={facilities} />
                )}

                {activeTab === 'roles' && (
                    <RolesManager roles={roles} />
                )}

                {activeTab === 'users' && (
                    <UsersManager users={users} roles={roles} />
                )}
            </div>
        </DashboardLayout>
    );
}
