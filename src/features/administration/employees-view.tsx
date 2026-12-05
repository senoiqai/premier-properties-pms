"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, UserCog } from "lucide-react";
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
import { ROLE_DEFINITIONS } from "@/config/permissions";
import { useBranch } from "@/hooks/use-branch";
import { adminService } from "@/services/api";
import type { Employee, UserRole } from "@/types/entities";
import { formatDate } from "@/lib/utils";

export function EmployeesView() {
  const { activeBranchId, branches } = useBranch();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const [formState, setFormState] = useState({
    name: "",
    email: "",
    phone: "",
    role: "property_officer" as UserRole,
    department: "Lettings & Portfolio",
    branchId: "br-east",
    startDate: "2026-12-05",
  });

  useEffect(() => {
    adminService
      .listEmployees(activeBranchId)
      .then(setEmployees)
      .finally(() => setLoading(false));
  }, [activeBranchId]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const branch = branches.find((b) => b.id === formState.branchId);
    const created = await adminService.createEmployee({
      name: formState.name,
      email: formState.email,
      phone: formState.phone,
      role: formState.role,
      roleLabel: ROLE_DEFINITIONS[formState.role].label,
      department: formState.department,
      branchId: formState.branchId,
      branchName: branch?.name ?? "East London",
      startDate: formState.startDate,
      status: "Active",
    });
    setEmployees((prev) => [created, ...prev]);
    setAddOpen(false);
    setFormState((f) => ({ ...f, name: "", email: "", phone: "" }));
    toast.success(`${created.name} added to staff directory (Mock preview)`);
  };

  const columns = useMemo<DataTableColumn<Employee>[]>(
    () => [
      {
        accessorKey: "employeeCode",
        header: "Staff ID",
        cell: ({ row }) => <span className="font-mono font-semibold text-[#0B1F3B]">{row.original.employeeCode}</span>,
      },
      {
        accessorKey: "name",
        header: "Employee",
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-[#0B1F3B]">{row.original.name}</p>
            <p className="text-xs text-[#8A8F98]">{row.original.email}</p>
          </div>
        ),
      },
      {
        accessorKey: "roleLabel",
        header: "Role",
        cell: ({ row }) => (
          <span className="rounded-md bg-[#F4EFE6] px-2.5 py-0.5 text-xs font-semibold text-[#8E6F3E]">
            {row.original.roleLabel}
          </span>
        ),
      },
      { accessorKey: "department", header: "Department" },
      { accessorKey: "branchName", header: "Branch" },
      {
        accessorKey: "startDate",
        header: "Start Date",
        cell: ({ row }) => <span>{formatDate(row.original.startDate)}</span>,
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
    <RoleGuard requiredPermission="employees:view">
      <div className="space-y-6">
        <PageHeader
          title="Employee Management"
          subtitle="Manage staff accounts, branch assignments, and operational role allocations."
          icon={<UserCog className="h-5 w-5" aria-hidden="true" />}
          actions={
            <PermissionGate permission="employees:write">
              <Button variant="gold" onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Employee
              </Button>
            </PermissionGate>
          }
        />

        <ModuleRouteTabs items={ADMIN_TABS} ariaLabel="Administration sections" />

        <Card className="p-5">
          <DataTable
            data={employees}
            columns={columns}
            caption="Staff directory"
            showSearch
            searchPlaceholder="Search employee name, role, or branch..."
            isLoading={loading}
          />
        </Card>

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Employee</DialogTitle>
              <DialogDescription>Assign branch access and role permissions for a team member.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddEmployee} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="em-name">Full Name</Label>
                  <Input
                    id="em-name"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-email">Work Email</Label>
                  <Input
                    id="em-email"
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState((f) => ({ ...f, email: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-phone">Phone</Label>
                  <Input
                    id="em-phone"
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(e) => setFormState((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-role">Role</Label>
                  <select
                    id="em-role"
                    className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                    value={formState.role}
                    onChange={(e) => setFormState((f) => ({ ...f, role: e.target.value as UserRole }))}
                  >
                    {(Object.keys(ROLE_DEFINITIONS) as UserRole[]).map((rk) => (
                      <option key={rk} value={rk}>
                        {ROLE_DEFINITIONS[rk].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-branch">Branch</Label>
                  <select
                    id="em-branch"
                    className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm"
                    value={formState.branchId}
                    onChange={(e) => setFormState((f) => ({ ...f, branchId: e.target.value }))}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-dept">Department</Label>
                  <Input
                    id="em-dept"
                    value={formState.department}
                    onChange={(e) => setFormState((f) => ({ ...f, department: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="em-start">Start Date</Label>
                  <Input
                    id="em-start"
                    type="date"
                    value={formState.startDate}
                    onChange={(e) => setFormState((f) => ({ ...f, startDate: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
                <Button type="submit" variant="gold">Save Employee</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </RoleGuard>
  );
}
