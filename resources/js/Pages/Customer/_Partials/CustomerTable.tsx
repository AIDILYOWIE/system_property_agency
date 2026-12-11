import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { router, usePage } from "@inertiajs/react";
import { Building2, Phone, Search } from "lucide-react";
import ResourceLayout from "@/Layouts/ResourceLayout";
import { DataTable } from "@/Components/ui/data-table";
import {
    CustomerActionsMenu,
    CustomerAvatar,
    CustomerColumns,
    CustomerTypeBadge,
    formatCustomerDate,
    PipelineStatusBadge,
    type CustomerData,
} from "./CustomerColumn";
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
    customerType: string;
    pipelineStatus: string;
    source: string;
    assignee: string;
};

// ─── Mobile Card ──────────────────────────────────────────────────────────────

const CustomerMobileCard = memo(function CustomerMobileCard({
    customer,
}: {
    customer: CustomerData;
}) {
    const activityDate = formatCustomerDate(
        customer.last_contacted || customer.created_at
    );

    return (
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
            {/* Primary Identity: Avatar + Name + WhatsApp + Status Badges + Mobile Actions */}
            <div className="flex items-start justify-between gap-3 sm:min-w-0 sm:flex-1 sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                    <CustomerAvatar name={customer.name} />
                    <div className="min-w-0 flex-1">

                        <div className="flex gap-2 items-center">
                            <p className="font-semibold text-sm text-text-primary line-clamp-1">
                                {customer.name}
                            </p>

                            <p className="mt-1 flex items-center gap-1 text-xs text-text-muted font-mono tabular-nums truncate">
                                <Phone size={12} className="flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">{customer.phone}</span>
                            </p>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <PipelineStatusBadge status={customer.pipeline_status} />
                            <CustomerTypeBadge type={customer.customer_type} />
                            <AssigneeBadge assignee={customer.assignee} variant="table" />
                        </div>
                    </div>
                </div>

                {/* Actions on mobile (< sm) stay anchored top-right */}
                <div className="flex-shrink-0 sm:hidden">
                    <CustomerActionsMenu customer={customer} />
                </div>
            </div>

            {/* Interested Property, Source/Activity & Tablet Actions */}
            <div className="flex items-center justify-between gap-3 border-t border-border-base/60 pt-3 sm:border-t-0 sm:pt-0 sm:flex-shrink-0 sm:gap-4">
                <div className="flex flex-1 items-center justify-between gap-2 min-w-0 sm:flex-initial sm:flex-col sm:items-end sm:gap-1">
                    <p className="flex items-center gap-1 text-xs font-medium text-text-primary min-w-0 max-w-[55%] sm:max-w-[200px]">
                        <Building2
                            size={12}
                            className="text-text-muted flex-shrink-0"
                            aria-hidden="true"
                        />
                        <span className="truncate">
                            {customer.interested_property || "Belum ada properti"}
                        </span>
                    </p>
                    <p className="text-xs text-text-muted font-medium whitespace-nowrap flex-shrink-0">
                        <span className="capitalize">{customer.source}</span> · {activityDate}
                    </p>
                </div>

                <div className="hidden sm:block flex-shrink-0">
                    <CustomerActionsMenu customer={customer} />
                </div>
            </div>
        </div>
    );
});

// ─── CustomerTable Component ────────────────────────────────────────────────────

export default function CustomerTable({
    data,
    assigneeOptions = [],
}: {
    data: CustomerData[];
    assigneeOptions?: AssigneeOption[];
}) {
    const { when } = useAccess();
    const { auth } = usePage<PageProps>().props;
    const showAssigneeFilter = canFilterByAssignee(auth?.user);
    const extraAssignees = useMemo(
        () => data.map((c) => c.assignee),
        [data]
    );
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filters, setFilters] = useState<FilterState>({
        customerType: "All Types",
        pipelineStatus: "All Statuses",
        source: "All Sources",
        assignee: ALL_PICS_VALUE,
    });

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchQuery(searchInput);
        }, 300); // 300ms debounce
        return () => clearTimeout(handler);
    }, [searchInput]);

    // ── Filter handlers ────────────────────────────────────────────────────────
    const setCustomerType = useCallback(
        (val: string | null) =>
            setFilters((prev) => ({ ...prev, customerType: val ?? "All Types" })),
        []
    );
    const setPipelineStatus = useCallback(
        (val: string | null) =>
            setFilters((prev) => ({ ...prev, pipelineStatus: val ?? "All Statuses" })),
        []
    );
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
        filters.customerType !== "All Types",
        filters.pipelineStatus !== "All Statuses",
        filters.source !== "All Sources",
        showAssigneeFilter && filters.assignee !== ALL_PICS_VALUE,
    ].filter(Boolean).length;

    // ── Client-side filtering (memoized) ──────────────────────────────────────
    const filteredData = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();

        return data.filter((c) => {
            const matchesSearch =
                !normalizedQuery ||
                c.name.toLowerCase().includes(normalizedQuery) ||
                c.phone.includes(searchQuery.trim()) ||
                (c.email?.toLowerCase().includes(normalizedQuery) ?? false) ||
                (c.interested_property?.toLowerCase().includes(normalizedQuery) ?? false);

            const matchesType =
                filters.customerType === "All Types" ||
                c.customer_type === filters.customerType;

            const matchesStatus =
                filters.pipelineStatus === "All Statuses" ||
                c.pipeline_status === filters.pipelineStatus;

            const matchesSource =
                filters.source === "All Sources" ||
                c.source === filters.source;

            const matchesPic =
                !showAssigneeFilter ||
                matchesAssigneeFilter(c.assigned_to_user_id, filters.assignee);

            return matchesSearch && matchesType && matchesStatus && matchesSource && matchesPic;
        });
    }, [data, filters.assignee, filters.customerType, filters.pipelineStatus, filters.source, searchQuery, showAssigneeFilter]);

    const handleRowClick = useMemo(
        () =>
            when("crm.view_detail", (row: CustomerData) =>
                router.visit(route("customer.detail", { id: row.id }))
            ),
        [when]
    );

    const renderMobileCard = useCallback(
        (customer: CustomerData) => <CustomerMobileCard customer={customer} />,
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
                            placeholder="Search customers..."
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
                            ariaLabel="Filter customers"
                        />

                        <DropdownMenuContent
                            align="end"
                            className="w-[calc(100vw-2rem)] sm:w-80 max-w-sm font-sans grid grid-cols-1 sm:grid-cols-2 p-3 gap-3"
                        >
                            {/* Customer Type */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Customer Type
                                </DropdownMenuLabel>
                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    onKeyDown={(e) => e.stopPropagation()}
                                >
                                    <Select
                                        value={filters.customerType}
                                        onValueChange={setCustomerType}
                                    >
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Type" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Types">All Types</SelectItem>
                                            <SelectItem value="buyer">Buyer</SelectItem>
                                            <SelectItem value="renter">Renter</SelectItem>
                                            <SelectItem value="property_owner">
                                                Property Owner
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* Pipeline Status */}
                            <DropdownMenuGroup className="pb-1">
                                <DropdownMenuLabel className="text-text-muted uppercase tracking-wider text-[10px] px-0 pb-1.5 pt-0">
                                    Pipeline Status
                                </DropdownMenuLabel>
                                <div
                                    onClick={(e) => e.stopPropagation()}
                                    onKeyDown={(e) => e.stopPropagation()}
                                >
                                    <Select
                                        value={filters.pipelineStatus}
                                        onValueChange={setPipelineStatus}
                                    >
                                        <SelectTrigger className="w-full h-8 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors">
                                            <SelectValue placeholder="Status" />
                                        </SelectTrigger>
                                        <SelectContent sideOffset={4} className="font-sans">
                                            <SelectItem value="All Statuses">All Statuses</SelectItem>
                                            <SelectItem value="new_lead">New Lead</SelectItem>
                                            <SelectItem value="contacted">Contacted</SelectItem>
                                            <SelectItem value="viewing">Viewing</SelectItem>
                                            <SelectItem value="negotiation">Negotiation</SelectItem>
                                            <SelectItem value="won">WON</SelectItem>
                                            <SelectItem value="lost">LOST</SelectItem>
                                            <SelectItem value="new_request">New Request</SelectItem>
                                            <SelectItem value="qualifying">Qualifying</SelectItem>
                                            <SelectItem value="awaiting_payment">
                                                Awaiting Payment
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </DropdownMenuGroup>

                            {/* Source */}
                            <DropdownMenuGroup className="pb-1 sm:col-span-2">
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
                                            <SelectItem value="Google">Google</SelectItem>
                                            <SelectItem value="Referral">Referral</SelectItem>
                                            <SelectItem value="WhatsApp">WhatsApp</SelectItem>
                                            <SelectItem value="Manual">Manual</SelectItem>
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
                columns={CustomerColumns}
                data={filteredData}
                mobileBreakpoint="lg"
                renderMobileCard={renderMobileCard}
                onRowClick={handleRowClick}
            />
        </div>
    );
}
