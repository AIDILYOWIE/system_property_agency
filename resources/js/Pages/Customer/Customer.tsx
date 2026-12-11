import ResourceLayout from "@/Layouts/ResourceLayout";
import type { AssigneeOption } from "@/types";
import CustomerTable from "./_Partials/CustomerTable";

export default function Customer({
    customers,
    assigneeOptions = [],
}: {
    customers: any[];
    assigneeOptions?: AssigneeOption[];
}) {
    return (
        <ResourceLayout
            pageTitle="Customers"
            pageDescription="Manage your CRM pipeline — track buyer leads, renters, and Open Slot partnership requests."
            exportAction
            createAction={{
                label: "Add Customer",
                permission: "crm.create_manual",
                href: route("customer.add"),
            }}
            contentClassName="flex flex-col space-y-4 sm:space-y-6 pt-1 sm:pt-2"
        >
            <CustomerTable data={customers} assigneeOptions={assigneeOptions} />
        </ResourceLayout>
    );
}
