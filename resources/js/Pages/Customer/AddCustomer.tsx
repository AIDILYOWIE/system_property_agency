"use client";

import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import type { AssigneeOption } from "@/types";
import CustomerForm from "./_Partials/CustomerForm";

const ADD_CUSTOMER_ACTIONS: ResourceAction[] = [
    {
        kind: "submit",
        label: "Save",
        form: "customer-form",
    },
];

export default function AddCustomer({
    properties,
    assigneeOptions = [],
}: {
    properties: any[];
    assigneeOptions?: AssigneeOption[];
}) {
    return (
        <ResourceLayout
            pageTitle="Add New Customer"
            pageDescription="Register a new customer and assign them to the correct CRM pipeline."
            actions={ADD_CUSTOMER_ACTIONS}
        >
            <CustomerForm
                properties={properties}
                formId="customer-form"
                assigneeOptions={assigneeOptions}
            />
        </ResourceLayout>
    );
}
