import { memo } from "react";
import { User, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AssigneeInfo } from "@/types";

interface AssigneeBadgeProps {
    assignee?: AssigneeInfo | null;
    variant?: "badge" | "table";
    className?: string;
}

const AssigneeBadge = memo(function AssigneeBadge({
    assignee,
    variant = "badge",
    className,
}: AssigneeBadgeProps) {
    if (!assignee) {
        if (variant === "table") {
            return (
                <span className={cn("text-xs text-text-muted whitespace-nowrap", className)}>
                    Belum ditugaskan
                </span>
            );
        }

        return (
            <span
                className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-border-base bg-canvas px-2.5 py-0.5 text-xs font-medium text-text-muted whitespace-nowrap",
                    className,
                )}
            >
                Belum ditugaskan
            </span>
        );
    }

    const Icon = variant === "badge" ? UserCheck : User;

    return (
        <span
            title={`PIC: ${assignee.name}`}
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-light px-2.5 py-0.5 text-xs font-medium text-primary max-w-[160px]",
                className,
            )}
        >
            <Icon size={12} className="flex-shrink-0" aria-hidden="true" />
            <span className="truncate">{assignee.name}</span>
        </span>
    );
});

AssigneeBadge.displayName = "AssigneeBadge";
export default AssigneeBadge;
