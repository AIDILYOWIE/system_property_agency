import DashboardLayout from "@/Layouts/DashboardLayout";
import { Plus, Download } from "lucide-react";
import CustomerTable from "./_Partials/CustomerTable";
import { router } from "@inertiajs/react";
import { Can } from "@/lib/access";

export default function Customer({ customers }: { customers: any[] }) {
    return (
        <DashboardLayout
            pageTitle="Customers"
            pageDescription="Manage your CRM pipeline — track buyer leads, renters, and Open Slot partnership requests."
            action={
                <div className="flex gap-2">
                    <button className="btn btn-secondary">
                        <Download size={18} />
                        Export
                    </button>
                    <Can do="crm.create_manual">
                        <button
                            onClick={() => router.visit(route("customer.add"))}
                            className="btn btn-primary"
                        >
                            <Plus size={18} />
                            Add Customer
                        </button>
                    </Can>
                </div>
            }
        >
            <div className="flex flex-col h-full space-y-6 pt-2">
                <CustomerTable data={customers} />
            </div>
        </DashboardLayout>
    );
}
