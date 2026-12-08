import { type FC, type ReactNode, memo, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import type { PageProps } from '@/types';
import { SidebarProvider } from '@/contexts/SidebarContext';
import Sidebar, { MobileMenuButton, NotificationBell } from '@/Components/Sidebar';
import { Search, AlertTriangle } from 'lucide-react';
import { Toaster, toast } from '@/Components/ui/toast';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardLayoutProps {
    children: ReactNode;
    /** Page title shown in the topbar */
    pageTitle?: string;
    /** Optional subtitle / breadcrumb description */
    pageDescription?: string;
    /** Optional CTA actions rendered right side of topbar */
    actions?: ReactNode;
    /** Live badge overrides keyed by nav item key */
    badgeOverrides?: Record<string, number>;
    /** Optional action button */
    action?: ReactNode;
    /** Hide header action slot below sm breakpoint when actions move to a mobile floating bar */
    hideActionOnMobile?: boolean;
}

// ─── Topbar ───────────────────────────────────────────────────────────────────

interface TopbarProps {
    pageTitle?: string;
    pageDescription?: string;
    actions?: ReactNode;
}

const Topbar: FC<TopbarProps> = memo(({ pageTitle, pageDescription, actions }) => {
    const { auth } = usePage<PageProps>().props;

    return (
        <header
            className="sticky top-0 z-header h-14 flex items-center justify-between
                       bg-surface/90 backdrop-blur-sm border-b border-border-base
                       px-5 gap-4 flex-shrink-0"
        >
            {/* Left: Hamburger (mobile) + Title */}
            <MobileMenuButton />

            {/* Center: Search bar */}
            <div className="flex-1 max-w-xs hidden md:flex">
                <div className="relative w-full">
                    <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
                        aria-hidden="true"
                    />
                    <input
                        type="search"
                        placeholder="Search..."
                        className="w-full pl-8 pr-4 py-1.5 text-sm bg-canvas border border-border-base
                                   rounded-md placeholder:text-text-muted
                                   focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20
                                   transition-colors duration-150"
                        aria-label="Search"
                    />
                </div>
            </div>

            {/* Right: Actions + Bell + User */}
            <div className="flex items-center gap-2 flex-shrink-0">
                {actions && (
                    <div className="flex items-center gap-2">
                        {actions}
                    </div>
                )}

                <NotificationBell count={0} />

                {/* User avatar & role badge (desktop topbar) */}
                <Link
                    href={route('profile.edit')}
                    className="hidden sm:flex items-center gap-2.5 pl-3 pr-2 py-1 border-l border-border-base ml-1 rounded-r-lg hover:bg-canvas transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    aria-label={`Buka Profil Saya: ${auth?.user?.name ?? 'User'}`}
                >
                    <div
                        className="w-7 h-7 rounded-full bg-primary-light text-primary
                                   flex items-center justify-center text-xs font-bold select-none"
                        aria-hidden="true"
                    >
                        {auth?.user?.name?.[0]?.toUpperCase() ?? 'U'}
                    </div>
                    <div className="hidden lg:flex flex-col leading-tight">
                        <span className="text-xs font-semibold text-text-primary">
                            {auth?.user?.name ?? 'User'}
                        </span>
                        {auth?.user?.role?.name && (
                            <span className="text-[10px] font-medium text-text-muted">
                                {auth.user.role.name}
                            </span>
                        )}
                    </div>
                </Link>
            </div>
        </header>
    );
});
Topbar.displayName = 'Topbar';

// ─── DashboardLayout ──────────────────────────────────────────────────────────

const DashboardLayoutInner: FC<DashboardLayoutProps> = ({
    children,
    pageTitle,
    pageDescription,
    actions,
    badgeOverrides = {},
    action,
    hideActionOnMobile = false,
}) => {
    const { flash, auth } = usePage<PageProps>().props as any;
    const showUnverifiedEmailBanner = Boolean(auth?.user && !auth.user.email_verified_at);

    useEffect(() => {
        if (flash?.success) {
            toast.add({
                title: 'Success',
                description: flash.success,
                type: 'success',
                // Assumes toast supports 'type' or just standard notification style
            });
        }
        if (flash?.error) {
            toast.add({
                title: 'Error',
                description: flash.error,
                type: 'error',
            });
        }
        
    }, [flash]);

    return (
        <div className="flex h-screen overflow-hidden bg-canvas font-sans">
            {/* ── Sidebar ──────────────────────────────────────────── */}
            <Sidebar badgeOverrides={badgeOverrides} />

            {/* ── Main Column ──────────────────────────────────────── */}
            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
                {/* Topbar */}
                <Topbar
                    pageTitle={pageTitle}
                    pageDescription={pageDescription}
                    actions={actions}
                />

                {/* Page content */}
                <main
                    className="flex-1 overflow-y-auto p-4 sm:p-5 lg:p-6"
                    id="main-content"
                    tabIndex={-1}
                >
                    {showUnverifiedEmailBanner && (
                        <div
                            role="status"
                            className="mb-4 flex items-center gap-2.5 rounded-xl border border-warning/30 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800"
                        >
                            <AlertTriangle size={15} className="text-warning flex-shrink-0" aria-hidden="true" />
                            <span>
                                Email Anda belum terverifikasi. Hubungi Owner jika email salah.
                            </span>
                        </div>
                    )}

                    {/* ── Page Header ─────────────────────────────────────── */}
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-col gap-1">
                            <h1 className="text-2xl font-bold text-text-primary tracking-tight" style={{ letterSpacing: '-0.02em' }}>
                                {pageTitle}
                            </h1>
                            <p className="text-sm text-text-muted">
                                {pageDescription}
                            </p>
                        </div>
                        {action && (
                            <div className={hideActionOnMobile ? 'hidden sm:block flex-shrink-0' : 'flex-shrink-0'}>
                                {action}
                            </div>
                        )}
                    </div>
                    {children}
                </main>
            </div>
            <Toaster />
        </div>
    );
};

// ─── Exported wrapper with Provider ──────────────────────────────────────────

const DashboardLayout: FC<DashboardLayoutProps> = (props) => (
    <SidebarProvider>
        <DashboardLayoutInner {...props} />
    </SidebarProvider>
);

export default DashboardLayout;
