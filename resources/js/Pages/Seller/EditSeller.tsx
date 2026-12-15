import { useMemo } from "react";
import { Head } from "@inertiajs/react";
import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import type { AssigneeInfo, AssigneeOption } from "@/types";
import SellerForm, { type SellerFormState } from "./Partials/SellerForm";

interface EditSellerProps {
    seller: {
        id: string;
        name: string;
        phone: string;
        email?: string | null;
        source?: string | null;
        notes?: string | null;
        assigned_to_user_id?: string | null;
        assigned_user?: AssigneeInfo | null;
    };
    assigneeOptions?: AssigneeOption[];
}

export default function EditSeller({
    seller,
    assigneeOptions = [],
}: EditSellerProps) {
    const initialData = useMemo<Partial<SellerFormState>>(
        () => ({
            name: seller.name ?? "",
            phone: seller.phone ?? "",
            email: seller.email ?? "",
            source: (seller.source || "").trim().toLowerCase().replace(/\s+/g, "-"),
            notes: seller.notes ?? "",
            assigned_to_user_id: seller.assigned_to_user_id ?? "",
        }),
        [seller]
    );

    const actions = useMemo<ResourceAction[]>(
        () => [
            {
                kind: "cancel",
                label: "Cancel",
                href: route("seller.show", { seller: seller.id }),
            },
            {
                kind: "submit",
                label: "Save Changes",
                form: "seller-form",
            },
        ],
        [seller.id]
    );

    return (
        <ResourceLayout
            pageTitle="Edit Property Seller"
            pageDescription="Update property owner contact information and PIC assignment."
            actions={actions}
        >
            <Head title="Edit Seller" />
            <SellerForm
                formId="seller-form"
                initialData={initialData}
                isEdit={true}
                sellerId={seller.id}
                assigneeOptions={assigneeOptions}
                currentAssignee={seller.assigned_user ?? null}
            />
        </ResourceLayout>
    );
}
