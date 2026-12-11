import { useState, useEffect, useRef, useMemo } from "react";
import { router, usePage } from "@inertiajs/react";
import { Search, MapPin, AlertTriangle } from "lucide-react";
import ResourceLayout from "@/Layouts/ResourceLayout";
import { DataTable } from "@/Components/ui/data-table";
import {
    columns,
    InventoryActionsMenu,
    isStaleProperty,
    ListingTypeBadge,
    PropertyData,
    PropertyThumbnail,
} from "./column";
import { Input } from "@/Components/ui/input";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { useAccess } from "@/lib/access";
import AssigneeBadge from "@/Components/AssigneeBadge";
import AssigneeFilterSelect, {
    ALL_PICS_VALUE,
    canFilterByAssignee,
} from "@/Components/AssigneeFilterSelect";
import type { AssigneeOption, PageProps } from "@/types";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
} from "@/Components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";

// ─── Filter state type ─────────────────────────────────────────────────────────
type FilterState = {
    search?: string | null;
    category: string | null;
    listingType: string | null;
    status: string | null;
    visibility: string | null;
    partnership: string | null;
    assignee: string;
};

interface InventoryTableProps {
    properties: {
        data: PropertyData[];
        links: any[]; // Pagination links
    };
    initialFilters: any;
    assigneeOptions?: AssigneeOption[];
}

function InventoryMobileCard({ prop }: { prop: PropertyData }) {
    const stale = isStaleProperty(prop.days_on_market, prop.leads);
    const isDraft = prop.visibility === "draft";

    return (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
            {/* Primary Identity: Thumbnail + Title + Location + Mobile Actions */}
            <div className="flex items-start justify-between gap-3 sm:min-w-0 sm:flex-1 sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <PropertyThumbnail
                        thumbnail={prop.thumbnail}
                        title={prop.title}
                        className="w-12 h-12 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-sm text-text-primary line-clamp-2 sm:line-clamp-1">
                                {prop.title}
                            </p>
                            {stale && (
                                <AlertTriangle
                                    size={15}
                                    className="text-danger flex-shrink-0"
                                    aria-label="Stale property"
                                />
                            )}
                            {isDraft && (
                                <span className="inline-flex flex-shrink-0 items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-gray-100 text-text-muted border border-border-base">
                                    Draft
                                </span>
                            )}
                        </div>

                        {prop.address && (
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-text-muted truncate">
                                <MapPin size={12} className="flex-shrink-0" />
                                <span className="truncate">{prop.address}</span>
                            </p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <ListingTypeBadge listingType={prop.listingType} />
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-canvas text-text-secondary border border-border-base">
                                {prop.category}
                            </span>
                            <AssigneeBadge assignee={prop.assignee} variant="table" />
                        </div>
                    </div>
                </div>

                {/* Actions on mobile (< sm) stay anchored top-right */}
                <div className="flex-shrink-0 sm:hidden">
                    <InventoryActionsMenu prop={prop} />
                </div>
            </div>

            {/* Price, Performance & Tablet Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border-base/60 pt-2.5 sm:border-t-0 sm:pt-0 sm:flex-shrink-0 sm:gap-4">
                <div className="flex flex-1 items-center justify-between gap-2 sm:flex-initial sm:flex-col sm:items-end sm:gap-0.5">
                    <p className="font-semibold text-sm text-text-primary">
                        {formatCurrency(prop.price, prop.currency)}
                    </p>
                    <p
                        className={cn(
                            "text-xs font-medium",
                            stale ? "text-danger" : "text-text-muted"
                        )}
                    >
                        {prop.days_on_market} Days · {prop.leads} Leads
                    </p>
                </div>

                <div className="hidden sm:block flex-shrink-0">
                    <InventoryActionsMenu prop={prop} />
                </div>
            </div>
        </div>
    );
}

export default function InventoryTable({ properties, initialFilters, assigneeOptions = [] }: InventoryTableProps) {
    const { when } = useAccess();
    const { auth } = usePage<PageProps>().props;
    const showAssigneeFilter = canFilterByAssignee(auth?.user);
    const extraAssignees = useMemo(
        () => properties.data.map((p) => p.assignee),
        [properties.data]
    );
    const [filters, setFilters] = useState<FilterState>({
        search: initialFilters?.search || "",
        category: initialFilters?.category || "All Categories",
        listingType: initialFilters?.listingType || "All Listing Types",
        status: initialFilters?.status || "All Status",
        visibility: initialFilters?.visibility || "All Visibilities",
        partnership: initialFilters?.partnership || "All Partnerships",
        assignee: initialFilters?.assignee || ALL_PICS_VALUE,
    });

    // Helper to fetch data via Inertia
    const applyFilters = (newFilters: FilterState) => {
        router.get(route('inventory'), newFilters as any, {
            preserveState: true,
            preserveScroll: true,
            replace: true
        });
    };

    const handleFilterChange = (key: keyof FilterState, val: string | null) => {
        const nextFilters = { ...filters, [key]: val };
        setFilters(nextFilters);
        applyFilters(nextFilters);
    };

    const firstRender = useRef(true);

    // Debounce effect for search
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }

        const handler = setTimeout(() => {
            applyFilters(filters);
        }, 500); // 500ms debounce

        return () => clearTimeout(handler);
    }, [filters.search]);

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFilters((prev) => ({ ...prev, search: e.target.value }));
    };

    // Count active filters for badge indicator
    const activeCount = [
        filters.category !== "All Categories",
        filters.listingType !== "All Listing Types",
        filters.status !== "All Status",
        filters.visibility !== "All Visibilities",
        filters.partnership !== "All Partnerships",
        showAssigneeFilter && filters.assignee !== ALL_PICS_VALUE,
    ].filter(Boolean).length;

    return (
        <div className="flex flex-col gap-4 sm:gap-5">
            {/* Filter/Search Top Bar */}
            <ResourceLayout.Toolbar
                search={
                    <>
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                        <Input
                            type="text"
                            placeholder="Search properties..."
                            value={filters.search || ""}
                            onChange={handleSearch}
                            className="w-full !bg-white border border-border-base rounded-lg py-2.5 sm:py-3 pl-10 pr-4 text-sm focus:border-border-base transition-colors text-text-primary h-auto"
                        />
                    </>
                }
                filters={
                    <DropdownMenu>
                        <ResourceLayout.FilterTrigger
                            activeCount={activeCount}
                            ariaLabel="Filter properties"
                        />

                        <DropdownMenuContent
                            align="end"
                            className="w-[calc(100vw-2rem)] sm:w-80 max-w-sm font-sans grid grid-cols-1 sm:grid-cols-2 p-3 gap-3"
                        >

                            {/* Category */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Category
                                </DropdownMenuLabel>
                                {/* Stop propagation so clicking select doesn't immediately close dropdown menu incorrectly */}
                                <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                    <Select value={filters.category || ""} onValueChange={(val) => handleFilterChange('category', val)}>
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Category" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Categories">All Categories</SelectItem>
                                            <SelectItem value="villas">Villa</SelectItem>
                                            <SelectItem value="strategic_land">Land</SelectItem>
                                            <SelectItem value="commercial">Commercial</SelectItem>
                                            <SelectItem value="premium_houses">Premium House</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* Listing Type */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Listing Type
                                </DropdownMenuLabel>
                                <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                    <Select value={filters.listingType || ""} onValueChange={(val) => handleFilterChange('listingType', val)}>
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Listing Type" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Listing Types">All Listing Types</SelectItem>
                                            <SelectItem value="For Sale">For Sale</SelectItem>
                                            <SelectItem value="For Rent">For Rent</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* Status */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Status
                                </DropdownMenuLabel>
                                <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                    <Select value={filters.status || ""} onValueChange={(val) => handleFilterChange('status', val)}>
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Status">All Status</SelectItem>
                                            <SelectItem value="available">Available</SelectItem>
                                            <SelectItem value="sold">Sold</SelectItem>
                                            <SelectItem value="rented">Rented</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* Visibility */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Visibility
                                </DropdownMenuLabel>
                                <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                    <Select value={filters.visibility || ""} onValueChange={(val) => handleFilterChange('visibility', val)}>
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Visibility" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Visibilities">All Visibilities</SelectItem>
                                            <SelectItem value="published">Published</SelectItem>
                                            <SelectItem value="draft">Draft</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* PIC / Agent (all_data / Super Admin only) */}
                            {showAssigneeFilter && (
                                <DropdownMenuGroup className="pb-1 sm:col-span-2">
                                    <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                        PIC / Agent
                                    </DropdownMenuLabel>
                                    <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                                        <AssigneeFilterSelect
                                            value={filters.assignee}
                                            onChange={(val) => handleFilterChange("assignee", val)}
                                            options={assigneeOptions}
                                            extraAssignees={extraAssignees}
                                        />
                                    </div>
                                </DropdownMenuGroup>
                            )}

                        </DropdownMenuContent>
                    </DropdownMenu>
                }
            />

            {/* Reusable Data Table Component */}
            <DataTable
                columns={columns}
                data={properties.data}
                mobileBreakpoint="lg"
                renderMobileCard={(prop: PropertyData) => (
                    <InventoryMobileCard prop={prop} />
                )}
                onRowClick={when("inventory.view_detail", (row: PropertyData) =>
                    router.visit(route("inventory.detail", { id: row.id }))
                )}
            />
        </div>
    );
}
