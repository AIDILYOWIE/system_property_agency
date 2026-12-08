import { cn } from "@/lib/utils"

export default function SectionCard({
    icon,
    title,
    subtitle,
    action,
    children,
    className,
    dark = false,
}: {
    icon?: React.ReactNode
    title?: string
    subtitle?: string
    action?: React.ReactNode
    children: React.ReactNode
    className?: string
    dark?: boolean
}) {
    const hasHeader = Boolean(title || subtitle || action)

    return (
        <div
            className={cn(
                "rounded-2xl p-4 sm:p-6 border",
                dark
                    ? "bg-primary border-primary/20 relative overflow-hidden"
                    : "bg-white border-border-base shadow-card",
                className
            )}
        >
            {dark && (
                <div className="absolute inset-0 opacity-10 pointer-events-none"
                    style={{
                        backgroundImage:
                            "repeating-radial-gradient(circle at 50% 50%, transparent 0, transparent 20px, rgba(255,255,255,0.05) 21px, rgba(255,255,255,0.05) 40px)",
                    }}
                />
            )}
            <div className={cn("relative z-10", dark ? "text-white" : "")}>
                {hasHeader && (
                    <div
                        className={cn(
                            "mb-5 flex justify-between gap-3",
                            !subtitle && !action ? "items-center" : "items-start"
                        )}
                    >
                        <div className="min-w-0">
                            {title && (
                                <h2
                                    className={cn(
                                        "text-base font-bold flex items-center gap-2",
                                        dark ? "text-white" : "text-text-primary"
                                    )}
                                >
                                    {icon && (
                                        <span
                                            className={cn(
                                                "flex-shrink-0",
                                                dark ? "text-white/80" : "text-primary"
                                            )}
                                        >
                                            {icon}
                                        </span>
                                    )}
                                    <span className="truncate">{title}</span>
                                </h2>
                            )}
                            {subtitle && (
                                <p
                                    className={cn(
                                        "text-xs mt-1",
                                        dark ? "text-white/70" : "text-text-muted"
                                    )}
                                >
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {action && <div className="flex-shrink-0">{action}</div>}
                    </div>
                )}
                {children}
            </div>
        </div>
    )
}