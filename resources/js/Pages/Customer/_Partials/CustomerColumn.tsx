"use client"

import { memo, type ReactNode } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { type DataTableFeatures } from "@/Components/ui/table-data-features"
import { cn } from "@/lib/utils"
import {
    Eye,
    Edit2,
    MoreHorizontal,
} from "lucide-react"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu"
import { Button } from "@/Components/ui/button"
import { router } from "@inertiajs/react"
import { Can, useAccess } from "@/lib/access"
import AssigneeBadge from "@/Components/AssigneeBadge"
import type { AssigneeInfo } from "@/types"

// ─── Types ─────────────────────────────────────────────────────────────────────

export type PipelineStatus =
    | "new_lead"
    | "contacted"
    | "viewing"
    | "negotiation"
    | "won"
    | "lost"
    | "new_request"
    | "qualifying"
    | "awaiting_payment"

export type CustomerType = "buyer" | "renter" | "property_owner"

export type CustomerData = {
    id: string
    name: string
    phone: string
    email?: string
    customer_type: CustomerType
    pipeline_status: PipelineStatus
    interested_property?: string
    source: string
    notes?: string
    assigned_to_user_id?: string | null
    assignee?: AssigneeInfo | null
    created_at: string
    last_contacted?: string
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

const getPipelineStatusStyle = (status: PipelineStatus) => {
    switch (status) {
        case "new_lead":
        case "new_request":
            return "bg-blue-50 text-blue-600 border border-blue-100"
        case "contacted":
        case "qualifying":
            return "bg-amber-50 text-amber-600 border border-amber-100"
        case "viewing":
            return "bg-violet-50 text-violet-600 border border-violet-100"
        case "negotiation":
        case "awaiting_payment":
            return "bg-orange-50 text-orange-600 border border-orange-100"
        case "won":
            return "bg-emerald-50 text-emerald-600 border border-emerald-100"
        case "lost":
            return "bg-red-50 text-red-500 border border-red-100"
        default:
            return "bg-gray-50 text-gray-500 border border-gray-100"
    }
}

const getPipelineStatusLabel = (status: PipelineStatus) => {
    const map: Record<PipelineStatus, string> = {
        new_lead: "New Lead",
        contacted: "Contacted",
        viewing: "Viewing",
        negotiation: "Negotiation",
        won: "WON",
        lost: "LOST",
        new_request: "New Request",
        qualifying: "Qualifying",
        awaiting_payment: "Awaiting Payment",
    }
    return map[status] ?? status
}

const getCustomerTypeStyle = (type: CustomerType) => {
    switch (type) {
        case "buyer":
            return "bg-sky-50 text-sky-600 border border-sky-100"
        case "renter":
            return "bg-purple-50 text-purple-600 border border-purple-100"
        case "property_owner":
            return "bg-teal-50 text-teal-600 border border-teal-100"
        default:
            return "bg-gray-50 text-gray-500 border border-gray-100"
    }
}

const getCustomerTypeLabel = (type: CustomerType) => {
    const map: Record<CustomerType, string> = {
        buyer: "Buyer",
        renter: "Renter",
        property_owner: "Property Owner",
    }
    return map[type] ?? type
}

export const getCustomerInitials = (name: string): string =>
    name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "?"

export const formatCustomerDate = (dateStr?: string | null): string => {
    if (!dateStr) return "—"
    const date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return "—"
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    })
}

export const CustomerAvatar = memo(function CustomerAvatar({
    name,
    className,
}: {
    name: string
    className?: string
}) {
    return (
        <div
            className={cn(
                "w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 font-bold text-sm select-none border border-primary/20",
                className
            )}
            aria-hidden="true"
        >
            {getCustomerInitials(name)}
        </div>
    )
})

export const PipelineStatusBadge = memo(function PipelineStatusBadge({
    status,
}: {
    status: PipelineStatus
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap",
                getPipelineStatusStyle(status)
            )}
        >
            {getPipelineStatusLabel(status)}
        </span>
    )
})

export const CustomerTypeBadge = memo(function CustomerTypeBadge({
    type,
}: {
    type: CustomerType
}) {
    return (
        <span
            className={cn(
                "inline-flex items-center px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap",
                getCustomerTypeStyle(type)
            )}
        >
            {getCustomerTypeLabel(type)}
        </span>
    )
})

// ─── Column Definition ─────────────────────────────────────────────────────────

export const CustomerActionsMenu = memo(function CustomerActionsMenu({
    customer,
    fallback = null,
}: {
    customer: CustomerData
    fallback?: ReactNode
}) {
    const { can } = useAccess()

    if (!can(["crm.view_detail", "crm.edit"])) {
        return <>{fallback}</>
    }

    return (
        <div
            className="flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
        >
            <DropdownMenu>
                <DropdownMenuTrigger
                    className="w-8 h-8 rounded-lg border border-border-base flex items-center justify-center text-text-muted transition-colors focus:outline-none data-[state=open]:bg-primary-50 data-[state=open]:text-primary outline-none"
                    title="More Options"
                    aria-label={`Aksi untuk ${customer.name}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <MoreHorizontal size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 font-sans">
                    <Can do="crm.view_detail">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() => router.visit(route("customer.detail", { id: customer.id }))}
                        >
                            <Eye className="mr-2 h-4 w-4" />
                            <span>View Profile</span>
                        </DropdownMenuItem>
                    </Can>
                    <Can all={["crm.view_detail", "crm.edit"]}>
                        <DropdownMenuSeparator />
                    </Can>
                    <Can do="crm.edit">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={() => router.visit(route("customer.edit", { id: customer.id }))}
                        >
                            <Edit2 className="mr-2 h-4 w-4" />
                            <span>Edit Customer</span>
                        </DropdownMenuItem>
                    </Can>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
})

const CustomerActionsCell = ({ customer }: { customer: CustomerData }) => (
    <div className="flex items-center justify-center gap-2 px-6 py-4 w-max h-full">
        <CustomerActionsMenu
            customer={customer}
            fallback={<span className="text-xs text-text-muted">—</span>}
        />
    </div>
)

const columnHelper = createColumnHelper<DataTableFeatures, CustomerData>()

export const CustomerColumns = columnHelper.columns([
    // ── Customer Info ──────────────────────────────────────────────────────────
    columnHelper.accessor("name", {
        id: "customer",
        header: () => <div>Customer</div>,
        cell: (info: any) => {
            const customer = info.row.original as CustomerData

            return (
                <div className="flex items-center gap-4 px-6 py-4">
                    <CustomerAvatar name={customer.name} />
                    <div className="flex flex-col min-w-0">
                        <p className="font-semibold text-text-primary mb-0.5 line-clamp-1">
                            {customer.name}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[11px] text-text-muted font-medium">
                                {customer.phone}
                            </p>
                            {customer.email && (
                                <>
                                    <span className="text-border-base">·</span>
                                    <p className="text-[11px] text-text-muted font-medium truncate">
                                        {customer.email}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )
        },
    }),


    // ── Pipeline Status ────────────────────────────────────────────────────────
    columnHelper.accessor("pipeline_status", {
        header: () => <div>Pipeline Status</div>,
        cell: (info: any) => (
            <div className="px-6 py-4">
                <PipelineStatusBadge status={info.getValue()} />
            </div>
        ),
    }),

    // ── Source ────────────────────────────────────────────────────────────────
    columnHelper.accessor("source", {
        header: () => (
            <Button
                variant="ghost"
                className="-ml-3 hover:text-text-muted !hover:bg-transparent h-8 flex items-center gap-2 text-[11px] font-semibold tracking-wider text-text-muted uppercase"
            >
                Source
            </Button>
        ),
        cell: (info: any) => (
            <div className="px-6 py-4">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-canvas text-text-muted border border-border-base uppercase tracking-wider">
                    {info.getValue()}
                </span>
            </div>
        ),
    }),

    // ── PIC / Assignee ────────────────────────────────────────────────────────
    columnHelper.display({
        id: "assignee",
        header: () => <div>PIC</div>,
        cell: (info: any) => {
            const customer = info.row.original as CustomerData
            return (
                <div className="px-6 py-4">
                    <AssigneeBadge assignee={customer.assignee} variant="table" />
                </div>
            )
        },
    }),

    // ── Date Added ────────────────────────────────────────────────────────────
    columnHelper.accessor("created_at", {
        header: () => <div>Date Added</div>,
        cell: (info: any) => (
            <div className="px-6 py-4 text-[13px] text-text-muted font-medium">
                {formatCustomerDate(info.getValue())}
            </div>
        ),
    }),

    // ── Actions ───────────────────────────────────────────────────────────────
    columnHelper.display({
        id: "actions",
        header: () => <div className="w-max">Action</div>,
        cell: (info: any) => <CustomerActionsCell customer={info.row.original} />,
    }),
])
