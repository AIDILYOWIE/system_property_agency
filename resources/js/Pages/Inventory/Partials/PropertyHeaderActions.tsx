import { memo, useCallback, useEffect, useRef, useState } from "react";
import { Check, Edit2, Link as LinkIcon, RefreshCw } from "lucide-react";
import { Switch } from "@/Components/ui/switch";
import { useAccess } from "@/lib/access";
import { cn } from "@/lib/utils";

export interface PropertyHeaderActionsProps {
    isPublic: boolean;
    propertyStatus: string;
    listingTypeRaw: string;
    onToggleVisibility: (checked: boolean) => void;
    onEdit: () => void;
    onRelist: () => void;
    onCopySecretLink: () => Promise<boolean> | boolean;
}

const ACTION_BUTTON_BASE =
    "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md text-sm font-medium whitespace-nowrap transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

/**
 * Responsive header action bar for the Property Detail page.
 * Groups visibility state and primary/secondary actions on mobile (< 640px)
 * to prevent text wrapping and horizontal overflow.
 */
export const PropertyHeaderActions = memo(function PropertyHeaderActions({
    isPublic,
    propertyStatus,
    listingTypeRaw,
    onToggleVisibility,
    onEdit,
    onRelist,
    onCopySecretLink,
}: PropertyHeaderActionsProps) {
    const { can } = useAccess();
    const [copied, setCopied] = useState(false);
    const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const canToggleVisibility = can("inventory.toggle_visibility");
    const canEdit = can("inventory.edit");
    const canRelist =
        propertyStatus === "rented" &&
        listingTypeRaw === "rent" &&
        can("inventory.relist");
    const canCopyDossier = can("inventory.generate_dossier");

    const actionCount = [canEdit, canRelist, canCopyDossier].filter(Boolean).length;

    useEffect(() => {
        return () => {
            if (copiedTimerRef.current) {
                clearTimeout(copiedTimerRef.current);
            }
        };
    }, []);

    const handleCopyClick = useCallback(async () => {
        const success = await onCopySecretLink();
        if (!success) return;

        setCopied(true);
        if (copiedTimerRef.current) {
            clearTimeout(copiedTimerRef.current);
        }
        copiedTimerRef.current = setTimeout(() => {
            setCopied(false);
        }, 2000);
    }, [onCopySecretLink]);

    if (!canToggleVisibility && actionCount === 0) {
        return null;
    }

    return (
        <div className="w-full sm:w-auto flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
            {canToggleVisibility && (
                <div className="flex items-center justify-between gap-3 h-10 px-3 rounded-lg border border-border-base bg-surface sm:h-auto sm:px-0 sm:border-0 sm:bg-transparent sm:justify-start sm:gap-2 sm:mr-1">
                    <span className="text-sm font-medium text-text-secondary sm:hidden">
                        Visibility
                    </span>
                    <div className="flex items-center gap-2">
                        <span
                            className={cn(
                                "h-2 w-2 rounded-full transition-colors sm:hidden",
                                isPublic ? "bg-primary" : "bg-text-muted"
                            )}
                            aria-hidden="true"
                        />
                        <label
                            htmlFor="isPublic"
                            className={cn(
                                "text-sm font-semibold cursor-pointer select-none whitespace-nowrap sm:order-2",
                                isPublic ? "text-primary sm:text-text-primary" : "text-text-secondary sm:text-text-primary"
                            )}
                        >
                            {isPublic ? "Public" : "Draft"}
                        </label>
                        <Switch
                            id="isPublic"
                            checked={isPublic}
                            onCheckedChange={onToggleVisibility}
                            aria-label="Toggle property public visibility"
                            className="sm:order-1"
                        />
                    </div>
                </div>
            )}

            {actionCount > 0 && (
                <div
                    className={cn(
                        "w-full gap-2 sm:w-auto sm:flex sm:flex-wrap sm:items-center",
                        actionCount === 3 ? "grid grid-cols-2" : "flex items-center"
                    )}
                >
                    {canEdit && (
                        <button
                            type="button"
                            onClick={onEdit}
                            className={cn(
                                ACTION_BUTTON_BASE,
                                "bg-surface border border-border-base text-text-primary hover:bg-gray-50 sm:w-auto",
                                actionCount === 1 || (actionCount === 2 && !canCopyDossier)
                                    ? "flex-1 sm:flex-none"
                                    : actionCount === 3
                                      ? "w-full"
                                      : "shrink-0"
                            )}
                        >
                            <Edit2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                        </button>
                    )}

                    {canRelist && (
                        <button
                            type="button"
                            onClick={onRelist}
                            className={cn(
                                ACTION_BUTTON_BASE,
                                "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 sm:w-auto",
                                actionCount === 1 || (actionCount === 2 && !canCopyDossier)
                                    ? "flex-1 sm:flex-none"
                                    : actionCount === 3
                                      ? "w-full"
                                      : "shrink-0"
                            )}
                        >
                            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Re-list</span>
                        </button>
                    )}

                    {canCopyDossier && (
                        <button
                            type="button"
                            onClick={handleCopyClick}
                            className={cn(
                                ACTION_BUTTON_BASE,
                                "bg-primary text-white hover:bg-primary-hover sm:w-auto",
                                actionCount === 3 ? "col-span-2 w-full sm:col-span-1" : "flex-1 sm:flex-none"
                            )}
                        >
                            {copied ? (
                                <>
                                    <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>Copied!</span>
                                </>
                            ) : (
                                <>
                                    <LinkIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    <span>Copy Secret Link</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
});
