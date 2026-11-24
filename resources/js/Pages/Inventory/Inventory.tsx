import DashboardLayout from "@/Layouts/DashboardLayout";
import { Plus, Share } from "lucide-react";
import InventoryTable from "./Partials/InventoryTable";
import { router } from "@inertiajs/react";
import { Can } from "@/lib/access";

export default function Inventory({ properties, filters }: { properties: any; filters: any }) {
    return (
        <DashboardLayout
            pageTitle="Inventory"
            pageDescription="Manage your property listings, track stale properties, and monitor performance."
            action={
                <div className="flex gap-2">
                    <button className="btn btn-secondary">
                        <Share size={18} />
                        Export
                    </button>
                    <Can do="inventory.create">
                        <button onClick={() => router.visit(route("inventory.add"))} className="btn btn-primary">
                            <Plus size={18} />
                            Add Property
                        </button>
                    </Can>
                </div>
            }
        >
            <div className="flex flex-col h-full space-y-6 pt-2">
                <InventoryTable properties={properties} initialFilters={filters} />
            </div>
        </DashboardLayout>
    );
}
