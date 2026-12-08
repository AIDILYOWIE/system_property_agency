import DashboardLayout from "@/Layouts/DashboardLayout";
import { MapView } from "@/Components/Map";
import {
    AlertCircle,
    Users,
    MapPin,
    BedDouble,
    Bath,
    Maximize,
    Home,
    LockKeyhole,
    TrendingUp,
    Clock,
    Lock,
    LayoutGrid,
} from "lucide-react";
import * as icons from "lucide-react";
import { memo, useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { CardPrimary, CardPrimaryHeader, CardPrimaryContent } from "@/Components/CardPrimary";
import SectionCard from "@/Components/SectionCard";
import { DataTable } from "@/Components/ui/data-table";
import { router, Link } from "@inertiajs/react";
import { toast } from "@/Components/ui/toast";
import { Can } from "@/lib/access";
import { PropertyGallery } from "./Partials/PropertyGallery";
import { PropertyHeaderActions } from "./Partials/PropertyHeaderActions";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/Components/ui/breadcrumb";
import { CustomerColumns, type CustomerData } from "@/Pages/Customer/_Partials/CustomerColumn";
import AssigneeBadge from "@/Components/AssigneeBadge";
import type { AssigneeInfo } from "@/types";



interface DetailInventoryProps {
    property: {
        id: string;
        title: string;
        location: string;
        full_address?: string;
        address?: string;
        price: number;
        currency: string;
        category: string;
        listingType: string;
        status: string;
        visibility: string;
        listing_type_raw: string;
        assigned_to_user_id?: string | null;
        assignee?: AssigneeInfo | null;
        rental?: {
            rent_period: "monthly" | "yearly";
            rent_period_label: string;
            min_lease_duration: number;
            min_lease_duration_label: string;
            lease_end_date?: string;
            days_until_lease_ends?: number;
        };
        normal: {
            leads: number;
            days_on_market: number;
            is_normal: boolean;
        };
        added_date_human: string;
        views: number;
        social_media_1?: string | null;
        social_media_2?: string | null;
        marketing_start_date?: string | null;
        images: string[];
        description: string;
        specification: {
            bedrooms: number;
            bathrooms: number;
            land_size: number;
            building_size: number;
        };
        dossier: {
            token: string;
            tenure: string;
            roi: string;
            zoning: string;
        };
        clients: CustomerData[];
        facilities?: Record<string, any[]>;
    }
}

interface PerformanceCardProps {
    leads: number;
    daysOnMarket: number;
    isNormal: boolean;
    status: string;
    socialMedia1?: string | null;
    socialMedia2?: string | null;
    className?: string;
}

const PropertyPerformanceCard = memo(function PropertyPerformanceCard({
    leads,
    daysOnMarket,
    isNormal,
    status,
    socialMedia1,
    socialMedia2,
    className,
}: PerformanceCardProps) {
    const isFrozen = status === "sold" || status === "rented";

    return (
        <SectionCard className={className}>
            <div className="flex flex-col gap-5">
                <div className="grid grid-cols-2 gap-4">
                    <div
                        className={cn(
                            "flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-border-base",
                            !isNormal && "bg-red-50/50 border-red-200"
                        )}
                    >
                        <TrendingUp
                            className={cn(
                                "w-5 h-5 text-primary",
                                !isNormal && "text-red-500"
                            )}
                        />
                        <div>
                            <p
                                className={cn(
                                    "text-[10px] text-text-muted font-medium uppercase",
                                    !isNormal && "text-red-500"
                                )}
                            >
                                Total Leads
                            </p>
                            <p
                                className={cn(
                                    "text-sm font-bold text-text-primary",
                                    !isNormal && "text-red-600"
                                )}
                            >
                                {leads}
                            </p>
                        </div>
                    </div>
                    <div
                        className={cn(
                            "flex items-center gap-3 bg-gray-50 p-3 rounded-xl border",
                            isFrozen
                                ? "border-sky-200 bg-sky-50 opacity-90"
                                : !isNormal
                                    ? "bg-red-50/50 border-red-200"
                                    : "border-border-base"
                        )}
                    >
                        <div>
                            <Clock
                                className={cn(
                                    "w-5 h-5",
                                    isFrozen
                                        ? "text-sky-600"
                                        : !isNormal
                                            ? "text-red-500"
                                            : "text-primary"
                                )}
                            />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <p
                                    className={cn(
                                        "text-[10px] font-medium uppercase",
                                        isFrozen
                                            ? "text-sky-600"
                                            : !isNormal
                                                ? "text-red-500"
                                                : "text-text-muted"
                                    )}
                                >
                                    Days on Market
                                </p>
                                {isFrozen && (
                                    <span
                                        className="flex items-center gap-1 text-[8px] font-bold text-sky-600 bg-sky-100/50 px-1.5 py-0.5 rounded border border-sky-200 uppercase"
                                        title="Waktu Dibekukan (Sold/Rented)"
                                    >
                                        <Lock size={14} />
                                    </span>
                                )}
                            </div>
                            <p
                                className={cn(
                                    "text-sm font-bold mt-1",
                                    isFrozen
                                        ? "text-sky-700"
                                        : !isNormal
                                            ? "text-red-600"
                                            : "text-text-primary"
                                )}
                            >
                                {daysOnMarket} Days
                            </p>
                        </div>
                    </div>
                </div>
                {(socialMedia1 || socialMedia2) && (
                    <div
                        className={cn(
                            "grid gap-3 pt-5 border-t border-border-base",
                            socialMedia1 && socialMedia2 ? "grid-cols-2" : "grid-cols-1"
                        )}
                    >
                        {socialMedia1 && (
                            <a
                                href={socialMedia1}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-primary flex justify-center text-xs"
                            >
                                TikTok
                            </a>
                        )}
                        {socialMedia2 && (
                            <a
                                href={socialMedia2}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-primary flex justify-center text-xs"
                            >
                                Instagram
                            </a>
                        )}
                    </div>
                )}
            </div>
        </SectionCard>
    );
});

const PropertySummaryCard = memo(function PropertySummaryCard({
    property,
}: {
    property: DetailInventoryProps["property"];
}) {
    const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

    return (
        <SectionCard>
            <div className="flex flex-col gap-6">
                <div className="w-full flex justify-between items-start">
                    <div>
                        <div className="flex flex-col md:flex-row md:mb-1 md:items-end">
                            <h3 className="text-[24px] leading-none sm:text-[28px] font-bold text-text-primary">
                                {formatCurrency(property.price, property.currency)} /
                            </h3>
                            {property.listing_type_raw === "rent" && property.rental && (
                                <h4 className="text-sm text-text-muted font-medium sm:ml-2 mb-1 md:mb-0">
                                    {property.rental.rent_period_label}
                                </h4>
                            )}
                        </div>
                        {property.listing_type_raw === "rent" && property.rental && (
                            <p className="text-xs text-text-muted">
                                Min. Lease:{" "}
                                <span className="font-semibold text-text-primary">
                                    {property.rental.min_lease_duration_label}
                                </span>
                            </p>
                        )}
                    </div>
                    <div className="flex gap-2">
                        <span className="flex w-max h-max items-center gap-1.5 sm:px-3 sm:py-1 px-1.5 py-[5px] text-[10px] sm:rounded-md rounded-sm font-bold bg-[#EAF3EF] text-[#2B805A] uppercase">
                            <div className="w-1.5 h-1.5 rounded-full bg-[#2B805A]"></div>{" "}
                            {property.status}
                        </span>

                        <span className="bg-gray-100 h-max w-max text-gray-500 text-[10px] sm:px-3 sm:py-1 px-1.5 py-[5px] sm:rounded-md rounded-sm font-bold uppercase">
                            {property.listingType}
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-border-base">
                        <BedDouble className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-[10px] text-text-muted font-medium uppercase">
                                Bedrooms
                            </p>
                            <p className="text-sm font-bold text-text-primary">
                                {property.specification.bedrooms} Beds
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-border-base">
                        <Bath className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-[10px] text-text-muted font-medium uppercase">
                                Bathrooms
                            </p>
                            <p className="text-sm font-bold text-text-primary">
                                {property.specification.bathrooms} Baths
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-border-base">
                        <Maximize className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-[10px] text-text-muted font-medium uppercase">
                                Land Size
                            </p>
                            <p className="text-sm font-bold text-text-primary">
                                {property.specification.land_size} m²
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-border-base">
                        <Home className="w-5 h-5 text-primary" />
                        <div>
                            <p className="text-[10px] text-text-muted font-medium uppercase">
                                Building
                            </p>
                            <p className="text-sm font-bold text-text-primary">
                                {property.specification.building_size} m²
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-start gap-2">
                    <h4 className="text-sm font-bold text-text-primary">Description</h4>
                    <p className="text-xs text-text-muted leading-relaxed whitespace-pre-wrap">
                        {isDescriptionExpanded
                            ? property.description
                            : property.description.length > 100
                                ? `${property.description.substring(0, 100)}...`
                                : property.description}
                    </p>
                    {property.description.length > 100 && (
                        <button
                            type="button"
                            onClick={() => setIsDescriptionExpanded((prev) => !prev)}
                            className="text-xs font-semibold text-primary hover:underline"
                        >
                            {isDescriptionExpanded ? "Tutup" : "Baca Selengkapnya"}
                        </button>
                    )}
                </div>
            </div>
        </SectionCard>
    );
});

const PropertyFacilitiesCard = memo(function PropertyFacilitiesCard({
    facilities,
}: {
    facilities: Record<string, any[]>;
}) {
    return (
        <SectionCard
            icon={<LayoutGrid className="w-5 h-5" />}
            title="Facilities & Amenities"
        >
            <div className="flex flex-col gap-6">
                {Object.entries(facilities).map(([category, items]: [string, any]) => (
                    <div
                        key={category}
                        className="flex flex-col gap-2 pt-3 border-t border-border-base first:border-0 first:pt-0"
                    >
                        <h4 className="text-sm font-bold text-text-primary tracking-wide">
                            {category}
                        </h4>
                        <ul className="flex flex-wrap gap-3">
                            {items.map((fac: any) => {
                                // @ts-ignore
                                const LucideIcon = icons[fac.icon_name];
                                return (
                                    <li
                                        key={fac.id}
                                        className="flex items-center gap-2 text-[13px] font-medium text-gray-700 bg-slate-50 border border-slate-200 px-3.5 py-1.5 rounded-lg shadow-sm transition-colors cursor-default"
                                    >
                                        {LucideIcon ? (
                                            <LucideIcon className="w-4 h-4 text-primary" />
                                        ) : (
                                            <div className="w-4 h-4 bg-gray-200 rounded-sm" />
                                        )}
                                        <span>{fac.name}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </div>
        </SectionCard>
    );
});

export default function DetailInventory({ property }: DetailInventoryProps) {
    // Wait for later step to refactor toggle functionality 
    const [isPublic, setIsPublic] = useState(property?.visibility === 'published');

    useEffect(() => {
        setIsPublic(property?.visibility === 'published');
    }, [property?.visibility]);

    const propertyImages = property?.images ?? [];

    const handlePublicToggle = useCallback((checked: boolean) => {
        if (!property) return;

        if (checked) {
            const missingRequirements: string[] = [];

            if (propertyImages.length === 0) missingRequirements.push("Foto Properti");
            if (!property.price || property.price <= 0) missingRequirements.push("Harga");
            if (!property.marketing_start_date) missingRequirements.push("Marketing Start Date");
            if (!property.specification.land_size || property.specification.land_size <= 0) missingRequirements.push("Luas Tanah");
            if (!property.specification.building_size && property.category !== 'tanah') missingRequirements.push("Luas Bangunan");

            if (missingRequirements.length > 0) {
                toast.add({
                    title: "Tidak Dapat Mempublikasikan",
                    description: `Harap lengkapi data wajib berikut: ${missingRequirements.join(", ")}. Klik tombol Edit untuk melengkapinya.`,
                    type: 'error'
                });
                return; // Stop the dispatch and keep it as draft
            }
        }

        setIsPublic(checked);

        router.patch(`/inventory/${property.id}/visibility`, {
            visibility: checked ? 'published' : 'draft'
        }, {
            preserveScroll: true,
        });
    }, [property, propertyImages.length]);

    const handleEdit = useCallback(() => {
        if (!property) return;
        router.visit(route('inventory.edit', property.id));
    }, [property?.id]);

    const handleRelist = useCallback(() => {
        if (!property) return;
        router.patch(`/inventory/${property.id}/relist`, {}, {
            preserveScroll: true,
        });
    }, [property?.id]);

    const copySecretLink = useCallback((): Promise<boolean> => {
        if (!property) return Promise.resolve(false);
        const url = `${window.location.origin}/dossier/${property.dossier.token}`;

        if (!navigator.clipboard) {
            toast.add({
                title: "Gagal menyalin link!",
                description: "Clipboard tidak tersedia di browser ini.",
                type: 'error'
            });
            return Promise.resolve(false);
        }

        return navigator.clipboard.writeText(url).then(() => {
            toast.add({
                title: "Link Tersalin!",
                description: "Secret link untuk property ini berhasil disalin",
                type: 'success'
            });
            return true;
        }).catch((err) => {
            toast.add({
                title: "Gagal menyalin link!",
                description: err.toString(),
                type: 'error'
            });
            return false;
        });
    }, [property?.dossier?.token]);

    // Fallback safe rendering incase property is undefined during hydration errors
    if (!property) {
        return <DashboardLayout pageTitle="Loading..." action={<></>}><div className="p-8">Loading property details...</div></DashboardLayout>;
    }

    const isStale = !property.normal.is_normal;

    return (
        <>
            <DashboardLayout
                pageTitle={property.title}
                pageDescription={property.full_address ?? `${property.full_address} • ${property.added_date_human}`}
                action={
                    <PropertyHeaderActions
                        isPublic={isPublic}
                        propertyStatus={property.status}
                        listingTypeRaw={property.listing_type_raw}
                        onToggleVisibility={handlePublicToggle}
                        onEdit={handleEdit}
                        onRelist={handleRelist}
                        onCopySecretLink={copySecretLink}
                    />
                }
            >
                <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <Breadcrumb>
                            <BreadcrumbList>
                                <BreadcrumbItem>
                                    <BreadcrumbLink render={<Link href="/inventory" />}>
                                        Inventory
                                    </BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem>
                                    <BreadcrumbPage>Detail Property</BreadcrumbPage>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb>
                        <AssigneeBadge assignee={property.assignee} />
                    </div>

                    {/* Stale Property Alert Banner */}
                    {isStale && (
                        <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between shadow-sm animate-fade-in">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-red-600 flex-shrink-0">
                                    <AlertCircle className="w-5 h-5 fill-current text-red-100 stroke-red-600" />
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-red-800">
                                        Stale Listing Detected
                                    </h4>
                                    <p className="text-xs text-red-600 mt-0.5">
                                        Properti ini telah tayang lebih dari 60 hari
                                        namun belum mendapatkan lead sama sekali ({property.normal.leads} Lead).
                                        Pertimbangkan untuk mengevaluasi strategi
                                        pemasaran.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Left Column: Media & Clients */}
                        <div className="lg:col-span-2 flex flex-col gap-6">
                            <PropertyGallery
                                images={propertyImages}
                                title={property.title}
                            />

                            {/* Map Location Section */}
                            {property.location && (
                                <SectionCard
                                    icon={<MapPin className="w-5 h-5" />}
                                    title="Location"
                                >
                                    <div className="w-full h-64 md:h-80 rounded-xl overflow-hidden border border-border-base bg-gray-50 flex-shrink-0 relative group">
                                        <MapView value={property.location} className="w-full h-full" />
                                    </div>
                                </SectionCard>
                            )}

                            {/* Performance Analytic Card (Mobile View) */}
                            <PropertyPerformanceCard
                                leads={property.normal.leads}
                                daysOnMarket={property.normal.days_on_market}
                                isNormal={property.normal.is_normal}
                                status={property.status}
                                socialMedia1={property.social_media_1}
                                socialMedia2={property.social_media_2}
                                className="lg:hidden"
                            />

                            <DataTable
                                columns={CustomerColumns as any}
                                data={property.clients}
                                headerSlot={
                                    <div className="p-6 flex items-center justify-between">
                                        <div>
                                            <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
                                                <Users className="w-5 h-5 fill-current text-primary" />{" "}
                                                Interested Clients
                                            </h2>
                                            <p className="text-xs text-text-muted mt-1">
                                                Daftar client / leads yang sedang
                                                memproses properti ini.
                                            </p>
                                        </div>
                                        {/* <button className="text-xs flex gap-1 items-center font-semibold text-primary bg-[#EAF3EF] px-3 py-1.5 rounded-md hover:bg-[#EAF3EF]/80 transition-colors">
                                            <Plus size={14} className="font-medium" /> Tambah
                                        </button> */}
                                    </div>
                                }
                            />
                        </div>

                        {/* Right Column: Property Info & Dossier */}
                        <div className="flex flex-col gap-6">
                            {/* Performance Analytic Card (Desktop View) */}
                            <PropertyPerformanceCard
                                leads={property.normal.leads}
                                daysOnMarket={property.normal.days_on_market}
                                isNormal={property.normal.is_normal}
                                status={property.status}
                                socialMedia1={property.social_media_1}
                                socialMedia2={property.social_media_2}
                                className="hidden lg:block"
                            />

                            <PropertySummaryCard property={property} />

                            {property.facilities && Object.keys(property.facilities).length > 0 && (
                                <PropertyFacilitiesCard facilities={property.facilities} />
                            )}

                            {/* Investor Dossier */}
                            <Can do="inventory.generate_dossier">
                                <CardPrimary>
                                    <CardPrimaryHeader
                                        title="Investor Dossier"
                                        subtitle="Data rahasia untuk VVIP"
                                        icon={<LockKeyhole size={16} />}
                                        action={
                                            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                                                <TrendingUp className="w-4 h-4" />
                                            </div>
                                        }
                                    />
                                    <CardPrimaryContent>
                                        <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                            <span className="text-xs text-white/70">
                                                Title Status
                                            </span>
                                            <span className="text-sm font-semibold text-white">
                                                {property.dossier.tenure}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between border-b border-white/10 pb-3 mt-3">
                                            <span className="text-xs text-white/70">
                                                Projected ROI
                                            </span>
                                            <span className="text-sm font-bold text-[#52A77A]">
                                                {property.dossier.roi} % / Year
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between mt-3">
                                            <span className="text-xs text-white/70">
                                                Zoning
                                            </span>
                                            <span className="text-sm font-semibold text-white">
                                                {property.dossier.zoning}
                                            </span>
                                        </div>

                                    </CardPrimaryContent>
                                </CardPrimary>
                            </Can>
                        </div>
                    </div>
                </div>


            </DashboardLayout>
        </>
    );
}