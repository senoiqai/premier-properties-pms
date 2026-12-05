"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Box, Hand, Pencil, Plus, Search, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { unitsService } from "@/services/api";
import type { Property, Unit, UnitRoomType, UnitStatus } from "@/types/entities";
import { cn, formatCurrency } from "@/lib/utils";

type StatusFilterKey = "All Units" | "Available" | "Occupied" | "Under Maintenance";

const STATUS_FILTERS: StatusFilterKey[] = [
  "All Units",
  "Available",
  "Occupied",
  "Under Maintenance",
];

const ROOM_TYPE_OPTIONS: UnitRoomType[] = [
  "Studio",
  "1 Bedroom",
  "2 Bedroom",
  "3 Bedroom",
  "En-suite Room",
];

const FLOOR_OPTIONS = ["Ground", "First", "Second", "Third", "Fourth"];

const unitFormSchema = z.object({
  unitNumber: z.string().min(1, "Unit / Room name is required"),
  floor: z.string().min(1, "Floor is required"),
  type: z.enum([
    "Studio",
    "1 Bedroom",
    "2 Bedroom",
    "3 Bedroom",
    "1 Bed Flat",
    "2 Bed Flat",
    "3 Bed Flat",
    "En-suite Room",
    "Whole House",
  ]),
  targetRent: z.coerce.number().min(1, "Target rent is required"),
  currentRent: z.string().optional(),
  tenantName: z.string().optional(),
  voidDays: z.string().optional(),
  status: z.enum(["Occupied", "Available", "Vacant", "Under Maintenance", "On Hold", "Reserved"]),
});

type UnitFormInput = z.input<typeof unitFormSchema>;
type UnitFormValues = z.output<typeof unitFormSchema>;

const assignTenantSchema = z.object({
  tenantName: z.string().min(2, "Tenant or placement name is required"),
  currentRent: z.coerce.number().min(1, "Monthly rent is required"),
  leaseEndDate: z.string().optional(),
});

type AssignTenantInput = z.input<typeof assignTenantSchema>;
type AssignTenantValues = z.output<typeof assignTenantSchema>;

function getUnitStatusDisplay(status: UnitStatus): { label: string; className: string } {
  switch (status) {
    case "Occupied":
      return { label: "Occupied", className: "text-[#2E7D32] font-medium" };
    case "Available":
    case "Vacant":
      return { label: "Available", className: "text-[#D99B26] font-medium" };
    case "Under Maintenance":
      return { label: "Maintenance", className: "text-[#C62828] font-medium" };
    case "On Hold":
      return { label: "On Hold", className: "text-[#6B7280] font-medium" };
    case "Reserved":
      return { label: "Reserved", className: "text-[#8E6F3E] font-medium" };
    default:
      return { label: status, className: "text-[#2F2F2F] font-medium" };
  }
}

interface PropertyUnitsTabProps {
  property: Property;
  units: Unit[];
  onUnitsChange: React.Dispatch<React.SetStateAction<Unit[]>>;
}

export function PropertyUnitsTab({
  property,
  units,
  onUnitsChange,
}: PropertyUnitsTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>("All Units");
  const [searchQuery, setSearchQuery] = useState("");
  const [floorFilter, setFloorFilter] = useState<string>("all");
  const [roomTypeFilter, setRoomTypeFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modal states
  const [unitModalMode, setUnitModalMode] = useState<"add" | "edit" | null>(null);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [holdConfirmOpen, setHoldConfirmOpen] = useState(false);
  const [isUpdatingHold, setIsUpdatingHold] = useState(false);

  const unitForm = useForm<UnitFormInput, unknown, UnitFormValues>({
    resolver: zodResolver(unitFormSchema),
    defaultValues: {
      unitNumber: "",
      floor: "Ground",
      type: "Studio",
      targetRent: 1250,
      currentRent: "",
      tenantName: "",
      voidDays: "",
      status: "Available",
    },
  });

  const assignForm = useForm<AssignTenantInput, unknown, AssignTenantValues>({
    resolver: zodResolver(assignTenantSchema),
    defaultValues: {
      tenantName: "",
      currentRent: 1250,
      leaseEndDate: "2027-12-31",
    },
  });

  const availableFloors = useMemo(() => {
    const set = new Set<string>(FLOOR_OPTIONS);
    units.forEach((u) => {
      if (u.floor) set.add(u.floor);
    });
    return Array.from(set);
  }, [units]);

  const availableRoomTypes = useMemo(() => {
    const set = new Set<string>(ROOM_TYPE_OPTIONS);
    units.forEach((u) => {
      if (u.type) set.add(u.type);
    });
    return Array.from(set);
  }, [units]);

  const filteredUnits = useMemo(() => {
    return units.filter((unit) => {
      if (statusFilter === "Available") {
        if (unit.status !== "Available" && unit.status !== "Vacant") return false;
      } else if (statusFilter === "Occupied") {
        if (unit.status !== "Occupied") return false;
      } else if (statusFilter === "Under Maintenance") {
        if (unit.status !== "Under Maintenance") return false;
      }

      if (floorFilter !== "all" && unit.floor !== floorFilter) return false;
      if (roomTypeFilter !== "all" && unit.type !== roomTypeFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesUnit = unit.unitNumber.toLowerCase().includes(q);
        const matchesCode = unit.code.toLowerCase().includes(q);
        const matchesTenant = unit.tenantName?.toLowerCase().includes(q) ?? false;
        if (!matchesUnit && !matchesCode && !matchesTenant) return false;
      }

      return true;
    });
  }, [units, statusFilter, floorFilter, roomTypeFilter, searchQuery]);

  const visibleIds = useMemo(() => filteredUnits.map((u) => u.id), [filteredUnits]);
  const selectedVisibleCount = useMemo(
    () => visibleIds.filter((id) => selectedIds.includes(id)).length,
    [visibleIds, selectedIds]
  );

  const allVisibleSelected =
    visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected =
    selectedVisibleCount > 0 && selectedVisibleCount < visibleIds.length;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleRowSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const openAddModal = () => {
    setEditingUnit(null);
    unitForm.reset({
      unitNumber: `Unit ${units.length + 1}`,
      floor: "Ground",
      type: "Studio",
      targetRent: 1300,
      currentRent: "",
      tenantName: "",
      voidDays: "0",
      status: "Available",
    });
    setUnitModalMode("add");
  };

  const openEditModal = (unit: Unit) => {
    setEditingUnit(unit);
    const target = unit.targetRent ?? unit.monthlyRent;
    const current =
      unit.currentRent !== undefined
        ? unit.currentRent
        : unit.status === "Available" || unit.status === "Vacant"
          ? null
          : unit.monthlyRent;

    unitForm.reset({
      unitNumber: unit.unitNumber,
      floor: unit.floor,
      type: unit.type,
      targetRent: target,
      currentRent: current !== null ? String(current) : "",
      tenantName: unit.tenantName ?? "",
      voidDays: unit.voidDays !== null && unit.voidDays !== undefined ? String(unit.voidDays) : "",
      status: unit.status,
    });
    setUnitModalMode("edit");
  };

  const handleSaveUnit = async (values: UnitFormValues) => {
    const parsedCurrentRent =
      values.currentRent && values.currentRent.trim() !== ""
        ? Number(values.currentRent)
        : null;
    const parsedVoidDays =
      values.voidDays && values.voidDays.trim() !== ""
        ? Number(values.voidDays)
        : null;
    const cleanTenant = values.tenantName?.trim() ? values.tenantName.trim() : null;
    const bedroomsCount =
      values.type === "Studio"
        ? 0
        : values.type.startsWith("2")
          ? 2
          : values.type.startsWith("3")
            ? 3
            : 1;

    if (unitModalMode === "edit" && editingUnit) {
      const updated = await unitsService.update(editingUnit.id, {
        unitNumber: values.unitNumber,
        floor: values.floor,
        type: values.type,
        bedrooms: bedroomsCount,
        monthlyRent: parsedCurrentRent ?? values.targetRent,
        targetRent: values.targetRent,
        currentRent: parsedCurrentRent,
        voidDays: parsedVoidDays,
        tenantName: cleanTenant,
        status: values.status,
      });
      onUnitsChange((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      toast.success(`${updated.unitNumber} updated (Mock preview)`);
    } else {
      const created = await unitsService.create({
        code: `U-${String(units.length + 1).padStart(3, "0")}`,
        propertyId: property.id,
        propertyTitle: property.title,
        branchId: property.branchId,
        branchName: property.branchName,
        unitNumber: values.unitNumber,
        floor: values.floor,
        type: values.type,
        bedrooms: bedroomsCount,
        bathrooms: 1,
        monthlyRent: parsedCurrentRent ?? values.targetRent,
        targetRent: values.targetRent,
        currentRent: parsedCurrentRent,
        voidDays: parsedVoidDays,
        depositAmount: Math.round(values.targetRent * 1.15),
        status: values.status,
        tenantId: cleanTenant ? `ten-${units.length + 10}` : null,
        tenantName: cleanTenant,
        leaseEndDate: cleanTenant ? "2027-12-31" : null,
      });
      onUnitsChange((prev) => [...prev, created]);
      toast.success(`${created.unitNumber} added (Mock preview)`);
    }

    setUnitModalMode(null);
    setEditingUnit(null);
  };

  const handleOpenAssignModal = () => {
    if (selectedIds.length === 0) {
      toast.info("Select at least one unit using the checkboxes first.");
      return;
    }
    const firstSelected = units.find((u) => u.id === selectedIds[0]);
    assignForm.reset({
      tenantName: "",
      currentRent: firstSelected?.targetRent ?? firstSelected?.monthlyRent ?? 1250,
      leaseEndDate: "2027-12-31",
    });
    setAssignModalOpen(true);
  };

  const handleAssignTenant = async (values: AssignTenantValues) => {
    const updatedUnits = await Promise.all(
      selectedIds.map((id) =>
        unitsService.update(id, {
          tenantName: values.tenantName.trim(),
          currentRent: values.currentRent,
          monthlyRent: values.currentRent,
          voidDays: null,
          status: "Occupied",
          leaseEndDate: values.leaseEndDate || null,
        })
      )
    );
    const updatedMap = new Map(updatedUnits.map((u) => [u.id, u]));
    onUnitsChange((prev) => prev.map((u) => updatedMap.get(u.id) ?? u));
    setSelectedIds([]);
    setAssignModalOpen(false);
    toast.success(
      `Assigned ${values.tenantName.trim()} to ${updatedUnits.length} unit${updatedUnits.length > 1 ? "s" : ""} (Mock preview)`
    );
  };

  const handleOpenHoldConfirm = () => {
    if (selectedIds.length === 0) {
      toast.info("Select at least one unit to put on hold.");
      return;
    }
    setHoldConfirmOpen(true);
  };

  const handleConfirmPutOnHold = async () => {
    setIsUpdatingHold(true);
    try {
      const updatedUnits = await Promise.all(
        selectedIds.map((id) =>
          unitsService.update(id, {
            status: "On Hold",
          })
        )
      );
      const updatedMap = new Map(updatedUnits.map((u) => [u.id, u]));
      onUnitsChange((prev) => prev.map((u) => updatedMap.get(u.id) ?? u));
      setSelectedIds([]);
      setHoldConfirmOpen(false);
      toast.success(
        `${updatedUnits.length} unit${updatedUnits.length > 1 ? "s" : ""} placed On Hold (Mock preview)`
      );
    } finally {
      setIsUpdatingHold(false);
    }
  };

  const resetFilters = () => {
    setStatusFilter("All Units");
    setSearchQuery("");
    setFloorFilter("all");
    setRoomTypeFilter("all");
  };

  const selectedUnitLabels = units
    .filter((u) => selectedIds.includes(u.id))
    .map((u) => u.unitNumber)
    .join(", ");

  return (
    <Card className="p-5 sm:p-6">
      {/* Section Header + Status Filter Row + Add Unit CTA matching Units.png */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-3.5">
          <div className="flex items-center gap-2.5">
            <Box className="h-5 w-5 text-[#111827]" strokeWidth={1.8} aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-[#111827] sm:text-xl">
              Units
            </h2>
          </div>

          {/* 4 Status Filter Buttons */}
          <div
            role="group"
            aria-label="Filter units by status"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_FILTERS.map((filter) => {
              const isSelected = statusFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(filter)}
                  className={cn(
                    "h-9 rounded-md border px-3.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap",
                    isSelected
                      ? "border-[#0B1F3B] bg-[#0B1F3B] text-white"
                      : "border-[#E5E0D8] bg-white text-[#2F2F2F] hover:border-[#C9C1B4] hover:bg-[#FAF8F4]"
                  )}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </div>

        <PermissionGate permission="units:write">
          <Button
            variant="gold"
            onClick={openAddModal}
            className="h-10 self-start rounded-md px-5 font-medium sm:mt-4"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Unit
          </Button>
        </PermissionGate>
      </div>

      {/* Search, Dropdown Filters & Bulk Action Controls */}
      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Unit or Room Number */}
          <div className="relative w-full sm:w-56">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search unit or room number"
              aria-label="Search unit or room number"
              className="h-9 pl-9 text-xs sm:text-sm border-[#E5E0D8]"
            />
          </div>

          {/* Floor Dropdown */}
          <div className="w-[130px]">
            <Select value={floorFilter} onValueChange={setFloorFilter}>
              <SelectTrigger aria-label="Filter by floor" className="h-9 text-xs sm:text-sm border-[#E5E0D8]">
                <SelectValue placeholder="Floor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Floor (All)</SelectItem>
                {availableFloors.map((floor) => (
                  <SelectItem key={floor} value={floor}>
                    {floor}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Room Type Dropdown */}
          <div className="w-[148px]">
            <Select value={roomTypeFilter} onValueChange={setRoomTypeFilter}>
              <SelectTrigger aria-label="Filter by room type" className="h-9 text-xs sm:text-sm border-[#E5E0D8]">
                <SelectValue placeholder="Room Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Room Type (All)</SelectItem>
                {availableRoomTypes.map((roomType) => (
                  <SelectItem key={roomType} value={roomType}>
                    {roomType}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Bulk Action Buttons */}
        <PermissionGate permission="units:write">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenAssignModal}
              className="h-9 border-[#E5E0D8] px-3.5 text-xs font-medium text-[#1F2937] sm:text-sm"
            >
              <User className="h-4 w-4 text-[#1F2937]" aria-hidden="true" />
              <span>Assign Tenant / Placement</span>
              {selectedIds.length > 0 && (
                <span className="ml-0.5 rounded-full bg-[#0B1F3B] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                  {selectedIds.length}
                </span>
              )}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenHoldConfirm}
              className="h-9 border-[#E5E0D8] px-3.5 text-xs font-medium text-[#1F2937] sm:text-sm"
            >
              <Hand className="h-4 w-4 text-[#1F2937]" aria-hidden="true" />
              <span>Put on Hold</span>
            </Button>
          </div>
        </PermissionGate>
      </div>

      {/* Units Data Table matching Units.png */}
      <div className="mt-5">
        {filteredUnits.length === 0 ? (
          <EmptyState
            title="No units match your filters"
            description="Try clearing your search term or switching status, floor, or room type filters."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear Filters
              </Button>
            }
          />
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-label="Property units table"
            className="table-scroll-region rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B08D57]"
          >
            <table className="w-full min-w-[820px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">
                Units list for {property.title}
              </caption>
              <thead>
                <tr className="bg-[#E8E8E8]">
                  <th
                    scope="col"
                    className="w-12 rounded-l-lg px-4 py-3 text-center"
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
                        aria-label="Select all visible units"
                      />
                    </div>
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Unit / Room
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Floor
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Room Type
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Target Rent
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Current Rent
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Tenant / Placement
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Void Days
                  </th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Status
                  </th>
                  <th scope="col" className="rounded-r-lg px-4 py-3 text-center text-xs font-semibold text-[#1F2937]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUnits.map((unit) => {
                  const isSelected = selectedIds.includes(unit.id);
                  const targetRent = unit.targetRent ?? unit.monthlyRent;
                  const currentRent =
                    unit.currentRent !== undefined
                      ? unit.currentRent
                      : unit.status === "Available" || unit.status === "Vacant"
                        ? null
                        : unit.monthlyRent;
                  const statusDisplay = getUnitStatusDisplay(unit.status);

                  return (
                    <tr
                      key={unit.id}
                      className={cn(
                        "transition-colors hover:bg-[#FAF8F4]",
                        isSelected && "bg-[#F4EFE6]/60"
                      )}
                    >
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center">
                        <div className="flex justify-center">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleRowSelection(unit.id)}
                            aria-label={`Select ${unit.unitNumber}`}
                          />
                        </div>
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center font-medium text-[#1F2937]">
                        {unit.unitNumber}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#2F2F2F]">
                        {unit.floor}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#2F2F2F]">
                        {unit.type}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center font-medium text-[#1F2937]">
                        {formatCurrency(targetRent)}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center font-medium text-[#1F2937]">
                        {currentRent !== null ? formatCurrency(currentRent) : "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#2F2F2F]">
                        {unit.tenantName ?? "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center text-[#2F2F2F]">
                        {unit.voidDays !== null && unit.voidDays !== undefined && unit.voidDays > 0
                          ? `${unit.voidDays} days`
                          : "–"}
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center">
                        <span className={statusDisplay.className}>
                          {statusDisplay.label}
                        </span>
                      </td>
                      <td className="border-b border-[#EFECE6] px-4 py-4 text-center">
                        <PermissionGate
                          permission="units:write"
                          fallback={<span className="text-xs text-[#8A8F98]">–</span>}
                        >
                          <button
                            type="button"
                            onClick={() => openEditModal(unit)}
                            aria-label={`Edit ${unit.unitNumber}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#2F2F2F] transition-colors hover:bg-[#F4EFE6] hover:text-[#0B1F3B] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </PermissionGate>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Unit Modal */}
      <Dialog
        open={unitModalMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setUnitModalMode(null);
            setEditingUnit(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {unitModalMode === "edit" ? `Edit ${editingUnit?.unitNumber ?? "Unit"}` : "Add New Unit"}
            </DialogTitle>
            <DialogDescription>
              {unitModalMode === "edit"
                ? `Update room details, rent, and status for ${property.title}.`
                : `Create a unit or room record for ${property.title}.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={unitForm.handleSubmit(handleSaveUnit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pu-name">Unit / Room</Label>
                <Input id="pu-name" placeholder="e.g. Unit 5" {...unitForm.register("unitNumber")} />
                {unitForm.formState.errors.unitNumber && (
                  <p className="text-xs text-red-600">{unitForm.formState.errors.unitNumber.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-floor">Floor</Label>
                <select
                  id="pu-floor"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...unitForm.register("floor")}
                >
                  {availableFloors.map((floor) => (
                    <option key={floor} value={floor}>
                      {floor}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-type">Room Type</Label>
                <select
                  id="pu-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...unitForm.register("type")}
                >
                  {ROOM_TYPE_OPTIONS.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-status">Status</Label>
                <select
                  id="pu-status"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  {...unitForm.register("status")}
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Under Maintenance">Under Maintenance</option>
                  <option value="On Hold">On Hold</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-target">Target Rent (£)</Label>
                <Input id="pu-target" type="number" min={1} {...unitForm.register("targetRent")} />
                {unitForm.formState.errors.targetRent && (
                  <p className="text-xs text-red-600">{unitForm.formState.errors.targetRent.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-current">Current Rent (£)</Label>
                <Input
                  id="pu-current"
                  type="number"
                  min={0}
                  placeholder="Leave blank if vacant"
                  {...unitForm.register("currentRent")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-tenant">Tenant / Placement</Label>
                <Input
                  id="pu-tenant"
                  placeholder="Optional tenant name"
                  {...unitForm.register("tenantName")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pu-void">Void Days</Label>
                <Input
                  id="pu-void"
                  type="number"
                  min={0}
                  placeholder="e.g. 12"
                  {...unitForm.register("voidDays")}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setUnitModalMode(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold" disabled={unitForm.formState.isSubmitting}>
                {unitModalMode === "edit" ? "Save Changes" : "Add Unit"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Tenant / Placement Modal */}
      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Tenant / Placement</DialogTitle>
            <DialogDescription>
              Assigning to: <span className="font-medium text-[#0B1F3B]">{selectedUnitLabels}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={assignForm.handleSubmit(handleAssignTenant)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="at-name">Tenant / Council Placement Name</Label>
              <Input
                id="at-name"
                placeholder="e.g. Oliver Bennett or LB Redbridge"
                {...assignForm.register("tenantName")}
              />
              {assignForm.formState.errors.tenantName && (
                <p className="text-xs text-red-600">{assignForm.formState.errors.tenantName.message}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="at-rent">Current Rent (£ / mo)</Label>
                <Input id="at-rent" type="number" min={1} {...assignForm.register("currentRent")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="at-end">Lease End Date</Label>
                <Input id="at-end" type="date" {...assignForm.register("leaseEndDate")} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="gold" disabled={assignForm.formState.isSubmitting}>
                Confirm Assignment
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Put on Hold Confirmation Dialog */}
      <ConfirmDialog
        open={holdConfirmOpen}
        onOpenChange={setHoldConfirmOpen}
        title="Put Selected Units on Hold?"
        description={`This will update the status of ${selectedUnitLabels} to On Hold in the current mock preview session.`}
        confirmLabel="Put on Hold"
        isSubmitting={isUpdatingHold}
        onConfirm={handleConfirmPutOnHold}
      />
    </Card>
  );
}
