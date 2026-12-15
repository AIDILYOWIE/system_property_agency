import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { router } from "@inertiajs/react";
import {
    AlertTriangle,
    ArrowRightLeft,
    Building2,
    Check,
    CheckCircle2,
    Loader2,
    Target,
    UserCheck,
    Users,
    UserX,
    X,
} from "lucide-react";
import { Button } from "@/Components/ui/button";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from "@/Components/ui/drawer";
import { Field, FieldDescription, FieldLabel } from "@/Components/ui/field";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import { Switch } from "@/Components/ui/switch";
import { toast } from "@/Components/ui/toast";
import { cn } from "@/lib/utils";
import type { AppUser, UserAssignedCounts } from "./column";

// ─── Types & Constants ────────────────────────────────────────────────────────

export type ReassignCategory = "properties" | "sellers" | "customers" | "inquiries";
export type ReassignIntent = "transfer" | "suspend";

interface Props {
    open: boolean;
    user: AppUser | null;
    users: AppUser[];
    initialIntent?: ReassignIntent;
    onClose: () => void;
}

const EMPTY_COUNTS: UserAssignedCounts = {
    properties: 0,
    sellers: 0,
    customers: 0,
    inquiries: 0,
    total: 0,
};

const CATEGORY_META: {
    key: ReassignCategory;
    label: string;
    hint: string;
    icon: typeof Building2;
}[] = [
    { key: "properties", label: "Properti", hint: "Listing & pra-listing", icon: Building2 },
    { key: "sellers", label: "Seller", hint: "Pemilik properti", icon: UserCheck },
    { key: "customers", label: "Customer", hint: "Kontak buyer/renter", icon: Users },
    { key: "inquiries", label: "Inquiry", hint: "Prospek pipeline aktif", icon: Target },
];

// ─── Component ────────────────────────────────────────────────────────────────

const BulkReassignModal = memo(function BulkReassignModal({
    open,
    user,
    users,
    initialIntent = "transfer",
    onClose,
}: Props) {
    const [counts, setCounts] = useState<UserAssignedCounts>(
        user?.assigned_counts ?? EMPTY_COUNTS,
    );
    const [loadingCounts, setLoadingCounts] = useState(false);
    const [selectedCategories, setSelectedCategories] = useState<ReassignCategory[]>([]);
    const [targetUserId, setTargetUserId] = useState("");
    const [suspendSource, setSuspendSource] = useState(initialIntent === "suspend");
    const [submitting, setSubmitting] = useState(false);
    const [step, setStep] = useState<"form" | "confirm-suspend">("form");
    const [suspending, setSuspending] = useState(false);

    const canSuspendSource = Boolean(
        user && !user.role?.is_system && user.status === "active",
    );

    const resolveDefaultCategories = useCallback(
        (nextCounts: UserAssignedCounts): ReassignCategory[] => {
            const nonEmpty = CATEGORY_META.filter((c) => nextCounts[c.key] > 0).map((c) => c.key);
            return nonEmpty.length > 0 ? nonEmpty : CATEGORY_META.map((c) => c.key);
        },
        [],
    );

    // Sync local state cleanly whenever drawer opens for a user
    useEffect(() => {
        if (!open || !user) return;

        const baseCounts = user.assigned_counts ?? EMPTY_COUNTS;
        setCounts(baseCounts);
        setSelectedCategories(resolveDefaultCategories(baseCounts));
        setTargetUserId("");
        setSuspendSource(initialIntent === "suspend" && canSuspendSource);
        setSubmitting(false);
        setSuspending(false);
        setStep("form");

        const controller = new AbortController();
        setLoadingCounts(true);

        fetch(route("settings.users.assignments", user.id), {
            headers: { Accept: "application/json" },
            signal: controller.signal,
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((payload) => {
                if (payload?.counts) {
                    setCounts(payload.counts);
                    setSelectedCategories(resolveDefaultCategories(payload.counts));
                }
            })
            .catch(() => {
                // Keep preloaded counts silently if aborted or offline
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingCounts(false);
                }
            });

        return () => controller.abort();
    }, [open, user, initialIntent, canSuspendSource, resolveDefaultCategories]);

    const activeRecipients = useMemo(() => {
        if (!user) return [];
        return users
            .filter((u) => u.status === "active" && u.id !== user.id)
            .map((u) => ({
                value: u.id,
                label: u.role?.name ? `${u.name} · ${u.role.name}` : u.name,
            }));
    }, [users, user]);

    const selectableCategories = useMemo(
        () => CATEGORY_META.filter((c) => counts[c.key] > 0).map((c) => c.key),
        [counts],
    );

    const selectedRecordCount = useMemo(
        () =>
            selectedCategories.reduce(
                (acc, key) => acc + (counts[key] ?? 0),
                0,
            ),
        [selectedCategories, counts],
    );

    const allNonEmptySelected =
        selectableCategories.length > 0 &&
        selectableCategories.every((k) => selectedCategories.includes(k));

    const handleToggleAll = useCallback(() => {
        if (selectableCategories.length === 0) return;
        setSelectedCategories(allNonEmptySelected ? [] : selectableCategories);
    }, [allNonEmptySelected, selectableCategories]);

    const handleToggleCategory = useCallback((key: ReassignCategory) => {
        setSelectedCategories((prev) =>
            prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
        );
    }, []);

    const handleSubmit = useCallback(() => {
        if (!user) return;

        if (!targetUserId) {
            toast.add({
                title: "Error",
                description: "Pilih user penerima yang berstatus active terlebih dahulu.",
                type: "error",
            });
            return;
        }

        if (selectedCategories.length === 0 || selectedRecordCount === 0) {
            toast.add({
                title: "Error",
                description: "Pilih minimal satu kategori yang memiliki data aktif.",
                type: "error",
            });
            return;
        }

        setSubmitting(true);

        router.post(
            route("settings.users.reassign", user.id),
            {
                target_user_id: targetUserId,
                categories: selectedCategories,
                suspend_source: canSuspendSource ? suspendSource : false,
            },
            {
                preserveScroll: true,
                onSuccess: (page: any) => {
                    setSubmitting(false);
                    if (page?.props?.flash?.error) {
                        onClose();
                        return;
                    }
                    // PRD US 5.4 Rule 3: Offer quick post-transfer suspend if kept active
                    if (!suspendSource && canSuspendSource) {
                        setStep("confirm-suspend");
                    } else {
                        onClose();
                    }
                },
                onError: (err: Record<string, string>) => {
                    setSubmitting(false);
                    const msg =
                        Object.values(err)[0] ?? "Gagal memindahkan data.";
                    toast.add({ title: "Error", description: msg, type: "error" });
                },
            },
        );
    }, [
        user,
        targetUserId,
        selectedCategories,
        selectedRecordCount,
        canSuspendSource,
        suspendSource,
        onClose,
    ]);

    const handleConfirmSuspend = useCallback(() => {
        if (!user) return;
        setSuspending(true);
        router.patch(
            route("settings.users.toggle-status", user.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSuspending(false);
                    onClose();
                },
                onError: (err: Record<string, string>) => {
                    setSuspending(false);
                    const msg = Object.values(err)[0] ?? "Gagal menonaktifkan akun.";
                    toast.add({ title: "Error", description: msg, type: "error" });
                },
            },
        );
    }, [user, onClose]);

    const submitDisabled =
        submitting ||
        counts.total === 0 ||
        selectedRecordCount === 0 ||
        !targetUserId ||
        activeRecipients.length === 0;

    return (
        <Drawer
            open={open}
            onOpenChange={(isOpen) => {
                if (!isOpen) onClose();
            }}
            modal={true}
            swipeDirection="right"
        >
            <DrawerContent
                style={{ "--drawer-content-width": "28rem" } as React.CSSProperties}
                className="flex flex-col w-full sm:w-[28rem] max-w-full p-0 rounded-none border-l border-border-base bg-surface"
            >
                {/* Header */}
                <DrawerHeader className="flex-row items-center justify-between px-6 py-4 border-b border-border-base flex-shrink-0">
                    <div className="min-w-0 pr-3">
                        <DrawerTitle className="text-base font-semibold text-text-primary">
                            Transfer Data
                        </DrawerTitle>
                        <DrawerDescription className="text-xs font-normal text-text-secondary mt-1 truncate">
                            {user
                                ? initialIntent === "suspend"
                                    ? `Alihkan aset ${user.name} sebelum menonaktifkan akun`
                                    : `Alihkan tanggung jawab aset aktif dari ${user.name}`
                                : "Alihkan tanggung jawab aset aktif"}
                        </DrawerDescription>
                    </div>
                    <DrawerClose
                        render={
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Tutup panel"
                                className="size-8 rounded-lg text-text-muted hover:text-text-primary hover:bg-canvas flex-shrink-0"
                            />
                        }
                    >
                        <X size={16} />
                    </DrawerClose>
                </DrawerHeader>

                {step === "confirm-suspend" && user ? (
                    <>
                        <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-center">
                            <div className="rounded-xl border border-border-base bg-canvas p-6 flex flex-col items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-primary-light text-primary flex items-center justify-center flex-shrink-0">
                                    <CheckCircle2 size={20} aria-hidden="true" />
                                </div>
                                <div className="space-y-1">
                                    <h3 className="text-base font-semibold text-text-primary">
                                        Nonaktifkan Akun Sekarang?
                                    </h3>
                                    <p className="text-sm font-normal text-text-secondary">
                                        Data terpilih dari{" "}
                                        <span className="font-semibold text-text-primary">
                                            {user.name}
                                        </span>{" "}
                                        telah dipindahkan. Apakah Anda ingin langsung menonaktifkan (suspend) akun ini?
                                    </p>
                                </div>
                            </div>
                        </div>

                        <DrawerFooter className="flex-row justify-end gap-3 px-6 py-4 border-t border-border-base flex-shrink-0">
                            <Button
                                type="button"
                                variant="outline"
                                size="lg"
                                onClick={onClose}
                                disabled={suspending}
                                className="flex-1 sm:flex-initial h-10 px-4 border-border-base bg-surface text-text-primary hover:bg-canvas font-normal"
                            >
                                Biarkan Aktif
                            </Button>
                            <Button
                                type="button"
                                size="lg"
                                onClick={handleConfirmSuspend}
                                disabled={suspending}
                                className="flex-1 sm:flex-initial h-10 px-4 bg-primary text-white hover:bg-primary-hover font-semibold"
                            >
                                {suspending ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Menonaktifkan...</span>
                                    </>
                                ) : (
                                    <>
                                        <UserX size={16} />
                                        <span>Suspend Akun</span>
                                    </>
                                )}
                            </Button>
                        </DrawerFooter>
                    </>
                ) : (
                    <>
                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {initialIntent === "suspend" && counts.total > 0 && (
                                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-normal text-amber-800">
                                    <AlertTriangle
                                        size={16}
                                        className="mt-0.5 flex-shrink-0 text-amber-700"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        User masih memegang{" "}
                                        <span className="font-mono tabular-nums font-semibold">
                                            {counts.total}
                                        </span>{" "}
                                        aset aktif. Pindahkan terlebih dahulu agar tidak terbengkalai saat dinonaktifkan.
                                    </span>
                                </div>
                            )}

                            {/* Category Summary & Selection (2x2 Bento Grid) */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold text-text-primary">
                                            Data Aktif
                                        </span>
                                        {loadingCounts && (
                                            <Loader2
                                                size={14}
                                                className="animate-spin text-text-muted"
                                                aria-hidden="true"
                                            />
                                        )}
                                    </div>
                                    {selectableCategories.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleToggleAll}
                                            className="text-xs font-semibold text-primary hover:text-primary-hover transition-colors"
                                        >
                                            {allNonEmptySelected ? "Hapus Pilihan" : "Pilih Semua"}
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    {CATEGORY_META.map(({ key, label, hint, icon: Icon }) => {
                                        const count = counts[key] ?? 0;
                                        const hasItems = count > 0;
                                        const isChecked =
                                            hasItems && selectedCategories.includes(key);

                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                disabled={!hasItems}
                                                onClick={() => handleToggleCategory(key)}
                                                aria-pressed={isChecked}
                                                className={cn(
                                                    "flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors",
                                                    !hasItems &&
                                                        "border-border-base bg-canvas opacity-50 cursor-not-allowed",
                                                    hasItems &&
                                                        isChecked &&
                                                        "border-primary bg-primary-light/50",
                                                    hasItems &&
                                                        !isChecked &&
                                                        "border-border-base bg-surface hover:bg-canvas",
                                                )}
                                            >
                                                <div className="flex items-center justify-between w-full">
                                                    <div
                                                        className={cn(
                                                            "w-8 h-8 rounded-lg flex items-center justify-center",
                                                            isChecked
                                                                ? "bg-primary text-white"
                                                                : "bg-canvas border border-border-base text-text-secondary",
                                                        )}
                                                    >
                                                        <Icon size={16} aria-hidden="true" />
                                                    </div>
                                                    <span
                                                        className={cn(
                                                            "w-4 h-4 rounded flex items-center justify-center border",
                                                            isChecked
                                                                ? "border-primary bg-primary text-white"
                                                                : "border-border-base bg-surface",
                                                        )}
                                                        aria-hidden="true"
                                                    >
                                                        {isChecked && <Check size={12} strokeWidth={3} />}
                                                    </span>
                                                </div>

                                                <div>
                                                    <p className="text-xl font-semibold font-mono tabular-nums text-text-primary leading-none">
                                                        {count}
                                                    </p>
                                                    <p className="text-sm font-semibold text-text-primary mt-1.5">
                                                        {label}
                                                    </p>
                                                    <p className="text-xs font-normal text-text-secondary mt-0.5">
                                                        {hint}
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {counts.total === 0 && !loadingCounts && (
                                    <p className="rounded-lg border border-border-base bg-canvas px-4 py-3 text-xs font-normal text-text-secondary">
                                        Tidak ada data aktif yang di-assign ke user ini.
                                    </p>
                                )}
                            </div>

                            {/* Target Active User */}
                            <Field>
                                <FieldLabel htmlFor="reassign-target-user" required>
                                    Penerima
                                </FieldLabel>
                                <Select
                                    items={activeRecipients}
                                    value={targetUserId}
                                    onValueChange={(val) => setTargetUserId(val ?? "")}
                                    disabled={activeRecipients.length === 0 || counts.total === 0}
                                >
                                    <SelectTrigger
                                        id="reassign-target-user"
                                        className="!bg-canvas py-2"
                                    >
                                        <SelectValue placeholder="Pilih user aktif..." />
                                    </SelectTrigger>
                                    <SelectContent className="font-sans">
                                        <SelectGroup>
                                            {activeRecipients.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <FieldDescription className="text-xs font-normal text-text-secondary">
                                    Hanya karyawan berstatus Active yang dapat menerima pelimpahan data.
                                </FieldDescription>
                                {activeRecipients.length === 0 && (
                                    <p className="text-xs font-normal text-amber-700 mt-1">
                                        Belum ada karyawan aktif lain yang tersedia.
                                    </p>
                                )}
                            </Field>

                            {/* Optional Atomic Auto-Suspend */}
                            {canSuspendSource && counts.total > 0 && (
                                <div className="flex items-center justify-between gap-4 rounded-xl border border-border-base bg-canvas p-4">
                                    <div className="min-w-0">
                                        <label
                                            htmlFor="reassign-suspend-source"
                                            className="text-sm font-semibold text-text-primary cursor-pointer"
                                        >
                                            Nonaktifkan akun setelah pindah
                                        </label>
                                        <p className="text-xs font-normal text-text-secondary mt-0.5">
                                            Langsung mencabut sesi aktif dan mengubah status ke Suspended.
                                        </p>
                                    </div>
                                    <Switch
                                        id="reassign-suspend-source"
                                        checked={suspendSource}
                                        onCheckedChange={setSuspendSource}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <DrawerFooter className="flex-row items-center justify-between gap-3 px-6 py-4 border-t border-border-base flex-shrink-0">
                            <span className="text-xs font-normal text-text-secondary font-mono tabular-nums">
                                {selectedRecordCount} dipilih
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="lg"
                                    onClick={onClose}
                                    disabled={submitting}
                                    className="h-10 px-4 border-border-base bg-surface text-text-primary hover:bg-canvas font-normal"
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="button"
                                    size="lg"
                                    onClick={handleSubmit}
                                    disabled={submitDisabled}
                                    className="h-10 px-4 bg-primary text-white hover:bg-primary-hover font-semibold"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>Memindahkan...</span>
                                        </>
                                    ) : suspendSource && canSuspendSource ? (
                                        <>
                                            <ArrowRightLeft size={16} />
                                            <span>Pindahkan & Suspend</span>
                                        </>
                                    ) : (
                                        <>
                                            <ArrowRightLeft size={16} />
                                            <span>Pindahkan Data</span>
                                        </>
                                    )}
                                </Button>
                            </div>
                        </DrawerFooter>
                    </>
                )}
            </DrawerContent>
        </Drawer>
    );
});

BulkReassignModal.displayName = "BulkReassignModal";
export default BulkReassignModal;
