import { memo, useCallback, useMemo, useState, type FC } from 'react';
import { Home, MapPin, Building2, Clock, ArrowRight, RefreshCw, Phone } from 'lucide-react';
import { router } from '@inertiajs/react';
import { normalizePhoneNumber } from '@/lib/whatsapp';
import { Can, useAccess } from '@/lib/access';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PropertyType = 'villa' | 'land' | 'commercial' | 'house';

export interface LeaseExpiringItem {
    id: string | number;
    name: string;
    address?: string;
    type: PropertyType;
    sellerName?: string;
    sellerPhone?: string;
    leaseEndDate: string;
    daysRemaining: number;
}

interface LeaseExpiringCardProps {
    leases: LeaseExpiringItem[];
    viewAllHref?: string;
    className?: string;
}

// ─── Icon map (mirrors PropertyListingCard pattern) ───────────────────────────

const TYPE_CONFIG: Record<PropertyType, { icon: typeof Home; bg: string; color: string }> = {
    villa: { icon: Home, bg: 'bg-emerald-50', color: 'text-emerald-600' },
    house: { icon: Home, bg: 'bg-green-50', color: 'text-green-600' },
    land: { icon: MapPin, bg: 'bg-amber-50', color: 'text-amber-500' },
    commercial: { icon: Building2, bg: 'bg-blue-50', color: 'text-blue-500' },
};

// ─── Urgency badge ────────────────────────────────────────────────────────────

function UrgencyBadge({ days }: { days: number }) {
    const isUrgent = days <= 7;
    return (
        <span
            className={`inline-flex items-center gap-1 font-mono tabular-nums text-[10px] font-semibold px-1.5 py-0.5 rounded leading-none whitespace-nowrap
                ${isUrgent
                    ? 'text-red-700 bg-red-50 border border-red-200'
                    : 'text-amber-700 bg-amber-50 border border-amber-200/70'
                }`}
        >
            <Clock size={9} aria-hidden="true" />
            {days === 0 ? 'Hari ini' : `${days}d`}
        </span>
    );
}

// ─── Single list row ──────────────────────────────────────────────────────────

const LeaseRow: FC<{ item: LeaseExpiringItem }> = memo(({ item }) => {
    const cfg = TYPE_CONFIG[item.type] ?? TYPE_CONFIG.house;
    const Icon = cfg.icon;
    const [isRelisting, setIsRelisting] = useState(false);
    const { when } = useAccess();

    const handleViewDetail = useMemo(
        () =>
            when('inventory.view_detail', () =>
                router.visit(`/inventory/detail/${item.id}`)
            ),
        [when, item.id]
    );

    const handleWA = useCallback(() => {
        if (!item.sellerPhone) return;
        const phone = normalizePhoneNumber(item.sellerPhone);
        const seller = item.sellerName ?? 'Bapak/Ibu';
        const text = `Halo ${seller}, masa sewa ${item.name} akan berakhir pada ${item.leaseEndDate}. Apakah Bapak/Ibu ingin kami carikan penyewa baru?`;
        window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    }, [item.sellerPhone, item.sellerName, item.name, item.leaseEndDate]);

    const handleRelist = useCallback(() => {
        if (isRelisting) return;
        if (!confirm('Properti akan dikembalikan ke status Available (Draft). Marketing Start Date akan di-reset. Lanjutkan?')) return;
        setIsRelisting(true);
        router.patch(
            `/inventory/${item.id}/relist`,
            {},
            { preserveScroll: true, onFinish: () => setIsRelisting(false) },
        );
    }, [isRelisting, item.id]);

    return (
        <div className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4 group">
            {/* Top / Left: Icon + Property & Lease Info */}
            <div className="flex items-start gap-3 min-w-0 flex-1 sm:items-center">
                <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 transition-colors duration-200 cursor-pointer ${cfg.bg} ${cfg.color}`}
                    onClick={handleViewDetail}
                >
                    <Icon size={18} aria-hidden="true" />
                </div>

                <div className="flex-1 min-w-0">
                    <p
                        className="text-sm font-semibold text-text-primary line-clamp-1 transition-colors duration-150 hover:text-primary cursor-pointer"
                        onClick={handleViewDetail}
                    >
                        {item.name}
                    </p>
                    <div className="text-[11px] text-text-muted mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium truncate max-w-[140px] sm:max-w-[180px]">
                            {item.sellerName ?? 'Unknown Seller'}
                        </span>
                        <span className="text-border-base font-bold" aria-hidden="true">·</span>
                        <UrgencyBadge days={item.daysRemaining} />
                        <span className="text-border-base font-bold" aria-hidden="true">·</span>
                        <span className="whitespace-nowrap tabular-nums">{item.leaseEndDate}</span>
                    </div>
                </div>
            </div>

            {/* Bottom / Right: Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-shrink-0">
                <Can do="inventory.relist">
                    <button
                        type="button"
                        onClick={handleRelist}
                        disabled={isRelisting}
                        aria-label={`Re-list ${item.name}`}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs sm:text-[11px] font-semibold text-red-700 bg-white border border-red-300 hover:bg-red-50 rounded-lg sm:rounded-md transition-colors focus:outline-none disabled:opacity-50 cursor-pointer"
                    >
                        <RefreshCw size={12} className={`stroke-[2.5] flex-shrink-0 ${isRelisting ? 'animate-spin' : ''}`} />
                        <span>Re-list</span>
                    </button>
                </Can>

                {item.sellerPhone && (
                    <Can do="seller.one_click_wa">
                        <button
                            type="button"
                            onClick={handleWA}
                            aria-label={`Hubungi seller ${item.sellerName ?? ''} via WhatsApp`}
                            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs sm:text-[11px] font-semibold bg-white border border-border-base hover:bg-canvas text-text-primary rounded-lg sm:rounded-md transition-colors duration-150 focus:outline-none cursor-pointer"
                        >
                            <Phone size={12} className="stroke-[2.5] flex-shrink-0" />
                            <span>Hubungi</span>
                        </button>
                    </Can>
                )}
            </div>
        </div>
    );
});
LeaseRow.displayName = 'LeaseRow';

// ─── Card (mirrors PropertyListingCard container pattern) ─────────────────────

const LeaseExpiringCard: FC<LeaseExpiringCardProps> = memo(
    ({ leases, viewAllHref = '#', className = '' }) => (
        <div className={`bg-white rounded-2xl p-4 sm:p-6 border border-border-base flex flex-col ${className}`}>
            {/* Header — same markup as PropertyListingCard */}
            <div className="flex justify-between items-center gap-3 mb-4 sm:mb-5">
                <h3 className="text-base font-semibold text-text-primary">Lease Expiring Soon</h3>
                <a
                    href={viewAllHref}
                    className="text-xs border border-border-base rounded-full px-3 py-1 text-text-primary hover:bg-gray-50 flex items-center gap-1 font-medium flex-shrink-0 transition-colors"
                    aria-label="View all expiring leases"
                >
                    View All
                    <ArrowRight size={12} aria-hidden="true" />
                </a>
            </div>

            {/* List */}
            <div className="flex flex-col divide-y divide-border-base/60">
                {leases.length === 0 ? (
                    <p className="text-sm text-text-muted text-center py-4">No leases expiring soon.</p>
                ) : (
                    leases.map(item => <LeaseRow key={item.id} item={item} />)
                )}
            </div>
        </div>
    ),
);
LeaseExpiringCard.displayName = 'LeaseExpiringCard';

export default LeaseExpiringCard;
