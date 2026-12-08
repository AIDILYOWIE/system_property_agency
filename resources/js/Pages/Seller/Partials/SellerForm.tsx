"use client";

import React, { useMemo } from "react";
import { Link, useForm, usePage } from "@inertiajs/react";
import AssigneeSelectField, { getInitialAssigneeId } from "@/Components/AssigneeSelectField";
import type { AssigneeInfo, AssigneeOption, PageProps } from "@/types";
import {
    Info,
    Tag,
    Phone,
    Mail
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
import { cn } from "@/lib/utils";

const SOURCE_OPTIONS = [
    { label: "Website", value: "website" },
    { label: "Instagram", value: "instagram" },
    { label: "TikTok", value: "tiktok" },
    { label: "Walk In", value: "walk-in" },
    { label: "Referral / Rekomendasi", value: "referral" },
    { label: "Marketplace (OLX/Rumah123)", value: "marketplace" },
    { label: "Other", value: "other" },
];

export interface SellerFormState {
    name: string;
    phone: string;
    email: string;
    source: string;
    notes: string;
    assigned_to_user_id: string;
}

export default function SellerForm({
    formId = "seller-form",
    initialData,
    isEdit = false,
    sellerId,
    assigneeOptions = [],
    currentAssignee = null,
}: {
    formId?: string;
    initialData?: Partial<SellerFormState>;
    isEdit?: boolean;
    sellerId?: string;
    assigneeOptions?: AssigneeOption[];
    currentAssignee?: AssigneeInfo | null;
}) {
    const { auth } = usePage<PageProps>().props;
    const isAssignedOnly = !auth?.user?.is_super_admin && auth?.user?.data_scope === "assigned_only";

    const { data: form, setData: setForm, post, put, processing, errors } = useForm<SellerFormState>({
        name: initialData?.name ?? "",
        phone: initialData?.phone ?? "",
        email: initialData?.email ?? "",
        source: initialData?.source ?? "",
        notes: initialData?.notes ?? "",
        assigned_to_user_id: getInitialAssigneeId(initialData?.assigned_to_user_id, isEdit, auth?.user),
    });

    const sourceItems = useMemo(() => {
        if (!form.source || SOURCE_OPTIONS.some((opt) => opt.value === form.source)) {
            return SOURCE_OPTIONS;
        }
        return [...SOURCE_OPTIONS, { label: form.source, value: form.source }];
    }, [form.source]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const submitOptions = {
            preserveScroll: true,
            onError: (err: any) => {
                console.error("Validation Error:", err);
            }
        };

        if (isEdit && sellerId) {
            put(route("seller.update", sellerId), submitOptions);
        } else {
            post(route("seller.store"), submitOptions);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            {/* ── Breadcrumb ─────────────────────────────────────────── */}
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink render={<Link href={route("seller.index")} />}>
                            All Seller
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    {isEdit && sellerId ? (
                        <>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link href={route("seller.show", { seller: sellerId })} />}>
                                    Detail Seller
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>Edit Property Seller</BreadcrumbPage>
                            </BreadcrumbItem>
                        </>
                    ) : (
                        <BreadcrumbItem>
                            <BreadcrumbPage>Add Property Seller</BreadcrumbPage>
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
                                <Field data-invalid={!!errors.name}>
                                    <FieldLabel htmlFor="name" required>
                                        Full Name
                                    </FieldLabel>
                                    <Input
                                        id="name"
                                        type="text"
                                        placeholder="e.g., Budi Santoso"
                                        value={form.name}
                                        onChange={(e) => setForm("name", e.target.value)}
                                        required
                                        className="!bg-canvas"
                                    />
                                    {errors.name && (
                                        <FieldDescription className="text-error-base">
                                            {errors.name}
                                        </FieldDescription>
                                    )}
                                </Field>

                                {/* WhatsApp */}
                                <Field data-invalid={!!errors.phone}>
                                    <FieldLabel htmlFor="phone" required>
                                        WhatsApp
                                    </FieldLabel>
                                    <InputGroup id="phone">
                                        <InputGroupInput
                                            type="text"
                                            value={form.phone}
                                            onChange={(e) => setForm("phone", e.target.value)}
                                            className="!bg-canvas"
                                            placeholder="e.g., 081234567890"
                                        />
                                        <InputGroupAddon>
                                            <Phone size={18} />
                                        </InputGroupAddon>
                                    </InputGroup>
                                    {errors.phone ? (
                                        <FieldDescription className="text-error-base">
                                            {errors.phone}
                                        </FieldDescription>
                                    ) : (
                                        <FieldDescription>
                                            Numbers starting with 08 are auto-converted to 628 format.
                                        </FieldDescription>
                                    )}
                                </Field>

                                {/* Email */}
                                <Field data-invalid={!!errors.email}>
                                    <FieldLabel htmlFor="email">
                                        Email Address
                                        <span className="ml-1.5 text-[10px] font-normal text-text-muted normal-case tracking-normal">
                                            Optional
                                        </span>
                                    </FieldLabel>
                                    <InputGroup id="email">
                                        <InputGroupInput
                                            type="email"
                                            value={form.email}
                                            onChange={(e) => setForm("email", e.target.value)}
                                            className="!bg-canvas"
                                            placeholder="e.g., budi@gmail.com"
                                        />
                                        <InputGroupAddon>
                                            <Mail size={18} />
                                        </InputGroupAddon>
                                    </InputGroup>
                                    {errors.email && (
                                        <FieldDescription className="text-error-base">
                                            {errors.email}
                                        </FieldDescription>
                                    )}
                                </Field>
                            </div>
                        </SectionCard>
                    </div>

                    {/* ── RIGHT: Source & Notes ────────────────────────── */}
                    <div className="flex flex-col gap-6">
                        <SectionCard icon={<Tag size={16} />} title="Source & Note">
                            <div className="flex flex-col gap-4">
                                {/* Source */}
                                <Field data-invalid={!!errors.source}>
                                    <FieldLabel required htmlFor="source">
                                        Source / Asal
                                    </FieldLabel>
                                    <Select
                                        id="source"
                                        items={sourceItems}
                                        value={form.source}
                                        onValueChange={(val) => val && setForm("source", val as string)}
                                    >
                                        <SelectTrigger className={cn("!bg-canvas", errors.source && "!border-error-base")}>
                                            <SelectValue placeholder="Pilih Sumber..." />
                                        </SelectTrigger>
                                        <SelectContent className="font-sans">
                                            <SelectGroup>
                                                {sourceItems.map((item) => (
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
                                    onChange={(val) => setForm("assigned_to_user_id", val)}
                                    options={assigneeOptions}
                                    currentAssignee={currentAssignee}
                                    error={errors.assigned_to_user_id}
                                    isAssignedOnly={isAssignedOnly}
                                    isEdit={isEdit}
                                />

                                {/* Notes */}
                                <Field data-invalid={!!errors.notes}>
                                    <FieldLabel htmlFor="notes">
                                        Initial Notes
                                        <span className="ml-1.5 text-[10px] font-normal text-text-muted normal-case tracking-normal">
                                            Optional
                                        </span>
                                    </FieldLabel>
                                    <Textarea
                                        id="notes"
                                        rows={6}
                                        className="!bg-canvas"
                                        value={form.notes}
                                        onChange={(e) => setForm("notes", e.target.value)}
                                        placeholder="e.g. Pemilik minta jual cepat..."
                                    />
                                    {errors.notes && (
                                        <FieldDescription className="text-error-base">
                                            {errors.notes}
                                        </FieldDescription>
                                    )}
                                </Field>
                            </div>
                        </SectionCard>
                    </div>
                </div>
            </form>
        </div>
    );
}
