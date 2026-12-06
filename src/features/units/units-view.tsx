"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  Eye,
  Layers,
  Pause,
  Plus,
  RotateCcw,
  Search,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  INITIAL_UNITS_LIST,
  type UnitListRecord,
  type UnitOccupancyStatus,
} from "@/features/units/data/units-module-data";
import { cn, formatCurrency } from "@/lib/utils";

type StatusPillKey = "All Units" | "Available" | "Occupied" | "Under Maintenance";

const STATUS_PILLS: StatusPillKey[] = [
  "All Units",
  "Available",
  "Occupied",
  "Under Maintenance",
];

interface UnitsFilterDraft {
  property: string;
  branch: string;
  occupancyStatus: string;
  minRent: string;
  maxRent: string;
  voidDuration: string;
}

const DEFAULT_FILTER_DRAFT: UnitsFilterDraft = {
  property: "all",
  branch: "all",
  occupancyStatus: "all",
  minRent: "",
  maxRent: "",
  voidDuration: "any",
};

const assignSchema = z.object({
  tenantName: z.string().min(2, "Tenant or placement name is required"),
  tenancyType: z.enum(["Private Tenant", "Council Placement"]),
  currentRent: z.coerce.number().min(1, "Monthly rent is required"),
});

type AssignFormInput = z.input<typeof assignSchema>;
type AssignFormValues = z.output<typeof assignSchema>;

const addUnitSchema = z.object({
  unitNumber: z.string().min(2, "Unit or room number is required"),
  parentProperty: z.string().min(1, "Parent property is required"),
  branchName: z.string().min(1, "Branch is required"),
  floorRoomType: z.string().min(2, "Floor / room type is required"),
  targetRent: z.coerce.number().min(100, "Enter a valid monthly target rent"),
  status: z.enum(["Available", "Occupied", "Under Maintenance", "On Hold"]),
  notes: z.string().optional(),
});

type AddUnitFormInput = z.input<typeof addUnitSchema>;
type AddUnitFormValues = z.output<typeof addUnitSchema>;

const PAGE_SIZE = 5;

function UnitStatusBadge({ status }: { status: UnitOccupancyStatus }) {
  const styleMap: Record<
    UnitOccupancyStatus,
    { pill: string; dot: string }
  > = {
    Available: {
      pill: "bg-[#ECFDF5] text-[#16A34A] border-[#BBF7D0]",
      dot: "bg-[#16A34A]",
    },
    Occupied: {
      pill: "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]",
      dot: "bg-[#2563EB]",
    },
    "Under Maintenance": {
      pill: "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]",
      dot: "bg-[#D97706]",
    },
    "On Hold": {
      pill: "bg-[#F3F4F6] text-[#64748B] border-[#E5E7EB]",
      dot: "bg-[#64748B]",
    },
  };

  const s = styleMap[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        s.pill
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", s.dot)} aria-hidden="true" />
      {status}
    </span>
  );
}

export function UnitsView() {
  const [units, setUnits] = useState<UnitListRecord[]>(() => INITIAL_UNITS_LIST);
  const [statusPill, setStatusPill] = useState<StatusPillKey>("All Units");
  const [draftFilters, setDraftFilters] = useState<UnitsFilterDraft>(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState<UnitsFilterDraft>(DEFAULT_FILTER_DRAFT);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState<number>(1);

  // Dialog states
  const [addUnitOpen, setAddUnitOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [voidConfirmOpen, setVoidConfirmOpen] = useState(false);
  const [holdConfirmOpen, setHoldConfirmOpen] = useState(false);

  const assignForm = useForm<AssignFormInput, unknown, AssignFormValues>({
    resolver: zodResolver(assignSchema),
    defaultValues: {
      tenantName: "",
      tenancyType: "Private Tenant",
      currentRent: 1150,
    },
  });

  const addUnitForm = useForm<AddUnitFormInput, unknown, AddUnitFormValues>({
    resolver: zodResolver(addUnitSchema),
    defaultValues: {
      unitNumber: "",
      parentProperty: "44 Clemence Road",
      branchName: "East London",
      floorRoomType: "1st Floor / 1-Bed",
      targetRent: 1100,
      status: "Available",
      notes: "",
    },
  });

  const propertyOptions = useMemo(
    () => Array.from(new Set(units.map((u) => u.parentProperty))),
    [units]
  );

  const branchOptions = useMemo(
    () => Array.from(new Set(units.map((u) => u.branchName))),
    [units]
  );

  const tabCounts = useMemo(
    () => ({
      "All Units": units.length,
      Available: units.filter((u) => u.status === "Available").length,
      Occupied: units.filter((u) => u.status === "Occupied").length,
      "Under Maintenance": units.filter((u) => u.status === "Under Maintenance").length,
    }),
    [units]
  );

  const filteredUnits = useMemo(() => {
    const minRentNum = Number(appliedFilters.minRent) || 0;
    const maxRentNum = Number(appliedFilters.maxRent) || 0;

    return units.filter((u) => {
      if (statusPill !== "All Units" && u.status !== statusPill) return false;
      if (appliedFilters.property !== "all" && u.parentProperty !== appliedFilters.property) {
        return false;
      }
      if (appliedFilters.branch !== "all" && u.branchName !== appliedFilters.branch) {
        return false;
      }
      if (
        appliedFilters.occupancyStatus !== "all" &&
        u.status !== appliedFilters.occupancyStatus
      ) {
        return false;
      }
      if (minRentNum > 0 && u.targetRent < minRentNum) return false;
      if (maxRentNum > 0 && u.targetRent > maxRentNum) return false;

      if (appliedFilters.voidDuration !== "any") {
        const vd = u.voidDays ?? 0;
        if (appliedFilters.voidDuration === "1-7" && !(vd >= 1 && vd <= 7)) return false;
        if (appliedFilters.voidDuration === "8-14" && !(vd >= 8 && vd <= 14)) return false;
        if (appliedFilters.voidDuration === "15-30" && !(vd >= 15 && vd <= 30)) return false;
        if (appliedFilters.voidDuration === "30+" && !(vd > 30)) return false;
      }

      return true;
    });
  }, [units, statusPill, appliedFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredUnits.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const pageUnits = filteredUnits.slice(startIndex, startIndex + PAGE_SIZE);

  const visibleIds = pageUnits.map((u) => u.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const someVisibleSelected =
    !allVisibleSelected && visibleIds.some((id) => selectedIds.includes(id));

  const hasSelection = selectedIds.length > 0;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatusPill("All Units");
    setDraftFilters(DEFAULT_FILTER_DRAFT);
    setAppliedFilters(DEFAULT_FILTER_DRAFT);
    setPage(1);
  };

  const selectedUnitLabels = units
    .filter((u) => selectedIds.includes(u.id))
    .map((u) => `${u.unitNumber} (${u.parentProperty})`)
    .join(", ");

  const handleOpenAssign = () => {
    if (!hasSelection) return;
    const first = units.find((u) => u.id === selectedIds[0]);
    assignForm.reset({
      tenantName: "",
      tenancyType: "Private Tenant",
      currentRent: first?.targetRent ?? 1150,
    });
    setAssignOpen(true);
  };

  const handleAssignSubmit = (values: AssignFormValues) => {
    setUnits((prev) =>
      prev.map((u) =>
        selectedIds.includes(u.id)
          ? {
              ...u,
              currentTenant: values.tenantName.trim(),
              tenancyType: values.tenancyType,
              currentRent: values.currentRent,
              voidDays: null,
              status: "Occupied",
            }
          : u
      )
    );
    toast.success(
      `Assigned ${values.tenantName.trim()} to ${selectedIds.length} unit${selectedIds.length > 1 ? "s" : ""} (Mock preview)`
    );
    setSelectedIds([]);
    setAssignOpen(false);
  };

  const handleAddUnitSubmit = (values: AddUnitFormValues) => {
    const matchedProperty = units.find((u) => u.parentProperty === values.parentProperty);
    const nextNumber = units.length + 1;
    const newUnit: UnitListRecord = {
      id: `unit-${nextNumber}`,
      unitNumber: values.unitNumber.trim(),
      propertyId: matchedProperty?.propertyId ?? "prop-001",
      propertyIdNumber: matchedProperty?.propertyIdNumber ?? "70653",
      parentProperty: values.parentProperty,
      parentPropertyFull: matchedProperty?.parentPropertyFull ?? values.parentProperty,
      branchName: values.branchName,
      floorRoomType: values.floorRoomType.trim(),
      targetRent: values.targetRent,
      currentRent: values.status === "Occupied" ? values.targetRent : null,
      currentTenant: null,
      tenancyType: null,
      voidDays: values.status === "Occupied" ? null : 1,
      status: values.status,
      notes: values.notes?.trim() || "–",
      heroImage: "/images/property-exterior.svg",
    };

    setUnits((prev) => [newUnit, ...prev]);
    setAddUnitOpen(false);
    addUnitForm.reset();
    setPage(1);
    toast.success(`${newUnit.unitNumber} added to ${newUnit.parentProperty} (Mock preview)`);
  };

  const handleConfirmMarkVoid = () => {
    setUnits((prev) =>
      prev.map((u) =>
        selectedIds.includes(u.id)
          ? {
              ...u,
              currentTenant: null,
              tenancyType: null,
              currentRent: null,
              voidDays: 1,
              status: "Available",
            }
          : u
      )
    );
    toast.success(
      `Marked ${selectedIds.length} unit${selectedIds.length > 1 ? "s" : ""} as Void / Available (Mock preview)`
    );
    setSelectedIds([]);
    setVoidConfirmOpen(false);
  };

  const handleConfirmPutOnHold = () => {
    setUnits((prev) =>
      prev.map((u) =>
        selectedIds.includes(u.id)
          ? { ...u, status: "On Hold" as UnitOccupancyStatus }
          : u
      )
    );
    toast.success(
      `Placed ${selectedIds.length} unit${selectedIds.length > 1 ? "s" : ""} On Hold (Mock preview)`
    );
    setSelectedIds([]);
    setHoldConfirmOpen(false);
  };

  const pageNumbers: (number | "ellipsis")[] = [];
  for (let p = 1; p <= totalPages; p++) {
    if (p === 1 || p === totalPages || (p >= safePage - 1 && p <= safePage + 1)) {
      pageNumbers.push(p);
    } else if (pageNumbers[pageNumbers.length - 1] !== "ellipsis") {
      pageNumbers.push("ellipsis");
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header: aligned icon + heading + primary gold Add Unit button */}
      <PageHeader
        title="Units & Occupancy"
        subtitle="Manage individual units, rents, void durations, and occupancy across properties."
        icon={<Layers className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="units:write">
            <Button
              type="button"
              variant="gold"
              onClick={() => setAddUnitOpen(true)}
              className="h-10 px-4 font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Unit
            </Button>
          </PermissionGate>
        }
      />

      {/* Occupancy Tabs */}
      <div
        role="tablist"
        aria-label="Filter units by occupancy status"
        className="tabs-scroll-row gap-2 pb-0.5"
      >
        {STATUS_PILLS.map((pill) => {
          const active = statusPill === pill;
          const count = tabCounts[pill];
          return (
            <button
              key={pill}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusPill(pill);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
                active
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
              )}
            >
              <span>{pill}</span>
              <span
                className={cn(
                  "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                  active
                    ? "bg-white/15 text-white"
                    : "bg-[#F1F3F6] text-[#64748B]"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Panel Card */}
      <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
        <form
          onSubmit={handleApplyFilters}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[1.2fr_1fr_1.15fr_0.8fr_0.8fr_1fr_auto] items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="uf-prop" className="text-xs font-semibold text-[#252B35]">
              Property
            </Label>
            <select
              id="uf-prop"
              value={draftFilters.property}
              onChange={(e) => setDraftFilters((f) => ({ ...f, property: e.target.value }))}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="all">All Properties</option>
              {propertyOptions.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-branch" className="text-xs font-semibold text-[#252B35]">
              Branch
            </Label>
            <select
              id="uf-branch"
              value={draftFilters.branch}
              onChange={(e) => setDraftFilters((f) => ({ ...f, branch: e.target.value }))}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="all">All Branches</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-occ" className="text-xs font-semibold text-[#252B35]">
              Occupancy Status
            </Label>
            <select
              id="uf-occ"
              value={draftFilters.occupancyStatus}
              onChange={(e) =>
                setDraftFilters((f) => ({ ...f, occupancyStatus: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Occupied">Occupied</option>
              <option value="Available">Available</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-min" className="text-xs font-semibold text-[#252B35]">
              Min Rent
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">
                £
              </span>
              <Input
                id="uf-min"
                type="number"
                min={0}
                placeholder="0"
                value={draftFilters.minRent}
                onChange={(e) => setDraftFilters((f) => ({ ...f, minRent: e.target.value }))}
                className="h-10 border-[#E5E7EB] pl-7 text-sm text-[#252B35]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-max" className="text-xs font-semibold text-[#252B35]">
              Max Rent
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">
                £
              </span>
              <Input
                id="uf-max"
                type="number"
                min={0}
                placeholder="0"
                value={draftFilters.maxRent}
                onChange={(e) => setDraftFilters((f) => ({ ...f, maxRent: e.target.value }))}
                className="h-10 border-[#E5E7EB] pl-7 text-sm text-[#252B35]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-void" className="text-xs font-semibold text-[#252B35]">
              Void Duration
            </Label>
            <select
              id="uf-void"
              value={draftFilters.voidDuration}
              onChange={(e) => setDraftFilters((f) => ({ ...f, voidDuration: e.target.value }))}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="any">Any Duration</option>
              <option value="1-7">1 – 7 days</option>
              <option value="8-14">8 – 14 days</option>
              <option value="15-30">15 – 30 days</option>
              <option value="30+">30+ days</option>
            </select>
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3 xl:col-span-1">
            <Button
              type="submit"
              className="h-10 flex-1 xl:flex-none bg-[#102541] px-4 text-sm font-semibold text-white hover:bg-[#19365E]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="h-10 flex-1 xl:flex-none border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#102541] hover:bg-[#FAF8F4]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          </div>
        </form>
      </Card>

      {/* Bulk Action Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#FAF8F4] px-3 text-xs font-semibold text-[#102541] cursor-pointer hover:border-[#B8955C]/50">
            <Checkbox
              checked={
                allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false
              }
              onCheckedChange={toggleSelectAll}
              aria-label="Select all visible units"
            />
            <span>Select All</span>
          </label>

          <PermissionGate permission="units:write">
            <Button
              type="button"
              variant={hasSelection ? "gold" : "outline"}
              size="sm"
              disabled={!hasSelection}
              onClick={handleOpenAssign}
              title={
                hasSelection
                  ? "Assign a tenant or council placement to selected units"
                  : "Select at least one unit first"
              }
              className={cn(
                "h-9 px-3.5 text-xs font-semibold sm:text-sm",
                !hasSelection && "border-[#E5E7EB] bg-white text-[#64748B]"
              )}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Assign Tenant / Placement
              {hasSelection && (
                <span className="ml-0.5 rounded-full bg-white/25 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {selectedIds.length}
                </span>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasSelection}
              onClick={() => setVoidConfirmOpen(true)}
              title={
                hasSelection
                  ? "Mark selected units as Void / Available"
                  : "Select at least one unit first"
              }
              className="h-9 border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#102541] hover:bg-[#FAF8F4] sm:text-sm"
            >
              <Ban className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              Mark Void
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasSelection}
              onClick={() => setHoldConfirmOpen(true)}
              title={
                hasSelection
                  ? "Place selected units On Hold"
                  : "Select at least one unit first"
              }
              className="h-9 border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#102541] hover:bg-[#FAF8F4] sm:text-sm"
            >
              <Pause className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              Put on Hold
            </Button>
          </PermissionGate>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          {hasSelection ? (
            <>
              <span className="font-semibold text-[#102541]">
                {selectedIds.length} unit{selectedIds.length === 1 ? "" : "s"} selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="font-medium text-[#B8955C] hover:underline cursor-pointer"
              >
                Clear
              </button>
            </>
          ) : (
            <span>Select one or more units to enable bulk actions</span>
          )}
        </div>
      </div>

      {/* Units Table Card */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
        {pageUnits.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching units"
              description="Try adjusting your property, branch, rent, or status filters."
              action={
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Units and occupancy table"
            className="table-scroll-region focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]"
          >
            <table className="w-full min-w-[1040px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Units and occupancy listing</caption>
              <thead>
                <tr className="bg-[#F1F3F6]">
                  <th
                    scope="col"
                    className="w-12 border-b border-[#E5E7EB] px-4 py-3.5 text-center"
                  >
                    <div className="flex justify-center">
                      <Checkbox
                        checked={
                          allVisibleSelected
                            ? true
                            : someVisibleSelected
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all units on page"
                      />
                    </div>
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Unit / Room Number
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Parent Property
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Floor / Room Type
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Target Rent
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Current Rent Achieved
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Current Tenant / Council Placement
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Void Days
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-4 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageUnits.map((unit) => {
                  const selected = selectedIds.includes(unit.id);
                  return (
                    <tr
                      key={unit.id}
                      className={cn(
                        "bg-white transition-colors hover:bg-[#FAF8F4]",
                        selected && "bg-[#F7EFE1]/55"
                      )}
                    >
                      <td className="border-b border-[#E5E7EB] px-4 py-3.5 text-center align-middle">
                        <div className="flex justify-center">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleSelectOne(unit.id)}
                            aria-label={`Select ${unit.unitNumber}`}
                          />
                        </div>
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <Link
                          href={`/units/${unit.id}`}
                          className="font-semibold text-[#102541] transition-colors hover:text-[#B8955C] hover:underline"
                        >
                          {unit.unitNumber}
                        </Link>
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle">
                        <span
                          title={unit.parentPropertyFull}
                          className="block max-w-[190px] truncate font-medium text-[#252B35]"
                        >
                          {unit.parentProperty}
                        </span>
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle text-[#64748B] whitespace-nowrap">
                        {unit.floorRoomType}
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right align-middle font-semibold text-[#102541] tabular-nums whitespace-nowrap">
                        {formatCurrency(unit.targetRent)}
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right align-middle font-semibold tabular-nums whitespace-nowrap">
                        {unit.currentRent !== null ? (
                          <span className="text-[#252B35]">
                            {formatCurrency(unit.currentRent)}
                          </span>
                        ) : (
                          <span className="font-normal text-[#64748B]">—</span>
                        )}
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center align-middle">
                        {unit.currentTenant ? (
                          <span
                            title={unit.currentTenant}
                            className="mx-auto block max-w-[180px] truncate text-[#252B35]"
                          >
                            {unit.currentTenant}
                          </span>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3 py-3.5 text-center align-middle tabular-nums whitespace-nowrap">
                        {unit.voidDays !== null ? (
                          <span
                            className={cn(
                              "font-medium",
                              unit.voidDays >= 21 ? "text-[#D97706]" : "text-[#252B35]"
                            )}
                          >
                            {unit.voidDays}
                          </span>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </td>
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center align-middle whitespace-nowrap">
                        <UnitStatusBadge status={unit.status} />
                      </td>
                      <td className="border-b border-[#E5E7EB] px-4 py-3.5 text-right align-middle whitespace-nowrap">
                        <Link
                          href={`/units/${unit.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Footer Summary & Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
        <p className="text-sm text-[#64748B]">
          Showing{" "}
          <strong className="font-semibold text-[#252B35]">
            {filteredUnits.length === 0 ? 0 : startIndex + 1}–
            {Math.min(startIndex + PAGE_SIZE, filteredUnits.length)}
          </strong>{" "}
          of <strong className="font-semibold text-[#252B35]">{filteredUnits.length}</strong>{" "}
          {filteredUnits.length === 1 ? "unit" : "units"}
        </p>

        <nav aria-label="Units pagination" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#252B35] transition-colors hover:bg-[#FAF8F4] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>

          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`el-${idx}`} className="px-1.5 text-xs text-[#64748B]">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === safePage ? "page" : undefined}
                onClick={() => setPage(item)}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer",
                  item === safePage
                    ? "bg-[#102541] text-white shadow-xs"
                    : "border border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
                )}
              >
                {item}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#252B35] transition-colors hover:bg-[#FAF8F4] disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      </div>

      {/* Add Unit Modal */}
      <Dialog open={addUnitOpen} onOpenChange={setAddUnitOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#102541]">Add Unit</DialogTitle>
            <DialogDescription>
              Create a new rentable unit or room under an existing property.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={addUnitForm.handleSubmit(handleAddUnitSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="au-number">
                  Unit / Room Number <span className="text-[#DC2626]">*</span>
                </Label>
                <Input
                  id="au-number"
                  placeholder="e.g. Unit 26"
                  {...addUnitForm.register("unitNumber")}
                />
                {addUnitForm.formState.errors.unitNumber && (
                  <p className="text-xs text-[#DC2626]">
                    {addUnitForm.formState.errors.unitNumber.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="au-layout">
                  Floor / Room Type <span className="text-[#DC2626]">*</span>
                </Label>
                <Input
                  id="au-layout"
                  placeholder="e.g. 1st Floor / 1-Bed"
                  {...addUnitForm.register("floorRoomType")}
                />
                {addUnitForm.formState.errors.floorRoomType && (
                  <p className="text-xs text-[#DC2626]">
                    {addUnitForm.formState.errors.floorRoomType.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="au-prop">Parent Property</Label>
                <select
                  id="au-prop"
                  className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35]"
                  {...addUnitForm.register("parentProperty")}
                >
                  {propertyOptions.map((prop) => (
                    <option key={prop} value={prop}>
                      {prop}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="au-branch">Branch</Label>
                <select
                  id="au-branch"
                  className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35]"
                  {...addUnitForm.register("branchName")}
                >
                  {branchOptions.map((br) => (
                    <option key={br} value={br}>
                      {br}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="au-rent">
                  Target Monthly Rent (£) <span className="text-[#DC2626]">*</span>
                </Label>
                <Input
                  id="au-rent"
                  type="number"
                  min={100}
                  {...addUnitForm.register("targetRent")}
                />
                {addUnitForm.formState.errors.targetRent && (
                  <p className="text-xs text-[#DC2626]">
                    {addUnitForm.formState.errors.targetRent.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="au-status">Initial Status</Label>
                <select
                  id="au-status"
                  className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35]"
                  {...addUnitForm.register("status")}
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="au-notes">Notes (Optional)</Label>
                <Textarea
                  id="au-notes"
                  rows={2}
                  placeholder="Unit refurbishment status, furnishing details, or access notes..."
                  {...addUnitForm.register("notes")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setAddUnitOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Save Unit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Assign Tenant / Placement Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-[#102541]">Assign Tenant / Placement</DialogTitle>
            <DialogDescription>
              Assigning to: <span className="font-medium text-[#102541]">{selectedUnitLabels}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={assignForm.handleSubmit(handleAssignSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bu-tenant">Tenant / Placement Name</Label>
              <Input
                id="bu-tenant"
                placeholder="e.g. Sarah Jones or Council Placement"
                {...assignForm.register("tenantName")}
              />
              {assignForm.formState.errors.tenantName && (
                <p className="text-xs text-[#DC2626]">
                  {assignForm.formState.errors.tenantName.message}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bu-type">Tenancy Type</Label>
                <select
                  id="bu-type"
                  className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35]"
                  {...assignForm.register("tenancyType")}
                >
                  <option value="Private Tenant">Private Tenant</option>
                  <option value="Council Placement">Council Placement</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="bu-rent">Monthly Rent (£)</Label>
                <Input id="bu-rent" type="number" min={1} {...assignForm.register("currentRent")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAssignOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold">
                Assign
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={voidConfirmOpen}
        onOpenChange={setVoidConfirmOpen}
        title="Mark Selected Units as Void?"
        description={`This clears the active tenancy and marks ${selectedUnitLabels} as Available / Void in mock preview mode.`}
        confirmLabel="Mark Void"
        onConfirm={handleConfirmMarkVoid}
      />

      <ConfirmDialog
        open={holdConfirmOpen}
        onOpenChange={setHoldConfirmOpen}
        title="Put Selected Units on Hold?"
        description={`This updates ${selectedUnitLabels} to On Hold status in mock preview mode.`}
        confirmLabel="Put on Hold"
        onConfirm={handleConfirmPutOnHold}
      />
    </div>
  );
}
