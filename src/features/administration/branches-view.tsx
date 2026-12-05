"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Building2, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { ModuleRouteTabs } from "@/components/navigation/module-tabs";
import { StatusBadge } from "@/components/shared/status-badge";
import { RoleGuard } from "@/components/shared/role-guard";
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
import { ADMIN_TABS } from "@/features/administration/admin-settings-view";
import { adminService } from "@/services/api";
import type { Branch } from "@/types/entities";

export function BranchesView() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const [formState, setFormState] = useState({
    code: "",
    name: "",
    area: "",
    address: "",
    postcode: "",
    phone: "",
    email: "",
    managerName: "",
  });

  useEffect(() => {
    adminService
      .listBranches()
      .then(setBranches)
      .finally(() => setLoading(false));
  }, []);

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await adminService.createBranch({
      ...formState,
      code: formState.code.toUpperCase(),
      postcode: formState.postcode.toUpperCase(),
      propertyCount: 0,
      unitCount: 0,
      staffCount: 1,
      status: "Active",
    });
    setBranches((prev) => [...prev, created]);
    setAddOpen(false);
    setFormState({ code: "", name: "", area: "", address: "", postcode: "", phone: "", email: "", managerName: "" });
    toast.success(`Branch ${created.name} created (Mock preview)`);
  };

  const columns = useMemo<DataTableColumn<Branch>[]>(
    () => [
      {
        accessorKey: "code",
        header: "Code",
        cell: ({ row }) => <span className="font-mono font-semibold text-[#0B1F3B]">{row.original.code}</span>,
      },
      {
        accessorKey: "name",
        header: "Branch",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#0B1F3B]">{row.original.name}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.address}, {row.original.postcode}</p>
          </div>
        ),
      },
      { accessorKey: "managerName", header: "Branch Manager" },
      { accessorKey: "phone", header: "Phone" },
      {
        accessorKey: "propertyCount",
        header: "Properties / Units",
        cell: ({ row }) => (
          <span className="font-medium text-[#0B1F3B]">
            {row.original.propertyCount} props · {row.original.unitCount} units
          </span>
        ),
      },
      { accessorKey: "staffCount", header: "Staff" },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge status={row.original.status} showDot />,
      },
    ],
    []
  );

  return (
    <RoleGuard requiredPermission="branches:view">
      <div className="space-y-6">
        <PageHeader
          title="Branch Management"
          subtitle="Manage regional Premier Properties offices, branch managers, and coverage zones."
          icon={<Building2 className="h-5 w-5" aria-hidden="true" />}
          actions={
            <PermissionGate permission="branches:write">
              <Button variant="gold" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Branch
              </Button>
            </PermissionGate>
          }
        />

        <ModuleRouteTabs items={ADMIN_TABS} ariaLabel="Administration sections" />

        <Card className="p-5">
          <DataTable
            data={branches}
            columns={columns}
            caption="Regional branch offices"
            showSearch
            searchPlaceholder="Search branch name, code, or manager..."
            isLoading={loading}
          />
        </Card>

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Regional Branch</DialogTitle>
              <DialogDescription>Register a new branch office for portfolio scoping.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddBranch} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="br-code">Branch Code</Label>
                  <Input
                    id="br-code"
                    placeholder="e.g. LDN-S"
                    required
                    value={formState.code}
                    onChange={(e) => setFormState((f) => ({ ...f, code: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="br-name">Branch Name</Label>
                  <Input
                    id="br-name"
                    placeholder="e.g. South London"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="br-addr">Office Address</Label>
                  <Input
                    id="br-addr"
                    required
                    value={formState.address}
                    onChange={(e) => setFormState((f) => ({ ...f, address: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="br-post">Postcode</Label>
                  <Input
                    id="br-post"
                    required
                    value={formState.postcode}
                    onChange={(e) => setFormState((f) => ({ ...f, postcode: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="br-area">Coverage Area</Label>
                  <Input
                    id="br-area"
                    required
                    value={formState.area}
                    onChange={(e) => setFormState((f) => ({ ...f, area: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="br-mgr">Branch Manager</Label>
                  <Input
                    id="br-mgr"
                    required
                    value={formState.managerName}
                    onChange={(e) => setFormState((f) => ({ ...f, managerName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="br-phone">Phone</Label>
                  <Input
                    id="br-phone"
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="br-email">Branch Email</Label>
                  <Input
                    id="br-email"
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button type="submit" variant="gold">Save Branch</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </RoleGuard>
  );
}
