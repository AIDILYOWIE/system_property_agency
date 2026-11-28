import ResourceLayout from "@/Layouts/ResourceLayout";
import SellerTable from "./Partials/SellerTable";
import { type SellerData } from "./Partials/SellerColumn";

export default function Seller({ sellers }: { sellers: SellerData[] }) {
    return (
        <ResourceLayout
            pageTitle="Seller Pipeline"
            pageDescription="Manage your property owners pipeline — track incoming leads, properties, and verification process."
            exportAction
            createAction={{
                label: "Add Seller",
                permission: "seller.create_contact",
                href: route("seller.create"),
            }}
            contentClassName="flex flex-col space-y-4 sm:space-y-6 pt-1 sm:pt-2"
        >
            <SellerTable data={sellers} />
        </ResourceLayout>
    );
}
