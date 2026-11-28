"use client";

import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import { useMemo } from "react";
import CustomerForm, { type FormState } from "./_Partials/CustomerForm";
import { type PropertyItem } from "@/Components/SelectSearch";

export default function EditCustomer({ customer, properties }: { customer: any, properties: PropertyItem[] }) {

    const initialData = useMemo<Partial<FormState>>(() => {
        return {
            fullName: customer.name,
            phone: customer.phone,
            email: customer.email || "",
            source: (customer.source || "").toLowerCase().replace(/\s+/g, '-'), // Basic normalization for select
            note: customer.notes || "",
            property_ids: customer.properties?.map((p: any) => p.id) || [],
        };
    }, [customer]);

    const actions = useMemo<ResourceAction[]>(
        () => [
            {
                kind: "cancel",
                label: "Cancel",
                href: `/customer/detail/${customer.id}`,
            },
            {
                kind: "submit",
                label: "Save Changes",
                form: "customer-form",
            },
        ],
        [customer.id]
    );

    return (
        <ResourceLayout
            pageTitle="Edit Customer"
            pageDescription="Update customer contact information and profile data."
            actions={actions}
        >
            <CustomerForm
                initialData={initialData}
                isEdit={true}
                formId="customer-form"
                customerId={customer.id}
                properties={properties}
                customerProperties={customer.properties}
            />
        </ResourceLayout>
    );
}
