import { Head, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import type { PageProps } from '@/types';
import ProfileInformationCard from './Partials/ProfileInformationCard';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import LogoutOtherDevicesCard from './Partials/LogoutOtherDevicesCard';

interface ProfileMeta {
    pending_email?: string | null;
    last_login_at?: string | null;
    last_login_ip?: string | null;
    active_sessions_count?: number;
}

export default function ProfileEdit({
    profile,
}: PageProps<{ status?: string; profile?: ProfileMeta }>) {
    const { auth } = usePage<PageProps>().props;

    return (
        <DashboardLayout
            pageTitle="Profil Saya"
            pageDescription="Lihat detail identitas akun dan kelola keamanan sesi Anda."
        >
            <Head title="Profil Saya" />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                    <ProfileInformationCard
                        user={auth.user}
                        pendingEmail={profile?.pending_email}
                    />
                </div>

                <div className="flex flex-col gap-6 lg:col-span-5">
                    <UpdatePasswordForm />
                    <LogoutOtherDevicesCard
                        lastLoginAt={profile?.last_login_at}
                        lastLoginIp={profile?.last_login_ip}
                        activeSessionsCount={profile?.active_sessions_count}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
