import { memo, type PropsWithChildren } from 'react';
import { ShieldCheck } from 'lucide-react';

interface GuestLayoutProps extends PropsWithChildren {
    title?: string;
    subtitle?: string;
}

const GuestLayout = memo(({ children, title, subtitle }: GuestLayoutProps) => {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-canvas px-4 py-8 font-sans">
            <div className="w-full max-w-[420px]">

                {/* Card Surface — DESIGN.md: pure white, 1px hairline border, rounded-xl, no heavy dark shadow */}
                <div className="bg-surface border border-border-base rounded-xl p-6 sm:p-8 shadow-card">
                    {(title || subtitle) && (
                        <div className="mb-6">
                            {title && (
                                <h1 className="text-xl font-semibold text-text-primary tracking-tight">
                                    {title}
                                </h1>
                            )}
                            {subtitle && (
                                <p className="text-sm text-text-secondary mt-1">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    )}

                    {children}
                </div>

                <p className="text-center text-xs text-text-muted mt-6">
                    Portal internal tertutup · Aidil Property Signature
                </p>
            </div>
        </div>
    );
});

GuestLayout.displayName = 'GuestLayout';
export default GuestLayout;
