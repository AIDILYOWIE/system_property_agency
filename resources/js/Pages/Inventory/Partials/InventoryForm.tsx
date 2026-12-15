"use client";

import { useState, useRef } from "react";
import { router, Link, useForm, usePage } from "@inertiajs/react";
import { toast } from "@/Components/ui/toast";
import AssigneeSelectField, { getInitialAssigneeId } from "@/Components/AssigneeSelectField";
import type { AssigneeInfo, AssigneeOption, PageProps } from "@/types";
import { cn } from "@/lib/utils";
import {
    Info,
    LayoutGrid,
    Tag,
    ImageIcon,
    LockKeyhole,
    MapPin,
    BedDouble,
    Bath,
    ChevronLeft,
    Check,
    UploadCloud,
    PlusCircle,
    X,
    Clock,
} from "lucide-react";
import { Input } from "@/Components/ui/input";
import { FieldLabel, FieldDescription, Field, FieldError } from "@/Components/ui/field";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
} from "@/Components/ui/input-group";
import { Textarea } from "@/Components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectTrigger,
    SelectValue,
    SelectGroup,
    SelectItem,
} from "@/Components/ui/select";
import { ButtonGroup } from "@/Components/ui/button-group";
import SectionCard from "@/Components/SectionCard";
import { CardPrimary, CardPrimaryHeader, CardPrimaryContent } from "@/Components/CardPrimary";
import {
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/Components/ui/breadcrumb";
import { MapPicker } from "@/Components/Map";
import { CATEGORYS } from "@/lib/property_category";

// ─── Types ────────────────────────────────────────────────────────────────────

type ListingType = "sale" | "rent";
type Category =
    | "villas"
    | "premium_houses"
    | "strategic_land"
    | "commercial"
    | "";
type TitleStatus = "freehold" | "leasehold" | "";
type Currency = "IDR" | "USD";
type Zoning = "yellow" | "commercial" | "green" | "pink" | "";

interface FormState {
    title: string;
    location: string;
    full_address: string;
    description: string;
    price: string;
    currency: Currency;
    landSize: string;
    buildingSize: string;
    bedrooms: string;
    bathrooms: string;
    listingType: ListingType;
    category: Category;
    titleStatus: TitleStatus;
    leaseholdYears: string;
    projectedRoi: string;
    zoning: Zoning;
    marketing_start_date: string;
    social_media_1: string;
    social_media_2: string;
    images?: string[];
    facilities?: number[];
    rent_period?: "monthly" | "yearly";
    min_lease_duration?: string;
    assigned_to_user_id?: string;
    assignee?: AssigneeInfo | null;
}

// ─── Sub-components ───────────────────────────────────────────────────────────


const CURRENCY = [
    { label: "US Dollar", value: "USD" },
    { label: "Indonesian Rupiah", value: "IDR" },
];




const TITLESTATUS = [
    { label: "Freehold", value: "freehold" },
    { label: "Leasehold", value: "leasehold" },
]


const ZOONING = [
    { label: "Yellow (Residential)", value: "yellow" },
    { label: "Commercial", value: "commercial" },
    { label: "Green (Agriculture)", value: "green" },
    { label: "Pink (Tourism)", value: "pink" },
]

export default function InventoryForm({
    initialData,
    isEdit,
    propertyId,
    facilitiesMaster = [],
    sellerId,
    assigneeOptions = [],
}: {
    initialData?: Partial<FormState>;
    isEdit?: boolean;
    propertyId?: string | number;
    facilitiesMaster?: any[];
    sellerId?: string;
    assigneeOptions?: AssigneeOption[];
}) {
    const { auth } = usePage<PageProps>().props;
    const isAssignedOnly = !auth?.user?.is_super_admin && auth?.user?.data_scope === "assigned_only";
    const thumbnailInputRef = useRef<HTMLInputElement>(null);
    const galleryInputRef = useRef<HTMLInputElement>(null);
    const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(
        initialData?.images?.[0] || null
    );
    const existingGallery = initialData?.images?.slice(1) || [];
    const [galleryPreviews, setGalleryPreviews] = useState<string[]>(existingGallery);
    const [deletedImages, setDeletedImages] = useState<string[]>([]);

    const { data, setData, post, processing, errors, transform } = useForm({
        title: initialData?.title ?? "",
        location_area: initialData?.location ?? "",
        full_address: initialData?.full_address ?? "",
        description: initialData?.description ?? "",
        price: initialData?.price ?? "",
        currency: initialData?.currency ?? "IDR",
        land_size_sqm: initialData?.landSize ?? "",
        building_size_sqm: initialData?.buildingSize ?? "",
        bedrooms: initialData?.bedrooms ?? "",
        bathrooms: initialData?.bathrooms ?? "",
        listing_type: initialData?.listingType ?? "sale",
        category: initialData?.category ?? "",
        tenure_type: initialData?.titleStatus ?? "",
        leasehold_years: initialData?.leaseholdYears ?? "",
        projected_roi: initialData?.projectedRoi ?? "",
        zoning: initialData?.zoning ?? "",
        marketing_start_date: initialData?.marketing_start_date ?? '',
        social_media_1: initialData?.social_media_1 ?? "",
        social_media_2: initialData?.social_media_2 ?? "",
        facilities: initialData?.facilities ?? [] as number[],
        rent_period: initialData?.rent_period ?? "monthly",
        min_lease_duration: initialData?.min_lease_duration ?? "",
        assigned_to_user_id: getInitialAssigneeId(initialData?.assigned_to_user_id, isEdit, auth?.user),
        main_thumbnail: null as File | null,
        gallery: [] as File[],
        deleted_images: [] as string[],
        seller_id: sellerId ?? "",
        action_type: 'publish',
        _method: isEdit ? 'patch' : 'post'
    });

    const isLand = data.category === "strategic_land";
    const isLeasehold = data.tenure_type === "leasehold";

    function handleThumbnailChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (file) {
            setData("main_thumbnail", file);
            setThumbnailPreview(URL.createObjectURL(file));
        }
    }

    function handleGalleryChange(e: React.ChangeEvent<HTMLInputElement>) {
        const files = Array.from(e.target.files ?? []);
        if (files.length > 0) {
            setData("gallery", [...data.gallery, ...files]);
            const previews = files.map((f) => URL.createObjectURL(f));
            setGalleryPreviews((prev) => [...prev, ...previews]);
        }
    }

    function handlePublish(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const actionType = submitter?.value || 'publish';

        transform((data) => ({
            ...data,
            action_type: actionType,
            deleted_images: deletedImages,
        }));

        const targetRoute = isEdit && propertyId
            ? route('inventory.update', propertyId)
            : route('inventory.store');

        post(targetRoute, {
            forceFormData: true,
            onError: (err) => {
                toast.add({
                    title: "Validation Error",
                    description: "Please check the highlighted fields.",
                    type: "error"
                });
                console.error(err);
            }
        });
    }

    return (
        <div className="flex flex-col gap-4">
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink render={<Link href="/inventory" />}>
                            Inventory
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    {isEdit ? (
                        <>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link href="/inventory/detail" />}>
                                    Detail Property
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>Edit Property</BreadcrumbPage>
                            </BreadcrumbItem>
                        </>
                    ) : (
                        <BreadcrumbItem>
                            <BreadcrumbPage>Add New Property</BreadcrumbPage>
                        </BreadcrumbItem>
                    )}
                </BreadcrumbList>
            </Breadcrumb>

            <form id="inventory-form" onSubmit={handlePublish}>
                {/* ── Two-column grid ──────────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* ── LEFT: Main Details ─────────────────── */}
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        {/* Basic Information */}
                        <SectionCard
                            icon={<Info size={16} />}
                            title="Basic Information"
                        >
                            <div className="flex flex-col gap-5">
                                {/* Property Title */}
                                <div className="">
                                    <Field data-invalid={!!errors.title} >
                                        <FieldLabel required>
                                            Property Title
                                        </FieldLabel>
                                        <Input
                                            type="text"
                                            placeholder="e.g., Beachfront Modern Villa Seminyak"
                                            value={data.title}
                                            onChange={(e) =>
                                                setData(
                                                    "title",
                                                    e.target.value as string,
                                                )
                                            }
                                            required
                                            aria-invalid={!!errors.title}
                                        />
                                        {errors.title && (
                                            <FieldError>{errors.title}</FieldError>
                                        )}
                                    </Field>
                                </div>

                                {/* Full Address */}
                                <div className="">
                                    <Field data-invalid={!!errors.full_address} >
                                        <FieldLabel required>
                                            Full Address
                                        </FieldLabel>
                                        <Textarea
                                            placeholder="e.g., Jl. Raya Seminyak No. 14, Kuta, Bali"
                                            value={data.full_address}
                                            rows={2}
                                            onChange={(e) =>
                                                setData(
                                                    "full_address",
                                                    e.target.value as string,
                                                )
                                            }
                                            required
                                            aria-invalid={!!errors.full_address}
                                        />
                                        {errors.full_address && (
                                            <FieldError>{errors.full_address}</FieldError>
                                        )}
                                    </Field>
                                </div>

                                {/* Location */}
                                <Field data-invalid={!!errors.location_area}>
                                    <FieldLabel required>Location Area (Map Pin)</FieldLabel>
                                    <MapPicker
                                        value={data.location_area}
                                        onChange={(val) => setData("location_area", val)}
                                    />
                                    {errors.location_area ? (
                                        <FieldError>{errors.location_area}</FieldError>
                                    ) : (
                                        <FieldDescription className="text-[11px] text-text-muted mt-1.5 flex items-center gap-1">
                                            <Info size={11} />
                                            Geser dan klik untuk menentukan koordinat pasti dari area secara interaktif.
                                        </FieldDescription>
                                    )}
                                </Field>

                                {/* Description */}
                                <Field>
                                    <FieldLabel optional>Description</FieldLabel>
                                    <Textarea
                                        rows={6}
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                "description",
                                                e.target.value as string,
                                            )
                                        }
                                        placeholder="Describe the property, selling points, and key features..."
                                    />
                                </Field>
                            </div>
                        </SectionCard>

                        {/* Specifications & Pricing */}
                        <SectionCard
                            icon={<LayoutGrid size={16} />}
                            title="Specifications & Pricing"
                        >
                            <div className="grid grid-cols-2 gap-5 mb-5">
                                {/* Price */}
                                <div className="col-span-2 sm:col-span-1">
                                    <Field>
                                        <FieldLabel required>Price</FieldLabel>
                                        <ButtonGroup>
                                            <Select
                                                items={CURRENCY}
                                                value={data.currency}
                                                onValueChange={(value) =>
                                                    setData(
                                                        "currency",
                                                        value as Currency,
                                                    )
                                                }
                                            >
                                                <SelectTrigger
                                                    className={
                                                        "!w-max text-base !rounded-tr-none !rounded-br-none !p-0 !px-2"
                                                    }
                                                >
                                                    {data.currency}
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        {CURRENCY.map((item) => (
                                                            <SelectItem
                                                                key={item.value}
                                                                value={item.value}
                                                            >
                                                                {item.value}{" "}
                                                                <span className="">
                                                                    {item.label}
                                                                </span>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                            <Input
                                                value={data.price ? new Intl.NumberFormat('id-ID').format(Number(data.price)) : ""}
                                                onChange={(e) => setData("price", e.target.value.replace(/\D/g, ""))}
                                                className="!bg-canvas !rounded-lg !rounded-tl-none !rounded-bl-none "
                                                placeholder="Enter your price"
                                            />
                                        </ButtonGroup>
                                    </Field>
                                </div>


                                {/* Land Size */}
                                <Field>
                                    <FieldLabel required>
                                        Land Size (sqm)
                                    </FieldLabel>
                                    <InputGroup className="!focus:ring-0">
                                        <InputGroupInput
                                            value={data.land_size_sqm}
                                            onChange={(e) =>
                                                setData(
                                                    "land_size_sqm",
                                                    e.target.value as string,
                                                )
                                            }
                                            type="number"
                                            className="!bg-canvas"
                                            placeholder="0"
                                        />
                                        <InputGroupAddon align={"inline-end"}>
                                            <InputGroupText className="text-sm text-text-primary">
                                                m²
                                            </InputGroupText>
                                        </InputGroupAddon>
                                    </InputGroup>
                                </Field>

                                {/* Building Size */}
                                {!isLand && (
                                    <Field>
                                        <FieldLabel required>
                                            Building Size (sqm)
                                        </FieldLabel>
                                        <InputGroup className="!focus:ring-0">
                                            <InputGroupInput
                                                value={data.building_size_sqm}
                                                onChange={(e) =>
                                                    setData(
                                                        "building_size_sqm",
                                                        e.target.value as string,
                                                    )
                                                }
                                                type="number"
                                                className="!bg-canvas"
                                                placeholder="0"
                                            />
                                            <InputGroupAddon align={"inline-end"}>
                                                <InputGroupText className="text-sm text-text-primary">
                                                    m²
                                                </InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>
                                    </Field>
                                )}
                            </div>

                            {/* Bed / Bath — hidden for Land */}
                            {!isLand && (
                                <div className="grid grid-cols-2 gap-5 pt-5 border-t border-border-base">
                                    <Field>
                                        <FieldLabel required>Bedrooms</FieldLabel>
                                        <InputGroup className="!focus:ring-0">
                                            <InputGroupAddon>
                                                <BedDouble size={15} />
                                            </InputGroupAddon>
                                            <InputGroupInput
                                                value={data.bedrooms}
                                                onChange={(e) =>
                                                    setData(
                                                        "bedrooms",
                                                        e.target.value as string,
                                                    )
                                                }
                                                type="number"
                                                className="!bg-canvas"
                                                placeholder="0"
                                            />
                                        </InputGroup>
                                    </Field>
                                    <Field>
                                        <FieldLabel required>Bathrooms</FieldLabel>
                                        <InputGroup className="!focus:ring-0">
                                            <InputGroupAddon>
                                                <Bath size={15} />
                                            </InputGroupAddon>
                                            <InputGroupInput
                                                value={data.bathrooms}
                                                onChange={(e) =>
                                                    setData(
                                                        "bathrooms",
                                                        e.target.value as string,
                                                    )
                                                }
                                                type="number"
                                                className="!bg-canvas"
                                                placeholder="0"
                                            />
                                        </InputGroup>
                                    </Field>
                                </div>
                            )}
                        </SectionCard>

                        {/* Facilities */}
                        {facilitiesMaster && facilitiesMaster.length > 0 && (
                            <SectionCard icon={<LayoutGrid size={16} />} title="Facilities">
                                <div className="flex flex-col gap-5">
                                    {Object.entries(
                                        facilitiesMaster.reduce((acc, facility: any) => {
                                            acc[facility.category] = acc[facility.category] || [];
                                            acc[facility.category].push(facility);
                                            return acc;
                                        }, {} as Record<string, any[]>)
                                    ).map(([category, items]: any) => (
                                        <div key={category}>
                                            <h4 className="text-sm font-semibold text-gray-700 mb-2">{category}</h4>
                                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                                                {items.map((facility: any) => (
                                                    <label key={facility.id} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            className="w-4 h-4 text-primary rounded border border-gray-300 focus:ring-primary"
                                                            checked={data.facilities.includes(facility.id)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) {
                                                                    setData("facilities", [...data.facilities, facility.id]);
                                                                } else {
                                                                    setData("facilities", data.facilities.filter(id => id !== facility.id));
                                                                }
                                                            }}
                                                        />
                                                        {facility.name}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </SectionCard>
                        )}
                    </div>

                    {/* ── RIGHT: Settings & Media ────────────── */}
                    <div className="flex flex-col gap-6">
                        {/* Classification */}
                        <SectionCard
                            icon={<Tag size={16} />}
                            title="Classification"
                        >
                            <div className="flex flex-col gap-4">
                                {/* Category */}
                                <Field>
                                    <FieldLabel required>Category</FieldLabel>
                                    <Select
                                        items={CATEGORYS}
                                        value={data.category}
                                        onValueChange={(value) => {
                                            if (value === "strategic_land") {
                                                setData(prev => ({
                                                    ...prev,
                                                    category: value as Category,
                                                    bedrooms: "",
                                                    bathrooms: "",
                                                    building_size_sqm: ""
                                                }));
                                            } else {
                                                setData("category", value as Category);
                                            }
                                        }}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {CATEGORYS.map((item) => (
                                                    <SelectItem
                                                        key={item.value}
                                                        value={item.value}
                                                    >
                                                        {item.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </Field>
                                {/* Listing Type — toggle pill */}
                                <Field>
                                    <FieldLabel required>Listing Type</FieldLabel>
                                    <div className="flex bg-canvas border border-border-base p-1 rounded-lg">
                                        {(["sale", "rent"] as ListingType[]).map(
                                            (type) => (
                                                <button
                                                    key={type}
                                                    type="button"
                                                    onClick={() =>
                                                        setData("listing_type", type)
                                                    }
                                                    className={cn(
                                                        "flex-1 py-2 text-sm font-medium rounded-lg transition-all",
                                                        data.listing_type === type
                                                            ? "bg-white shadow-sm text-primary"
                                                            : "text-text-muted hover:text-text-primary"
                                                    )}
                                                >
                                                    {type === "sale"
                                                        ? "For Sale"
                                                        : "For Rent"}
                                                </button>
                                            ),
                                        )}
                                    </div>
                                </Field>

                                <AssigneeSelectField
                                    value={data.assigned_to_user_id}
                                    onChange={(val) => setData("assigned_to_user_id", val)}
                                    options={assigneeOptions}
                                    currentAssignee={initialData?.assignee ?? null}
                                    error={errors.assigned_to_user_id}
                                    isAssignedOnly={isAssignedOnly}
                                    isEdit={isEdit}
                                />

                            </div>
                        </SectionCard >

                        {/* Rental Terms (Appears only if listing_type === rent) */}
                        {data.listing_type === 'rent' && (
                            <SectionCard icon={<Clock size={16} />} title="Rental Terms">
                                <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                                    {/* Rent Period */}
                                    <Field>
                                        <FieldLabel required>Rent Period</FieldLabel>
                                        <div className="flex bg-canvas border border-border-base p-1 rounded-lg">
                                            {(["monthly", "yearly"] as const).map((period) => (
                                                <button
                                                    key={period}
                                                    type="button"
                                                    onClick={() => setData("rent_period", period)}
                                                    className={cn(
                                                        "flex-1 py-1.5 text-sm font-medium rounded-lg transition-all",
                                                        data.rent_period === period
                                                            ? "bg-white shadow-sm text-primary"
                                                            : "text-text-muted hover:text-text-primary"
                                                    )}
                                                >
                                                    {period === "monthly" ? "Per Bulan" : "Per Tahun"}
                                                </button>
                                            ))}
                                        </div>
                                    </Field>

                                    {/* Minimum Lease Duration */}
                                    <Field data-invalid={!!errors.min_lease_duration}>
                                        <FieldLabel required>Minimum Lease Duration</FieldLabel>
                                        <InputGroup className="!focus:ring-0">
                                            <Input
                                                value={data.min_lease_duration}
                                                onChange={(e) => setData("min_lease_duration", e.target.value.replace(/\D/g, ""))}
                                                className="!bg-canvas border-none"
                                                placeholder={`Contoh: 6`}
                                            />
                                            <InputGroupAddon align={"inline-end"} className="bg-canvas/50">
                                                <InputGroupText className="text-sm font-medium text-text-primary">
                                                    {data.rent_period === 'monthly' ? 'Bulan' : 'Tahun'}
                                                </InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>
                                        {errors.min_lease_duration ? (
                                            <FieldError>{errors.min_lease_duration}</FieldError>
                                        ) : (
                                            <FieldDescription className="text-[11px] text-text-muted mt-1.5 leading-snug">
                                                Durasi digunakan otomatis untuk menghitung <b>Lease End Date</b> sistem saat deal (WON) divalidasi.
                                            </FieldDescription>
                                        )}
                                    </Field>
                                </div>
                            </SectionCard>
                        )}

                        {/* Media Upload */}
                        < SectionCard icon={< ImageIcon size={16} />} title="Media" >
                            <div className="flex flex-col gap-4">
                                {/* Main Thumbnail */}
                                <Field data-invalid={!!errors.main_thumbnail}>
                                    <FieldLabel >Main Thumbnail <span className="font-normal text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 ml-2">Required for Publish</span></FieldLabel>
                                    <Input
                                        ref={thumbnailInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        className="hidden"
                                        onChange={handleThumbnailChange}
                                    />

                                    {thumbnailPreview ? (
                                        <div className="relative rounded-xl overflow-hidden border border-border-base group">
                                            <img
                                                src={thumbnailPreview}
                                                alt="Thumbnail preview"
                                                className="w-full h-36 object-cover"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (thumbnailPreview && !thumbnailPreview.startsWith('blob:')) {
                                                        const path = thumbnailPreview.replace('/storage/', '');
                                                        setDeletedImages(prev => [...prev, path]);
                                                    }
                                                    setThumbnailPreview(null);
                                                    setData("main_thumbnail", null);
                                                    if (thumbnailInputRef.current)
                                                        thumbnailInputRef.current.value = "";
                                                }}
                                                className="absolute top-2 right-2 rounded-full bg-white/90 border border-border-base flex items-center justify-center text-text-muted hover:text-red-500 transition-colors text-xs"
                                            >
                                                <X size={18} />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                thumbnailInputRef.current?.click()
                                            }
                                            className={`w-full border-2 border-dashed  bg-canvas hover:bg-white rounded-lg p-6 text-center cursor-pointer transition-colors group flex flex-col items-center justify-center ${!!errors.main_thumbnail ? "border-red" : "border-border-base"}`}
                                        >
                                            <div className="w-11 h-11 rounded-full bg-white shadow-sm border border-border-base flex items-center justify-center text-text-primary mb-3 transition-transform">
                                                <UploadCloud size={18} />
                                            </div>
                                            <p className="text-sm font-semibold text-text-primary">
                                                Click to upload or drag & drop
                                            </p>
                                            <p className="text-xs text-text-muted mt-1">
                                                PNG, JPG or WebP (Max. 5MB)
                                            </p>
                                        </button>
                                    )}
                                    {errors.main_thumbnail && (
                                        <FieldError>{errors.main_thumbnail}</FieldError>
                                    )}
                                </Field>

                                {/* Gallery */}
                                <Field data-invalid={!!errors.gallery}>
                                    <FieldLabel required>Gallery Images <span className="font-normal text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 ml-2">Required for Publish</span></FieldLabel>
                                    <Input
                                        ref={galleryInputRef}
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        multiple
                                        className="hidden"
                                        onChange={handleGalleryChange}
                                    />
                                    {galleryPreviews.length > 0 && (
                                        <div className="grid grid-cols-3 gap-2 mb-2">
                                            {galleryPreviews.map((src, idx) => (
                                                <div
                                                    key={idx}
                                                    className="relative rounded-lg overflow-hidden border border-border-base aspect-square group"
                                                >
                                                    <img
                                                        src={src}
                                                        alt={`Gallery ${idx + 1}`}
                                                        className="w-full h-full object-cover"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (!src.startsWith('blob:')) {
                                                                const path = src.replace('/storage/', '');
                                                                setDeletedImages(prev => [...prev, path]);
                                                            } else {
                                                                let newImageIndex = 0;
                                                                for (let i = 0; i < idx; i++) {
                                                                    if (galleryPreviews[i].startsWith('blob:')) newImageIndex++;
                                                                }
                                                                const newGallery = [...data.gallery];
                                                                newGallery.splice(newImageIndex, 1);
                                                                setData("gallery", newGallery);
                                                            }
                                                            setGalleryPreviews((prev) => prev.filter((_, i) => i !== idx));
                                                        }}
                                                        className="absolute top-1 right-1 rounded-full bg-white/90 border border-border-base flex items-center justify-center text-text-muted hover:text-red-500 transition-colors text-xs p-0.5"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            galleryInputRef.current?.click()
                                        }
                                        className={`w-full border-2 border-dashed bg-canvas hover:bg-white rounded-lg p-4 text-center cursor-pointer transition-colors flex items-center justify-center gap-2 group ${!!errors.gallery ? "border-red" : "border-border-base"}`}
                                    >
                                        <PlusCircle
                                            size={16}
                                            className="text-text-muted group-hover:text-primary transition-colors"
                                        />
                                        <span className="text-sm text-text-muted font-medium group-hover:text-text-primary transition-colors">
                                            Add more photos
                                        </span>
                                    </button>
                                    {errors.gallery && (
                                        <FieldError>{errors.gallery}</FieldError>
                                    )}
                                </Field>
                            </div>
                        </SectionCard >

                        <SectionCard
                            icon={<span className="font-bold">@</span>}
                            title="Marketing & Socials"
                        >
                            <div className="flex flex-col gap-5">
                                <Field data-invalid={!!errors.marketing_start_date}>
                                    <FieldLabel required>Marketing Start Date <span className="font-normal text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 ml-2">Required for Publish</span></FieldLabel>
                                    <Input
                                        type="date"
                                        value={data.marketing_start_date}
                                        onChange={(e) => setData("marketing_start_date", e.target.value)}
                                        required
                                    />
                                    {errors.marketing_start_date && <FieldError>{errors.marketing_start_date}</FieldError>}
                                    <p className="text-xs text-text-muted mt-1">Digunakan untuk menghitung jumlah hari aktif pemasaran (Days on Market).</p>
                                </Field>
                                <div className="grid grid-cols-1 @min-lg:grid-cols-2 gap-4">
                                    <Field data-invalid={!!errors.social_media_1}>
                                        <FieldLabel optional>TikTok Link (URL)</FieldLabel>
                                        <Input
                                            type="url"
                                            placeholder="https://tiktok.com/@..."
                                            value={data.social_media_1}
                                            onChange={(e) => setData("social_media_1", e.target.value)}
                                        />
                                        {errors.social_media_1 && <FieldError>{errors.social_media_1}</FieldError>}
                                    </Field>
                                    <Field data-invalid={!!errors.social_media_2}>
                                        <FieldLabel optional>Instagram Link (URL)</FieldLabel>
                                        <Input
                                            type="url"
                                            placeholder="https://instagram.com/..."
                                            value={data.social_media_2}
                                            onChange={(e) => setData("social_media_2", e.target.value)}
                                        />
                                        {errors.social_media_2 && <FieldError>{errors.social_media_2}</FieldError>}
                                    </Field>
                                </div>
                            </div>
                        </SectionCard>

                        {/* Investor Dossier */}
                        < CardPrimary >
                            <CardPrimaryHeader
                                icon={<LockKeyhole size={16} />}
                                title="Investor Dossier Fields"
                                subtitle="These fields are used for generating private VVIP prospectuses."
                            />
                            <CardPrimaryContent className="flex flex-col gap-4 !bg-transparent !space-y-0">
                                {/* Title Status */}
                                <Field>
                                    <FieldLabel optional>Title Status</FieldLabel>
                                    <Select
                                        items={TITLESTATUS}
                                        value={data.tenure_type}
                                        onValueChange={(value) =>
                                            setData("tenure_type", value as TitleStatus)
                                        }
                                    >
                                        <SelectTrigger
                                            className={
                                                "!bg-white/10 !border-white/20 !text-white !placeholder-white/30"
                                            }
                                        >
                                            <SelectValue placeholder="Select Title Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {TITLESTATUS.map((item) => (
                                                    <SelectItem
                                                        key={item.value}
                                                        value={item.value}
                                                    >
                                                        {item.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </Field>

                                {/* Leasehold Years (conditional) */}
                                {isLeasehold && (
                                    <Field>
                                        <FieldLabel required>
                                            Leasehold Years Remaining
                                        </FieldLabel>
                                        <InputGroup className="!focus:ring-0 !bg-white/10 !border-white/20">
                                            <InputGroupInput
                                                type="number"
                                                value={data.leasehold_years}
                                                className="!text-white !placeholder-white/30"
                                                placeholder="e.g., 25"
                                                onChange={(e) =>
                                                    setData(
                                                        "leasehold_years",
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            <InputGroupAddon
                                                align={"inline-end"}
                                                className="!bg-transparent"
                                            >
                                                <InputGroupText className="text-sm !text-white">
                                                    Yrs
                                                </InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>
                                    </Field>
                                )}

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Projected ROI */}
                                    <Field>
                                        <FieldLabel optional>Projected ROI</FieldLabel>
                                        <InputGroup className="!focus:ring-0 !bg-white/10 !border-white/20">
                                            <InputGroupInput
                                                type="number"
                                                value={data.projected_roi}
                                                onChange={(e) =>
                                                    setData(
                                                        "projected_roi",
                                                        e.target.value,
                                                    )
                                                }
                                                className="!text-white !placeholder-white/30"
                                                placeholder="0.0"
                                                step={"0.1"}
                                            />
                                            <InputGroupAddon
                                                align={"inline-end"}
                                                className="!bg-transparent"
                                            >
                                                <InputGroupText className="text-sm !text-white">
                                                    %
                                                </InputGroupText>
                                            </InputGroupAddon>
                                        </InputGroup>
                                    </Field>

                                    {/* Zoning */}
                                    <Field>
                                        <FieldLabel optional>Zoning</FieldLabel>
                                        <Select
                                            items={ZOONING}
                                            value={data.zoning}
                                            onValueChange={(value) =>
                                                setData("zoning", value as Zoning)
                                            }
                                        >
                                            <SelectTrigger
                                                className={
                                                    "!bg-white/10 !border-white/20 !text-white !placeholder-white/30"
                                                }
                                            >
                                                <SelectValue placeholder="Select Zoning" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    {ZOONING.map((item) => (
                                                        <SelectItem
                                                            key={item.value}
                                                            value={item.value}
                                                        >
                                                            {item.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                </div>
                            </CardPrimaryContent>
                        </CardPrimary>
                    </div >
                </div >
            </form >
        </div >
    );
}
