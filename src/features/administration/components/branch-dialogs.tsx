"use client";

import React, { useMemo, useState } from "react";
import { ArrowRightLeft, Building2, Info, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { BranchFormInput } from "@/features/administration/context/admin-store-context";
import {
  ADMIN_ROLES,
  getEmployeeFullName,
  ROLE_LABEL_MAP,
  type AdminRoleKey,
  type BranchPropertyRecord,
  type BranchStatus,
  type ManagedBranch,
  type ManagedEmployee,
} from "@/features/administration/data/admin-module-data";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface BranchFormFieldsProps {
  branch?: ManagedBranch | null;
  employees: ManagedEmployee[];
  existingCodes: string[];
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (input: BranchFormInput) => void;
}

export function BranchFormFields({
  branch,
  employees,
  existingCodes,
  submitLabel,
  onCancel,
  onSubmit,
}: BranchFormFieldsProps) {
  const isEditing = Boolean(branch);
  const eligibleManagers = useMemo(
    () => employees.filter((e) => e.status !== "Suspended" || e.id === branch?.managerEmployeeId),
    [branch?.managerEmployeeId, employees]
  );

  const [name, setName] = useState(branch?.name ?? "");
  const [code, setCode] = useState(branch?.code ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [phone, setPhone] = useState(branch?.phone ?? "");
  const [email, setEmail] = useState(branch?.email ?? "");
  const [managerEmployeeId, setManagerEmployeeId] = useState(
    branch?.managerEmployeeId ?? eligibleManagers[0]?.id ?? ""
  );
  const [status, setStatus] = useState<BranchStatus>(branch?.status ?? "Active");
  const [notes, setNotes] = useState(branch?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!name.trim()) nextErrors.name = "Branch name is required.";
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      nextErrors.code = "Branch code is required.";
    } else if (cleanCode.length < 2 || cleanCode.length > 8) {
      nextErrors.code = "Branch code must be 2 to 8 characters (e.g. STR).";
    } else {
      const duplicate = existingCodes.some(
        (existing) =>
          existing.toUpperCase() === cleanCode &&
          existing.toUpperCase() !== branch?.code.toUpperCase()
      );
      if (duplicate) {
        nextErrors.code = `Branch code "${cleanCode}" is already in use.`;
      }
    }
    if (!address.trim()) nextErrors.address = "Office address is required.";
    if (!phone.trim()) nextErrors.phone = "Office phone number is required.";
    if (!email.trim()) {
      nextErrors.email = "Office email is required.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!managerEmployeeId) {
      nextErrors.managerEmployeeId = "Select an eligible employee as branch manager.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      name,
      code: cleanCode,
      address,
      phone,
      email,
      managerEmployeeId,
      status,
      notes,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="branch-name">
            Branch Name <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="branch-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: "" }));
            }}
            placeholder="e.g. Premier Properties Canary Wharf"
          />
          {errors.name && <p className="text-xs text-[#DC2626]">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="branch-code">
            Branch Code <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="branch-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase());
              if (errors.code) setErrors((p) => ({ ...p, code: "" }));
            }}
            placeholder="e.g. CWF"
            maxLength={8}
            className="uppercase font-mono"
          />
          {errors.code && <p className="text-xs text-[#DC2626]">{errors.code}</p>}
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="branch-address">
            Office Address <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="branch-address"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              if (errors.address) setErrors((p) => ({ ...p, address: "" }));
            }}
            placeholder="e.g. Canary Wharf, London E14"
          />
          {errors.address && <p className="text-xs text-[#DC2626]">{errors.address}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="branch-phone">
            Phone <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="branch-phone"
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
            }}
            placeholder="e.g. 020 7946 0900"
          />
          {errors.phone && <p className="text-xs text-[#DC2626]">{errors.phone}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="branch-email">
            Email <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="branch-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: "" }));
            }}
            placeholder="e.g. canarywharf@premierproperties.co.uk"
          />
          {errors.email && <p className="text-xs text-[#DC2626]">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="branch-manager">
            Branch Manager <span className="text-[#DC2626]">*</span>
          </Label>
          <select
            id="branch-manager"
            value={managerEmployeeId}
            onChange={(e) => {
              setManagerEmployeeId(e.target.value);
              if (errors.managerEmployeeId) {
                setErrors((p) => ({ ...p, managerEmployeeId: "" }));
              }
            }}
            className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
          >
            <option value="">Select branch manager</option>
            {eligibleManagers.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {getEmployeeFullName(emp)} ({ROLE_LABEL_MAP[emp.role]})
              </option>
            ))}
          </select>
          {errors.managerEmployeeId && (
            <p className="text-xs text-[#DC2626]">{errors.managerEmployeeId}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="branch-status">Status</Label>
          <select
            id="branch-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as BranchStatus)}
            className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="branch-notes">Notes (Optional)</Label>
          <Textarea
            id="branch-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Coverage boroughs, operating hours, or portfolio notes..."
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#F0ECE4]">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          className="bg-[#102541] text-white hover:bg-[#19365E]"
        >
          {submitLabel ?? (isEditing ? "Save Branch Changes" : "Create Branch")}
        </Button>
      </div>
    </form>
  );
}

interface BranchFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branch?: ManagedBranch | null;
  employees: ManagedEmployee[];
  existingCodes: string[];
  onSubmit: (input: BranchFormInput) => void;
}

export function BranchFormDialog({
  open,
  onOpenChange,
  branch,
  employees,
  existingCodes,
  onSubmit,
}: BranchFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#102541]">
            <Building2 className="h-5 w-5 text-[#B8955C]" aria-hidden="true" />
            {branch ? `Edit Branch — ${branch.name}` : "Add New Branch"}
          </DialogTitle>
          <DialogDescription>
            {branch
              ? "Update office contact information, branch manager, and operational status."
              : "Register a new Premier Properties branch office and assign its manager."}
          </DialogDescription>
        </DialogHeader>

        <BranchFormFields
          branch={branch}
          employees={employees}
          existingCodes={existingCodes}
          onCancel={() => onOpenChange(false)}
          onSubmit={(input) => {
            onSubmit(input);
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

interface AssignStaffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBranch: ManagedBranch;
  branches: ManagedBranch[];
  allEmployees: ManagedEmployee[];
  onAssign: (employeeId: string, branchId: string, updatedRole?: AdminRoleKey) => void;
}

export function AssignStaffDialog({
  open,
  onOpenChange,
  currentBranch,
  branches,
  allEmployees,
  onAssign,
}: AssignStaffDialogProps) {
  const [targetBranchId, setTargetBranchId] = useState(currentBranch.id);

  // Exclude employees already assigned to the selected branch to prevent duplicates
  const availableEmployees = useMemo(
    () => allEmployees.filter((emp) => !emp.branchIds.includes(targetBranchId)),
    [allEmployees, targetBranchId]
  );

  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(
    availableEmployees[0]?.id ?? ""
  );
  const [overrideRole, setOverrideRole] = useState<string>("keep");

  const resolvedEmployeeId = availableEmployees.some((e) => e.id === selectedEmployeeId)
    ? selectedEmployeeId
    : availableEmployees[0]?.id ?? "";

  const selectedEmployee = allEmployees.find((e) => e.id === resolvedEmployeeId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedEmployeeId || !targetBranchId) return;
    onAssign(
      resolvedEmployeeId,
      targetBranchId,
      overrideRole === "keep" ? undefined : (overrideRole as AdminRoleKey)
    );
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#102541]">
            <UserPlus className="h-5 w-5 text-[#B8955C]" aria-hidden="true" />
            Assign Staff to Branch
          </DialogTitle>
          <DialogDescription>
            Link an employee to this branch. Duplicate assignments are prevented automatically.
          </DialogDescription>
        </DialogHeader>

        {availableEmployees.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-5 text-center text-sm text-[#667085]">
            All employees in the directory are already assigned to this branch.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="assign-branch">Branch</Label>
              <select
                id="assign-branch"
                value={targetBranchId}
                onChange={(e) => setTargetBranchId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
              >
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name} ({br.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-employee">
                Select Employee <span className="text-[#DC2626]">*</span>
              </Label>
              <select
                id="assign-employee"
                value={resolvedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
              >
                {availableEmployees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {getEmployeeFullName(emp)} — {ROLE_LABEL_MAP[emp.role]} ({emp.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-role">Role / Assignment (Optional Update)</Label>
              <select
                id="assign-role"
                value={overrideRole}
                onChange={(e) => setOverrideRole(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
              >
                <option value="keep">
                  Keep current role (
                  {selectedEmployee ? ROLE_LABEL_MAP[selectedEmployee.role] : "Current"})
                </option>
                {ADMIN_ROLES.map((role) => (
                  <option key={role.key} value={role.key}>
                    Update role to: {role.label}
                  </option>
                ))}
              </select>
            </div>

            <p className="flex items-start gap-2 rounded-lg border border-[#E5E7EB] bg-[#FAF8F4] px-3 py-2.5 text-xs text-[#667085]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B8955C]" aria-hidden="true" />
              Assigning staff updates both this branch&apos;s Assigned Staff roster and the employee&apos;s branch list in Employee Management.
            </p>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#B8955C] text-white hover:bg-[#A3814B]"
              >
                Confirm Assignment
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

interface ReassignPropertyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentBranch: ManagedBranch;
  branches: ManagedBranch[];
  branchProperties: BranchPropertyRecord[];
  initialPropertyId?: string | null;
  onReassign: (propertyId: string, destinationBranchId: string) => void;
}

export function ReassignPropertyDialog({
  open,
  onOpenChange,
  currentBranch,
  branches,
  branchProperties,
  initialPropertyId,
  onReassign,
}: ReassignPropertyDialogProps) {
  const destinationOptions = useMemo(
    () => branches.filter((b) => b.id !== currentBranch.id && b.status === "Active"),
    [branches, currentBranch.id]
  );

  const [propertyId, setPropertyId] = useState<string>(
    initialPropertyId && branchProperties.some((p) => p.id === initialPropertyId)
      ? initialPropertyId
      : branchProperties[0]?.id ?? ""
  );
  const [destinationBranchId, setDestinationBranchId] = useState<string>(
    destinationOptions[0]?.id ?? ""
  );

  const resolvedPropertyId = branchProperties.some((p) => p.id === propertyId)
    ? propertyId
    : branchProperties[0]?.id ?? "";

  const selectedProp = branchProperties.find((p) => p.id === resolvedPropertyId);
  const destBranch = destinationOptions.find((b) => b.id === destinationBranchId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedPropertyId || !destinationBranchId) return;
    onReassign(resolvedPropertyId, destinationBranchId);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#102541]">
            <ArrowRightLeft className="h-5 w-5 text-[#B8955C]" aria-hidden="true" />
            Reassign Property to Another Branch
          </DialogTitle>
          <DialogDescription>
            Transfer a managed property from {currentBranch.name} to a destination branch.
          </DialogDescription>
        </DialogHeader>

        {branchProperties.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-5 text-center text-sm text-[#667085]">
            No properties are currently assigned to {currentBranch.name}.
          </div>
        ) : destinationOptions.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-5 text-center text-sm text-[#667085]">
            No other active destination branches are available for reassignment.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reassign-property">
                Select Property <span className="text-[#DC2626]">*</span>
              </Label>
              <select
                id="reassign-property"
                value={resolvedPropertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
              >
                {branchProperties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.propertyCode} — {prop.address} ({prop.type})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Current Branch</Label>
                <div className="flex h-10 items-center rounded-lg border border-[#E5E7EB] bg-[#F8F9FB] px-3 text-sm font-medium text-[#667085]">
                  {currentBranch.name} ({currentBranch.code})
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reassign-dest">
                  Destination Branch <span className="text-[#DC2626]">*</span>
                </Label>
                <select
                  id="reassign-dest"
                  value={destinationBranchId}
                  onChange={(e) => setDestinationBranchId(e.target.value)}
                  className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
                >
                  {destinationOptions.map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.name} ({br.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedProp && destBranch && (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FEF3C7]/60 px-3.5 py-3 text-xs text-[#92400E]">
                <p className="font-semibold text-[#78350F]">Reassignment Confirmation</p>
                <p className="mt-1 leading-relaxed">
                  <strong>{selectedProp.propertyCode}</strong> ({selectedProp.address}) will be
                  moved exclusively from <strong>{currentBranch.shortName}</strong> to{" "}
                  <strong>{destBranch.shortName}</strong>. Active property counts, monthly rent
                  rolls, and portfolio charts for both branches will update immediately.
                </p>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-[#B8955C] text-white hover:bg-[#A3814B]"
              >
                Confirm Reassignment
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
