"use client";

import ResourceLayout, { type ResourceAction } from "@/Layouts/ResourceLayout";
import type { AssigneeOption } from "@/types";
import InventoryForm from "./Partials/InventoryForm";

const EDIT_INVENTORY_ACTIONS: ResourceAction[] = [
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

export default function EditInventory({
    property,
    facilitiesMaster,
    assigneeOptions = [],
}: {
    property: any;
    facilitiesMaster: any[];
    assigneeOptions?: AssigneeOption[];
}) {

    const mappedInitialData = {
        id: property.id,
        title: property.title,
        location: property.location,
        full_address: property.full_address,
        description: property.description,
        price: property.price?.toString() ?? "",
        currency: property.currency,
        landSize: property.specification?.land_size?.toString() ?? "",
        buildingSize: property.specification?.building_size?.toString() ?? "",
        bedrooms: property.specification?.bedrooms?.toString() ?? "",
        bathrooms: property.specification?.bathrooms?.toString() ?? "",
        listingType: (property.listingType === "For Sale" ? "sale" : "rent") as any,
        category: (property.category?.toLowerCase().replace(/ /g, "_") || "") as any,
        titleStatus: (property.dossier?.tenure?.toLowerCase().includes("leasehold") ? "leasehold" : "freehold") as any,
        leaseholdYears: property.dossier?.tenure?.replace(/[^0-9]/g, "") ?? "",
        projectedRoi: property.dossier?.roi ? property.dossier.roi.toString() : "",
        zoning: (property.dossier?.zoning?.toLowerCase().includes("yellow") ? "yellow"
            : property.dossier?.zoning?.toLowerCase().includes("commercial") ? "commercial"
                : property.dossier?.zoning?.toLowerCase().includes("green") ? "green"
                    : property.dossier?.zoning?.toLowerCase().includes("pink") ? "pink" : "") as any,
        images: property.images || [],
        marketing_start_date: property.marketing_start_date,
        social_media_1: property.social_media_1,
        social_media_2: property.social_media_2,
        facilities: property.facilities ? Object.values(property.facilities).flat().map((f: any) => f.id) : [],
        rent_period: (property.rental?.rent_period === "yearly" ? "yearly" : "monthly") as "monthly" | "yearly",
        min_lease_duration: property.rental?.min_lease_duration != null
            ? property.rental.min_lease_duration.toString()
            : "",
        assigned_to_user_id: property.assigned_to_user_id ?? "",
        assignee: property.assignee ?? null,
    };

    return (
        <ResourceLayout
            pageTitle="Edit Property"
            pageDescription="Update the details of your property listing."
            actions={EDIT_INVENTORY_ACTIONS}
        >
            <InventoryForm
                initialData={mappedInitialData}
                isEdit={true}
                propertyId={property.id}
                facilitiesMaster={facilitiesMaster}
                assigneeOptions={assigneeOptions}
            />
        </ResourceLayout>
    );
}
