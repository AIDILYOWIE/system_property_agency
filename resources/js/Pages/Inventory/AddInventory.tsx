"use client";

import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import InventoryForm from "./Partials/InventoryForm";

const ADD_INVENTORY_ACTIONS: ResourceAction[] = [
    {
        kind: "draft",
        label: "Save as Draft",
        form: "inventory-form",
        name: "action_type",
        value: "draft",
        formNoValidate: true,
    },
    {
        kind: "submit",
        label: "Publish",
        form: "inventory-form",
        name: "action_type",
        value: "publish",
    },
];

export default function AddInventory({ facilitiesMaster, seller_id }: { facilitiesMaster: any[]; seller_id?: string }) {
    return (
        <ResourceLayout
            pageTitle="Add New Property"
            pageDescription="Fill in the details to list a new property in your inventory."
            actions={ADD_INVENTORY_ACTIONS}
        >
            <InventoryForm facilitiesMaster={facilitiesMaster} sellerId={seller_id} />
        </ResourceLayout>
    );
}
