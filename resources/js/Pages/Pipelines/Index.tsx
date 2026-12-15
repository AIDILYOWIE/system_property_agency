import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import { router, usePage } from "@inertiajs/react";
import { UserPlus, Building2, Search, Plus } from "lucide-react";
import { useState, useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/Components/ui/input";
import { Can, useAccess } from "@/lib/access";
import AssigneeFilterSelect, { canFilterByAssignee } from "@/Components/AssigneeFilterSelect";
import type { AssigneeOption, PageProps } from "@/types";

// Buyer Components
import { usePipeline as useBuyerPipeline } from "./_Partials/pipeline/usePipeline";
import { STAGE_ORDER as BUYER_STAGE_ORDER, STAGE_CONFIG as BUYER_STAGE_CONFIG } from "./_Partials/pipeline/pipelineConstants";
import { BuyerCard } from "./BuyerPipeline/Components/BuyerCard";

// Property Components
import { usePipeline as usePropertyPipeline } from "./_Partials/pipeline/usePipeline";
import { PROPERTY_STAGE_ORDER, PROPERTY_STAGE_CONFIG } from "./PropertyPipeline/propertyPipelineConstants";
import { PropertyCard } from "./PropertyPipeline/Components/PropertyCard";

// Shared Components
import PipelineStageBar from "./_Partials/pipeline/PipelineStageBar";
import PipelineKanbanBoard from "./_Partials/pipeline/PipelineKanbanBoard";
import PipelineList from "./_Partials/pipeline/PipelineList";
import StatusReasonModal from "./_Partials/pipeline/StatusReasonModal";

// ─── Segmented Control Component ──────────────────────────────────────────────
function PipelineTabControl({ activeTab }: { activeTab: "buyer" | "property" }) {
    const handleSwitch = (tab: "buyer" | "property") => {
        if (tab === activeTab) return;

        router.get(
            route("pipelines.index"),
            { tab },
            {
                only: ["buyerLeads", "propertyLeads", "activeTab"],
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    return (
        <Can all={["crm.view_all", "seller.view_all"]}>
            <div className="flex items-center p-1 bg-canvas border border-border-base rounded-lg w-full sm:w-fit flex-shrink-0 shadow-sm">
                <button
                    type="button"
                    onClick={() => handleSwitch("buyer")}
                    className={cn(
                        "flex-1 sm:flex-initial px-4 py-2 rounded-md text-[13px] font-semibold transition-all duration-200 text-center cursor-pointer",
                        activeTab === "buyer"
                            ? "bg-white text-text-primary shadow-sm border border-border-base"
                            : "text-text-muted hover:text-text-primary"
                    )}
                >
                    Customer
                </button>
                <button
                    type="button"
                    onClick={() => handleSwitch("property")}
                    className={cn(
                        "flex-1 sm:flex-initial px-4 py-2 rounded-md text-[13px] font-semibold transition-all duration-200 text-center cursor-pointer",
                        activeTab === "property"
                            ? "bg-white text-text-primary shadow-sm border border-border-base"
                            : "text-text-muted hover:text-text-primary"
                    )}
                >
                    Property
                </button>
            </div>
        </Can>
    );
}

// ─── Buyer Board Component ──────────────────────────────────────────────────
function BuyerBoard({
    leads,
    assigneeOptions = [],
}: {
    leads: any[];
    assigneeOptions?: AssigneeOption[];
}) {
    const { getPipelineStages, guardPipelineMove } = useAccess();
    const { auth } = usePage<PageProps>().props;
    const showAssigneeFilter = canFilterByAssignee(auth?.user);
    const extraAssignees = useMemo(
        () => (leads || []).map((l) => l.assignee),
        [leads]
    );

    const {
        leads: data,
        filteredLeads,
        leadsByStage,
        countByStage,
        activeStage,
        setActiveStage,
        searchQuery,
        setSearchQuery,
        assigneeFilter,
        setAssigneeFilter,
        handleStatusChange: rawHandleStatusChange,
        statusModalTarget,
        setStatusModalTarget,
    } = useBuyerPipeline(leads || [], BUYER_STAGE_ORDER, "buyer-pipeline");

    const handleStatusChange = useCallback(
        (leadId: string, newStatus: string, statusReason?: string) => {
            if (!guardPipelineMove("buyer", newStatus)) return;
            rawHandleStatusChange(leadId, newStatus, statusReason);
        },
        [guardPipelineMove, rawHandleStatusChange]
    );

    const allowedDropdownStages = useMemo(
        () => getPipelineStages("buyer", BUYER_STAGE_ORDER),
        [getPipelineStages]
    );

    const [viewMode] = useState<"list" | "kanban">("kanban");
    const isKanbanMode = viewMode === "kanban";

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4 w-full">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Top segment: Stage filter tabs (mobile only) */}
                    <div className="lg:hidden flex-1 min-w-0 w-full">
                        <PipelineStageBar
                            activeStage={activeStage}
                            countByStage={countByStage}
                            totalCount={data.length}
                            stageOrder={BUYER_STAGE_ORDER}
                            stageConfigs={BUYER_STAGE_CONFIG}
                            onChange={setActiveStage}
                        />
                    </div>

                    {/* Left side: Search & PIC Filter | Right side: Tab Control */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
                            <div className="relative w-full sm:w-[320px] flex-shrink-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                                <Input
                                    type="text"
                                    placeholder="Search customers, properties, price..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full !bg-white border border-border-base rounded-lg py-2.5 pl-10 pr-4 text-sm focus:border-border-base transition-colors text-text-primary h-auto"
                                />
                            </div>
                            {showAssigneeFilter && (
                                <div className="w-full sm:w-48 flex-shrink-0">
                                    <AssigneeFilterSelect
                                        value={assigneeFilter}
                                        onChange={setAssigneeFilter}
                                        options={assigneeOptions}
                                        extraAssignees={extraAssignees}
                                        triggerClassName="h-[42px] !bg-white border-border-base rounded-lg text-sm"
                                    />
                                </div>
                            )}
                        </div>
                        <PipelineTabControl activeTab="buyer" />
                    </div>
                </div>
            </div>

            {/* Kanban Board */}
            {isKanbanMode && (
                <div className="hidden lg:block">
                    <div style={{ height: "calc(100vh - 280px)", minHeight: "480px" }}>
                        <PipelineKanbanBoard
                            itemsByStage={leadsByStage}
                            stageOrder={BUYER_STAGE_ORDER}
                            stageConfigs={BUYER_STAGE_CONFIG}
                            onStatusChange={handleStatusChange}
                            dndType="BUYER_PIPELINE"
                            renderCard={(item, isDragging, variant, isShadow) => (
                                <BuyerCard
                                    lead={item}
                                    isDragging={isDragging}
                                    variant={variant}
                                    isShadow={isShadow}
                                    onStatusChange={allowedDropdownStages.length > 0 ? handleStatusChange : undefined}
                                    stageOrder={allowedDropdownStages}
                                    stageConfigs={BUYER_STAGE_CONFIG}
                                />
                            )}
                        />
                    </div>
                </div>
            )}

            {/* List View */}
            <div className={cn(isKanbanMode ? "lg:hidden" : "")}>
                <PipelineList
                    items={filteredLeads}
                    stageConfigs={BUYER_STAGE_CONFIG}
                    onStatusChange={handleStatusChange}
                    renderCard={(item, isDragging, variant, isShadow) => (
                        <BuyerCard
                            lead={item}
                            isDragging={isDragging}
                            variant={variant}
                            isShadow={isShadow}
                            onStatusChange={allowedDropdownStages.length > 0 ? handleStatusChange : undefined}
                            stageOrder={allowedDropdownStages}
                            stageConfigs={BUYER_STAGE_CONFIG}
                        />
                    )}
                />
            </div>

            <StatusReasonModal
                show={!!statusModalTarget}
                leadId={statusModalTarget?.leadId || null}
                status={statusModalTarget?.status || null}
                onClose={() => setStatusModalTarget(null)}
                onSubmit={handleStatusChange}
                pipelineType="buyer"
            />
        </div>
    );
}

// ─── Property Board Component ───────────────────────────────────────────────
function PropertyBoard({
    properties,
    assigneeOptions = [],
}: {
    properties: any[];
    assigneeOptions?: AssigneeOption[];
}) {
    const { getPipelineStages, guardPipelineMove } = useAccess();
    const { auth } = usePage<PageProps>().props;
    const showAssigneeFilter = canFilterByAssignee(auth?.user);
    const extraAssignees = useMemo(
        () => (properties || []).map((p) => p.assignee),
        [properties]
    );

    const {
        leads: data,
        filteredLeads,
        leadsByStage,
        countByStage,
        activeStage,
        setActiveStage,
        searchQuery,
        setSearchQuery,
        assigneeFilter,
        setAssigneeFilter,
        handleStatusChange: rawHandleStatusChange,
        statusModalTarget,
        setStatusModalTarget,
    } = usePropertyPipeline(properties || [], PROPERTY_STAGE_ORDER, "property-pipeline");

    const handleStatusChange = useCallback(
        (leadId: string, newStatus: string, statusReason?: string) => {
            if (!guardPipelineMove("property", newStatus)) return;
            rawHandleStatusChange(leadId, newStatus, statusReason);
        },
        [guardPipelineMove, rawHandleStatusChange]
    );

    const allowedDropdownStages = useMemo(
        () => getPipelineStages("property", PROPERTY_STAGE_ORDER),
        [getPipelineStages]
    );

    const [viewMode] = useState<"list" | "kanban">("kanban");
    const isKanbanMode = viewMode === "kanban";

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Stage filter tabs (mobile only) */}
                    <div className="lg:hidden flex-1 min-w-0 w-full">
                        <PipelineStageBar
                            activeStage={activeStage}
                            countByStage={countByStage}
                            totalCount={data.length}
                            stageOrder={PROPERTY_STAGE_ORDER}
                            stageConfigs={PROPERTY_STAGE_CONFIG}
                            onChange={setActiveStage}
                        />
                    </div>

                    {/* Left side: Search & PIC Filter | Right side: Tab Control */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
                            <div className="relative w-full sm:w-[320px] flex-shrink-0">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                                <Input
                                    type="text"
                                    placeholder="Search properties, sellers, location..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full !bg-white border border-border-base rounded-lg py-2.5 pl-10 pr-4 text-sm focus:border-border-base transition-colors text-text-primary h-auto"
                                />
                            </div>
                            {showAssigneeFilter && (
                                <div className="w-full sm:w-48 flex-shrink-0">
                                    <AssigneeFilterSelect
                                        value={assigneeFilter}
                                        onChange={setAssigneeFilter}
                                        options={assigneeOptions}
                                        extraAssignees={extraAssignees}
                                        triggerClassName="h-[42px] !bg-white border-border-base rounded-lg text-sm"
                                    />
                                </div>
                            )}
                        </div>
                        <PipelineTabControl activeTab="property" />
                    </div>
                </div>
            </div>

            {/* Kanban Board */}
            {isKanbanMode && (
                <div className="hidden lg:block">
                    <div style={{ height: "calc(100vh - 280px)", minHeight: "480px" }}>
                        <PipelineKanbanBoard
                            itemsByStage={leadsByStage}
                            stageOrder={PROPERTY_STAGE_ORDER}
                            stageConfigs={PROPERTY_STAGE_CONFIG}
                            onStatusChange={handleStatusChange}
                            dndType="PROPERTY_PIPELINE"
                            renderCard={(item, isDragging, variant, isShadow) => (
                                <PropertyCard
                                    lead={item}
                                    isDragging={isDragging}
                                    variant={variant}
                                    isShadow={isShadow}
                                    onStatusChange={allowedDropdownStages.length > 0 ? handleStatusChange : undefined}
                                    stageOrder={allowedDropdownStages}
                                    stageConfigs={PROPERTY_STAGE_CONFIG}
                                />
                            )}
                        />
                    </div>
                </div>
            )}

            {/* List View */}
            <div className={cn(isKanbanMode ? "lg:hidden" : "")}>
                <PipelineList
                    items={filteredLeads}
                    stageConfigs={PROPERTY_STAGE_CONFIG}
                    onStatusChange={handleStatusChange}
                    renderCard={(item, isDragging, variant, isShadow) => (
                        <PropertyCard
                            lead={item}
                            isDragging={isDragging}
                            variant={variant}
                            isShadow={isShadow}
                            onStatusChange={allowedDropdownStages.length > 0 ? handleStatusChange : undefined}
                            stageOrder={allowedDropdownStages}
                            stageConfigs={PROPERTY_STAGE_CONFIG}
                        />
                    )}
                />
            </div>

            <StatusReasonModal
                show={!!statusModalTarget}
                leadId={statusModalTarget?.leadId || null}
                status={statusModalTarget?.status || null}
                onClose={() => setStatusModalTarget(null)}
                onSubmit={handleStatusChange}
                pipelineType="property"
            />
        </div>
    );
}

// ─── Main Page Component ────────────────────────────────────────────────────

export default function PipelinesIndex({
    activeTab,
    buyerLeads = [],
    propertyLeads = [],
    assigneeOptions = [],
}: {
    activeTab: "buyer" | "property";
    buyerLeads?: any[];
    propertyLeads?: any[];
    assigneeOptions?: AssigneeOption[];
}) {
    const isBuyer = activeTab === "buyer";

    const createAction = useMemo<Omit<ResourceAction, "kind">>(
        () =>
            isBuyer
                ? {
                    label: "Add Lead",
                    icon: UserPlus,
                    strokeWidth: 2.5,
                    permission: "crm.create_manual",
                    href: route("customer.add"),
                }
                : {
                    label: "Add",
                    icon: Plus,
                    strokeWidth: 2.5,
                    permission: "seller.create_contact",
                    href: route("seller.create"),
                },
        [isBuyer]
    );

    return (
        <ResourceLayout
            pageTitle="Pipelines"
            pageDescription="Track and manage all leads and properties through the pipeline."
            createAction={createAction}
        >
            {isBuyer ? (
                <BuyerBoard leads={buyerLeads} assigneeOptions={assigneeOptions} />
            ) : (
                <PropertyBoard properties={propertyLeads} assigneeOptions={assigneeOptions} />
            )}
        </ResourceLayout>
    );
}
