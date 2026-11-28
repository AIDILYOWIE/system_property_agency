import ResourceLayout from "@/Layouts/ResourceLayout";
import InventoryTable from "./Partials/InventoryTable";

export default function Inventory({ properties, filters }: { properties: any; filters: any }) {
    return (
        <ResourceLayout
            pageTitle="Inventory"
            pageDescription="Track property listings, monitor performance, and spot stale inventory."
            exportAction
            createAction={{
                label: "Add",
                permission: "inventory.create",
                href: route("inventory.add"),
            }}
            contentClassName="flex flex-col space-y-4 sm:space-y-6 pt-1 sm:pt-2"
        >
            <InventoryTable properties={properties} initialFilters={filters} />
        </ResourceLayout>
    );
}
