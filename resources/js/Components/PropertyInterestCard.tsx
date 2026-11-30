import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { MapPin } from "lucide-react";
import { type PipelineStatus } from "@/Pages/Customer/_Partials/CustomerColumn";

// ─── Types (exported for reuse by parent pages) ─────────────────────────────────

export type AnyPipelineStatus = PipelineStatus | "incoming" | "surveyed" | "agreed" | "listed" | "rejected";

export interface PropertyInterestItem {
    id: string;
    title: string;
    full_address: string;
    price: number | null;
    currency: "IDR" | "USD";
    thumbnail: string;
    listingType: string;
    status: "available" | "sold" | "rented" | string;
    pipelineStatus: AnyPipelineStatus;
}

// ─── Pipeline badge config (hoisted — never re-created on render) ───────────────

const PIPELINE_CONFIG: Record<AnyPipelineStatus, { label: string; color: string }> = {
    // Buyer / Renter
    new_lead: { label: "New Lead", color: "bg-blue-50 text-blue-600 border-blue-200" },
    contacted: { label: "Contacted", color: "bg-amber-50 text-amber-600 border-amber-200" },
    viewing: { label: "Viewing", color: "bg-violet-50 text-violet-600 border-violet-200" },
    negotiation: { label: "Negotiation", color: "bg-orange-50 text-orange-600 border-orange-200" },
    won: { label: "WON", color: "bg-emerald-50 text-emerald-600 border-emerald-200" },
    lost: { label: "LOST", color: "bg-red-50 text-red-500 border-red-200" },

    // Open Slot Partner
    new_request: { label: "New Request", color: "bg-blue-50 text-blue-600 border-blue-200" },
    qualifying: { label: "Qualifying", color: "bg-amber-50 text-amber-600 border-amber-200" },
    awaiting_payment: { label: "Awaiting Payment", color: "bg-orange-50 text-orange-600 border-orange-200" },

    // Seller
    incoming: { label: "Incoming", color: "bg-blue-50 text-blue-600 border-blue-200" },
    surveyed: { label: "Surveyed", color: "bg-amber-50 text-amber-600 border-amber-200" },
    agreed: { label: "Agreed", color: "bg-violet-50 text-violet-600 border-violet-200" },
    listed: { label: "Listed", color: "bg-emerald-50 text-emerald-600 border-emerald-200" },
    rejected: { label: "Rejected", color: "bg-red-50 text-red-500 border-red-200" },
};

// ─── Helpers (hoisted — pure function, no closure deps) ─────────────────────────

function formatPrice(price: number | null, currency: string): string {
    if (!price) return "-";
    if (currency === "IDR") {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(price);
    }
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
    }).format(price);
}

// ─── Props ──────────────────────────────────────────────────────────────────────

interface PropertyInterestCardProps {
    property: PropertyInterestItem;
    action?: React.ReactNode;
}

// ─── Component ──────────────────────────────────────────────────────────────────

const PropertyInterestCard = memo(function PropertyInterestCard({
    property,
    action,
}: PropertyInterestCardProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    const isSoldOrRented =
        property.status !== "available" &&
        property.status !== "draft" &&
        property.status !== undefined;

    const pipelineConfig = PIPELINE_CONFIG[property.pipelineStatus] || {
        label: property.pipelineStatus,
        color: "bg-gray-50 text-gray-500 border-gray-200",
    };

    const hasThumbnail =
        Boolean(property?.thumbnail) &&
        !property.thumbnail.includes("placeholder-property") &&
        failedSrc !== property.thumbnail;

    return (
        <div
            className={cn(
                "grid grid-cols-[80px_minmax(0,1fr)] gap-3 p-4 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-x-4 sm:gap-y-1 sm:px-6 sm:py-4 items-start",
                isSoldOrRented && "opacity-65"
            )}
        >
            {/* Thumbnail */}
            <div className="col-start-1 row-start-1 sm:row-span-2 w-20 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden flex-shrink-0 border border-border-base relative bg-canvas">
                {hasThumbnail ? (
                    <img
                        src={property.thumbnail}
                        alt={property.title}
                        className={cn(
                            "w-full h-full object-cover",
                            isSoldOrRented && "grayscale"
                        )}
                        onError={() => setFailedSrc(property.thumbnail)}
                    />
                ) : (
                    <div className="w-full h-full flex flex-col justify-center items-center bg-gray-50/80 text-border-base transition-colors group-hover:bg-gray-100">
                        <span className="text-[11px] sm:text-[13px] font-bold tracking-widest text-gray-400">
                            NO IMAGE
                        </span>
                    </div>
                )}

                {isSoldOrRented && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[1px]">
                        <span className="text-[9px] font-black text-white uppercase tracking-widest px-2 py-0.5 rounded border border-white/20">
                            {property.status === "sold" ? "Sold" : "Rented"}
                        </span>
                    </div>
                )}
            </div>

            {/* Header: Title + Pipeline Badge & Optional Action */}
            <div className="col-start-2 row-start-1 min-w-0 flex flex-col justify-center gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div className="flex items-center justify-between gap-2 sm:order-last sm:flex-shrink-0">
                    <span
                        className={cn(
                            "flex-shrink-0 inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border whitespace-nowrap",
                            pipelineConfig.color
                        )}
                    >
                        {pipelineConfig.label}
                    </span>
                    {action}
                </div>
                <p
                    className={cn(
                        "min-w-0 sm:flex-1 text-[14px] font-bold leading-snug line-clamp-2 sm:line-clamp-1",
                        isSoldOrRented ? "text-text-muted" : "text-text-primary"
                    )}
                >
                    {property.title}
                </p>
            </div>

            {/* Meta: Address & Price */}
            <div className="col-span-2 sm:col-span-1 sm:col-start-2 sm:row-start-2 min-w-0 flex flex-col gap-2 sm:gap-1">
                <p className="text-[12px] text-text-muted flex items-start gap-1.5 leading-4">
                    <span
                        className="inline-flex h-4 items-center flex-shrink-0"
                        aria-hidden="true"
                    >
                        <MapPin size={12} />
                    </span>
                    <span>{property.full_address}</span>
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-base/60 sm:border-t-0 sm:pt-0 sm:justify-start">
                    <p className="text-[14px] font-bold ">
                        {formatPrice(property.price, property.currency)}
                    </p>
                    <span
                        className="hidden sm:inline text-border-base font-bold"
                        aria-hidden="true"
                    >
                        ·
                    </span>
                    <span className="text-[11px] text-text-muted font-semibold uppercase tracking-wide whitespace-nowrap">
                        {property.listingType}
                    </span>
                </div>
            </div>
        </div>
    );
});

export default PropertyInterestCard;
