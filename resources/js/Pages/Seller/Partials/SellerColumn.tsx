"use client"

import { memo, type ReactNode } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { type DataTableFeatures } from "@/Components/ui/table-data-features"
import { cn } from "@/lib/utils"
import {
    MoreHorizontal,
    Eye,
    Edit2,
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

export type SellerData = {
    id: string
    name: string
    phone: string
    email?: string
    source: string
    notes?: string
    assigned_to_user_id?: string | null
    assigned_user?: AssigneeInfo | null
    created_at: string
    properties_count?: number
    active_properties_count?: number
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

export const getSellerInitials = (name: string): string =>
    name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase() || "?"

export const formatSellerDate = (dateStr?: string | null): string => {
    if (!dateStr) return "—"
    const date = new Date(dateStr)
    if (Number.isNaN(date.getTime())) return "—"
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    })
}

export const SellerAvatar = memo(function SellerAvatar({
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
            {getSellerInitials(name)}
        </div>
    )
})

export const SellerSourceBadge = memo(function SellerSourceBadge({
    source,
}: {
    source: string
}) {
    return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-canvas text-text-muted border border-border-base uppercase tracking-wider whitespace-nowrap">
            {source}
        </span>
    )
})

export const SellerPipelineCountBadge = memo(function SellerPipelineCountBadge({
    activeCount,
    totalCount,
}: {
    activeCount: number
    totalCount: number
}) {
    if (totalCount === 0) return null

    return (
        <span
            className={cn(
                "inline-flex items-center px-2 py-0.5 rounded-md text-[10px] uppercase tracking-wider whitespace-nowrap",
                activeCount > 0
                    ? "font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "font-semibold bg-gray-50 text-text-muted border border-border-base"
            )}
        >
            {activeCount} Active
        </span>
    )
})

// ─── Column Definition ─────────────────────────────────────────────────────────

export const SellerActionsMenu = memo(function SellerActionsMenu({
    seller,
    fallback = null,
}: {
    seller: SellerData
    fallback?: ReactNode
}) {
    const { can } = useAccess()

    if (!can(["seller.view_detail", "seller.edit_profile"])) {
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
                    aria-label={`Aksi untuk ${seller.name}`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <MoreHorizontal size={14} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 font-sans">
                    <Can do="seller.view_detail">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation()
                                router.visit(route("seller.show", { seller: seller.id }))
                            }}
                        >
                            <Eye className="mr-2 h-4 w-4" />
                            <span>View Profile</span>
                        </DropdownMenuItem>
                    </Can>
                    <Can all={["seller.view_detail", "seller.edit_profile"]}>
                        <DropdownMenuSeparator />
                    </Can>
                    <Can do="seller.edit_profile">
                        <DropdownMenuItem
                            className="cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation()
                                router.visit(route("seller.edit", { seller: seller.id }))
                            }}
                        >
                            <Edit2 className="mr-2 h-4 w-4" />
                            <span>Edit Seller</span>
                        </DropdownMenuItem>
                    </Can>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
})

const SellerActionsCell = ({ seller }: { seller: SellerData }) => (
    <div className="flex items-center justify-center gap-2 px-6 py-4 w-max h-full">
        <SellerActionsMenu
            seller={seller}
            fallback={<span className="text-xs text-text-muted">—</span>}
        />
    </div>
)

const columnHelper = createColumnHelper<DataTableFeatures, SellerData>()

export const SellerColumns = columnHelper.columns([
    // ── Seller Info ────────────────────────────────────────────────────────────
    columnHelper.accessor("name", {
        id: "seller",
        header: () => <div>Seller</div>,
        cell: (info: any) => {
            const seller = info.row.original

            return (
                <div className="flex items-center gap-4 px-6 py-4">
                    <SellerAvatar name={seller.name} />
                    <div className="flex flex-col min-w-0">
                        <p className="font-semibold text-text-primary mb-0.5 line-clamp-1">
                            {seller.name}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-[11px] text-text-muted font-medium font-mono tabular-nums">
                                {seller.phone}
                            </p>
                            {seller.email && (
                                <>
                                    <span className="text-border-base">·</span>
                                    <p className="text-[11px] text-text-muted font-medium truncate">
                                        {seller.email}
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )
        },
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
                <SellerSourceBadge source={info.getValue()} />
            </div>
        ),
    }),

    // ── Notes ─────────────────────────────────────────────────────────────────
    columnHelper.accessor("notes", {
        header: () => <div>Initial Notes</div>,
        cell: (info: any) => (
            <div className="px-6 py-4 text-text-muted font-medium text-[13px] max-w-[200px]">
                {info.getValue() ? (
                    <span className="line-clamp-1">{info.getValue()}</span>
                ) : (
                    <span className="text-text-muted/50 italic text-xs">—</span>
                )}
            </div>
        ),
    }),

    // ── PIC / Assignee ────────────────────────────────────────────────────────
    columnHelper.display({
        id: "assignee",
        header: () => <div>PIC</div>,
        cell: (info: any) => {
            const seller = info.row.original as SellerData
            return (
                <div className="px-6 py-4">
                    <AssigneeBadge assignee={seller.assigned_user} variant="table" />
                </div>
            )
        },
    }),

    // ── Date Added ────────────────────────────────────────────────────────────
    columnHelper.accessor("created_at", {
        header: () => <div>Date Added</div>,
        cell: (info: any) => (
            <div className="px-6 py-4 text-[13px] text-text-muted font-medium font-mono tabular-nums">
                {formatSellerDate(info.getValue())}
            </div>
        ),
    }),

    // ── Actions ───────────────────────────────────────────────────────────────
    columnHelper.display({
        id: "actions",
        header: () => <div className="w-max">Action</div>,
        cell: (info: any) => <SellerActionsCell seller={info.row.original} />,
    }),
])
