"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, ClipboardCheck, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { StatusBadge } from "@/components/shared/status-badge";
import { PermissionGate } from "@/components/shared/permission-gate";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { MAINTENANCE_TABS } from "@/features/maintenance/maintenance-jobs-view";
import { useBranch } from "@/hooks/use-branch";
import { inspectionsService, propertiesService } from "@/services/api";
import type { Inspection, Property } from "@/types/entities";
import { formatDate } from "@/lib/utils";

export function InspectionsView() {
  const searchParams = useSearchParams();
  const { activeBranchId } = useBranch();
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(() => searchParams.get("action") === "new");

  const [formState, setFormState] = useState({
    propertyId: "",
    type: "Routine Quarterly" as Inspection["type"],
    inspectorName: "Priya Patel",
    scheduledDate: "2026-12-18",
    summary: "",
  });

  useEffect(() => {
    Promise.all([inspectionsService.list(activeBranchId), propertiesService.list(activeBranchId)])
      .then(([ins, props]) => {
        setInspections(ins);
        setProperties(props);
        if (props[0]) setFormState((f) => ({ ...f, propertyId: props[0].id }));
      })
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const prop = properties.find((p) => p.id === formState.propertyId) ?? properties[0];
    if (!prop) {
      toast.error("Please select a property first.");
      return;
    }
    try {
      const created = await inspectionsService.create({
        type: formState.type,
        propertyId: prop.id,
        propertyTitle: prop.title,
        unitCode: null,
        branchId: prop.branchId,
        branchName: prop.branchName,
        inspectorName: formState.inspectorName,
        scheduledDate: formState.scheduledDate,
        completedDate: null,
        status: "Scheduled",
        findingsCount: 0,
        summary: formState.summary || "Routine inspection scheduled",
      });
      setInspections((prev) => [created, ...prev]);
      setAddOpen(false);
      setFormState((f) => ({ ...f, summary: "" }));
      toast.success(`Inspection ${created.reference} scheduled`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to schedule inspection.");
    }
  };

  const handleComplete = async (item: Inspection) => {
    const updated = await inspectionsService.updateStatus(item.id, "Completed");
    setInspections((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    toast.success(`${item.reference} marked as completed (Mock preview)`);
  };

  const columns = useMemo<DataTableColumn<Inspection>[]>(
    () => [
      {
        accessorKey: "reference",
        header: "Ref",
        cell: ({ row }) => <span className="font-semibold text-[#0B1F3B]">{row.original.reference}</span>,
      },
      {
        accessorKey: "propertyTitle",
        header: "Property",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#0B1F3B]">{row.original.propertyTitle}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.type}</p>
          </div>
        ),
      },
      { accessorKey: "inspectorName", header: "Inspector" },
      {
        accessorKey: "scheduledDate",
        header: "Scheduled Date",
        cell: ({ row }) => <span>{formatDate(row.original.scheduledDate)}</span>,
      },
      {
        accessorKey: "findingsCount",
        header: "Findings",
        cell: ({ row }) => <span>{row.original.findingsCount}</span>,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} showDot />,
      },
      {
        id: "actions",
        header: "Action",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== "Completed" ? (
            <PermissionGate permission="inspections:write">
              <Button variant="outline" size="sm" onClick={() => handleComplete(row.original)}>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Complete
              </Button>
            </PermissionGate>
          ) : (
            <span className="text-xs text-[#8A8F98]">Done {formatDate(row.original.completedDate)}</span>
          ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inspections"
        subtitle="Schedule and track routine, move-in/move-out, and HMO safety inspections."
        icon={<ClipboardCheck className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="inspections:write">
            <Button variant="gold" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Schedule Inspection
            </Button>
          </PermissionGate>
        }
      />

      <ModuleRouteTabs items={MAINTENANCE_TABS} ariaLabel="Maintenance module sections" />

      <Card className="p-5">
        <DataTable
          data={inspections}
          columns={columns}
          caption="Property inspections schedule"
          showSearch
          searchPlaceholder="Search inspection reference, property, or inspector..."
          isLoading={loading}
        />
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Property Inspection</DialogTitle>
            <DialogDescription>Assign an officer and inspection date.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSchedule} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="in-prop">Property</Label>
              <select
                id="in-prop"
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                value={formState.propertyId}
                onChange={(e) => setFormState((f) => ({ ...f, propertyId: e.target.value }))}
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="in-type">Type</Label>
                <select
                  id="in-type"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  value={formState.type}
                  onChange={(e) => setFormState((f) => ({ ...f, type: e.target.value as Inspection["type"] }))}
                >
                  <option value="Routine Quarterly">Routine Quarterly</option>
                  <option value="Move-In Inventory">Move-In Inventory</option>
                  <option value="Move-Out Check">Move-Out Check</option>
                  <option value="HMO Safety">HMO Safety</option>
                  <option value="Mid-Term">Mid-Term</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="in-date">Date</Label>
                <Input
                  id="in-date"
                  type="date"
                  required
                  value={formState.scheduledDate}
                  onChange={(e) => setFormState((f) => ({ ...f, scheduledDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="in-who">Inspector Name</Label>
              <Input
                id="in-who"
                required
                value={formState.inspectorName}
                onChange={(e) => setFormState((f) => ({ ...f, inspectorName: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="in-sum">Checklist Notes</Label>
              <Textarea
                id="in-sum"
                value={formState.summary}
                onChange={(e) => setFormState((f) => ({ ...f, summary: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold">Save Inspection</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
