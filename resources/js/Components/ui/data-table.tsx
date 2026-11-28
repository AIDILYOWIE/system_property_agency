"use client"

import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table"
import { cn } from "@/lib/utils"

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "./table"

import { features, type DataTableFeatures } from "./table-data-features"
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "./pagination"
import { SearchX } from "lucide-react"

const MOBILE_BREAKPOINT_CLASSES = {
    md: { mobile: "md:hidden", desktop: "hidden md:block" },
    lg: { mobile: "lg:hidden", desktop: "hidden lg:block" },
} as const

interface DataTableProps<TData extends RowData> {
    columns: ColumnDef<DataTableFeatures, TData>[]
    data: TData[]
    headerSlot?: React.ReactNode
    onRowClick?: (row: TData) => void
    renderMobileCard?: (row: TData) => React.ReactNode
    mobileBreakpoint?: keyof typeof MOBILE_BREAKPOINT_CLASSES
}

const isDraftRow = (original: unknown) =>
    (original as { visibility?: string })?.visibility === "draft"

export function DataTable<TData extends RowData>({
    columns,
    data,
    headerSlot,
    onRowClick,
    renderMobileCard,
    mobileBreakpoint = "md",
}: DataTableProps<TData>) {
    const table = useTable({
        features,
        data,
        columns,
        initialState: {
            pagination: {
                pageSize: 5,
                pageIndex: 0,
            },
        },
    })

    const rows = table.getRowModel().rows
    const filteredCount = table.getFilteredRowModel().rows.length
    const { pageIndex, pageSize } = table.state.pagination
    const breakpointClasses = MOBILE_BREAKPOINT_CLASSES[mobileBreakpoint]

    const emptyStateContent = (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center text-text-muted">
            <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 mb-4 border border-gray-100 shadow-sm">
                <SearchX size={32} />
            </div>
            <p className="text-sm font-semibold text-text-primary mb-1">
                Data tidak ditemukan
            </p>
            <p className="text-xs text-text-muted text-center leading-relaxed">
                Saat ini tidak ada data atau riwayat yang dapat ditampilkan pada tabel.
            </p>
        </div>
    )

    const tableMarkup = (
        <Table>
            <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id} className="bg-canvas border-b border-border-base hover:bg-canvas">
                        {headerGroup.headers.map((header) => (
                            <TableHead key={header.id} className="text-[11px] uppercase tracking-wider text-text-muted font-semibold px-6 py-4">
                                {header.isPlaceholder ? null : (
                                    <table.FlexRender header={header} />
                                )}
                            </TableHead>
                        ))}
                    </TableRow>
                ))}
            </TableHeader>
            <TableBody>
                {rows?.length ? (
                    rows.map((row) => {
                        const isDraft = isDraftRow(row.original)
                        return (
                            <TableRow
                                key={row.id}
                                data-state={row.getIsSelected() && "selected"}
                                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                                className={cn(
                                    "hover:bg-gray-50 transition-all group",
                                    onRowClick && "hover:cursor-pointer",
                                    isDraft && "opacity-50 bg-gray-50/50 grayscale-[50%]"
                                )}
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell key={cell.id} className="p-0">
                                        <table.FlexRender cell={cell} />
                                    </TableCell>
                                ))}
                            </TableRow>
                        )
                    })
                ) : (
                    <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={columns.length} className="h-[280px] p-0">
                            {emptyStateContent}
                        </TableCell>
                    </TableRow>
                )}
            </TableBody>
        </Table>
    )

    return (
        <div className="bg-white border border-border-base rounded-2xl overflow-hidden shadow-card">
            {headerSlot && (
                <div className="border-b border-border-base">
                    {headerSlot}
                </div>
            )}

            {renderMobileCard ? (
                <>
                    <div className={breakpointClasses.mobile}>
                        {rows?.length ? (
                            <div className="divide-y divide-border-base">
                                {rows.map((row) => {
                                    const isDraft = isDraftRow(row.original)
                                    return (
                                        <div
                                            key={row.id}
                                            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                                            className={cn(
                                                "transition-colors hover:bg-gray-50/70",
                                                onRowClick && "cursor-pointer",
                                                isDraft && "opacity-55 bg-gray-50/50 grayscale-[50%]"
                                            )}
                                        >
                                            {renderMobileCard(row.original)}
                                        </div>
                                    )
                                })}
                            </div>
                        ) : (
                            <div className="min-h-[240px] flex items-center justify-center">
                                {emptyStateContent}
                            </div>
                        )}
                    </div>
                    <div className={breakpointClasses.desktop}>{tableMarkup}</div>
                </>
            ) : (
                tableMarkup
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-border-base px-4 sm:px-6 py-3">
                <div className="text-xs text-text-muted font-medium tabular-nums text-center sm:text-left">
                    Showing {rows.length > 0 ? (pageIndex * pageSize + 1) : 0} to{" "}
                    {Math.min(filteredCount, (pageIndex + 1) * pageSize)}{" "}
                    of {filteredCount} entries
                </div>
                <Pagination className="w-auto mx-auto sm:mx-0">
                    <PaginationContent>
                        <PaginationItem>
                            <PaginationPrevious
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    table.previousPage();
                                }}
                                className={!table.getCanPreviousPage() ? "pointer-events-none opacity-50" : ""}
                            />
                        </PaginationItem>

                        {table.getPageCount() > 0 && Array.from({ length: table.getPageCount() }).map((_, i) => {
                            const currentPage = table.state.pagination.pageIndex;
                            // Show first, last, current, and immediate neighbors
                            if (i === 0 || i === table.getPageCount() - 1 || Math.abs(currentPage - i) <= 1) {
                                return (
                                    <PaginationItem key={i}>
                                        <PaginationLink
                                            href="#"
                                            onClick={(e) => {
                                                e.preventDefault();
                                                table.setPageIndex(i);
                                            }}
                                            isActive={currentPage === i}
                                            className="font-medium text-xs h-8 w-8"
                                        >
                                            {i + 1}
                                        </PaginationLink>
                                    </PaginationItem>
                                );
                            }
                            // Show ellipsis if exactly one gap away
                            if (
                                (i === 1 && currentPage > 2) ||
                                (i === table.getPageCount() - 2 && currentPage < table.getPageCount() - 3)
                            ) {
                                return (
                                    <PaginationItem key={`ellipsis-${i}`}>
                                        <PaginationEllipsis />
                                    </PaginationItem>
                                );
                            }
                            return null;
                        })}

                        <PaginationItem>
                            <PaginationNext
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    table.nextPage();
                                }}
                                className={!table.getCanNextPage() ? "pointer-events-none opacity-50" : ""}
                            />
                        </PaginationItem>
                    </PaginationContent>
                </Pagination>
            </div>
        </div>
    )
}