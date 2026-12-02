import { Head, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import type { PageProps } from '@/types';
import ProfileInformationCard from './Partials/ProfileInformationCard';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';

interface ProfileMeta {
    pending_email?: string | null;
    last_login_at?: string | null;
}

export default function ProfileEdit({
    profile,
}: PageProps<{ status?: string; profile?: ProfileMeta }>) {
    const { auth } = usePage<PageProps>().props;

    return (
        <DashboardLayout
            pageTitle="Profil Saya"
            pageDescription="Lihat detail identitas akun dan kelola kata sandi pribadi Anda."
        >
            <Head title="Profil Saya" />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                    <ProfileInformationCard
                        user={auth.user}
                        pendingEmail={profile?.pending_email}
                    />
                </div>

                <div className="lg:col-span-5">
                    <UpdatePasswordForm />
                </div>
            </div>
        </DashboardLayout>
    );
}
