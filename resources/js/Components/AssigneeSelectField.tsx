import { memo, useMemo } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/Components/ui/field";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import { cn } from "@/lib/utils";
import type { AssigneeInfo, AssigneeOption, User } from "@/types";

const UNASSIGNED_VALUE = "__unassigned__";

export function getInitialAssigneeId(
    initialId?: string | null,
    isEdit?: boolean,
    user?: Pick<User, "id" | "is_super_admin" | "data_scope"> | null,
): string {
    if (initialId) {
        return initialId;
    }

    if (!isEdit && !user?.is_super_admin && user?.data_scope === "assigned_only" && user?.id) {
        return user.id;
    }

    return "";
}

interface AssigneeSelectFieldProps {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    options?: AssigneeOption[];
    currentAssignee?: AssigneeInfo | null;
    error?: string;
    isAssignedOnly?: boolean;
    isEdit?: boolean;
    className?: string;
}

const AssigneeSelectField = memo(function AssigneeSelectField({
    id = "assigned_to_user_id",
    value,
    onChange,
    options = [],
    currentAssignee = null,
    error,
    isAssignedOnly = false,
    isEdit = false,
    className,
}: AssigneeSelectFieldProps) {
    const selectItems = useMemo(() => {
        const items: { value: string; label: string }[] = [
            { value: UNASSIGNED_VALUE, label: "Belum ditugaskan" },
        ];

        const seenIds = new Set<string>();
        for (const opt of options) {
            seenIds.add(opt.id);
            items.push({
                value: opt.id,
                label: opt.role_name ? `${opt.name} · ${opt.role_name}` : opt.name,
            });
        }

        if (currentAssignee && !seenIds.has(currentAssignee.id)) {
            items.push({
                value: currentAssignee.id,
                label: `${currentAssignee.name} (Nonaktif)`,
            });
        }

        return items;
    }, [options, currentAssignee]);

    const selectValue = value || UNASSIGNED_VALUE;

    return (
        <Field data-invalid={Boolean(error)} className={className}>
            <FieldLabel htmlFor={id} optional>
                Assignee / PIC
            </FieldLabel>
            <Select
                id={id}
                items={selectItems}
                value={selectValue}
                onValueChange={(val) => {
                    onChange(!val || val === UNASSIGNED_VALUE ? "" : val);
                }}
            >
                <SelectTrigger className={cn("!bg-canvas", error && "!border-danger")}>
                    <SelectValue placeholder="Pilih PIC..." />
                </SelectTrigger>
                <SelectContent className="font-sans">
                    <SelectGroup>
                        {selectItems.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                                {item.label}
                            </SelectItem>
                        ))}
                    </SelectGroup>
                </SelectContent>
            </Select>
            {error ? (
                <FieldError className="text-xs font-medium text-danger">
                    {error}
                </FieldError>
            ) : isAssignedOnly && !isEdit ? (
                <FieldDescription className="text-xs text-text-muted">
                    Otomatis ditugaskan ke akun Anda jika tidak diubah.
                </FieldDescription>
            ) : null}
        </Field>
    );
});

AssigneeSelectField.displayName = "AssigneeSelectField";
export default AssigneeSelectField;
