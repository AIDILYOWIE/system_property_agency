import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import { Head } from "@inertiajs/react";
import SellerForm from "./Partials/SellerForm";

const ADD_SELLER_ACTIONS: ResourceAction[] = [
    {
        kind: "submit",
        label: "Save",
        form: "seller-form",
    },
];

export default function AddSeller() {
    return (
        <ResourceLayout
            pageTitle="Add Property Seller"
            pageDescription="Register a new property owner into the Seller Pipeline."
            actions={ADD_SELLER_ACTIONS}
        >
            <Head title="Add Seller" />
            <SellerForm formId="seller-form" />
        </ResourceLayout>
    );
}
