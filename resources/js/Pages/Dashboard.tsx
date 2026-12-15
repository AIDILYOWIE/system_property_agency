import DashboardLayout from '@/Layouts/DashboardLayout';
import {
    TrendingUp,
    Clock,
    AlertTriangle,
    ArrowUpRight,
    PieChart,
    UserPlus,
    Building2,
} from 'lucide-react';
import { memo, useMemo, type FC } from 'react';
import { Link, router } from '@inertiajs/react';
import { Can } from '@/lib/access';
import Chart from '@/Components/Chart';
import type { DailyLeadData } from '@/Components/Chart';
import InventoryStatusChart from '@/Components/InventoryStatusChart';
import PropertyListingCard from '@/Components/PropertyListingCard';
import type { PropertyListingItem } from '@/Components/PropertyListingCard';
import LeaseExpiringCard from '@/Components/LeaseExpiringCard';
import type { LeaseExpiringItem } from '@/Components/LeaseExpiringCard';
import GroupColumnChart from '@/Components/charts/GroupColumnChart';
import type { PerformanceDataItem } from '@/Components/charts/GroupColumnChart';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MoneyOnTableMetrics {
    totalLeads?: number;
    totalValue: number;
}

export interface NewLeadsTodayMetrics {
    totalToday: number;
    todayNewLeadCount: number;
    uncontactedCount: number;
}

export interface IncomingInventoryMetrics {
    total: number;
    surveyedCount: number;
    agreedCount: number;
}

export interface ConversionSnapshot {
    wonCount: number;
    lostCount: number;
    totalClosed: number;
    conversionRate: number;  // 0–100
    displayLabel: string;    // "68%" or "0%"
}

export interface InventoryHealth {
    staleCount: number;
    staleListings: {
        id: string;
        title: string;
        category: string;
        daysOnMarket: number;
        marketingStartDate: string | null;
        href: string;
    }[];
}

export interface InventoryStatus {
    available: number;
    rented: number;
    sold: number;
    draft: number;
}

export interface DashboardMetrics {
    moneyOnTable?: MoneyOnTableMetrics | null;
    newLeadsToday?: NewLeadsTodayMetrics | null;
    incomingInventory?: IncomingInventoryMetrics | null;
    leaseExpiringSoon: number;
    expiringLeasesList: LeaseExpiringItem[];
    conversionSnapshot?: ConversionSnapshot | null;
    inventoryHealth?: InventoryHealth | null;
    performanceTransaction?: PerformanceDataItem[];
    newListings?: PropertyListingItem[];
    inventoryStatus?: InventoryStatus | null;
    propertyLead?: DailyLeadData[];
}

type BadgeTone = 'warning' | 'primary' | 'neutral';

interface KPICardProps {
    title: string;
    value: number | string;
    description: string;
    icon: typeof TrendingUp;
    formatType?: 'raw' | 'number' | 'currency' | 'compact-currency';
    iconBg?: string;
    iconColor?: string;
    designVariant?: 'primary' | 'secondary';
    action?: string;
    actionHref?: string;
    badgeText?: string | number;
    badgeTooltip?: string;
    badgeTone?: BadgeTone;
    customTooltip?: string;
}

const BADGE_TONE_CLASSES: Record<BadgeTone, string> = {
    warning: 'bg-amber-50 text-amber-700 border border-amber-200/70',
    primary: 'bg-primary-light text-primary border border-primary/15',
    neutral: 'bg-canvas text-text-secondary border border-border-base',
};

// ─── KPI Card (Bento Grid item) ───────────────────────────────────────────────

const KPICard: FC<KPICardProps> = memo(({
    title, value, description,
    designVariant = 'secondary', actionHref,
    formatType = 'raw', badgeText, badgeTooltip, badgeTone = 'warning', customTooltip,
}) => {
    const isPrimary = designVariant === 'primary';

    // ─── Format Resolution ───────────────────────────────────────────────────
    const formatted = useMemo(() => {
        if (typeof value !== 'number') return { display: value, tooltip: customTooltip || String(value) };

        let displayStr = String(value);
        let tooltipStr = customTooltip || displayStr;

        if (formatType === 'currency' || formatType === 'compact-currency') {
            const fullCurrency = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
            tooltipStr = customTooltip || fullCurrency;
            displayStr = formatType === 'compact-currency'
                ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', notation: 'compact', maximumFractionDigits: 1 }).format(value)
                : fullCurrency;
        } else if (formatType === 'number') {
            displayStr = new Intl.NumberFormat('id-ID').format(value);
            tooltipStr = customTooltip || displayStr;
        }

        return { display: displayStr, tooltip: tooltipStr };
    }, [value, formatType, customTooltip]);

    // ─── Responsive Font Sizing ──────────────────────────────────────────────
    const strLen = String(formatted.display).length;
    const textSize = strLen > 12 ? 'text-2xl' : strLen > 9 ? 'text-3xl' : 'text-4xl';

    const handleCardClick = () => {
        if (actionHref) {
            router.visit(actionHref);
        }
    };

    const hasBadge = badgeText !== undefined && badgeText !== '';

    return (
        <div
            onClick={handleCardClick}
            className={`card group cursor-pointer transition-colors duration-200 relative overflow-hidden border h-full flex flex-col justify-between
            ${isPrimary
                    ? 'bg-primary border-primary hover:bg-primary-hover'
                    : 'bg-surface border-border-base hover:border-gray-300'
                }`}
        >
            {/* Soft glow effect for primary card */}
            {isPrimary && (
                <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
                    <div className="w-24 h-24 bg-white rounded-full blur-3xl"></div>
                </div>
            )}

            <div className="flex items-start justify-between gap-2 mb-4 relative z-10">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0 flex-1">
                    <p className={`text-sm font-medium leading-5 ${isPrimary ? 'text-white' : 'text-text-primary'}`}>
                        {title}
                    </p>
                    {hasBadge && (
                        <span
                            title={badgeTooltip}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium tabular-nums whitespace-nowrap leading-4 ${
                                isPrimary ? 'bg-white/15 text-white' : BADGE_TONE_CLASSES[badgeTone]
                            }`}
                        >
                            {badgeText}
                        </span>
                    )}
                </div>
                {actionHref && (
                    <Link
                        href={actionHref}
                        onClick={(e) => e.stopPropagation()}
                        className={`-mt-1 -mr-1 rounded-md p-1 transition-colors flex-shrink-0
                            ${isPrimary ? 'hover:bg-white/10 text-white hover:text-white' : 'hover:bg-gray-100 text-text-muted hover:text-text-primary'}
                        `}
                        aria-label={`Go to ${title}`}
                    >
                        <ArrowUpRight size={20} aria-hidden="true" />
                    </Link>
                )}
            </div>

            <div className="relative z-10">
                <p
                    title={formatted.tooltip}
                    data-kpi
                    className={`${textSize} font-bold tracking-tight kpi-number leading-none mb-1.5 ${isPrimary ? 'text-white' : 'text-text-primary'}`}
                >
                    {formatted.display}
                </p>

                <p className={`text-xs leading-relaxed ${isPrimary ? 'text-white/75' : 'text-text-muted'}`}>{description}</p>
            </div>
        </div>
    );
});
KPICard.displayName = 'KPICard';

// ─── Dashboard Page ───────────────────────────────────────────────────────────

export default function Dashboard({ metrics }: { metrics: DashboardMetrics }) {
    const moneyOnTable = useMemo(() => metrics?.moneyOnTable ?? {
        totalValue: 0,
    }, [metrics?.moneyOnTable]);

    const newLeadsToday = useMemo(() => metrics?.newLeadsToday ?? {
        totalToday: 0,
        todayNewLeadCount: 0,
        uncontactedCount: 0,
    }, [metrics?.newLeadsToday]);

    const incomingInventory = useMemo(() => metrics?.incomingInventory ?? {
        total: 0,
        surveyedCount: 0,
        agreedCount: 0,
    }, [metrics?.incomingInventory]);

    const conversionSnapshot = useMemo(() => metrics?.conversionSnapshot ?? {
        wonCount: 0,
        lostCount: 0,
        totalClosed: 0,
        conversionRate: 0,
        displayLabel: '0%',
    }, [metrics?.conversionSnapshot]);

    const kpiMetrics = {
        moneyOnTableValue: moneyOnTable.totalValue,
        leaseExpiringSoon: metrics?.leaseExpiringSoon ?? 0,
        // PRD Section 5 Metric 5: properties on market >60 days with 0 leads
        inventoryHealth: metrics?.inventoryHealth?.staleCount ?? 0,
    };

    const newLeadsBadgeText = newLeadsToday.uncontactedCount > 0
        ? `${newLeadsToday.uncontactedCount} Belum Dihubungi`
        : undefined;

    const newLeadsBadgeTooltip = `${newLeadsToday.todayNewLeadCount} masuk hari ini berstatus new_lead · ${newLeadsToday.uncontactedCount} total belum dihubungi`;

    const incomingBadgeText = incomingInventory.agreedCount > 0
        ? `${incomingInventory.agreedCount} Agreed`
        : undefined;

    const incomingDescription = incomingInventory.total > 0
        ? `${incomingInventory.surveyedCount} Surveyed · ${incomingInventory.agreedCount} Agreed siap listing`
        : 'Properti seller tahap Surveyed & Agreed';

    // Conversion Snapshot tooltip: "3 WON · 1 LOST · 30 hari terakhir"
    const conversionTooltip = conversionSnapshot.totalClosed > 0
        ? `${conversionSnapshot.wonCount} WON · ${conversionSnapshot.lostCount} LOST · 30 hari terakhir`
        : 'Belum ada lead yang ditutup dalam 30 hari terakhir';

    const conversionDescription = conversionSnapshot.totalClosed > 0
        ? `${conversionSnapshot.wonCount} WON vs ${conversionSnapshot.lostCount} LOST (30 hari terakhir)`
        : 'Belum ada data (30 hari terakhir)';

    const propertyLeadData = useMemo<DailyLeadData[]>(
        () => metrics?.propertyLead ?? [],
        [metrics?.propertyLead],
    );

    const inventoryData = useMemo(() => ({
        rented: metrics?.inventoryStatus?.rented ?? 0,
        sold: metrics?.inventoryStatus?.sold ?? 0,
        available: metrics?.inventoryStatus?.available ?? 0,
        draft: metrics?.inventoryStatus?.draft ?? 0,
    }), [metrics?.inventoryStatus]);

    const newListings = useMemo<PropertyListingItem[]>(
        () => metrics?.newListings ?? [],
        [metrics?.newListings],
    );

    return (
        <DashboardLayout
            pageTitle="Dashboard"
            pageDescription="Actionable metrics for Chris Property Signature"
        >
            <Can
                do={['crm.view_all', 'inventory.view_all', 'seller.view_all']}
                fallback={
                    <div className="bg-surface border border-border-base rounded-2xl p-8 text-center">
                        <p className="text-sm font-semibold text-text-primary">
                            Selamat datang di Chris Property Signature
                        </p>
                        <p className="text-xs text-text-muted mt-1">
                            Gunakan menu navigasi di sebelah kiri untuk mengakses modul kerja sesuai peran Anda.
                        </p>
                    </div>
                }
            >
                <div className="space-y-4">
                    {/* ── Tier 1: 6 Core Actionable KPI Cards (PRD Section 5) ── */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {/* 1. Money on the Table (CRM) */}
                        <Can do="crm.view_all">
                            <KPICard
                                title="Money on the Table"
                                value={kpiMetrics.moneyOnTableValue}
                                formatType="compact-currency"
                                description="Leads currently in Viewing or Negotiation stage"
                                icon={TrendingUp}
                                designVariant="primary"
                                action="View Pipelines"
                                actionHref="/pipelines?tab=buyer"
                            />
                        </Can>

                        {/* 2. New Leads Today (CRM) */}
                        <Can do="crm.view_all">
                            <KPICard
                                title="New Leads Today"
                                value={newLeadsToday.totalToday}
                                formatType="number"
                                description="Inquiry masuk hari ini di Buyer Pipeline"
                                icon={UserPlus}
                                designVariant="secondary"
                                badgeText={newLeadsBadgeText}
                                badgeTooltip={newLeadsBadgeTooltip}
                                badgeTone="warning"
                                action="View Buyer Pipeline"
                                actionHref="/pipelines?tab=buyer"
                            />
                        </Can>

                        {/* 3. Incoming Inventory (Seller Supply) */}
                        <Can do="seller.view_all">
                            <KPICard
                                title="Incoming Inventory"
                                value={incomingInventory.total}
                                formatType="number"
                                description={incomingDescription}
                                icon={Building2}
                                designVariant="secondary"
                                badgeText={incomingBadgeText}
                                badgeTooltip="Properti seller tahap Agreed siap masuk ke Inventory"
                                badgeTone="primary"
                                action="View Property Pipeline"
                                actionHref="/pipelines?tab=property"
                            />
                        </Can>

                        {/* 4. Lease Expiring Soon Alert (Inventory) */}
                        <Can do="inventory.view_all">
                            <KPICard
                                title="Lease Expiring Soon"
                                value={kpiMetrics.leaseExpiringSoon}
                                formatType="number"
                                description="Kontrak sewa properti akan berakhir dalam <= 30 hari"
                                icon={Clock}
                                iconBg="bg-warning/10"
                                iconColor="text-warning"
                                designVariant="secondary"
                                action="View Expiring Leases"
                                actionHref="/inventory?listingType=For+Rent&status=rented"
                            />
                        </Can>

                        {/* 5. Inventory Health (Inventory) */}
                        <Can do="inventory.view_all">
                            <KPICard
                                title="Inventory Health"
                                value={kpiMetrics.inventoryHealth}
                                formatType="number"
                                description="Listings on market >60 days with zero leads (Stale)"
                                icon={AlertTriangle}
                                iconBg="bg-danger/10"
                                iconColor="text-danger"
                                designVariant="secondary"
                                action="Review Stale Listings"
                                actionHref={route('inventory') + '?stale=true'}
                            />
                        </Can>

                        {/* 6. Conversion Snapshot (CRM) */}
                        <Can do="crm.view_all">
                            <KPICard
                                title="Conversion Snapshot"
                                value={conversionSnapshot.displayLabel}
                                description={conversionDescription}
                                customTooltip={conversionTooltip}
                                icon={PieChart}
                                iconBg="bg-success/10"
                                iconColor="text-success"
                                designVariant="secondary"
                                action="View CRM"
                                actionHref="/customer"
                            />
                        </Can>
                    </div>

                    {/* ── Tier 2: Bento Analytics & Operational Lists ───────── */}
                    <Can do={['crm.view_all', 'inventory.view_all']}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 grid-flow-dense">
                            {/* Performance Transaction Chart (2 cols — CRM) */}
                            <Can do="crm.view_all">
                                <GroupColumnChart data={metrics?.performanceTransaction ?? []} />
                            </Can>

                            {/* Property Lead Chart (2 cols — Inventory) */}
                            <Can do="inventory.view_all">
                                <Chart data={propertyLeadData} title="Property Lead" />
                            </Can>

                            {/* New Listings & Lease Expiring Lists + Inventory Status */}
                            <Can do="inventory.view_all">
                                <PropertyListingCard
                                    className="col-span-1 sm:col-span-2 h-full"
                                    listings={newListings}
                                    viewAllHref="/inventory"
                                />
                                <LeaseExpiringCard
                                    className="col-span-1 sm:col-span-2 h-full"
                                    leases={metrics?.expiringLeasesList || []}
                                    viewAllHref="/inventory?listingType=For+Rent&status=rented"
                                />
                                <InventoryStatusChart className="col-span-1 h-full" data={inventoryData} />
                            </Can>
                        </div>
                    </Can>
                </div>
            </Can>
        </DashboardLayout>
    );
}
