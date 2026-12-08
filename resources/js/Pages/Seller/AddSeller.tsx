import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import { Head } from "@inertiajs/react";
import type { AssigneeOption } from "@/types";
import SellerForm from "./Partials/SellerForm";

const ADD_SELLER_ACTIONS: ResourceAction[] = [
    {
        kind: "submit",
        label: "Save",
        form: "seller-form",
    },
];

export default function AddSeller({
    assigneeOptions = [],
}: {
    assigneeOptions?: AssigneeOption[];
}) {
    return (
        <ResourceLayout
            pageTitle="Add Property Seller"
            pageDescription="Register a new property owner into the Seller Pipeline."
            actions={ADD_SELLER_ACTIONS}
        >
            <Head title="Add Seller" />
            <SellerForm formId="seller-form" assigneeOptions={assigneeOptions} />
        </ResourceLayout>
    );
}
