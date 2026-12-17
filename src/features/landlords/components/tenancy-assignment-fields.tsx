"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Home, Search } from "lucide-react";
import { useBranch } from "@/hooks/use-branch";
import { canonicalPropertiesService } from "@/services/api/canonical-properties-service";
import type { BuildingGroup, RentableProperty } from "@/types/property-architecture";
import type {
  LandlordTenancyAssignment,
  LandlordTenancyType,
} from "@/features/landlords/data/landlords-module-data";
import { cn } from "@/lib/utils";

export interface TenancyAssignmentDraft {
  tenantType: LandlordTenancyType;
  propertyId: string;
  propertyAddress: string;
  unitId: string;
  unitLabel: string;
  moveInDate: string;
  leaseEndDate: string;
}

export const EMPTY_TENANCY_ASSIGNMENT_DRAFT: TenancyAssignmentDraft = {
  tenantType: "Private",
  propertyId: "",
  propertyAddress: "",
  unitId: "",
  unitLabel: "",
  moveInDate: "",
  leaseEndDate: "",
};

export function toTenancyAssignmentDraft(
  assignment?: LandlordTenancyAssignment | null
): TenancyAssignmentDraft {
  if (!assignment) return { ...EMPTY_TENANCY_ASSIGNMENT_DRAFT };
  return {
    tenantType: assignment.tenantType,
    propertyId: assignment.propertyId,
    propertyAddress: assignment.propertyAddress,
    unitId: assignment.unitId ?? "",
    unitLabel: assignment.unitLabel ?? "",
    moveInDate: assignment.moveInDate ?? "",
    leaseEndDate: assignment.leaseEndDate ?? "",
  };
}

export function validateTenancyAssignmentDraft(
  draft: TenancyAssignmentDraft
): { error: string | null; assignment: LandlordTenancyAssignment | null } {
  const hasAny =
    Boolean(draft.propertyId) ||
    Boolean(draft.unitId) ||
    Boolean(draft.moveInDate) ||
    Boolean(draft.leaseEndDate);

  if (!hasAny) {
    return { error: null, assignment: null };
  }

  if (!draft.propertyId) {
    return {
      error: "Please select a Property before saving tenancy assignment details.",
      assignment: null,
    };
  }

  if (draft.moveInDate && draft.leaseEndDate && draft.leaseEndDate < draft.moveInDate) {
    return {
      error: "Lease End Date cannot be earlier than Move-in Date.",
      assignment: null,
    };
  }

  return {
    error: null,
    assignment: {
      tenantType: draft.tenantType,
      propertyId: draft.propertyId,
      propertyAddress: draft.propertyAddress,
      unitId: draft.unitId || null,
      unitLabel: draft.unitLabel || null,
      moveInDate: draft.moveInDate || null,
      leaseEndDate: draft.leaseEndDate || null,
    },
  };
}

interface SelectableUnitOption {
  id: string;
  label: string;
}

interface SelectablePropertyOption {
  id: string;
  code: string;
  address: string;
  units: SelectableUnitOption[];
}

interface TenancyAssignmentFieldsProps {
  value: TenancyAssignmentDraft;
  onChange: (next: TenancyAssignmentDraft) => void;
  error?: string | null;
  idPrefix?: string;
}

export function TenancyAssignmentFields({
  value,
  onChange,
  error,
  idPrefix = "ta",
}: TenancyAssignmentFieldsProps) {
  const { canAccessBranch } = useBranch();
  const [properties, setProperties] = useState<RentableProperty[]>([]);
  const [buildingGroups, setBuildingGroups] = useState<BuildingGroup[]>([]);
  const [propertySearch, setPropertySearch] = useState("");

  useEffect(() => {
    let active = true;
    const load = () => {
      Promise.all([
        canonicalPropertiesService.listProperties(),
        canonicalPropertiesService.listBuildingGroups(),
      ]).then(([propsList, groupsList]) => {
        if (!active) return;
        setProperties(propsList);
        setBuildingGroups(groupsList);
      });
    };
    load();
    const unsub = canonicalPropertiesService.subscribe(load);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Reuse existing canonical properties & building groups (no duplicate records)
  const propertyOptions = useMemo<SelectablePropertyOption[]>(() => {
    const accessibleProps = properties.filter(
      (p) => canAccessBranch(p.branchId) && p.portfolioStatus !== "Archived"
    );
    const accessibleGroups = buildingGroups.filter((bg) => canAccessBranch(bg.branchId));

    const options: SelectablePropertyOption[] = [];

    for (const bg of accessibleGroups) {
      const childUnits = accessibleProps
        .filter((p) => p.buildingGroupId === bg.id)
        .sort((a, b) => a.code.localeCompare(b.code))
        .map((p) => ({
          id: p.id,
          label: p.address.unitLabel ? `${p.address.unitLabel} (${p.code})` : p.code,
        }));

      const fullAddr = `${bg.address.addressLine1}, ${bg.address.city} ${bg.address.postcode}`;
      options.push({
        id: bg.id,
        code: bg.code,
        address: fullAddr,
        units: childUnits,
      });
    }

    for (const prop of accessibleProps) {
      if (prop.buildingGroupId) continue;
      options.push({
        id: prop.id,
        code: prop.code,
        address: prop.title,
        units: [],
      });
    }

    return options.sort((a, b) => a.address.localeCompare(b.address));
  }, [properties, buildingGroups, canAccessBranch]);

  const filteredPropertyOptions = useMemo(() => {
    const q = propertySearch.trim().toLowerCase();
    if (!q) return propertyOptions;
    return propertyOptions.filter(
      (opt) =>
        opt.id === value.propertyId ||
        opt.address.toLowerCase().includes(q) ||
        opt.code.toLowerCase().includes(q)
    );
  }, [propertyOptions, propertySearch, value.propertyId]);

  const selectedProperty = useMemo(
    () => propertyOptions.find((opt) => opt.id === value.propertyId) ?? null,
    [propertyOptions, value.propertyId]
  );

  const availableUnits = selectedProperty?.units ?? [];
  const hasUnits = availableUnits.length > 0;
  const dateRangeInvalid =
    Boolean(value.moveInDate) &&
    Boolean(value.leaseEndDate) &&
    value.leaseEndDate < value.moveInDate;

  const fieldClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15 disabled:cursor-not-allowed disabled:bg-[#F3F4F6] disabled:text-[#6B7280]";

  const handlePropertySelect = (nextPropId: string) => {
    const found = propertyOptions.find((opt) => opt.id === nextPropId) ?? null;
    // Clear selected unit immediately when property changes
    onChange({
      ...value,
      propertyId: found?.id ?? "",
      propertyAddress: found?.address ?? "",
      unitId: "",
      unitLabel: "",
    });
  };

  const handleUnitSelect = (nextUnitId: string) => {
    const unit = availableUnits.find((u) => u.id === nextUnitId) ?? null;
    onChange({
      ...value,
      unitId: unit?.id ?? "",
      unitLabel: unit?.label ?? "",
    });
  };

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* 1. Tenant Type */}
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-tenant-type`}
            className="block text-sm font-semibold text-[#1E242E]"
          >
            Tenant Type
          </label>
          <select
            id={`${idPrefix}-tenant-type`}
            value={value.tenantType}
            onChange={(e) =>
              onChange({
                ...value,
                tenantType: e.target.value as LandlordTenancyType,
              })
            }
            className={fieldClass}
          >
            <option value="Private">Private</option>
            <option value="Council">Council</option>
          </select>
        </div>

        {/* 2. Property (with address search) */}
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
          <label
            htmlFor={`${idPrefix}-property`}
            className="block text-sm font-semibold text-[#1E242E]"
          >
            Property
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8F98]"
                aria-hidden="true"
              />
              <input
                id={`${idPrefix}-property-search`}
                type="text"
                aria-label="Search property by address"
                placeholder="Search property address..."
                value={propertySearch}
                onChange={(e) => setPropertySearch(e.target.value)}
                className={cn(fieldClass, "pl-8")}
              />
            </div>
            <div className="sm:col-span-3">
              <select
                id={`${idPrefix}-property`}
                value={value.propertyId}
                onChange={(e) => handlePropertySelect(e.target.value)}
                className={fieldClass}
              >
                <option value="">Select a property…</option>
                {filteredPropertyOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.address} ({opt.code})
                    {opt.units.length > 0 ? ` — ${opt.units.length} units/rooms` : " — Standalone"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Unit / Room (dependent on Property) */}
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-unit`}
            className="block text-sm font-semibold text-[#1E242E]"
          >
            Unit / Room
          </label>
          <select
            id={`${idPrefix}-unit`}
            value={value.unitId}
            disabled={!selectedProperty || !hasUnits}
            onChange={(e) => handleUnitSelect(e.target.value)}
            className={fieldClass}
          >
            {!selectedProperty ? (
              <option value="">Select a property first…</option>
            ) : !hasUnits ? (
              <option value="">Whole property (no separate units)</option>
            ) : (
              <>
                <option value="">Select a unit or room…</option>
                {availableUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label}
                  </option>
                ))}
              </>
            )}
          </select>
          {selectedProperty && !hasUnits && (
            <p className="text-[11px] text-[#6B7280]">
              Standalone property — no separate units or rooms.
            </p>
          )}
        </div>

        {/* 4. Move-in Date */}
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-move-in`}
            className="block text-sm font-semibold text-[#1E242E]"
          >
            Move-in Date
          </label>
          <input
            id={`${idPrefix}-move-in`}
            type="date"
            value={value.moveInDate}
            onChange={(e) => onChange({ ...value, moveInDate: e.target.value })}
            className={fieldClass}
          />
        </div>

        {/* 5. Lease End Date */}
        <div className="space-y-1.5">
          <label
            htmlFor={`${idPrefix}-lease-end`}
            className="block text-sm font-semibold text-[#1E242E]"
          >
            Lease End Date
          </label>
          <input
            id={`${idPrefix}-lease-end`}
            type="date"
            min={value.moveInDate || undefined}
            value={value.leaseEndDate}
            onChange={(e) => onChange({ ...value, leaseEndDate: e.target.value })}
            className={cn(fieldClass, dateRangeInvalid && "border-red-400")}
          />
          {dateRangeInvalid && (
            <p className="text-xs text-red-600">
              Lease End Date cannot be earlier than Move-in Date.
            </p>
          )}
        </div>
      </div>

      {selectedProperty && (
        <div className="flex items-center gap-2 rounded-lg border border-[#E5E0D8] bg-[#FAF8F4] px-3.5 py-2 text-xs text-[#5C5346]">
          <Home className="h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
          <span>
            Assigning <strong className="text-[#102541]">{value.tenantType}</strong> tenancy on{" "}
            <strong className="text-[#102541]">{selectedProperty.address}</strong>
            {value.unitLabel ? (
              <>
                {" "}
                — <strong className="text-[#102541]">{value.unitLabel}</strong>
              </>
            ) : null}
          </span>
        </div>
      )}
    </div>
  );
}
