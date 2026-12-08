import { memo, useCallback, useContext, useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "@/Components/ui/toast";
import { ALL_LUCIDE_ICONS } from "@/Components/icons";
import { DataTable } from "@/Components/ui/data-table";
import { CreatableSelect } from "@/Components/ui/creatable-select";
import { Input } from "@/Components/ui/input";
import {
    DynamicIcon,
    FacilitiesContext,
    Facility,
    FacilityActionsMenu,
    getColumns,
} from "./column";

const FacilityMobileCard = memo(function FacilityMobileCard({
    facility,
}: {
    facility: Facility;
}) {
    const {
        editId,
        form,
        setForm,
        existingCategories,
        iconOptions,
        handleSave,
        resetForm,
    } = useContext(FacilitiesContext);

    const isEditing = editId === facility.id || facility.id === -1;

    if (isEditing) {
        return (
            <div className="p-4 bg-canvas/60 flex flex-col gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    {facility.id === -1 ? "Tambah Fasilitas Baru" : "Edit Fasilitas"}
                </p>

                <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-text-primary">
                        Category
                    </label>
                    <CreatableSelect
                        value={form.category}
                        onChange={(val) =>
                            setForm((prev: any) => ({ ...prev, category: val }))
                        }
                        options={existingCategories}
                        placeholder="Select or Create..."
                        onCreateOption={(val) =>
                            setForm((prev: any) => ({ ...prev, category: val }))
                        }
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-text-primary">
                        Facility Name
                    </label>
                    <Input
                        className="!bg-white w-full"
                        placeholder="e.g. AC, Kolam Renang"
                        value={form.name}
                        onChange={(e: any) =>
                            setForm((prev: any) => ({ ...prev, name: e.target.value }))
                        }
                    />
                </div>

                <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-text-primary">
                        Icon (Lucide Name)
                    </label>
                    <CreatableSelect
                        value={form.icon_name}
                        onChange={(val) =>
                            setForm((prev: any) => ({ ...prev, icon_name: val }))
                        }
                        options={iconOptions}
                        placeholder="Lucide Icon..."
                        onCreateOption={(val) =>
                            setForm((prev: any) => ({ ...prev, icon_name: val }))
                        }
                    />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={resetForm}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-text-primary bg-white border border-border-base rounded-lg hover:bg-canvas transition-colors cursor-pointer"
                    >
                        <X size={14} />
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover transition-colors cursor-pointer"
                    >
                        <Check size={14} />
                        Simpan
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between gap-3 p-4 sm:px-5 sm:py-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center flex-shrink-0">
                    <DynamicIcon name={facility.icon_name} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text-primary truncate">
                        {facility.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-canvas text-text-muted border border-border-base">
                            {facility.category}
                        </span>

                    </div>
                </div>
            </div>

            <div className="flex-shrink-0">
                <FacilityActionsMenu facility={facility} />
            </div>
        </div>
    );
});

export default function FacilitiesManager({ facilities }: { facilities: Facility[] }) {
    const [isAdding, setIsAdding] = useState(false);
    const [editId, setEditId] = useState<number | null>(null);

    const [form, setForm] = useState({
        category: "",
        name: "",
        icon_name: ""
    });

    const resetForm = useCallback(() => {
        setForm({
            category: "",
            name: "",
            icon_name: ""
        });
        setIsAdding(false);
        setEditId(null);
    }, []);

    const handleSave = useCallback(() => {
        if (!form.category || !form.name || !form.icon_name) {
            toast.add({
                title: "Error",
                description: "Isi semua kolom yang diperlukan.",
                type: "error"
            });
            return;
        }

        if (editId) {
            router.put(route('settings.facilities.update', editId), form, {
                onSuccess: () => resetForm(),
            });
        } else {
            router.post(route('settings.facilities.store'), form, {
                onSuccess: () => resetForm(),
            });
        }
    }, [editId, form, resetForm]);

    const handleDelete = useCallback((id: number) => {
        if (confirm("Apakah Anda yakin ingin menghapus fasilitas ini?")) {
            router.delete(route('settings.facilities.destroy', id));
        }
    }, []);

    const handleStartAdd = useCallback(() => {
        setIsAdding(true);
        setForm({ category: "", name: "", icon_name: "" });
        setEditId(null);
    }, []);

    const existingCategories = useMemo(
        () =>
            Array.from(new Set(facilities.map((f) => f.category))).map((cat) => ({
                label: cat,
                value: cat,
            })),
        [facilities]
    );
    const iconOptions = useMemo(() => [...ALL_LUCIDE_ICONS], []);

    const tableData = useMemo(() => {
        return isAdding
            ? [{ id: -1, category: "", name: "", icon_name: "" } as Facility, ...facilities]
            : facilities;
    }, [isAdding, facilities]);

    const columns = useMemo(() => getColumns(), []);

    const contextValue = useMemo(
        () => ({
            editId,
            form,
            setForm,
            existingCategories,
            iconOptions,
            handleSave,
            resetForm,
            setIsAdding,
            setEditId,
            handleDelete,
        }),
        [
            editId,
            form,
            existingCategories,
            iconOptions,
            handleSave,
            resetForm,
            handleDelete,
        ]
    );

    const renderMobileCard = useCallback(
        (facility: Facility) => <FacilityMobileCard facility={facility} />,
        []
    );

    return (
        <FacilitiesContext.Provider value={contextValue}>
            <div className="bg-white p-4 sm:p-6 border border-border-base shadow-card rounded-2xl">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-text-primary">
                        Daftar Fasilitas
                    </h2>
                    {!isAdding && !editId && (
                        <button
                            type="button"
                            onClick={handleStartAdd}
                            className="btn btn-primary text-xs sm:text-sm flex items-center gap-1.5"
                        >
                            <Plus className="w-4 h-4" /> Add
                        </button>
                    )}
                </div>

                <DataTable
                    columns={columns}
                    data={tableData}
                    mobileBreakpoint="lg"
                    renderMobileCard={renderMobileCard}
                />
            </div>
        </FacilitiesContext.Provider>
    );
}
