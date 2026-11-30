import { memo, useMemo } from "react";
import { cn } from "@/lib/utils";
import { type PipelineStatus, type StageConfig } from "./pipelineTypes";
import { ArrowUpRight } from "lucide-react";

interface PipelineStageBarProps {
    activeStage: PipelineStatus | "all";
    countByStage: Map<PipelineStatus, number>;
    totalCount: number;
    stageOrder: PipelineStatus[];
    stageConfigs: Record<PipelineStatus, StageConfig>;
    onChange: (stage: PipelineStatus | "all") => void;
}

interface StageMetricCardProps {
    stage: PipelineStatus | "all";
    title: string;
    value: number;
    isPrimary: boolean;
    onSelect: (stage: PipelineStatus | "all") => void;
}

const StageMetricCard = memo(function StageMetricCard({
    stage,
    title,
    value,
    isPrimary,
    onSelect,
}: StageMetricCardProps) {
    const formattedDisplay = useMemo(
        () => new Intl.NumberFormat("id-ID").format(value),
        [value]
    );

    const strLen = formattedDisplay.length;
    const textSize =
        strLen > 12 ? "text-2xl" : strLen > 9 ? "text-3xl" : "text-4xl";

    return (
        <button
            type="button"
            aria-pressed={isPrimary}
            onClick={() => onSelect(stage)}
            className={cn(
                "card group cursor-pointer transition-all duration-300 relative overflow-hidden border h-full w-full min-w-0 flex flex-col justify-between text-left",
                isPrimary
                    ? "bg-primary border-primary hover:shadow-lg hover:shadow-primary/20"
                    : "bg-surface border-border-base hover:shadow-dropdown hover:border-gray-300"
            )}
        >
            {/* Soft glow effect for primary card (matches Dashboard KPICard) */}
            {isPrimary && (
                <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
                    <div className="w-24 h-24 bg-white rounded-full blur-3xl" />
                </div>
            )}

            <div className="flex items-center justify-between mb-4 relative z-10">
                <div className="flex items-center gap-2 min-w-0">
                    <p
                        className={cn(
                            "text-sm font-medium truncate",
                            isPrimary ? "text-white" : "text-text-primary"
                        )}
                    >
                        {title}
                    </p>
                </div>

                <div className="flex items-center relative z-10">

                    <ArrowUpRight className={isPrimary ? "text-white" : "text-text-primary"} size={22} aria-hidden="true" />
                </div>
            </div>

            <div className="relative z-10">
                <p
                    title={formattedDisplay}
                    data-kpi
                    className={cn(
                        textSize,
                        "font-bold tracking-tight kpi-number leading-none",
                        isPrimary ? "text-white" : "text-text-primary"
                    )}
                >
                    {formattedDisplay}
                </p>
            </div>
        </button>
    );
});

const PipelineStageBar = memo(function PipelineStageBar({
    activeStage,
    countByStage,
    totalCount,
    stageOrder,
    stageConfigs,
    onChange,
}: PipelineStageBarProps) {
    return (
        <div className="grid grid-cols-2 gap-4 w-full">
            <StageMetricCard
                stage="all"
                title="All Leads"
                value={totalCount}
                isPrimary={activeStage === "all"}
                onSelect={onChange}
            />

            {stageOrder.map((stage) => {
                const config = stageConfigs[stage];
                const isPrimary = activeStage === stage;
                const count = countByStage.get(stage) || 0;

                return (
                    <StageMetricCard
                        key={stage}
                        stage={stage}
                        title={config?.label || stage}
                        value={count}
                        isPrimary={isPrimary}
                        onSelect={onChange}
                    />
                );
            })}
        </div>
    );
});

export default PipelineStageBar;
