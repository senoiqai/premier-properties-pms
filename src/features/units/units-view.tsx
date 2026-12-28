"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertTriangle,
  Ban,
  Building2,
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
import { IS_MOCK_MODE } from "@/lib/api-client";
import { PageHeader } from "@/components/layout/page-header";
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
import { BranchScopeBar } from "@/components/shared/branch-scope-bar";
import { PermissionGate } from "@/components/shared/permission-gate";
import { RoleGuard } from "@/components/shared/role-guard";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/shared/state-views";
import { useBranch } from "@/hooks/use-branch";
import { usePermissions } from "@/hooks/use-permissions";
import {
  buildCanonicalUnitDirectoryRows,
  computeUnitsStatusCounts,
  DEFAULT_UNITS_DIRECTORY_FILTERS,
  extractPropertyGroupOptions,
  filterCanonicalUnitRows,
  paginateCanonicalUnitRows,
  sortCanonicalUnitRows,
  UNITS_DIRECTORY_PAGE_SIZE,
  type CanonicalUnitDirectoryRow,
  type CanonicalUnitIndicator,
  type UnitsDirectoryFilters,
  type UnitsDirectorySortKey,
  type UnitsStatusTabKey,
} from "@/features/units/adapters/canonical-units-adapter";
import { canonicalPropertiesService } from "@/services/api";
import type {
  BuildingGroup,
  RentableOccupancyStatus,
  RentableProperty,
} from "@/types/entities";
import { getBranchDisplayName } from "@/lib/branch-display";
import { cn, formatCurrency } from "@/lib/utils";

const STATUS_TABS: { key: UnitsStatusTabKey; label: string }[] = [
  { key: "All", label: "All Units" },
  { key: "Available", label: "Available" },
  { key: "Occupied", label: "Occupied" },
  { key: "Under Maintenance", label: "Under Maintenance" },
  { key: "Incomplete", label: "Incomplete" },
];

const assignSchema = z.object({
  tenantName: z.string().min(2, "Tenant or placement name is required"),
  tenancyType: z.enum(["Private Tenant", "Council Placement"]),
  currentRent: z.coerce.number().min(1, "Monthly rent is required"),
});

type AssignFormInput = z.input<typeof assignSchema>;
type AssignFormValues = z.output<typeof assignSchema>;

function UnitStatusBadge({ status }: { status: RentableOccupancyStatus }) {
  const styleMap: Record<RentableOccupancyStatus, { pill: string; dot: string }> = {
    Available: {
      pill: "bg-[#ECFDF5] text-[#16A34A] border-[#BBF7D0]",
      dot: "bg-[#16A34A]",
    },
    Occupied: {
      pill: "bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]",
      dot: "bg-[#2563EB]",
    },
    Reserved: {
      pill: "bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]",
      dot: "bg-[#6D28D9]",
    },
    "Under Maintenance": {
      pill: "bg-[#FFFBEB] text-[#D97706] border-[#FDE68A]",
      dot: "bg-[#D97706]",
    },
    "On Hold": {
      pill: "bg-[#F3F4F6] text-[#64748B] border-[#E5E7EB]",
      dot: "bg-[#64748B]",
    },
    Unavailable: {
      pill: "bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]",
      dot: "bg-[#4B5563]",
    },
    Incomplete: {
      pill: "bg-[#FAF7F0] text-[#8E6F3E] border-[#B8955C]/40",
      dot: "bg-[#B8955C]",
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

function IndicatorBadge({ indicator }: { indicator: CanonicalUnitIndicator }) {
  const styleByKind: Record<CanonicalUnitIndicator["kind"], string> = {
    session_preview: "border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]",
    conflict: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
    possible_duplicate: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
    derived_slot: "border-[#D1D5DB] bg-[#F3F4F6] text-[#4B5563]",
    incomplete_unconfirmed: "border-[#B8955C]/35 bg-[#F7EFE1] text-[#8E6F3E]",
  };

  return (
    <span
      title={indicator.detail}
      className={cn(
        "inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap",
        styleByKind[indicator.kind]
      )}
    >
      {indicator.label}
    </span>
  );
}

export function UnitsView() {
  return (
    <RoleGuard requiredPermission="units:view">
      <UnitsDirectoryContent />
    </RoleGuard>
  );
}

function UnitsDirectoryContent() {
  const { activeBranchId, hasBranchAssignment, canAccessBranch } = useBranch();
  const { can } = usePermissions();
  const canViewProperties = can("properties:view");
  const canWriteUnits = can("units:write") && hasBranchAssignment;
  const effectiveBranchScope = hasBranchAssignment ? activeBranchId : "__none__";

  const [properties, setProperties] = useState<RentableProperty[]>([]);
  const [buildingGroups, setBuildingGroups] = useState<BuildingGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storeVersion, setStoreVersion] = useState(0);

  const [statusTab, setStatusTab] = useState<UnitsStatusTabKey>("All");
  const [draftFilters, setDraftFilters] = useState<UnitsDirectoryFilters>(
    DEFAULT_UNITS_DIRECTORY_FILTERS
  );
  const [appliedFilters, setAppliedFilters] = useState<UnitsDirectoryFilters>(
    DEFAULT_UNITS_DIRECTORY_FILTERS
  );
  const [sortBy, setSortBy] = useState<UnitsDirectorySortKey>("code-asc");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState<number>(1);

  // Bulk action dialogs
  const [assignOpen, setAssignOpen] = useState(false);
  const [voidConfirmOpen, setVoidConfirmOpen] = useState(false);
  const [holdConfirmOpen, setHoldConfirmOpen] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const assignForm = useForm<AssignFormInput, unknown, AssignFormValues>({
    resolver: zodResolver(assignSchema),
    defaultValues: {
      tenantName: "",
      tenancyType: "Private Tenant",
      currentRent: 1150,
    },
  });

  const loadCanonicalUnits = () => {
    setError(null);
    Promise.all([
      canonicalPropertiesService.listProperties(effectiveBranchScope),
      canonicalPropertiesService.listBuildingGroups(effectiveBranchScope),
    ])
      .then(([propsData, bgData]) => {
        setProperties(propsData);
        setBuildingGroups(bgData);
      })
      .catch(() => setError("Unable to load canonical units and occupancy records."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      canonicalPropertiesService.listProperties(effectiveBranchScope),
      canonicalPropertiesService.listBuildingGroups(effectiveBranchScope),
    ])
      .then(([propsData, bgData]) => {
        if (!active) return;
        setProperties(propsData);
        setBuildingGroups(bgData);
        setError(null);
      })
      .catch(() => {
        if (active) setError("Unable to load canonical units and occupancy records.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = canonicalPropertiesService.subscribe(() => {
      if (!active) return;
      setStoreVersion((v) => v + 1);
      Promise.all([
        canonicalPropertiesService.listProperties(effectiveBranchScope),
        canonicalPropertiesService.listBuildingGroups(effectiveBranchScope),
      ])
        .then(([propsData, bgData]) => {
          if (!active) return;
          setProperties(propsData);
          setBuildingGroups(bgData);
        })
        .catch(() => {});
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [effectiveBranchScope]);

  // Strict fail-closed branch enforcement over canonical entities
  const scopedProperties = useMemo(
    () =>
      properties.filter(
        (p) =>
          canAccessBranch(p.branchId) &&
          (activeBranchId === "all" || p.branchId === activeBranchId)
      ),
    [properties, canAccessBranch, activeBranchId]
  );

  const scopedBuildingGroups = useMemo(
    () =>
      buildingGroups.filter(
        (bg) =>
          canAccessBranch(bg.branchId) &&
          (activeBranchId === "all" || bg.branchId === activeBranchId)
      ),
    [buildingGroups, canAccessBranch, activeBranchId]
  );

  // Build pure CanonicalUnitDirectoryRow[] via Stage C2.1 adapter
  const allRows = useMemo<CanonicalUnitDirectoryRow[]>(() => {
    void storeVersion;
    return buildCanonicalUnitDirectoryRows(scopedProperties, scopedBuildingGroups);
  }, [scopedProperties, scopedBuildingGroups, storeVersion]);

  const propertyGroupOptions = useMemo(
    () => extractPropertyGroupOptions(allRows),
    [allRows]
  );

  const validGroupKeys = useMemo(
    () => new Set(propertyGroupOptions.map((opt) => opt.key)),
    [propertyGroupOptions]
  );

  const effectiveDraftGroupKey =
    draftFilters.propertyGroupKey === "all" ||
    validGroupKeys.has(draftFilters.propertyGroupKey)
      ? draftFilters.propertyGroupKey
      : "all";

  const effectiveAppliedFilters = useMemo<UnitsDirectoryFilters>(
    () => ({
      ...appliedFilters,
      branch: "all", // Global branch scoping is strictly managed via BranchScopeBar & BranchProvider
      propertyGroupKey:
        appliedFilters.propertyGroupKey === "all" ||
        validGroupKeys.has(appliedFilters.propertyGroupKey)
          ? appliedFilters.propertyGroupKey
          : "all",
    }),
    [appliedFilters, validGroupKeys]
  );

  const statusCounts = useMemo(() => computeUnitsStatusCounts(allRows), [allRows]);

  const provisionalBreakdown = useMemo(() => {
    const derivedSlotCount = allRows.filter((r) => r.isDerivedSlot).length;
    const possibleDuplicateCount = allRows.filter((r) => r.isPossibleDuplicate).length;
    const conflictCount = allRows.filter((r) => r.hasContradiction).length;
    const nonDerivedCount = allRows.length - derivedSlotCount;
    return {
      derivedSlotCount,
      possibleDuplicateCount,
      conflictCount,
      nonDerivedCount,
    };
  }, [allRows]);

  const filteredAndSortedRows = useMemo(() => {
    const filtered = filterCanonicalUnitRows(allRows, statusTab, effectiveAppliedFilters);
    return sortCanonicalUnitRows(filtered, sortBy);
  }, [allRows, statusTab, effectiveAppliedFilters, sortBy]);

  const pagination = useMemo(
    () => paginateCanonicalUnitRows(filteredAndSortedRows, page, UNITS_DIRECTORY_PAGE_SIZE),
    [filteredAndSortedRows, page]
  );

  const visibleRowIdSet = useMemo(() => new Set(allRows.map((r) => r.id)), [allRows]);
  const activeSelectedIds = useMemo(
    () => selectedIds.filter((id) => visibleRowIdSet.has(id)),
    [selectedIds, visibleRowIdSet]
  );

  const pageIds = pagination.items.map((row) => row.id);
  const allVisibleSelected =
    pageIds.length > 0 && pageIds.every((id) => activeSelectedIds.includes(id));
  const someVisibleSelected =
    !allVisibleSelected && pageIds.some((id) => activeSelectedIds.includes(id));
  const hasSelection = activeSelectedIds.length > 0;

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedFilters({
      ...draftFilters,
      propertyGroupKey: effectiveDraftGroupKey,
    });
    setPage(1);
  };

  const handleResetFilters = () => {
    setStatusTab("All");
    setDraftFilters(DEFAULT_UNITS_DIRECTORY_FILTERS);
    setAppliedFilters(DEFAULT_UNITS_DIRECTORY_FILTERS);
    setSortBy("code-asc");
    setPage(1);
  };

  const selectedRows = useMemo(
    () => allRows.filter((row) => activeSelectedIds.includes(row.id)),
    [allRows, activeSelectedIds]
  );

  const selectedUnitLabels = selectedRows
    .map((r) => `${r.code}${r.unitLabel ? ` (${r.unitLabel})` : ""} — ${r.streetAddress}`)
    .join(", ");

  const handleOpenAssign = () => {
    if (!canWriteUnits || !hasSelection) return;
    const first = selectedRows[0];
    assignForm.reset({
      tenantName: "",
      tenancyType: "Private Tenant",
      currentRent: first?.targetRent ?? 1150,
    });
    setAssignOpen(true);
  };

  const handleAssignSubmit = async (values: AssignFormValues) => {
    if (!canWriteUnits || selectedRows.length === 0) return;
    setIsMutating(true);
    let updatedCount = 0;
    let blockedCount = 0;
    try {
      for (const row of selectedRows) {
        if (!canAccessBranch(row.branchId)) {
          blockedCount += 1;
          continue;
        }
        const canonicalTenantType =
          values.tenancyType === "Council Placement" ? "Council / Housing" : "Private";
        const res = await canonicalPropertiesService.assignTenantToProperty(row.id, {
          tenantName: values.tenantName.trim(),
          tenantType: canonicalTenantType,
          monthlyRent: values.currentRent,
          endPreviousActiveTenancy: true,
        });
        if (res.ok) {
          updatedCount += 1;
        } else {
          blockedCount += 1;
        }
      }

      if (updatedCount > 0) {
        toast.success(
          `Assigned ${values.tenantName.trim()} to ${updatedCount} rentable ${
            updatedCount === 1 ? "record" : "records"
          }${IS_MOCK_MODE ? " (Frontend session preview)" : ""}`
        );
      }
      if (blockedCount > 0) {
        toast.warning(
          `${blockedCount} ${
            blockedCount === 1 ? "record requires" : "records require"
          } manual conflict review on Property Details before tenancy assignment.`
        );
      }
      setSelectedIds([]);
      setAssignOpen(false);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmMarkVoid = async () => {
    if (!canWriteUnits || selectedRows.length === 0) return;
    setIsMutating(true);
    let updatedCount = 0;
    let blockedCount = 0;
    try {
      for (const row of selectedRows) {
        if (!canAccessBranch(row.branchId)) {
          blockedCount += 1;
          continue;
        }
        const res = await canonicalPropertiesService.markPropertyVoid(row.id);
        if (res.ok) {
          updatedCount += 1;
        } else {
          blockedCount += 1;
        }
      }
      if (updatedCount > 0) {
        toast.success(
          `Marked ${updatedCount} rentable ${
            updatedCount === 1 ? "record" : "records"
          } as Available / Void${IS_MOCK_MODE ? " (Frontend session preview)" : ""}`
        );
      }
      if (blockedCount > 0) {
        toast.warning(
          `${blockedCount} ${
            blockedCount === 1 ? "record requires" : "records require"
          } manual conflict review before changing occupancy.`
        );
      }
      setSelectedIds([]);
      setVoidConfirmOpen(false);
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmPutOnHold = async () => {
    if (!canWriteUnits || selectedRows.length === 0) return;
    setIsMutating(true);
    let updatedCount = 0;
    let blockedCount = 0;
    try {
      for (const row of selectedRows) {
        if (!canAccessBranch(row.branchId)) {
          blockedCount += 1;
          continue;
        }
        const res = await canonicalPropertiesService.updatePropertyStatus(row.id, "On Hold");
        if (res.ok) {
          updatedCount += 1;
        } else {
          blockedCount += 1;
        }
      }
      if (updatedCount > 0) {
        toast.success(
          `Placed ${updatedCount} rentable ${
            updatedCount === 1 ? "record" : "records"
          } On Hold${IS_MOCK_MODE ? " (Frontend session preview)" : ""}`
        );
      }
      if (blockedCount > 0) {
        toast.warning(
          `${blockedCount} ${
            blockedCount === 1 ? "record requires" : "records require"
          } manual conflict review before changing status.`
        );
      }
      setSelectedIds([]);
      setHoldConfirmOpen(false);
    } finally {
      setIsMutating(false);
    }
  };

  const pageNumbers: (number | "ellipsis")[] = [];
  for (let p = 1; p <= pagination.totalPages; p++) {
    if (
      p === 1 ||
      p === pagination.totalPages ||
      (p >= pagination.safePage - 1 && p <= pagination.safePage + 1)
    ) {
      pageNumbers.push(p);
    } else if (pageNumbers[pageNumbers.length - 1] !== "ellipsis") {
      pageNumbers.push("ellipsis");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Units & Occupancy"
        subtitle="Canonical rentable properties, HMO rooms, flats, rents, void durations, and building relationships."
        icon={<Layers className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="properties:write">
            <Button variant="gold" asChild className="h-10 px-4 font-semibold">
              <Link href="/properties?action=new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Property / Room
              </Link>
            </Button>
          </PermissionGate>
        }
      />

      {/* Branch Scope Selector / Indicator (Stage 3 aligned) */}
      <BranchScopeBar label="Branch Visibility" />

      {/* Provisional & Derived Record Transparency Strip */}
      {!loading && !error && allRows.length > 0 && statusCounts.needsReview > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#B8955C]/35 bg-[#FAF7F0] px-4 py-3 text-xs text-[#4B443B] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#B8955C]"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-[#102541]">
                Canonical Units View ({allRows.length} provisional{" "}
                {allRows.length === 1 ? "record" : "records"}):
              </strong>{" "}
              {provisionalBreakdown.nonDerivedCount} source-backed rentable{" "}
              {provisionalBreakdown.nonDerivedCount === 1 ? "record" : "records"}
              {provisionalBreakdown.derivedSlotCount > 0 && (
                <>
                  {" "}
                  ·{" "}
                  <strong className="font-semibold text-[#102541]">
                    {provisionalBreakdown.derivedSlotCount} derived HMO room{" "}
                    {provisionalBreakdown.derivedSlotCount === 1 ? "slot" : "slots"}
                  </strong>{" "}
                  pending physical confirmation
                </>
              )}
              {provisionalBreakdown.possibleDuplicateCount > 0 && (
                <>
                  {" "}
                  · {provisionalBreakdown.possibleDuplicateCount} preserved possible duplicate{" "}
                  {provisionalBreakdown.possibleDuplicateCount === 1 ? "record" : "records"}
                </>
              )}
              {provisionalBreakdown.conflictCount > 0 && (
                <>
                  {" "}
                  · {provisionalBreakdown.conflictCount} record with conflict flagged for review
                </>
              )}
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !appliedFilters.reviewOnly;
              setDraftFilters((f) => ({ ...f, reviewOnly: next }));
              setAppliedFilters((f) => ({ ...f, reviewOnly: next }));
              setPage(1);
            }}
            className="shrink-0 self-start rounded-md border border-[#B8955C]/45 bg-white px-2.5 py-1 text-xs font-semibold text-[#102541] transition-colors hover:bg-[#F5F1E9] sm:self-auto cursor-pointer"
          >
            {appliedFilters.reviewOnly
              ? "Show All Records"
              : `Filter Review Items (${statusCounts.needsReview})`}
          </button>
        </div>
      )}

      {/* Occupancy Tabs */}
      <div
        role="tablist"
        aria-label="Filter units by occupancy status"
        className="tabs-scroll-row gap-2 pb-0.5"
      >
        {STATUS_TABS.map(({ key, label }) => {
          const active = statusTab === key;
          const count = statusCounts[key];
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setStatusTab(key);
                setPage(1);
              }}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
                active
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
              )}
            >
              <span>{label}</span>
              <span
                className={cn(
                  "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                  active ? "bg-white/15 text-white" : "bg-[#F1F3F6] text-[#64748B]"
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
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[1.3fr_1.2fr_1fr_0.75fr_0.75fr_0.95fr_1fr_auto] items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="uf-search" className="text-xs font-semibold text-[#252B35]">
              Search
            </Label>
            <Input
              id="uf-search"
              placeholder="Code, address, room, tenant..."
              value={draftFilters.searchQuery}
              onChange={(e) =>
                setDraftFilters((f) => ({ ...f, searchQuery: e.target.value }))
              }
              className="h-10 border-[#E5E7EB] text-sm text-[#252B35]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-prop" className="text-xs font-semibold text-[#252B35]">
              Building / Property
            </Label>
            <select
              id="uf-prop"
              value={effectiveDraftGroupKey}
              onChange={(e) =>
                setDraftFilters((f) => ({ ...f, propertyGroupKey: e.target.value }))
              }
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="all">All Buildings &amp; Properties</option>
              {propertyGroupOptions.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label} ({opt.propertyCount})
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
                setDraftFilters((f) => ({
                  ...f,
                  occupancyStatus: e.target.value as UnitsDirectoryFilters["occupancyStatus"],
                }))
              }
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="Occupied">Occupied</option>
              <option value="Available">Available</option>
              <option value="Reserved">Reserved</option>
              <option value="Under Maintenance">Under Maintenance</option>
              <option value="On Hold">On Hold</option>
              <option value="Unavailable">Unavailable</option>
              <option value="Incomplete">Incomplete</option>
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
              onChange={(e) =>
                setDraftFilters((f) => ({
                  ...f,
                  voidDuration: e.target.value as UnitsDirectoryFilters["voidDuration"],
                }))
              }
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="any">Any Duration</option>
              <option value="1-7">1 – 7 days</option>
              <option value="8-14">8 – 14 days</option>
              <option value="15-30">15 – 30 days</option>
              <option value="30+">30+ days</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="uf-sort" className="text-xs font-semibold text-[#252B35]">
              Sort By
            </Label>
            <select
              id="uf-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as UnitsDirectorySortKey);
                setPage(1);
              }}
              className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
            >
              <option value="code-asc">Code (A–Z)</option>
              <option value="code-desc">Code (Z–A)</option>
              <option value="address-asc">Address &amp; Room</option>
              <option value="rent-desc">Highest Target Rent</option>
              <option value="rent-asc">Lowest Target Rent</option>
              <option value="void-desc">Longest Void</option>
              <option value="status-asc">Occupancy Status</option>
            </select>
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4 xl:col-span-1">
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
              disabled={!hasSelection || !canWriteUnits}
              onClick={handleOpenAssign}
              title={
                hasSelection
                  ? "Assign a tenant or council placement to selected rentable records"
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
                  {activeSelectedIds.length}
                </span>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasSelection || !canWriteUnits}
              onClick={() => setVoidConfirmOpen(true)}
              title={
                hasSelection
                  ? "Mark selected rentable records as Void / Available"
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
              disabled={!hasSelection || !canWriteUnits}
              onClick={() => setHoldConfirmOpen(true)}
              title={
                hasSelection
                  ? "Place selected rentable records On Hold"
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
                {activeSelectedIds.length}{" "}
                {activeSelectedIds.length === 1 ? "record" : "records"} selected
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
            <span>Select one or more rentable records to enable bulk actions</span>
          )}
        </div>
      </div>

      {/* Canonical Units Table Card */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
        {loading ? (
          <div className="p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : error ? (
          <div className="p-6">
            <ErrorState description={error} onRetry={loadCanonicalUnits} />
          </div>
        ) : pagination.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No matching rentable units"
              description="Try adjusting your search, building, rent, or occupancy status filters."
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
            aria-label="Canonical units and occupancy table"
            className="table-scroll-region focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]"
          >
            <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">Canonical units and occupancy listing</caption>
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
                    Code &amp; Unit / Room
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Building / Address &amp; Branch
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Type &amp; Layout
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
                    Rent Achieved
                  </th>
                  <th
                    scope="col"
                    className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center text-xs font-semibold uppercase tracking-wide text-[#252B35] whitespace-nowrap"
                  >
                    Tenant / Placement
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
                    Status &amp; Review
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
                {pagination.items.map((row) => {
                  const selected = activeSelectedIds.includes(row.id);
                  const branchDisplay = getBranchDisplayName(row.branchId, row.branchName);
                  const unitHeadline = row.unitLabel ?? row.propertyCategory;

                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "bg-white transition-colors hover:bg-[#FAF8F4]",
                        selected && "bg-[#F7EFE1]/55"
                      )}
                    >
                      <td className="border-b border-[#E5E7EB] px-4 py-3.5 text-center align-middle">
                        <div className="flex justify-center">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() => toggleSelectOne(row.id)}
                            aria-label={`Select ${row.code}`}
                          />
                        </div>
                      </td>

                      {/* Code & Unit / Room */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded border border-[#E5E0D8] bg-[#FAF8F4] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#102541]">
                              {row.code}
                            </span>
                            {canViewProperties ? (
                              <Link
                                href={`/properties/${row.id}`}
                                className="font-semibold text-[#102541] transition-colors hover:text-[#B8955C] hover:underline"
                              >
                                {unitHeadline}
                              </Link>
                            ) : (
                              <span className="font-semibold text-[#102541]">
                                {unitHeadline}
                              </span>
                            )}
                          </div>
                          {row.legacyUnitId && (
                            <span className="block font-mono text-[10px] text-[#64748B]">
                              Ref: {row.legacyUnitId}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Building / Address & Branch */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle">
                        <div className="min-w-[200px] max-w-[260px] space-y-1">
                          {row.buildingGroupId && row.buildingGroupName ? (
                            <div className="flex items-center gap-1.5">
                              {row.buildingGroupCode && (
                                <span className="shrink-0 rounded bg-[#102541]/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#102541]">
                                  {row.buildingGroupCode}
                                </span>
                              )}
                              {canViewProperties ? (
                                <Link
                                  href={`/properties/${row.buildingGroupId}`}
                                  title={`Open Building Overview: ${row.buildingGroupName}`}
                                  className="truncate font-medium text-[#102541] hover:text-[#B8955C] hover:underline"
                                >
                                  {row.buildingGroupName}
                                </Link>
                              ) : (
                                <span
                                  title={row.buildingGroupName}
                                  className="truncate font-medium text-[#252B35]"
                                >
                                  {row.buildingGroupName}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span
                              title={row.fullAddress}
                              className="block truncate font-medium text-[#252B35]"
                            >
                              {row.streetAddress}, {row.postcode}
                            </span>
                          )}
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span>{branchDisplay}</span>
                            {row.buildingType ? (
                              <>
                                <span>·</span>
                                <span>{row.buildingType}</span>
                              </>
                            ) : (
                              <>
                                <span>·</span>
                                <span>Standalone</span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Type & Layout */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 align-middle whitespace-nowrap">
                        <div className="text-xs font-medium text-[#252B35]">
                          {row.propertyCategory}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          {row.floorRoomSummary ?? "—"}
                        </div>
                      </td>

                      {/* Target Rent */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right align-middle font-semibold text-[#102541] tabular-nums whitespace-nowrap">
                        {row.targetRent !== null ? (
                          formatCurrency(row.targetRent)
                        ) : (
                          <span className="font-normal text-[#64748B]">—</span>
                        )}
                      </td>

                      {/* Current Rent Achieved */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-right align-middle font-semibold tabular-nums whitespace-nowrap">
                        {row.operationalRentAchieved !== null ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="text-[#252B35]">
                              {formatCurrency(row.operationalRentAchieved)}
                            </span>
                            {row.isRentFromSessionPreview && (
                              <span className="text-[10px] font-medium text-[#6D28D9]">
                                Session preview
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="font-normal text-[#64748B]">—</span>
                        )}
                      </td>

                      {/* Current Tenant / Placement */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center align-middle">
                        {row.hasContradiction ? (
                          <span
                            title={row.unresolvedIssues[0]}
                            className="inline-flex items-center rounded border border-[#FECACA] bg-[#FEF2F2] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]"
                          >
                            Conflict — Review
                          </span>
                        ) : row.operationalTenantName ? (
                          <div className="mx-auto max-w-[180px]">
                            <span
                              title={row.operationalTenantName}
                              className="block truncate text-[#252B35]"
                            >
                              {row.operationalTenantName}
                            </span>
                            {row.isTenantFromSessionPreview && (
                              <span className="block text-[10px] font-medium text-[#6D28D9]">
                                Session preview
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </td>

                      {/* Void Days */}
                      <td className="border-b border-[#E5E7EB] px-3 py-3.5 text-center align-middle tabular-nums whitespace-nowrap">
                        {row.operationalVoidDays !== null ? (
                          <span
                            className={cn(
                              "font-medium",
                              row.operationalVoidDays >= 21
                                ? "text-[#D97706]"
                                : "text-[#252B35]"
                            )}
                          >
                            {row.operationalVoidDays}
                          </span>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                      </td>

                      {/* Status & Review Indicators */}
                      <td className="border-b border-[#E5E7EB] px-3.5 py-3.5 text-center align-middle">
                        <div className="flex flex-col items-center gap-1">
                          <UnitStatusBadge status={row.occupancyStatus} />
                          {row.indicators.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-1">
                              {row.indicators.slice(0, 2).map((ind) => (
                                <IndicatorBadge key={ind.kind} indicator={ind} />
                              ))}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="border-b border-[#E5E7EB] px-4 py-3.5 text-right align-middle whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canViewProperties ? (
                            <>
                              <Link
                                href={`/properties/${row.id}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                              >
                                <Eye className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                                View
                              </Link>
                              {row.buildingGroupId && (
                                <Link
                                  href={`/properties/${row.buildingGroupId}`}
                                  title={`Open parent building (${row.buildingGroupCode ?? row.buildingGroupId})`}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#64748B] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4] hover:text-[#102541]"
                                  aria-label={`Open parent building for ${row.code}`}
                                >
                                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </Link>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-[#64748B]">Restricted</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer (10 rows per page) */}
        {!loading && !error && pagination.totalItems > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#E5E7EB] bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#64748B]">
              Showing{" "}
              <span className="font-semibold text-[#252B35]">
                {pagination.startIndex + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-[#252B35]">{pagination.endIndex}</span> of{" "}
              <span className="font-semibold text-[#252B35]">{pagination.totalItems}</span>{" "}
              provisional rentable {pagination.totalItems === 1 ? "record" : "records"}
            </p>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#102541]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </Button>

              {pageNumbers.map((item, idx) =>
                item === "ellipsis" ? (
                  <span
                    key={`el-${idx}`}
                    className="px-1.5 text-xs text-[#64748B]"
                    aria-hidden="true"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPage(item)}
                    aria-current={item === pagination.safePage ? "page" : undefined}
                    className={cn(
                      "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors cursor-pointer",
                      item === pagination.safePage
                        ? "bg-[#102541] text-white"
                        : "border border-[#E5E7EB] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
                    )}
                  >
                    {item}
                  </button>
                )
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagination.safePage >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="h-8 border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#102541]"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Bulk Assign Tenant / Placement Dialog */}
      {canWriteUnits && (
        <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Assign Tenant / Council Placement</DialogTitle>
              <DialogDescription>
                Assign a tenant or council placement to:{" "}
                <span className="font-medium text-[#252B35]">{selectedUnitLabels}</span>
              </DialogDescription>
            </DialogHeader>

            <form
              onSubmit={assignForm.handleSubmit(handleAssignSubmit)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="bu-tenant">Tenant or Council Placement Name</Label>
                <Input
                  id="bu-tenant"
                  placeholder="e.g. Sarah Jones or LB Newham Placement"
                  {...assignForm.register("tenantName")}
                />
                {assignForm.formState.errors.tenantName && (
                  <p className="text-xs text-[#DC2626]">
                    {assignForm.formState.errors.tenantName.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  <Input
                    id="bu-rent"
                    type="number"
                    min={1}
                    {...assignForm.register("currentRent")}
                  />
                  {assignForm.formState.errors.currentRent && (
                    <p className="text-xs text-[#DC2626]">
                      {assignForm.formState.errors.currentRent.message}
                    </p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAssignOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" disabled={isMutating}>
                  {isMutating ? "Assigning..." : "Confirm Assignment"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Bulk Mark Void Confirmation */}
      <ConfirmDialog
        open={voidConfirmOpen}
        onOpenChange={setVoidConfirmOpen}
        title="Mark Selected Records as Void?"
        description={`This will mark ${activeSelectedIds.length} selected rentable ${
          activeSelectedIds.length === 1 ? "record" : "records"
        } as Available / Void${
          IS_MOCK_MODE ? " in frontend session preview state" : ""
        }. Records with unresolved conflicts require manual review on Property Details.`}
        confirmLabel="Mark Void"
        onConfirm={handleConfirmMarkVoid}
      />

      {/* Bulk Put on Hold Confirmation */}
      <ConfirmDialog
        open={holdConfirmOpen}
        onOpenChange={setHoldConfirmOpen}
        title="Place Selected Records On Hold?"
        description={`This will set ${activeSelectedIds.length} selected rentable ${
          activeSelectedIds.length === 1 ? "record" : "records"
        } to On Hold status${
          IS_MOCK_MODE ? " in frontend session preview state" : ""
        }.`}
        confirmLabel="Put on Hold"
        onConfirm={handleConfirmPutOnHold}
      />
    </div>
  );
}
