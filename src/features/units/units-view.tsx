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
  Layers,
  Pause,
  Plus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  minRent: "0",
  maxRent: "0",
  voidDuration: "any",
};

const assignSchema = z.object({
  tenantName: z.string().min(2, "Tenant or placement name is required"),
  tenancyType: z.enum(["Private Tenant", "Council Placement"]),
  currentRent: z.coerce.number().min(1, "Monthly rent is required"),
});

type AssignFormInput = z.input<typeof assignSchema>;
type AssignFormValues = z.output<typeof assignSchema>;

const PAGE_SIZE = 5;

export function UnitsView() {
  const [units, setUnits] = useState<UnitListRecord[]>(() => INITIAL_UNITS_LIST);
  const [statusPill, setStatusPill] = useState<StatusPillKey>("All Units");
  const [draftFilters, setDraftFilters] = useState<UnitsFilterDraft>(DEFAULT_FILTER_DRAFT);
  const [appliedFilters, setAppliedFilters] = useState<UnitsFilterDraft>(DEFAULT_FILTER_DRAFT);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState<number>(1);

  // Bulk action dialog state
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

  const propertyOptions = useMemo(
    () => Array.from(new Set(units.map((u) => u.parentProperty))),
    [units]
  );

  const branchOptions = useMemo(
    () => Array.from(new Set(units.map((u) => u.branchName))),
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
    if (selectedIds.length === 0) {
      toast.info("Select at least one unit to assign a tenant or placement.");
      return;
    }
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
    <div className="space-y-5">
      {/* Page Header matching Units & Occupancy screenshot */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Layers className="mt-1 h-7 w-7 shrink-0 text-[#111111]" strokeWidth={1.7} aria-hidden="true" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111111] sm:text-[26px]">
              Units &amp; Occupancy
            </h1>
            <p className="mt-0.5 text-sm text-[#666666]">
              Manage units and occupancy across properties.
            </p>
          </div>
        </div>

        <PermissionGate permission="properties:write">
          <Button variant="gold" asChild className="h-10 self-start rounded-md px-5 font-medium">
            <Link href="/properties?action=new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Property
            </Link>
          </Button>
        </PermissionGate>
      </div>

      {/* Status Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter units by status"
        className="tabs-scroll-row gap-2 pb-0.5"
      >
        {STATUS_PILLS.map((pill) => {
          const active = statusPill === pill;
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
                "h-9 shrink-0 rounded-md border px-4 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap",
                active
                  ? "border-[#0B1F3B] bg-[#0B1F3B] text-white"
                  : "border-[#E5E0D8] bg-[#FAF8F4] text-[#2F2F2F] hover:bg-white hover:border-[#C9C1B4]"
              )}
            >
              {pill}
            </button>
          );
        })}
      </div>

      {/* Horizontal Advanced Filter Card */}
      <Card className="p-4 sm:p-5">
        <form
          onSubmit={handleApplyFilters}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.15fr_1fr_1.15fr_0.75fr_0.75fr_1fr_auto] items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="uf-prop" className="text-xs font-semibold text-[#111111]">
              Property
            </Label>
            <select
              id="uf-prop"
              value={draftFilters.property}
              onChange={(e) => setDraftFilters((f) => ({ ...f, property: e.target.value }))}
              className="flex h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-2.5 text-xs text-[#2F2F2F] sm:text-sm"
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
            <Label htmlFor="uf-branch" className="text-xs font-semibold text-[#111111]">
              Branch
            </Label>
            <select
              id="uf-branch"
              value={draftFilters.branch}
              onChange={(e) => setDraftFilters((f) => ({ ...f, branch: e.target.value }))}
              className="flex h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-2.5 text-xs text-[#2F2F2F] sm:text-sm"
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
            <Label htmlFor="uf-occ" className="text-xs font-semibold text-[#111111]">
              Occupancy Status
            </Label>
            <select
              id="uf-occ"
              value={draftFilters.occupancyStatus}
              onChange={(e) =>
                setDraftFilters((f) => ({ ...f, occupancyStatus: e.target.value }))
              }
              className="flex h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-2.5 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="Occupied">Occupied</option>
              <option value="Available">Available</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-min" className="text-xs font-semibold text-[#111111]">
              Min Rent
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#666666]">
                £
              </span>
              <Input
                id="uf-min"
                type="number"
                min={0}
                value={draftFilters.minRent}
                onChange={(e) => setDraftFilters((f) => ({ ...f, minRent: e.target.value }))}
                className="h-9 pl-6 text-xs sm:text-sm border-[#DDDDDD]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-max" className="text-xs font-semibold text-[#111111]">
              Max Rent
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#666666]">
                £
              </span>
              <Input
                id="uf-max"
                type="number"
                min={0}
                value={draftFilters.maxRent}
                onChange={(e) => setDraftFilters((f) => ({ ...f, maxRent: e.target.value }))}
                className="h-9 pl-6 text-xs sm:text-sm border-[#DDDDDD]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-void" className="text-xs font-semibold text-[#111111]">
              Void Duration
            </Label>
            <select
              id="uf-void"
              value={draftFilters.voidDuration}
              onChange={(e) => setDraftFilters((f) => ({ ...f, voidDuration: e.target.value }))}
              className="flex h-9 w-full rounded-md border border-[#DDDDDD] bg-white px-2.5 text-xs text-[#2F2F2F] sm:text-sm"
            >
              <option value="any">Any Duration</option>
              <option value="1-7">1 – 7 days</option>
              <option value="8-14">8 – 14 days</option>
              <option value="15-30">15 – 30 days</option>
              <option value="30+">30+ days</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" className="h-9 rounded-md px-4 text-xs sm:text-sm">
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 rounded-md border-[#DDDDDD] px-3.5 text-xs sm:text-sm text-[#111111]"
            >
              Reset
            </Button>
          </div>
        </form>
      </Card>

      {/* Bulk Action Bar matching screenshot */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#DDDDDD] bg-white">
          <Checkbox
            checked={
              allVisibleSelected ? true : someVisibleSelected ? "indeterminate" : false
            }
            onCheckedChange={toggleSelectAll}
            aria-label="Select all visible units"
          />
        </div>

        <PermissionGate permission="units:write">
          <Button
            variant="outline"
            size="sm"
            onClick={handleOpenAssign}
            className="h-9 border-[#DDDDDD] bg-white px-3.5 text-xs font-medium text-[#2F2F2F] sm:text-sm"
          >
            <UserPlus className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            Assign Tenant / Placement
            {selectedIds.length > 0 && (
              <span className="ml-1 rounded-full bg-[#0B1F3B] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                {selectedIds.length}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (selectedIds.length === 0) {
                toast.info("Select at least one unit to mark void.");
                return;
              }
              setVoidConfirmOpen(true);
            }}
            className="h-9 border-[#DDDDDD] bg-white px-3.5 text-xs font-medium text-[#2F2F2F] sm:text-sm"
          >
            <Ban className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            Mark Void
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (selectedIds.length === 0) {
                toast.info("Select at least one unit to put on hold.");
                return;
              }
              setHoldConfirmOpen(true);
            }}
            className="h-9 border-[#DDDDDD] bg-white px-3.5 text-xs font-medium text-[#2F2F2F] sm:text-sm"
          >
            <Pause className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
            Put on Hold
          </Button>
        </PermissionGate>
      </div>

      {/* Units Table Card matching screenshot */}
      <Card className="overflow-hidden">
        {pageUnits.length === 0 ? (
          <div className="p-6">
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
            className="table-scroll-region focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <table className="w-full min-w-[960px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Units and occupancy listing</caption>
              <thead>
                <tr className="bg-[#FAFAFA]">
                  <th scope="col" className="w-12 border-b border-[#EFECE6] px-4 py-3.5 text-center">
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
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Unit / Room Number
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Parent Property
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Floor / Room Type
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Target Rent
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Current Rent Achieved
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Current Tenant / Council Placement
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Void Days
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-3 py-3.5 text-center text-xs font-semibold text-[#111111]">
                    Status
                  </th>
                  <th scope="col" className="border-b border-[#EFECE6] px-4 py-3.5 text-center text-xs font-semibold text-[#111111]">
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
                        "transition-colors hover:bg-[#FAF8F4]",
                        selected && "bg-[#F4EFE6]/60"
                      )}
                    >
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center">
                        <div className="flex justify-center">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleSelectOne(unit.id)}
                            aria-label={`Select ${unit.unitNumber}`}
                          />
                        </div>
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center font-medium text-[#111111] whitespace-nowrap">
                        {unit.unitNumber}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center text-[#1F2937] whitespace-nowrap">
                        {unit.parentProperty}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center text-[#2F2F2F] whitespace-nowrap">
                        {unit.floorRoomType}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center font-medium text-[#111111] whitespace-nowrap">
                        {formatCurrency(unit.targetRent)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center font-medium text-[#111111] whitespace-nowrap">
                        {unit.currentRent !== null ? formatCurrency(unit.currentRent) : "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center text-[#2F2F2F] whitespace-nowrap">
                        {unit.currentTenant ?? "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center text-[#2F2F2F] whitespace-nowrap">
                        {unit.voidDays !== null ? unit.voidDays : "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-3 py-4 text-center font-medium text-[#111111]">
                        {unit.status}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center whitespace-nowrap">
                        <Link
                          href={`/units/${unit.id}`}
                          className="font-medium text-[#4B5563] underline underline-offset-4 hover:text-[#0B1F3B]"
                        >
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

      {/* Bottom Summary & Pagination matching screenshot */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-sm font-semibold text-[#111111]">
          Showing {filteredUnits.length === 0 ? 0 : startIndex + 1}–
          {Math.min(startIndex + PAGE_SIZE, filteredUnits.length)} of {filteredUnits.length} units
        </p>

        <nav aria-label="Units pagination" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#4B5563] hover:bg-white disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Previous
          </button>

          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`el-${idx}`} className="px-1.5 text-xs text-[#666666]">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={item === safePage ? "page" : undefined}
                onClick={() => setPage(item)}
                className={cn(
                  "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors cursor-pointer",
                  item === safePage
                    ? "bg-[#0B1F3B] text-white"
                    : "border border-[#DDDDDD] bg-white text-[#111111] hover:bg-[#FAF8F4]"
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
            className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#111111] hover:bg-white disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </nav>
      </div>

      {/* Bulk Assign Tenant / Placement Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Tenant / Placement</DialogTitle>
            <DialogDescription>
              Assigning to: <span className="font-medium text-[#0B1F3B]">{selectedUnitLabels}</span>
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
                <p className="text-xs text-red-600">{assignForm.formState.errors.tenantName.message}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bu-type">Tenancy Type</Label>
                <select
                  id="bu-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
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
