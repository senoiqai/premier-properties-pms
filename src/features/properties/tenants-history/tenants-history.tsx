"use client";

import React, { useMemo, useState } from "react";
import { Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PermissionGate } from "@/components/shared/permission-gate";
import { TenantSummaryCards } from "@/features/properties/tenants-history/tenant-summary-cards";
import { TenantCategoryTabs } from "@/features/properties/tenants-history/tenant-category-tabs";
import { CurrentTenantsTable } from "@/features/properties/tenants-history/current-tenants-table";
import { PreviousTenantsTable } from "@/features/properties/tenants-history/previous-tenants-table";
import { CouncilPlacementsTable } from "@/features/properties/tenants-history/council-placements-table";
import {
  AssignTenantDialog,
  EditTenantDialog,
  PreviousTenantDetailsDialog,
} from "@/features/properties/tenants-history/tenant-dialogs";
import {
  getInitialPropertyTenants,
  type PreviousTenantRecord,
  type PropertyTenantRecord,
  type TenantCategoryTab,
} from "@/features/properties/tenants-history/types";
import type { LeaseRecord, Property, Unit } from "@/types/entities";

interface TenantsHistoryProps {
  property: Property;
  units: Unit[];
  leases?: LeaseRecord[];
}

export function TenantsHistory({ property, units, leases = [] }: TenantsHistoryProps) {
  const initialData = useMemo(
    () => getInitialPropertyTenants(property.id, leases),
    [property.id, leases]
  );

  const [currentTenants, setCurrentTenants] = useState<PropertyTenantRecord[]>(
    () => initialData.current
  );
  const [previousTenants] = useState<PreviousTenantRecord[]>(
    () => initialData.previous
  );

  const [activeCategory, setActiveCategory] = useState<TenantCategoryTab>("current");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [assignOpen, setAssignOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<PropertyTenantRecord | null>(null);
  const [viewingPrevious, setViewingPrevious] = useState<PreviousTenantRecord | null>(null);

  const councilPlacements = useMemo(
    () => currentTenants.filter((t) => t.type === "Council"),
    [currentTenants]
  );

  const unitOptions = useMemo(() => {
    const names = units.map((u) => u.unitNumber);
    return names.length > 0 ? names : ["Unit 1", "Unit 2", "Unit 3", "Unit 4"];
  }, [units]);

  const handleToggleSelectAll = () => {
    if (selectedIds.length === currentTenants.length && currentTenants.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(currentTenants.map((t) => t.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignTenant = (input: Omit<PropertyTenantRecord, "id">) => {
    const created: PropertyTenantRecord = {
      ...input,
      id: `pt-${Date.now()}`,
    };
    setCurrentTenants((prev) => [...prev, created]);
    toast.success(`${created.tenantName} assigned to ${created.unit} (Mock preview)`);
  };

  const handleEditTenant = (updated: PropertyTenantRecord) => {
    setCurrentTenants((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    toast.success(`${updated.tenantName} updated (Mock preview)`);
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      {/* Header Row matching Tenants.png */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#111827]" strokeWidth={1.8} aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-[#111827] sm:text-xl">
              Tenants &amp; History
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#6E6A63] sm:text-[13px]">
            View current and previous tenants associated with this property.
          </p>
        </div>

        <PermissionGate permission="tenants:write">
          <Button
            variant="gold"
            onClick={() => setAssignOpen(true)}
            className="h-10 self-start rounded-md px-5 font-medium"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Assign Tenant
          </Button>
        </PermissionGate>
      </div>

      {/* 3 Derived KPI Summary Cards */}
      <TenantSummaryCards
        currentCount={currentTenants.length}
        previousCount={previousTenants.length}
        councilCount={councilPlacements.length}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Category Filter Tabs */}
      <TenantCategoryTabs
        activeCategory={activeCategory}
        onChange={setActiveCategory}
      />

      {/* Active Category Tables */}
      {activeCategory === "current" && (
        <div className="space-y-6">
          <section aria-labelledby="current-tenants-heading" className="space-y-3">
            <h3
              id="current-tenants-heading"
              className="text-base font-bold text-[#111827]"
            >
              Current Tenants
            </h3>
            <CurrentTenantsTable
              tenants={currentTenants}
              selectedIds={selectedIds}
              onToggleSelectAll={handleToggleSelectAll}
              onToggleSelectOne={handleToggleSelectOne}
              onEdit={setEditingTenant}
            />
          </section>

          <section aria-labelledby="previous-tenants-heading" className="space-y-3 pt-1">
            <h3
              id="previous-tenants-heading"
              className="text-base font-bold text-[#111827]"
            >
              Previous Tenants
            </h3>
            <PreviousTenantsTable
              records={previousTenants}
              onViewDetails={setViewingPrevious}
            />
          </section>
        </div>
      )}

      {activeCategory === "previous" && (
        <section aria-labelledby="previous-only-heading" className="space-y-3">
          <h3 id="previous-only-heading" className="text-base font-bold text-[#111827]">
            Previous Tenants
          </h3>
          <PreviousTenantsTable
            records={previousTenants}
            onViewDetails={setViewingPrevious}
          />
        </section>
      )}

      {activeCategory === "council" && (
        <section aria-labelledby="council-placements-heading" className="space-y-3">
          <h3 id="council-placements-heading" className="text-base font-bold text-[#111827]">
            Council Placements
          </h3>
          <CouncilPlacementsTable
            placements={councilPlacements}
            onEdit={setEditingTenant}
          />
        </section>
      )}

      {/* Dialogs */}
      <AssignTenantDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        unitOptions={unitOptions}
        propertyTitle={property.title}
        onSave={handleAssignTenant}
      />

      <EditTenantDialog
        tenant={editingTenant}
        onOpenChange={(open) => !open && setEditingTenant(null)}
        unitOptions={unitOptions}
        onSave={handleEditTenant}
      />

      <PreviousTenantDetailsDialog
        record={viewingPrevious}
        onOpenChange={(open) => !open && setViewingPrevious(null)}
      />
    </Card>
  );
}
