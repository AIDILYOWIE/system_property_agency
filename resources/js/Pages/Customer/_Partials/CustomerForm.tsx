"use client";

import { useCallback, useMemo, useState } from "react";
import { Link, useForm, usePage } from "@inertiajs/react";
import AssigneeSelectField, { getInitialAssigneeId } from "@/Components/AssigneeSelectField";
import type { AssigneeInfo, AssigneeOption, PageProps } from "@/types";
import {
    Info,
    Tag,
    Phone,
    Mail,
    Building2,
    Plus,
    X,
} from "lucide-react";
import { Input } from "@/Components/ui/input";
import { FieldLabel, FieldDescription, Field } from "@/Components/ui/field";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
} from "@/Components/ui/input-group";
import { Textarea } from "@/Components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import SectionCard from "@/Components/SectionCard";
import {
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/Components/ui/breadcrumb";
import { toast } from "@/Components/ui/toast";
import { type PropertyItem } from "@/Components/SelectSearch";
import PropertyPickerModal from "./PropertyPickerModal";
import PropertyInterestCard, {
    type AnyPipelineStatus,
    type PropertyInterestItem,
} from "@/Components/PropertyInterestCard";
import { type InventoryProperty } from "./PropertyInterestRepeater";

// ─── Types ────────────────────────────────────────────────────────────────────

type Source =
    | "website"
    | "instagram"
    | "tiktok"
    | "google"
    | "referral"
    | "whatsapp"
    | "manual"
    | "";

export interface FormState {
    fullName: string;
    phone: string;
    email: string;
    source: Source;
    note: string;
    property_ids: string[];
    assigned_to_user_id: string;
}

// ─── Source options ────────────────────────────────────────────────────────────

const SOURCE_OPTIONS = [
    { label: "Website", value: "website" },
    { label: "Instagram", value: "instagram" },
    { label: "TikTok", value: "tiktok" },
    { label: "Walk In", value: "walk-in" },
    { label: "Other", value: "other" },
];

// ─── CustomerForm ─────────────────────────────────────────────────────────────

export default function CustomerForm({
    initialData,
    isEdit,
    formId,
    customerId,
    properties = [],
    customerProperties = [],
    assigneeOptions = [],
    currentAssignee = null,
}: {
    initialData?: Partial<FormState>;
    isEdit?: boolean;
    formId?: string;
    customerId?: string;
    properties?: PropertyItem[];
    customerProperties?: any[];
    assigneeOptions?: AssigneeOption[];
    currentAssignee?: AssigneeInfo | null;
}) {
    const { auth } = usePage<PageProps>().props;
    const isAssignedOnly = !auth?.user?.is_super_admin && auth?.user?.data_scope === "assigned_only";

    const { data: form, setData: setForm, post, put, processing, errors } = useForm<FormState>({
        fullName: initialData?.fullName ?? "",
        phone: initialData?.phone ?? "",
        email: initialData?.email ?? "",
        source: initialData?.source ?? "",
        note: initialData?.note ?? "",
        property_ids: initialData?.property_ids ?? [],
        assigned_to_user_id: getInitialAssigneeId(initialData?.assigned_to_user_id, isEdit, auth?.user),
    });

    const [pickerOpen, setPickerOpen] = useState(false);

    function set<K extends keyof FormState>(key: K, value: FormState[K]) {
        setForm(key, value as any);
    }

    const handlePropertySelect = useCallback(
        (inv: InventoryProperty) => {
            if (form.property_ids.includes(inv.id)) return;
            setForm("property_ids", [...form.property_ids, inv.id]);
        },
        [form.property_ids, setForm]
    );

    const handlePropertyRemove = useCallback(
        (idToRemove: string) => {
            setForm(
                "property_ids",
                form.property_ids.filter((id) => id !== idToRemove)
            );
        },
        [form.property_ids, setForm]
    );

    const handleOpenPicker = useCallback(() => setPickerOpen(true), []);
    const handleClosePicker = useCallback(() => setPickerOpen(false), []);

    const propertyById = useMemo(
        () => new Map<string, any>((properties as any[]).map((prop) => [prop.id, prop])),
        [properties]
    );

    const existingStatusById = useMemo(
        () =>
            new Map<string, AnyPipelineStatus>(
                (customerProperties ?? []).map((cp: any) => [
                    cp.id,
                    cp.pipelineStatus || "new_lead",
                ])
            ),
        [customerProperties]
    );

    const selectedPropertiesDetails = useMemo<PropertyInterestItem[]>(() => {
        return form.property_ids.reduce<PropertyInterestItem[]>((acc, id) => {
            const prop = propertyById.get(id);
            if (!prop) return acc;

            acc.push({
                id: prop.id,
                title: prop.title,
                full_address: prop.full_address,
                price: prop.price,
                currency: prop.currency,
                thumbnail: prop.thumbnail,
                listingType: prop.listingType,
                status: prop.status === "draft" ? "available" : prop.status,
                pipelineStatus: existingStatusById.get(id) ?? "new_lead",
            });
            return acc;
        }, []);
    }, [form.property_ids, propertyById, existingStatusById]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const submitOptions = {
            preserveScroll: true,
            onError: (err: any) => {
                toast.add({
                    title: "Validation Error",
                    description: "Please check the highlighted fields.",
                    type: "error"
                });
            }
        };

        if (isEdit && customerId) {
            put(route('customer.update', customerId), submitOptions);
        } else {
            post(route('customer.store'), submitOptions);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            {/* ── Breadcrumb ─────────────────────────────────────────── */}
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink render={<Link href="/customer" />}>
                            Customers
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    {isEdit ? (
                        <>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link href="/customer/detail" />}>
                                    Detail Customer
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>Edit Customer</BreadcrumbPage>
                            </BreadcrumbItem>
                        </>
                    ) : (
                        <BreadcrumbItem>
                            <BreadcrumbPage>Add New Customer</BreadcrumbPage>
                        </BreadcrumbItem>
                    )}
                </BreadcrumbList>
            </Breadcrumb>

            <form id={formId} onSubmit={handleSubmit}>
                {/* ── Two-column grid ─────────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* ── LEFT: Main Details ──────────────────────────── */}
                    <div className="lg:col-span-2 flex flex-col gap-6">

                        {/* Basic Information */}
                        <SectionCard icon={<Info size={16} />} title="Basic Information">
                            <div className="flex flex-col gap-5">
                                {/* Full Name */}
                                <Field data-invalid={!!errors.fullName} >
                                    <FieldLabel htmlFor="full_name" required>
                                        Full Name
                                    </FieldLabel>
                                    <Input
                                        id="full_name"
                                        type="text"
                                        placeholder="e.g., John Doe"
                                        value={form.fullName}
                                        onChange={(e) => set("fullName", e.target.value)}
                                        required
                                        className="!bg-canvas"
                                    />
                                    {errors.fullName && (
                                        <FieldDescription className="text-error-base">
                                            {errors.fullName}
                                        </FieldDescription>
                                    )}
                                </Field>

                                {/* WhatsApp */}
                                <Field data-invalid={!!errors.phone} >
                                    <FieldLabel htmlFor="phone" required>
                                        WhatsApp
                                    </FieldLabel>
                                    <InputGroup id="phone">
                                        <InputGroupInput
                                            type="text"
                                            value={form.phone}
                                            onChange={(e) => set("phone", e.target.value)}
                                            className="!bg-canvas"
                                            placeholder="e.g., 081234567890"
                                        />
                                        <InputGroupAddon>
                                            <Phone size={18} />
                                        </InputGroupAddon>
                                    </InputGroup>
                                    {errors.phone ? (<FieldDescription className="text-error-base">
                                        {errors.phone}
                                    </FieldDescription>) : (<FieldDescription>
                                        Numbers starting with 08 are auto-converted to 628 format.
                                    </FieldDescription>)}
                                </Field>

                                {/* Email */}
                                <Field>
                                    <FieldLabel htmlFor="email">
                                        Email
                                        <span className="ml-1.5 text-[10px] font-normal text-text-muted normal-case tracking-normal">
                                            Optional
                                        </span>
                                    </FieldLabel>
                                    <InputGroup id="email">
                                        <InputGroupInput
                                            type="email"
                                            value={form.email}
                                            onChange={(e) => set("email", e.target.value)}
                                            className="!bg-canvas"
                                            placeholder="Enter email"
                                        />
                                        <InputGroupAddon>
                                            <Mail size={18} />
                                        </InputGroupAddon>
                                    </InputGroup>
                                </Field>
                            </div>
                        </SectionCard>

                        {/* ── Property Interests (PropertyPickerModal) ─────── */}
                        <SectionCard
                            icon={<Building2 size={16} />}
                            title="Property Interest"
                            action={
                                <button
                                    type="button"
                                    onClick={handleOpenPicker}
                                    className="btn btn-primary !bg-black"
                                >
                                    <Plus size={12} className="stroke-[3]" />
                                    Add
                                </button>
                            }
                        >

                            <Field data-invalid={!!errors.property_ids} >
                                <div className="divide-y divide-border-base border border-border-base rounded-xl overflow-hidden bg-white">
                                    {selectedPropertiesDetails.length === 0 ? (
                                        <div className="py-8 px-4 flex flex-col items-center text-center bg-canvas">
                                            <Building2 size={24} className="text-border-base mb-2" />
                                            <p className="text-sm font-medium text-text-muted">Belum ada properti</p>
                                        </div>
                                    ) : (
                                        selectedPropertiesDetails.map((property) => {
                                            const canRemove = property.pipelineStatus === "new_lead";
                                            return (
                                                <PropertyInterestCard
                                                    key={property.id}
                                                    property={property}
                                                    action={
                                                        canRemove ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handlePropertyRemove(property.id)}
                                                                aria-label={`Remove ${property.title}`}
                                                                title="Remove property"
                                                                className="w-7 h-7 bg-white border border-border-base text-text-muted rounded-lg flex items-center justify-center hover:border-red-200 hover:bg-red-50 hover:text-red-500 active:bg-red-50 active:text-red-600 transition-colors cursor-pointer flex-shrink-0"
                                                            >
                                                                <X size={14} strokeWidth={2.5} />
                                                            </button>
                                                        ) : undefined
                                                    }
                                                />
                                            );
                                        })
                                    )}
                                </div>
                                {errors.property_ids && (
                                    <FieldDescription className="text-error-base mt-2">
                                        {errors.property_ids}
                                    </FieldDescription>
                                )}
                            </Field>

                            <PropertyPickerModal
                                open={pickerOpen}
                                onClose={handleClosePicker}
                                onSelect={handlePropertySelect}
                                selectedId={null}
                                disabledIds={form.property_ids}
                            />

                            <p className="text-xs text-text-muted leading-relaxed sm:max-w-[85%] mt-3">
                                Pilih properti yang diminati oleh client. Kamu dapat menambahkan lebih dari satu properti.
                            </p>

                        </SectionCard>
                    </div>

                    {/* ── RIGHT: Source & Notes ────────────────────────── */}
                    <div className="flex flex-col gap-6">
                        <SectionCard icon={<Tag size={16} />} title="Source & Note">
                            <div className="flex flex-col gap-4">
                                {/* Source */}
                                <Field data-invalid={!!errors.source} >
                                    <FieldLabel required htmlFor="source">
                                        Source
                                    </FieldLabel>
                                    <Select
                                        id="source"
                                        value={form.source}
                                        onValueChange={(val) =>
                                            val && set("source", val as Source)
                                        }
                                    >
                                        <SelectTrigger className="!bg-canvas">
                                            <SelectValue placeholder="Select Source" />
                                        </SelectTrigger>
                                        <SelectContent className="font-sans">
                                            <SelectGroup>
                                                {SOURCE_OPTIONS.map((item) => (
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
                                    {errors.source && (
                                        <FieldDescription className="text-error-base">
                                            {errors.source}
                                        </FieldDescription>
                                    )}
                                </Field>

                                <AssigneeSelectField
                                    value={form.assigned_to_user_id}
                                    onChange={(val) => set("assigned_to_user_id", val)}
                                    options={assigneeOptions}
                                    currentAssignee={currentAssignee}
                                    error={errors.assigned_to_user_id}
                                    isAssignedOnly={isAssignedOnly}
                                    isEdit={isEdit}
                                />

                                {/* Notes */}
                                <Field>
                                    <FieldLabel htmlFor="notes" optional>
                                        Notes
                                    </FieldLabel>
                                    <Textarea
                                        id="notes"
                                        rows={6}
                                        value={form.note}
                                        onChange={(e) => set("note", e.target.value)}
                                        placeholder="Additional context, preferences, budget range..."
                                    />
                                </Field>
                            </div>
                        </SectionCard>
                    </div>
                </div>
            </form>
        </div>
    );
}
