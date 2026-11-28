import { useState, useEffect } from "react";
import { router } from "@inertiajs/react";
import { Search } from "lucide-react";
import ResourceLayout from "@/Layouts/ResourceLayout";
import { DataTable } from "@/Components/ui/data-table";
import { CustomerColumns, type CustomerData } from "./CustomerColumn";
import { Input } from "@/Components/ui/input";
import { useAccess } from "@/lib/access";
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
};

// ─── CustomerTable Component ────────────────────────────────────────────────────

export default function CustomerTable({ data }: { data: CustomerData[] }) {
    const { when } = useAccess();
    const [searchInput, setSearchInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filters, setFilters] = useState<FilterState>({
        customerType: "All Types",
        pipelineStatus: "All Statuses",
        source: "All Sources",
    });

    useEffect(() => {
        const handler = setTimeout(() => {
            setSearchQuery(searchInput);
        }, 300); // 300ms debounce
        return () => clearTimeout(handler);
    }, [searchInput]);

    // ── Filter handlers ────────────────────────────────────────────────────────
    const setCustomerType = (val: string | null) =>
        setFilters((prev) => ({ ...prev, customerType: val ?? "All Types" }));
    const setPipelineStatus = (val: string | null) =>
        setFilters((prev) => ({ ...prev, pipelineStatus: val ?? "All Statuses" }));
    const setSource = (val: string | null) =>
        setFilters((prev) => ({ ...prev, source: val ?? "All Sources" }));

    // ── Active filter count (for badge) ───────────────────────────────────────
    const activeCount = [
        filters.customerType !== "All Types",
        filters.pipelineStatus !== "All Statuses",
        filters.source !== "All Sources",
    ].filter(Boolean).length;

    // ── Client-side filtering ─────────────────────────────────────────────────
    const filteredData = data.filter((c) => {
        const matchesSearch =
            !searchQuery ||
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.phone.includes(searchQuery) ||
            (c.email?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
            (c.interested_property?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

        const matchesType =
            filters.customerType === "All Types" ||
            c.customer_type === filters.customerType;

        const matchesStatus =
            filters.pipelineStatus === "All Statuses" ||
            c.pipeline_status === filters.pipelineStatus;

        const matchesSource =
            filters.source === "All Sources" ||
            c.source === filters.source;

        return matchesSearch && matchesType && matchesStatus && matchesSource;
    });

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
                        </DropdownMenuContent>
                    </DropdownMenu>
                }
            />

            {/* ── Data Table ──────────────────────────────────────────────── */}
            <DataTable
                columns={CustomerColumns}
                data={filteredData}
                onRowClick={when("crm.view_detail", (row: CustomerData) =>
                    router.visit(route("customer.detail", { id: row.id }))
                )}
            />
        </div>
    );
}
