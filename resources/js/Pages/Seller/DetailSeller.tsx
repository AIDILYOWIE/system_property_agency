import DashboardLayout from "@/Layouts/DashboardLayout";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import { Link, router, usePage } from "@inertiajs/react";
import { Can } from "@/lib/access";
import SectionCard from "@/Components/SectionCard";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/Components/ui/breadcrumb";
import {
    MessageCircle,
    Edit2,
    Phone,
    Mail,
    Calendar,
    Building2,
    Pencil,
    Check,
    X,
    Globe,
    Activity,
    FileText,
    Plus,
    BadgeCheck,
    PlusIcon,
    CheckCircle2,
    LayoutList,
} from "lucide-react";
import PropertyInterestCard from "@/Components/PropertyInterestCard";
import SellerPropertyPickerModal from "./_Partials/SellerPropertyPickerModal";
import AssigneeBadge from "@/Components/AssigneeBadge";
import type { AssigneeInfo } from "@/types";

// ─── Types ─────────────────────────────────────────────────────────────────────

type PipelineStatus = "incoming" | "surveyed" | "agreed" | "listed" | "rejected";

type SellerProperty = {
    id: string;
    title: string;
    category: string;
    listing_type: "sale" | "rent";
    price?: number | null;
    currency?: "IDR" | "USD";
    full_address?: string | null;
    description?: string | null;
    seller_pipeline_status: PipelineStatus;
    created_at: string;
    images?: { image_path: string }[];
    status?: "available" | "sold" | "rented" | string;
};

type Seller = {
    id: string;
    name: string;
    phone: string;
    email?: string;
    source: string;
    notes: string;
    assigned_to_user_id?: string | null;
    assigned_user?: AssigneeInfo | null;
    created_at: string;
    properties?: SellerProperty[];
};

// ─── Helpers ───────────────────────────────────────────────────────────────────

function formatPhone(phone: string): string {
    const clean = phone.replace(/\D/g, "");
    if (clean.startsWith("62")) {
        const local = clean.slice(2);
        return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`;
    }
    return phone;
}

const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "—";
    const date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

// ─── Memoized Section Cards ──────────────────────────────────────────────────

const SellerProfileCard = memo(function SellerProfileCard({
    seller,
    initials,
    totalProperties,
    activeProperties,
    listedProperties,
}: {
    seller: Seller;
    initials: string;
    totalProperties: number;
    activeProperties: number;
    listedProperties: number;
}) {
    const createdAtFormatted = useMemo(
        () => formatDate(seller.created_at),
        [seller.created_at]
    );

    const formattedPhone = useMemo(
        () => formatPhone(seller.phone),
        [seller.phone]
    );

    const statItems = useMemo(
        () => [
            {
                key: "properties",
                label: "Properties",
                value: totalProperties,
                icon: Building2,
            },
            {
                key: "active",
                label: "Active",
                value: activeProperties,
                icon: LayoutList,
            },
            {
                key: "listed",
                label: "Listed",
                value: listedProperties,
                icon: CheckCircle2,
            },
        ],
        [totalProperties, activeProperties, listedProperties]
    );

    return (
        <SectionCard>
            <div className="flex flex-col md:flex-row items-center md:items-start gap-4 sm:gap-6">
                {/* Avatar */}
                <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-2xl flex-shrink-0 select-none">
                    {initials}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 w-full pt-1">
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
                        <h2 className="text-xl font-bold text-text-primary text-center md:text-left">
                            {seller.name}
                        </h2>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border bg-teal-50 text-teal-600 border-teal-200">
                            <Building2 size={12} aria-hidden="true" />
                            Owner
                        </span>
                        <AssigneeBadge assignee={seller.assigned_user} />
                    </div>

                    {/* Contact row */}
                    <div className="flex flex-wrap justify-center md:justify-start gap-x-6 gap-y-2 text-[12px] text-text-muted">
                        <span className="flex items-center gap-1.5 font-medium font-mono tabular-nums">
                            <Phone size={14} className="flex-shrink-0" aria-hidden="true" />
                            {formattedPhone}
                        </span>
                        {seller.email && (
                            <span className="flex items-center gap-1.5 font-medium min-w-0 max-w-full">
                                <Mail size={14} className="flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">{seller.email}</span>
                            </span>
                        )}
                        <span className="flex items-center gap-1.5 font-medium capitalize">
                            <Globe size={14} className="flex-shrink-0" aria-hidden="true" />
                            {seller.source}
                        </span>
                        <span className="flex items-center gap-1.5 font-medium">
                            <Calendar size={14} className="flex-shrink-0" aria-hidden="true" />
                            {createdAtFormatted}
                        </span>
                    </div>
                </div>
            </div>

            {/* Divider */}
            <div className="my-6 border-t border-border-base" />

            {/* Stats Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 xl:gap-4">
                {statItems.map(({ key, label, value, icon: Icon }) => (
                    <div
                        key={key}
                        className="flex items-center gap-3 lg:flex-col lg:items-start lg:gap-2 xl:flex-row xl:items-center xl:gap-4 bg-canvas p-4 xl:p-5 rounded-xl border border-border-base min-w-0"
                    >
                        <Icon
                            className="w-6 h-6 xl:w-7 xl:h-7 text-text-primary flex-shrink-0"
                            aria-hidden="true"
                        />
                        <div className="min-w-0 w-full space-y-1">
                            <p className="text-[11px] text-text-muted font-medium uppercase tracking-wide xl:tracking-wider leading-none whitespace-nowrap">
                                {label}
                            </p>
                            <p className="text-2xl font-bold text-text-primary leading-tight">
                                {value}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </SectionCard>
    );
});

const SellerPropertiesCard = memo(function SellerPropertiesCard({
    properties,
    sellerName,
    sellerPhone,
    onOpenPicker,
}: {
    properties: SellerProperty[];
    sellerName: string;
    sellerPhone: string;
    onOpenPicker: () => void;
}) {
    const propertyItems = useMemo(
        () =>
            properties.map((p) => ({
                item: {
                    id: p.id,
                    title: p.title,
                    full_address: p.full_address || "-",
                    price: p.price ?? null,
                    currency: p.currency ?? "IDR",
                    thumbnail: p.images?.[0]?.image_path
                        ? `/storage/${p.images[0].image_path}`
                        : "/images/placeholder-property.jpg",
                    listingType: p.listing_type === "sale" ? "For Sale" : "For Rent",
                    status: p.status || "available",
                    pipelineStatus: p.seller_pipeline_status,
                },
                waUrl: getWhatsAppUrl({
                    phone: sellerPhone,
                    clientName: sellerName,
                    customerType: "property_owner",
                    propertyNames: [p.title],
                }),
            })),
        [properties, sellerName, sellerPhone]
    );

    return (
        <SectionCard
            icon={<Building2 className="w-5 h-5" />}
            title="Properties"
            subtitle={`${properties.length} properti ditawarkan`}
            className="overflow-hidden"
            action={
                <Can do="seller.add_property">
                    <button
                        type="button"
                        onClick={onOpenPicker}
                        className="btn btn-primary !bg-black"
                    >
                        <Plus size={12} className="stroke-[3]" /> Add
                    </button>
                </Can>
            }
        >
            <div className="-mx-4 -mb-4 sm:-mx-6 sm:-mb-6 border-t border-border-base divide-y divide-border-base">
                {propertyItems.length === 0 ? (
                    <div className="py-12 flex flex-col items-center text-center px-4">
                        <Building2 size={32} className="text-border-base mb-3" />
                        <p className="text-sm font-medium text-text-muted">Belum ada properti</p>
                    </div>
                ) : (
                    propertyItems.map(({ item, waUrl }) => (
                        <PropertyInterestCard
                            key={item.id}
                            property={item}
                            action={
                                <Can do="seller.one_click_wa">
                                    <a
                                        href={waUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors flex-shrink-0"
                                        title="WhatsApp seller tentang properti ini"
                                    >
                                        <MessageCircle size={14} />
                                    </a>
                                </Can>
                            }
                        />
                    ))
                )}
            </div>
        </SectionCard>
    );
});

const SellerTimelineCard = memo(function SellerTimelineCard() {
    return (
        <SectionCard
            icon={<Activity className="w-5 h-5" />}
            title="Activity Timeline"
            subtitle="Riwayat otomatis tercatat — tidak dapat diedit"
        >
            <div className="border-t border-border-base pt-5">
                <div className="py-8 flex flex-col items-center justify-center text-center">
                    <Activity size={28} className="text-border-base mb-2" />
                    <p className="text-sm font-medium text-text-muted">Timeline akan tampil di sini</p>
                    <p className="text-xs text-text-muted/60 mt-1">Fitur ini akan dikembangkan pada US 4.3</p>
                </div>
            </div>
        </SectionCard>
    );
});

const SellerNotesCard = memo(function SellerNotesCard({
    sellerId,
    initialNotes,
}: {
    sellerId: string;
    initialNotes: string;
}) {
    const [notes, setNotes] = useState(initialNotes ?? "");
    const [editingNotes, setEditingNotes] = useState(false);
    const [draftNotes, setDraftNotes] = useState(initialNotes ?? "");
    const notesRef = useRef<HTMLTextAreaElement>(null);
    const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setNotes(initialNotes ?? "");
        setDraftNotes(initialNotes ?? "");
    }, [initialNotes]);

    useEffect(() => {
        return () => {
            if (focusTimerRef.current) {
                clearTimeout(focusTimerRef.current);
            }
        };
    }, []);

    const handleStartEdit = useCallback(() => {
        setDraftNotes(notes);
        setEditingNotes(true);
        if (focusTimerRef.current) {
            clearTimeout(focusTimerRef.current);
        }
        focusTimerRef.current = setTimeout(() => notesRef.current?.focus(), 50);
    }, [notes]);

    const handleCancelNotes = useCallback(() => {
        setDraftNotes(notes);
        setEditingNotes(false);
    }, [notes]);

    const handleSaveNotes = useCallback(() => {
        router.patch(
            route("seller.update-notes", { seller: sellerId }),
            { notes: draftNotes },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    setNotes(draftNotes);
                    setEditingNotes(false);
                },
            }
        );
    }, [draftNotes, sellerId]);

    const noteActions = (
        <Can do="seller.edit_profile">
            {!editingNotes ? (
                <button
                    type="button"
                    onClick={handleStartEdit}
                    className="flex items-center gap-1.5 text-[12px] font-medium text-text-muted hover:text-primary transition-colors cursor-pointer"
                >
                    <Pencil size={14} />
                    Edit
                </button>
            ) : (
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleCancelNotes}
                        className="flex items-center gap-1 text-[12px] font-medium text-text-muted hover:text-red-500 transition-colors cursor-pointer"
                    >
                        <X size={14} />
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleSaveNotes}
                        className="flex items-center gap-1 text-[12px] font-medium text-primary hover:text-primary/80 transition-colors cursor-pointer"
                    >
                        <Check size={14} />
                        Simpan
                    </button>
                </div>
            )}
        </Can>
    );

    return (
        <SectionCard
            icon={<FileText className="w-5 h-5" />}
            title="Notes"
            action={noteActions}
        >
            <div className="border-t border-border-base pt-4">
                {editingNotes ? (
                    <textarea
                        ref={notesRef}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        rows={6}
                        placeholder="Tambahkan catatan tentang seller ini..."
                        className="w-full resize-none rounded-xl border border-border-base bg-canvas px-3.5 py-3 text-[13px] text-text-primary placeholder:text-text-muted/50 focus:outline-none focus:border-primary/40 transition-colors leading-relaxed"
                    />
                ) : notes ? (
                    <p className="text-[13px] text-text-primary leading-relaxed whitespace-pre-wrap">
                        {notes}
                    </p>
                ) : (
                    <p className="text-[13px] text-text-muted/60 italic">
                        Belum ada catatan. Klik Edit untuk menambahkan.
                    </p>
                )}
            </div>
        </SectionCard>
    );
});

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function DetailSeller({
    seller,
    properties,
}: {
    seller: Seller;
    properties: SellerProperty[];
}) {
    // Property picker state
    const [pickerOpen, setPickerOpen] = useState(false);

    const openPicker = useCallback(() => setPickerOpen(true), []);
    const closePicker = useCallback(() => setPickerOpen(false), []);

    // Check flash for post-create prompt
    const { props: pageProps } = usePage<any>();
    const flash = pageProps?.flash as { success?: string } | undefined;
    const isPostCreate = flash?.success?.includes("Tambahkan properti");

    const initials = useMemo(
        () =>
            seller.name
                .trim()
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((n) => n[0])
                .join("")
                .toUpperCase() || "?",
        [seller.name]
    );

    const waUrl = useMemo(
        () =>
            getWhatsAppUrl({
                phone: seller.phone,
                clientName: seller.name,
                customerType: "property_owner",
            }),
        [seller.phone, seller.name]
    );

    const { activeProperties, listedProperties } = useMemo(() => {
        let active = 0;
        let listed = 0;
        for (const p of properties) {
            if (p.seller_pipeline_status === "listed") {
                listed += 1;
            } else if (p.seller_pipeline_status !== "rejected") {
                active += 1;
            }
        }
        return { activeProperties: active, listedProperties: listed };
    }, [properties]);

    return (
        <DashboardLayout
            pageTitle={seller.name}
            pageDescription={`Seller Profile · ${seller.source}`}
            action={
                <div className="flex gap-2">
                    <Can do="seller.edit_profile">
                        <Link
                            href={route("seller.edit", { seller: seller.id })}
                            className="btn btn-secondary flex items-center gap-2"
                        >
                            <Edit2 className="w-4 h-4 stroke-[2.5]" />
                            Edit
                        </Link>
                    </Can>
                    <Can do="seller.one_click_wa">
                        <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary"
                        >
                            <MessageCircle className="w-4 h-4 stroke-[2.5]" />
                            WhatsApp
                        </a>
                    </Can>
                </div>
            }
        >
            {/* ── Breadcrumb ─────────────────────────────────────────── */}
            <Breadcrumb className="mb-6">
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink render={<Link href="/seller" />}>
                            All Seller
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage>{seller.name}</BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>

            {/* ── Post-Create Prompt ─────────────────────────────────────── */}
            {isPostCreate && (
                <Can do="seller.add_property">
                    <div className="flex items-center gap-4 px-5 py-4 bg-text-primary rounded-xl mb-6">
                        <BadgeCheck size={18} className="text-white flex-shrink-0" />
                        <p className="text-sm text-white flex-1">
                            Tambahkan properti pertama untuk mulai melacak di pipeline.
                        </p>
                        <Link
                            href={route('inventory.add', { seller_id: seller.id })}
                            className="btn btn-secondary !border-none"
                        >
                            <PlusIcon size={18} />
                            Add
                        </Link>
                    </div>
                </Can>
            )}

            {/* ── Property Picker Modal ─────────────────────── */}
            <SellerPropertyPickerModal
                open={pickerOpen}
                sellerId={seller.id}
                onClose={closePicker}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 lg:items-start gap-6">

                {/* ══════════════════════════════════════════════════════
                    LEFT COLUMN TOP (2/3): Profile + Properties
                ══════════════════════════════════════════════════════ */}
                <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 flex flex-col gap-6">

                    {/* ── Zone 1: Profile Header Card ─────────────── */}
                    <SellerProfileCard
                        seller={seller}
                        initials={initials}
                        totalProperties={properties.length}
                        activeProperties={activeProperties}
                        listedProperties={listedProperties}
                    />

                    {/* ── Zone 2: Properties ──────────────────────── */}
                    <SellerPropertiesCard
                        properties={properties}
                        sellerName={seller.name}
                        sellerPhone={seller.phone}
                        onOpenPicker={openPicker}
                    />
                </div>

                {/* ══════════════════════════════════════════════════════
                    ABOVE TIMELINE (< lg) / RIGHT COLUMN (lg): Notes
                ══════════════════════════════════════════════════════ */}
                <div className="lg:col-start-3 lg:row-start-1 lg:row-span-2">

                    {/* ── Zone 4: Notes (Inline Editable) ────────── */}
                    <SellerNotesCard
                        sellerId={seller.id}
                        initialNotes={seller.notes}
                    />
                </div>

                {/* ══════════════════════════════════════════════════════
                    LEFT COLUMN BOTTOM (2/3): Activity Timeline
                ══════════════════════════════════════════════════════ */}
                <div className="lg:col-span-2 lg:col-start-1 lg:row-start-2">

                    {/* ── Zone 3: Activity Timeline ───────────────── */}
                    <SellerTimelineCard />
                </div>
            </div>
        </DashboardLayout>
    );
}
