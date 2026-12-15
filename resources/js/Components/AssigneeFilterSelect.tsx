import { memo, useMemo } from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import { cn } from "@/lib/utils";
import type { AssigneeInfo, AssigneeOption, User } from "@/types";

export const ALL_PICS_VALUE = "All PICs";
export const UNASSIGNED_PIC_VALUE = "unassigned";

export function canFilterByAssignee(
    user?: Pick<User, "is_super_admin" | "data_scope"> | null,
): boolean {
    return Boolean(user?.is_super_admin || user?.data_scope === "all_data");
}

export function matchesAssigneeFilter(
    assignedUserId: string | null | undefined,
    filterValue: string | null | undefined,
): boolean {
    if (!filterValue || filterValue === ALL_PICS_VALUE) {
        return true;
    }

    if (filterValue === UNASSIGNED_PIC_VALUE) {
        return !assignedUserId;
    }

    return assignedUserId === filterValue;
}

interface AssigneeFilterSelectProps {
    value: string;
    onChange: (value: string) => void;
    options?: AssigneeOption[];
    extraAssignees?: (AssigneeInfo | null | undefined)[];
    triggerClassName?: string;
    ariaLabel?: string;
}

const AssigneeFilterSelect = memo(function AssigneeFilterSelect({
    value,
    onChange,
    options = [],
    extraAssignees = [],
    triggerClassName,
    ariaLabel = "Filter by PIC / Agent",
}: AssigneeFilterSelectProps) {
    const items = useMemo(() => {
        const list: { value: string; label: string }[] = [
            { value: ALL_PICS_VALUE, label: "All PICs" },
            { value: UNASSIGNED_PIC_VALUE, label: "Belum ditugaskan" },
        ];

        const seen = new Set<string>();
        for (const opt of options) {
            if (!seen.has(opt.id)) {
                seen.add(opt.id);
                list.push({ value: opt.id, label: opt.name });
            }
        }

        for (const extra of extraAssignees) {
            if (extra && extra.id && !seen.has(extra.id)) {
                seen.add(extra.id);
                list.push({ value: extra.id, label: `${extra.name} (Nonaktif)` });
            }
        }

        return list;
    }, [options, extraAssignees]);

    const normalizedValue = value || ALL_PICS_VALUE;

    return (
        <Select
            items={items}
            value={normalizedValue}
            onValueChange={(val) => onChange(val || ALL_PICS_VALUE)}
        >
            <SelectTrigger
                aria-label={ariaLabel}
                className={cn(
                    "w-full h-8 py-0 text-xs bg-canvas hover:bg-canvas/80 border-border-base transition-colors",
                    triggerClassName,
                )}
            >
                <SelectValue placeholder="All PICs" />
            </SelectTrigger>
            <SelectContent sideOffset={4} className="font-sans">
                {items.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                        {item.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
});

export default AssigneeFilterSelect;
