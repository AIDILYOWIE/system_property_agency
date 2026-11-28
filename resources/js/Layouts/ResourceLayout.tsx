import {
    createContext,
    memo,
    useContext,
    useMemo,
    type FC,
    type ReactNode,
} from "react";
import { Link } from "@inertiajs/react";
import {
    Check,
    Download,
    Plus,
    Share,
    SlidersHorizontal,
    X,
    type LucideIcon,
} from "lucide-react";
import DashboardLayout from "@/Layouts/DashboardLayout";
import { DropdownMenuTrigger } from "@/Components/ui/dropdown-menu";
import { useAccess, type PermissionRule } from "@/lib/access";
import { cn } from "@/lib/utils";

// ─── Types ────────────────────────────────────────────────────────────────────

export type ResourceActionKind =
    | "create"
    | "export"
    | "draft"
    | "submit"
    | "cancel"
    | "primary"
    | "secondary";

export type ResourceActionPlacement =
    | "auto"
    | "header"
    | "header-desktop"
    | "toolbar-mobile"
    | "fab-mobile";

export interface ResourceAction {
    id?: string;
    kind?: ResourceActionKind;
    label: string | "Add";
    icon?: LucideIcon;
    strokeWidth?: number;
    href?: string;
    onClick?: () => void;
    permission?: PermissionRule;
    placement?: ResourceActionPlacement;
    mobileIconOnly?: boolean;
    type?: "button" | "submit";
    form?: string;
    name?: string;
    value?: string;
    formNoValidate?: boolean;
    disabled?: boolean;
    ariaLabel?: string;
}

export interface ResourceLayoutProps {
    children: ReactNode;
    pageTitle?: string;
    pageDescription?: string;
    /** Topbar right extra slots passed through to DashboardLayout */
    topbarActions?: ReactNode;
    badgeOverrides?: Record<string, number>;
    /** Shortcut for standard Create action (default placement: header desktop, FAB mobile) */
    createAction?: Omit<ResourceAction, "kind"> | false;
    /** Shortcut for standard Export action (default placement: header desktop, toolbar icon mobile) */
    exportAction?: Partial<Omit<ResourceAction, "kind">> | boolean;
    /** Custom ordered list of actions (e.g. draft + submit, cancel + save, etc.) */
    actions?: ResourceAction[];
    /** Optional wrapper classes for main content container */
    contentClassName?: string;
}

// ─── Centralized Action Placement & Design Policy ─────────────────────────────
// Single source of truth: ubah di sini untuk memindahkan posisi atau styling
// action secara serentak di seluruh page yang memakai ResourceLayout.

type ResolvedPlacement = Exclude<ResourceActionPlacement, "auto">;

interface ActionKindPolicy {
    defaultPlacement: ResolvedPlacement;
    variant: "primary" | "secondary";
    defaultIcon: LucideIcon;
    defaultStrokeWidth: number;
    defaultType: "button" | "submit";
    mobileIconOnly: boolean;
}

const ACTION_LAYOUT_POLICY: Record<ResourceActionKind, ActionKindPolicy> = {
    create: {
        defaultPlacement: "fab-mobile",
        variant: "primary",
        defaultIcon: Plus,
        defaultStrokeWidth: 2,
        defaultType: "button",
        mobileIconOnly: true,
    },
    export: {
        defaultPlacement: "toolbar-mobile",
        variant: "secondary",
        defaultIcon: Share,
        defaultStrokeWidth: 2,
        defaultType: "button",
        mobileIconOnly: true,
    },
    draft: {
        defaultPlacement: "fab-mobile",
        variant: "secondary",
        defaultIcon: Download,
        defaultStrokeWidth: 2,
        defaultType: "submit",
        mobileIconOnly: true,
    },
    submit: {
        defaultPlacement: "fab-mobile",
        variant: "primary",
        defaultIcon: Check,
        defaultStrokeWidth: 2.5,
        defaultType: "submit",
        mobileIconOnly: true,
    },
    cancel: {
        defaultPlacement: "fab-mobile",
        variant: "secondary",
        defaultIcon: X,
        defaultStrokeWidth: 2,
        defaultType: "button",
        mobileIconOnly: true,
    },
    primary: {
        defaultPlacement: "header",
        variant: "primary",
        defaultIcon: Check,
        defaultStrokeWidth: 2,
        defaultType: "button",
        mobileIconOnly: false,
    },
    secondary: {
        defaultPlacement: "header",
        variant: "secondary",
        defaultIcon: Share,
        defaultStrokeWidth: 2,
        defaultType: "button",
        mobileIconOnly: false,
    },
};

const VARIANT_CLASSES: Record<"primary" | "secondary", string> = {
    primary: "btn btn-primary",
    secondary: "btn btn-secondary",
};

interface ResolvedAction extends ResourceAction {
    resolvedKey: string;
    resolvedKind: ResourceActionKind;
    resolvedPlacement: ResolvedPlacement;
    resolvedVariant: "primary" | "secondary";
    ResolvedIcon: LucideIcon;
    resolvedStrokeWidth: number;
    resolvedType: "button" | "submit";
    resolvedMobileIconOnly: boolean;
}

function resolveAction(action: ResourceAction, index: number): ResolvedAction {
    const kind = action.kind ?? "secondary";
    const policy = ACTION_LAYOUT_POLICY[kind];
    const resolvedPlacement =
        !action.placement || action.placement === "auto"
            ? policy.defaultPlacement
            : action.placement;

    return {
        ...action,
        resolvedKey: action.id ?? `${kind}-${action.value ?? action.label}-${index}`,
        resolvedKind: kind,
        resolvedPlacement,
        resolvedVariant: policy.variant,
        ResolvedIcon: action.icon ?? policy.defaultIcon,
        resolvedStrokeWidth: action.strokeWidth ?? policy.defaultStrokeWidth,
        resolvedType: action.type ?? policy.defaultType,
        resolvedMobileIconOnly: action.mobileIconOnly ?? policy.mobileIconOnly,
    };
}

// ─── Shared Action Renderer ───────────────────────────────────────────────────

interface ActionButtonProps {
    action: ResolvedAction;
    surface: "header" | "toolbar-mobile" | "fab-mobile";
}

const ResourceActionButton: FC<ActionButtonProps> = memo(({ action, surface }) => {
    const {
        label,
        href,
        onClick,
        resolvedPlacement,
        resolvedVariant,
        ResolvedIcon,
        resolvedStrokeWidth,
        resolvedType,
        resolvedMobileIconOnly,
        form,
        name,
        value,
        formNoValidate,
        disabled,
        ariaLabel,
    } = action;

    const baseVariantClass = VARIANT_CLASSES[resolvedVariant];
    const iconSize = surface === "fab-mobile" ? 18 : surface === "toolbar-mobile" ? 18 : 16;

    const isIconOnly = surface !== "header" && resolvedMobileIconOnly;

    const surfaceClass =
        surface === "header"
            ? cn(
                  "whitespace-nowrap",
                  resolvedPlacement !== "header" && "hidden sm:inline-flex"
              )
            : surface === "toolbar-mobile"
              ? cn("whitespace-nowrap", isIconOnly && "px-3")
              : cn(
                    "rounded-full shadow-dropdown whitespace-nowrap",
                    isIconOnly ? "w-12 h-12 p-0 justify-center" : "px-4 py-3",
                    resolvedVariant === "primary" && "border border-primary-hover/20"
                );

    const accessibleLabel = isIconOnly ? (ariaLabel ?? label) : ariaLabel;
    const content = (
        <>
            <ResolvedIcon
                size={iconSize}
                strokeWidth={resolvedStrokeWidth}
                aria-hidden="true"
            />
            {!isIconOnly && <span>{label}</span>}
        </>
    );

    if (href && resolvedType !== "submit" && !onClick && !disabled) {
        return (
            <Link
                href={href}
                aria-label={accessibleLabel}
                title={isIconOnly ? label : undefined}
                className={cn(baseVariantClass, surfaceClass)}
            >
                {content}
            </Link>
        );
    }

    return (
        <button
            type={resolvedType}
            form={form}
            name={name}
            value={value}
            formNoValidate={formNoValidate || undefined}
            disabled={disabled}
            onClick={onClick}
            aria-label={accessibleLabel}
            title={isIconOnly ? label : undefined}
            className={cn(
                baseVariantClass,
                surfaceClass,
                disabled && "opacity-50 pointer-events-none"
            )}
        >
            {content}
        </button>
    );
});
ResourceActionButton.displayName = "ResourceActionButton";

// ─── Context for Toolbar Inline Actions ───────────────────────────────────────

const ResourceToolbarContext = createContext<readonly ResolvedAction[]>([]);

export interface ResourceToolbarProps {
    /** Search input element — renders inside responsive flex-1 container */
    search?: ReactNode;
    /** Filter trigger / controls — renders alongside mobile inline actions */
    filters?: ReactNode;
    /** Fallback custom toolbar children when search/filters split is not used */
    children?: ReactNode;
    className?: string;
}

const ResourceToolbar: FC<ResourceToolbarProps> = memo(({
    search,
    filters,
    children,
    className,
}) => {
    const toolbarActions = useContext(ResourceToolbarContext);

    const mobileInlineActions =
        toolbarActions.length > 0 ? (
            <div className="flex items-center gap-2 sm:hidden flex-shrink-0">
                {toolbarActions.map((action) => (
                    <ResourceActionButton
                        key={action.resolvedKey}
                        action={action}
                        surface="toolbar-mobile"
                    />
                ))}
            </div>
        ) : null;

    const hasStructuredSlots = search !== undefined || filters !== undefined;

    return (
        <div
            className={cn(
                "flex items-center justify-between sm:justify-start gap-2 w-full",
                className
            )}
        >
            {hasStructuredSlots ? (
                <>
                    {search !== undefined && (
                        <div className="relative flex-1 min-w-0 sm:max-w-xs">
                            {search}
                        </div>
                    )}

                    {(filters !== undefined || mobileInlineActions !== null) && (
                        <div className="flex items-center gap-2 flex-shrink-0">
                            {filters}
                            {mobileInlineActions}
                        </div>
                    )}
                </>
            ) : (
                <>
                    {children}
                    {mobileInlineActions}
                </>
            )}
        </div>
    );
});
ResourceToolbar.displayName = "ResourceLayout.Toolbar";

export interface ResourceFilterTriggerProps {
    activeCount?: number;
    ariaLabel?: string;
    className?: string;
}

const ResourceFilterTrigger: FC<ResourceFilterTriggerProps> = memo(({
    activeCount = 0,
    ariaLabel = "Filters",
    className,
}) => (
    <DropdownMenuTrigger
        aria-label={ariaLabel}
        title="Filters"
        className={cn(
            "flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-3 text-sm font-medium rounded-lg transition-colors flex-shrink-0 outline-none border !bg-white border-border-base text-text-secondary hover:bg-canvas hover:text-text-primary",
            className
        )}
    >
        <SlidersHorizontal size={18} aria-hidden="true" />
        {activeCount > 0 && (
            <span className="bg-primary text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center leading-none font-mono tabular-nums">
                {activeCount}
            </span>
        )}
    </DropdownMenuTrigger>
));
ResourceFilterTrigger.displayName = "ResourceLayout.FilterTrigger";

// ─── Main ResourceLayout Component ────────────────────────────────────────────

interface ResourceLayoutCompound extends FC<ResourceLayoutProps> {
    Toolbar: typeof ResourceToolbar;
    FilterTrigger: typeof ResourceFilterTrigger;
}

const ResourceLayoutBase: FC<ResourceLayoutProps> = ({
    children,
    pageTitle,
    pageDescription,
    topbarActions,
    badgeOverrides,
    createAction,
    exportAction,
    actions,
    contentClassName,
}) => {
    const { can } = useAccess();

    const resolvedActions = useMemo(() => {
        const list: ResourceAction[] = [];

        if (exportAction) {
            const config = typeof exportAction === "object" ? exportAction : {};
            list.push({
                label: config.label ?? "Export",
                ...config,
                kind: "export",
            });
        }

        if (actions?.length) {
            list.push(...actions);
        }

        if (createAction) {
            list.push({
                ...createAction,
                kind: "create",
            });
        }

        return list
            .filter((item) => !item.permission || can(item.permission))
            .map(resolveAction);
    }, [actions, can, createAction, exportAction]);

    const { headerActions, toolbarMobileActions, fabMobileActions, hasMobileHeaderAction } =
        useMemo(() => {
            const toolbar: ResolvedAction[] = [];
            const fab: ResolvedAction[] = [];
            let mobileHeader = false;

            for (const item of resolvedActions) {
                if (item.resolvedPlacement === "header") {
                    mobileHeader = true;
                } else if (item.resolvedPlacement === "toolbar-mobile") {
                    toolbar.push(item);
                } else if (item.resolvedPlacement === "fab-mobile") {
                    fab.push(item);
                }
            }

            return {
                headerActions: resolvedActions,
                toolbarMobileActions: toolbar,
                fabMobileActions: fab,
                hasMobileHeaderAction: mobileHeader,
            };
        }, [resolvedActions]);

    const headerActionSlot =
        headerActions.length > 0 ? (
            <div className="flex items-center gap-2">
                {headerActions.map((action) => (
                    <ResourceActionButton
                        key={action.resolvedKey}
                        action={action}
                        surface="header"
                    />
                ))}
            </div>
        ) : undefined;

    return (
        <ResourceToolbarContext.Provider value={toolbarMobileActions}>
            <DashboardLayout
                pageTitle={pageTitle}
                pageDescription={pageDescription}
                actions={topbarActions}
                badgeOverrides={badgeOverrides}
                action={headerActionSlot}
                hideActionOnMobile={headerActions.length > 0 && !hasMobileHeaderAction}
            >
                <div
                    className={cn(
                        contentClassName,
                        fabMobileActions.length > 0 && "pb-24 sm:pb-0"
                    )}
                >
                    {children}
                </div>

                {fabMobileActions.length > 0 && (
                    <div
                        className="fixed bottom-6 right-4 z-10 flex items-center gap-2 sm:hidden"
                        role="group"
                        aria-label="Page actions"
                    >
                        {fabMobileActions.map((action) => (
                            <ResourceActionButton
                                key={action.resolvedKey}
                                action={action}
                                surface="fab-mobile"
                            />
                        ))}
                    </div>
                )}
            </DashboardLayout>
        </ResourceToolbarContext.Provider>
    );
};

const ResourceLayout: ResourceLayoutCompound = Object.assign(ResourceLayoutBase, {
    Toolbar: ResourceToolbar,
    FilterTrigger: ResourceFilterTrigger,
});

export default ResourceLayout;
