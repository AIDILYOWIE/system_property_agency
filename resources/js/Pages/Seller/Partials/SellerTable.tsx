import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { router, usePage } from "@inertiajs/react";
import { Building2, Phone, Search } from "lucide-react";
import ResourceLayout from "@/Layouts/ResourceLayout";
import { DataTable } from "@/Components/ui/data-table";
import {
    formatSellerDate,
    SellerActionsMenu,
    SellerAvatar,
    SellerColumns,
    SellerPipelineCountBadge,
    SellerSourceBadge,
    type SellerData,
} from "./SellerColumn";
import { Input } from "@/Components/ui/input";
import { useAccess } from "@/lib/access";
import AssigneeBadge from "@/Components/AssigneeBadge";
import AssigneeFilterSelect, {
    ALL_PICS_VALUE,
    canFilterByAssignee,
    matchesAssigneeFilter,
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

// ─── Filter State ──────────────────────────────────────────────────────────────

type FilterState = {
    source: string;
    assignee: string;
};

// ─── Mobile Card ──────────────────────────────────────────────────────────────

const SellerMobileCard = memo(function SellerMobileCard({
    seller,
}: {
    seller: SellerData;
}) {
    const totalProperties = seller.properties_count ?? 0;
    const activeProperties = seller.active_properties_count ?? 0;
    const dateAdded = formatSellerDate(seller.created_at);

    return (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
            {/* Primary Identity: Avatar + Name + WhatsApp + Badges + Mobile Actions */}
            <div className="flex items-start justify-between gap-3 sm:min-w-0 sm:flex-1 sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <SellerAvatar name={seller.name} />
                    <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-text-primary line-clamp-1">
                            {seller.name}
                        </p>

                        <p className="mt-1 flex items-center gap-1 text-xs text-text-muted font-mono tabular-nums truncate">
                            <Phone size={12} className="flex-shrink-0" aria-hidden="true" />
                            <span className="truncate">{seller.phone}</span>
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <SellerPipelineCountBadge
                                activeCount={activeProperties}
                                totalCount={totalProperties}
                            />
                            <SellerSourceBadge source={seller.source} />
                            <AssigneeBadge assignee={seller.assigned_user} variant="table" />
                        </div>
                    </div>
                </div>

                {/* Actions on mobile (< sm) stay anchored top-right */}
                <div className="flex-shrink-0 sm:hidden">
                    <SellerActionsMenu seller={seller} />
                </div>
            </div>

            {/* Property Count, Date Added & Tablet Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border-base/60 pt-3 sm:border-t-0 sm:pt-0 sm:flex-shrink-0 sm:gap-4">
                <div className="flex flex-1 items-center justify-between gap-2 min-w-0 sm:flex-initial sm:flex-col sm:items-end sm:gap-1">
                    <p className="flex items-center gap-1 text-xs font-medium text-text-primary min-w-0 ">
                        <Building2
                            size={12}
                            className="text-text-muted flex-shrink-0"
                            aria-hidden="true"
                        />
                        <span className="truncate">
                            {totalProperties > 0
                                ? `${totalProperties} Properti`
                                : "Belum ada properti"}
                        </span>
                    </p>
                    <p className="text-xs text-text-muted font-medium whitespace-nowrap flex-shrink-0">
                        {dateAdded}
                    </p>
                </div>

                <div className="hidden sm:block flex-shrink-0">
                    <SellerActionsMenu seller={seller} />
                </div>
            </div>
        </div>
    );
});

// ─── SellerTable Component ────────────────────────────────────────────────────

export default function SellerTable({
    data,
    assigneeOptions = [],
}: {
    data: SellerData[];
    assigneeOptions?: AssigneeOption[];
}) {
    const { when } = useAccess();
    const { auth } = usePage<PageProps>().props;
    const showAssigneeFilter = canFilterByAssignee(auth?.user);
    const extraAssignees = useMemo(
        () => data.map((s) => s.assigned_user),
        [data]
    );
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filters, setFilters] = useState<FilterState>({
        source: "All Sources",
        assignee: ALL_PICS_VALUE,
    });

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchQuery(searchInput);
        }, 300);
        return () => clearTimeout(handler);
    }, [searchInput]);

    // ── Filter handlers ────────────────────────────────────────────────────────
    const setSource = useCallback(
        (val: string | null) =>
            setFilters((prev) => ({ ...prev, source: val ?? "All Sources" })),
        []
    );
    const setAssignee = useCallback(
        (val: string) =>
            setFilters((prev) => ({ ...prev, assignee: val || ALL_PICS_VALUE })),
        []
    );

    // ── Active filter count (for badge) ───────────────────────────────────────
    const activeCount = [
        filters.source !== "All Sources",
        showAssigneeFilter && filters.assignee !== ALL_PICS_VALUE,
    ].filter(Boolean).length;

    // ── Client-side filtering (memoized) ──────────────────────────────────────
    const filteredData = useMemo(() => {
        const trimmedSearch = searchQuery.trim();
        const normalizedQuery = trimmedSearch.toLowerCase();
        const normalizedSource = filters.source.toLowerCase();

        return data.filter((s) => {
            const matchesSearch =
                !normalizedQuery ||
                s.name.toLowerCase().includes(normalizedQuery) ||
                s.phone.includes(trimmedSearch) ||
                (s.email?.toLowerCase().includes(normalizedQuery) ?? false);

            const matchesSource =
                filters.source === "All Sources" ||
                s.source.toLowerCase() === normalizedSource;

            const matchesPic =
                !showAssigneeFilter ||
                matchesAssigneeFilter(s.assigned_to_user_id, filters.assignee);

            return matchesSearch && matchesSource && matchesPic;
        });
    }, [data, filters.assignee, filters.source, searchQuery, showAssigneeFilter]);

    const handleRowClick = useMemo(
        () =>
            when("seller.view_detail", (row: SellerData) =>
                router.visit(route("seller.show", { seller: row.id }))
            ),
        [when]
    );

    const renderMobileCard = useCallback(
        (seller: SellerData) => <SellerMobileCard seller={seller} />,
        []
    );

    return (
        <div className="flex flex-col gap-4 sm:gap-5">
            {/* ── Filter / Search Top Bar ─────────────────────────────────── */}
            <ResourceLayout.Toolbar
                search={
                    <>
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                        <Input
                            type="text"
                            placeholder="Search sellers..."
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            className="w-full !bg-white border border-border-base rounded-lg py-2.5 sm:py-3 pl-10 pr-4 text-sm focus:border-border-base transition-colors text-text-primary h-auto"
                        />
                    </>
                }
                filters={
                    <DropdownMenu>
                        <ResourceLayout.FilterTrigger
                            activeCount={activeCount}
                            ariaLabel="Filter sellers"
                        />

                        <DropdownMenuContent
                            align="end"
                            className="w-[calc(100vw-2rem)] sm:w-56 font-sans grid grid-cols-1 p-3 gap-2"
                        >
                            {/* Source */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Source
                                </DropdownMenuLabel>
                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    onKeyDown={(e) => e.stopPropagation()}
                                >
                                    <Select
                                        value={filters.source}
                                        onValueChange={setSource}
                                    >
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Source" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Sources">All Sources</SelectItem>
                                            <SelectItem value="Website">Website</SelectItem>
                                            <SelectItem value="Instagram">Instagram</SelectItem>
                                            <SelectItem value="Tiktok">Tiktok</SelectItem>
                                            <SelectItem value="Referral">Referral / Rekomendasi</SelectItem>
                                            <SelectItem value="Marketplace">Marketplace</SelectItem>
                                            <SelectItem value="Walk-in">Walk-in</SelectItem>
                                            <SelectItem value="Other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* PIC / Agent (all_data / Super Admin only) */}
                            {showAssigneeFilter && (
                                <DropdownMenuGroup className="pb-1">
                                    <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                        PIC / Agent
                                    </DropdownMenuLabel>
                                    <div
                                        onClick={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => e.stopPropagation()}
                                    >
                                        <AssigneeFilterSelect
                                            value={filters.assignee}
                                            onChange={setAssignee}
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

            {/* ── Data Table ──────────────────────────────────────────────── */}
            <DataTable
                columns={SellerColumns}
                data={filteredData}
                mobileBreakpoint="lg"
                renderMobileCard={renderMobileCard}
                onRowClick={handleRowClick}
            />
        </div>
    );
}
