"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileSignature, Plus } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBranch } from "@/hooks/use-branch";
import { leasesService, propertiesService } from "@/services/api";
import type { LeaseRecord, LeaseStatus, Property } from "@/types/entities";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

const TENANT_MODULE_TABS = [
  { label: "Tenants & Councils", href: "/tenants" },
  { label: "Lease Records", href: "/tenants/leases" },
];

export function LeasesView() {
  const { activeBranchId } = useBranch();
  const [leases, setLeases] = useState<LeaseRecord[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | LeaseStatus>("All");
  const [addOpen, setAddOpen] = useState(false);

  const [formState, setFormState] = useState({
    propertyId: "",
    unitCode: "U-001A",
    tenantName: "",
    startDate: "2026-12-15",
    endDate: "2027-12-14",
    monthlyRent: 1900,
    depositAmount: 2190,
    depositScheme: "DPS" as LeaseRecord["depositScheme"],
  });

  useEffect(() => {
    Promise.all([leasesService.list(activeBranchId), propertiesService.list(activeBranchId)])
      .then(([l, p]) => {
        setLeases(l);
        setProperties(p);
        if (p[0]) setFormState((f) => ({ ...f, propertyId: p[0].id }));
      })
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const filtered = useMemo(
    () => (statusFilter === "All" ? leases : leases.filter((l) => l.status === statusFilter)),
    [leases, statusFilter]
  );

  const handleCreateLease = async (e: React.FormEvent) => {
    e.preventDefault();
    const prop = properties.find((p) => p.id === formState.propertyId) ?? properties[0];
    if (!prop) {
      toast.error("Please select a property first.");
      return;
    }
    try {
      const created = await leasesService.create({
        propertyId: prop.id,
        propertyTitle: prop.title,
        unitCode: formState.unitCode,
        tenantId: "",
        tenantName: formState.tenantName,
        landlordName: prop.landlordName ?? "Assigned Landlord",
        branchId: prop.branchId,
        startDate: formState.startDate,
        endDate: formState.endDate,
        monthlyRent: Number(formState.monthlyRent),
        depositAmount: Number(formState.depositAmount),
        depositScheme: formState.depositScheme,
        status: "Active",
      });
      setLeases((prev) => [created, ...prev]);
      setAddOpen(false);
      setFormState((f) => ({ ...f, tenantName: "" }));
      toast.success(`Lease ${created.leaseNumber} created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create lease.");
    }
  };

  const columns = useMemo<DataTableColumn<LeaseRecord>[]>(
    () => [
      {
        accessorKey: "leaseNumber",
        header: "Lease No.",
        cell: ({ row }) => <span className="font-semibold text-[#0B1F3B]">{row.original.leaseNumber}</span>,
      },
      {
        accessorKey: "propertyTitle",
        header: "Property",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-[#0B1F3B]">{row.original.propertyTitle}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.unitCode}</p>
          </div>
        ),
      },
      { accessorKey: "tenantName", header: "Tenant" },
      {
        accessorKey: "startDate",
        header: "Term",
        cell: ({ row }) => (
          <span className="text-xs text-[#2F2F2F]">
            {formatDate(row.original.startDate)} → {formatDate(row.original.endDate)}
          </span>
        ),
      },
      {
        accessorKey: "monthlyRent",
        header: "Rent",
        cell: ({ row }) => <span className="font-semibold text-[#0B1F3B]">{formatCurrency(row.original.monthlyRent)}</span>,
      },
      {
        accessorKey: "depositAmount",
        header: "Deposit",
        cell: ({ row }) => (
          <span className="text-xs text-[#6B7280]">
            {row.original.depositAmount > 0
              ? `${formatCurrency(row.original.depositAmount)} (${row.original.depositScheme})`
              : "Council Guarantee"}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} showDot />,
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lease Records"
        subtitle="Track AST agreements, council leases, deposit schemes, and renewal dates."
        icon={<FileSignature className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="tenants:write">
            <Button variant="gold" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Lease Record
            </Button>
          </PermissionGate>
        }
      />

      <ModuleRouteTabs items={TENANT_MODULE_TABS} ariaLabel="Tenant module sections" />

      <Card className="p-5">
        <DataTable
          data={filtered}
          columns={columns}
          caption="Lease records table"
          showSearch
          searchPlaceholder="Search lease number, tenant, or property..."
          isLoading={loading}
          toolbarLeft={
            <div role="tablist" aria-label="Lease status filter" className="tabs-scroll-row gap-1.5">
              {(["All", "Active", "Expiring Soon", "Pending Renewal", "Expired"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab}
                  onClick={() => setStatusFilter(tab)}
                  className={cn(
                    "shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer",
                    statusFilter === tab
                      ? "bg-[#0B1F3B] text-white"
                      : "bg-[#F4EFE6] text-[#2F2F2F] hover:bg-[#EAE2D3]"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          }
        />
      </Card>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Lease Record</DialogTitle>
            <DialogDescription>Record tenancy dates, rent, and deposit protection details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLease} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ls-prop">Property</Label>
                <select
                  id="ls-prop"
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="ls-tenant">Tenant Name</Label>
                <Input
                  id="ls-tenant"
                  required
                  value={formState.tenantName}
                  onChange={(e) => setFormState((f) => ({ ...f, tenantName: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ls-start">Start Date</Label>
                <Input
                  id="ls-start"
                  type="date"
                  required
                  value={formState.startDate}
                  onChange={(e) => setFormState((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ls-end">End Date</Label>
                <Input
                  id="ls-end"
                  type="date"
                  required
                  value={formState.endDate}
                  onChange={(e) => setFormState((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ls-rent">Monthly Rent (£)</Label>
                <Input
                  id="ls-rent"
                  type="number"
                  value={formState.monthlyRent}
                  onChange={(e) => setFormState((f) => ({ ...f, monthlyRent: Number(e.target.value) }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ls-scheme">Deposit Scheme</Label>
                <select
                  id="ls-scheme"
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                  value={formState.depositScheme}
                  onChange={(e) =>
                    setFormState((f) => ({ ...f, depositScheme: e.target.value as LeaseRecord["depositScheme"] }))
                  }
                >
                  <option value="DPS">DPS</option>
                  <option value="TDS">TDS</option>
                  <option value="MyDeposits">MyDeposits</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
              <Button type="submit" variant="gold">Save Lease</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
