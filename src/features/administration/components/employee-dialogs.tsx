"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Clock,
  Edit3,
  History,
  Info,
  Mail,
  Phone,
  Send,
  Shield,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  ADMIN_ROLES,
  formatAssignedBranchesLabel,
  getEmployeeFullName,
  getEmployeeInitials,
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
  ROLE_LABEL_MAP,
  type AdminRoleKey,
  type AuditLogEntry,
  type EmployeeStatus,
  type ManagedBranch,
  type ManagedEmployee,
  type RolePermissionMatrix,
} from "@/features/administration/data/admin-module-data";
import type { EmployeeFormInput } from "@/features/administration/context/admin-store-context";
import {
  AuditActionBadge,
  EmployeeStatusBadge,
} from "@/features/administration/components/admin-badges";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface EmployeeFormFieldsProps {
  employee?: ManagedEmployee | null;
  branches: ManagedBranch[];
  existingEmails: string[];
  submitLabel?: string;
  onCancel?: () => void;
  onSubmit: (data: EmployeeFormInput) => void;
}

export function EmployeeFormFields({
  employee,
  branches,
  existingEmails,
  submitLabel,
  onCancel,
  onSubmit,
}: EmployeeFormFieldsProps) {
  const isEditing = Boolean(employee);

  const [firstName, setFirstName] = useState(employee?.firstName ?? "");
  const [lastName, setLastName] = useState(employee?.lastName ?? "");
  const [email, setEmail] = useState(employee?.email ?? "");
  const [phone, setPhone] = useState(employee?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(employee?.jobTitle ?? "");
  const [role, setRole] = useState<AdminRoleKey>(employee?.role ?? "property_officer");
  const [allBranches, setAllBranches] = useState<boolean>(employee?.allBranches ?? false);
  const [branchIds, setBranchIds] = useState<string[]>(
    employee?.branchIds ?? (branches[0] ? [branches[0].id] : [])
  );
  const [status, setStatus] = useState<EmployeeStatus>(employee?.status ?? "Invited");
  const [sendInvitation, setSendInvitation] = useState<boolean>(!isEditing);
  const [notes, setNotes] = useState(employee?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const toggleBranch = (branchId: string) => {
    setAllBranches(false);
    setBranchIds((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );
  };

  const handleToggleAllBranches = (checked: boolean) => {
    setAllBranches(checked);
    if (checked) {
      setBranchIds([]);
    } else if (branchIds.length === 0 && branches[0]) {
      setBranchIds([branches[0].id]);
    }
  };

  const handleToggleInvitation = (checked: boolean) => {
    setSendInvitation(checked);
    if (checked) {
      setStatus("Invited");
    } else if (status === "Invited") {
      setStatus("Active");
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!firstName.trim()) nextErrors.firstName = "First name is required.";
    if (!lastName.trim()) nextErrors.lastName = "Last name is required.";
    if (!email.trim()) {
      nextErrors.email = "Email address is required.";
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = "Enter a valid work email address.";
    } else {
      const normalized = email.trim().toLowerCase();
      const duplicate = existingEmails.some(
        (item) =>
          item.toLowerCase() === normalized &&
          item.toLowerCase() !== employee?.email.toLowerCase()
      );
      if (duplicate) {
        nextErrors.email = "An employee with this email already exists.";
      }
    }
    if (!phone.trim()) nextErrors.phone = "Phone number is required.";
    if (!jobTitle.trim()) nextErrors.jobTitle = "Job title is required.";
    if (!allBranches && branchIds.length === 0) {
      nextErrors.branches = "Select at least one branch or enable All Branches.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      firstName,
      lastName,
      email,
      phone,
      jobTitle,
      role,
      allBranches,
      branchIds,
      status: !isEditing && sendInvitation ? "Invited" : status,
      sendInvitation: !isEditing ? sendInvitation : undefined,
      notes,
    });
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="emp-first-name">
            First Name <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="emp-first-name"
            value={firstName}
            onChange={(e) => {
              setFirstName(e.target.value);
              if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: "" }));
            }}
            placeholder="e.g. Emma"
          />
          {errors.firstName && <p className="text-xs text-[#DC2626]">{errors.firstName}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="emp-last-name">
            Last Name <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="emp-last-name"
            value={lastName}
            onChange={(e) => {
              setLastName(e.target.value);
              if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: "" }));
            }}
            placeholder="e.g. Clarke"
          />
          {errors.lastName && <p className="text-xs text-[#DC2626]">{errors.lastName}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="emp-email">
            Email Address <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="emp-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
            }}
            placeholder="emma.clarke@premierproperties.co.uk"
          />
          {errors.email && <p className="text-xs text-[#DC2626]">{errors.email}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="emp-phone">
            Phone Number <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="emp-phone"
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
            }}
            placeholder="+44 7700 900111"
          />
          {errors.phone && <p className="text-xs text-[#DC2626]">{errors.phone}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="emp-job-title">
            Job Title <span className="text-[#DC2626]">*</span>
          </Label>
          <Input
            id="emp-job-title"
            value={jobTitle}
            onChange={(e) => {
              setJobTitle(e.target.value);
              if (errors.jobTitle) setErrors((prev) => ({ ...prev, jobTitle: "" }));
            }}
            placeholder="e.g. Senior Property Officer"
          />
          {errors.jobTitle && <p className="text-xs text-[#DC2626]">{errors.jobTitle}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="emp-role">
            Role <span className="text-[#DC2626]">*</span>
          </Label>
          <select
            id="emp-role"
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRoleKey)}
            className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
          >
            {ADMIN_ROLES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="emp-status">Employment Status</Label>
          <select
            id="emp-status"
            value={status}
            onChange={(e) => {
              const next = e.target.value as EmployeeStatus;
              setStatus(next);
              if (next !== "Invited") setSendInvitation(false);
            }}
            className="flex h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
          >
            <option value="Active">Active</option>
            <option value="Invited">Invited (Pending First Login)</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Send Invitation Toggle (for new employee onboarding) */}
      {!isEditing && (
        <div className="flex flex-col gap-2 rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Send className="mt-0.5 h-4 w-4 shrink-0 text-[#B8955C]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#102541]">Send Invitation</p>
              <p className="text-xs text-[#64748B]">
                Mark this account as Invited awaiting first sign-in. No real email is dispatched in frontend mock mode.
              </p>
            </div>
          </div>
          <Switch
            aria-label="Send invitation option"
            checked={sendInvitation}
            onCheckedChange={handleToggleInvitation}
          />
        </div>
      )}

      {/* Assigned Branches */}
      <div className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#102541]">
              Assigned Branches <span className="text-[#DC2626]">*</span>
            </p>
            <p className="text-xs text-[#64748B]">
              Changes sync automatically with each branch&apos;s Assigned Staff list.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102541] cursor-pointer">
            <Checkbox
              checked={allBranches}
              onCheckedChange={(checked) => handleToggleAllBranches(checked === true)}
            />
            All Branches (Company-wide)
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {branches.map((branch) => {
            const checked = allBranches || branchIds.includes(branch.id);
            return (
              <label
                key={branch.id}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                  checked
                    ? "border-[#B8955C] bg-white"
                    : "border-[#E5E7EB] bg-white/70 hover:bg-white"
                } ${allBranches ? "opacity-75" : ""}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Checkbox
                    checked={checked}
                    disabled={allBranches}
                    onCheckedChange={() => toggleBranch(branch.id)}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#252B35]">{branch.name}</p>
                    <p className="text-xs text-[#64748B]">{branch.code}</p>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
        {errors.branches && <p className="text-xs text-[#DC2626]">{errors.branches}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="emp-notes">Notes (Optional)</Label>
        <Textarea
          id="emp-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Role handover details, branch coverage notes, or onboarding remarks..."
        />
      </div>

      {status === "Invited" && (
        <p className="flex items-center gap-1.5 text-xs text-[#2563EB]">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Invited employees appear immediately with Invited status and &ldquo;No login yet&rdquo; in Last Login.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#F0ECE4] pt-3">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" className="bg-[#B8955C] text-white hover:bg-[#A3814B]">
          {submitLabel ?? (isEditing ? "Save Changes" : "Add Employee")}
        </Button>
      </div>
    </form>
  );
}

interface EmployeeFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee?: ManagedEmployee | null;
  branches: ManagedBranch[];
  existingEmails: string[];
  onSubmit: (data: EmployeeFormInput) => void;
}

export function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
  branches,
  existingEmails,
  onSubmit,
}: EmployeeFormDialogProps) {
  const isEditing = Boolean(employee);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#102541]">
            {isEditing ? "Edit Employee" : "Add Employee"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update employee contact information, role, branch assignments, and account status."
              : "Create an employee record and assign role and branch access."}
          </DialogDescription>
        </DialogHeader>

        <EmployeeFormFields
          employee={employee}
          branches={branches}
          existingEmails={existingEmails}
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

interface EmployeeDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: ManagedEmployee | null;
  branches: ManagedBranch[];
  permissionMatrix: RolePermissionMatrix;
  auditLogs: AuditLogEntry[];
  onEdit: (employee: ManagedEmployee) => void;
  onEditPermissions?: (role: AdminRoleKey) => void;
  onToggleStatus?: (employee: ManagedEmployee) => void;
}

export function EmployeeDetailsDialog({
  open,
  onOpenChange,
  employee,
  branches,
  permissionMatrix,
  auditLogs,
  onEdit,
  onEditPermissions,
  onToggleStatus,
}: EmployeeDetailsDialogProps) {
  const recentActivity = useMemo(() => {
    if (!employee) return [];
    const fullName = getEmployeeFullName(employee).toLowerCase();
    return auditLogs
      .filter(
        (log) =>
          log.actorEmployeeId === employee.id ||
          log.actorName.toLowerCase() === fullName ||
          log.record.toLowerCase().includes(fullName)
      )
      .slice(0, 5);
  }, [auditLogs, employee]);

  const roleSummary = useMemo(() => {
    if (!employee) return [];
    const matrix = permissionMatrix[employee.role];
    return PERMISSION_MODULES.map((mod) => {
      const row = matrix[mod.key];
      const enabledActions = PERMISSION_ACTIONS.filter((a) => row[a.key]).map((a) => a.label);
      return { module: mod.label, enabledActions };
    }).filter((item) => item.enabledActions.length > 0);
  }, [employee, permissionMatrix]);

  if (!employee) return null;

  const fullName = getEmployeeFullName(employee);
  const assignedBranches = employee.allBranches
    ? branches
    : branches.filter((b) => employee.branchIds.includes(b.id));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-start justify-between gap-4 pr-6">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#102541] text-base font-bold text-white">
                {getEmployeeInitials(employee)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle className="text-xl text-[#102541]">{fullName}</DialogTitle>
                  <EmployeeStatusBadge status={employee.status} />
                </div>
                <DialogDescription className="mt-0.5 text-sm text-[#64748B]">
                  {employee.jobTitle} · {ROLE_LABEL_MAP[employee.role]}
                </DialogDescription>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Contact &amp; Role
              </p>
              <div className="flex items-center gap-2 text-sm text-[#252B35]">
                <Mail className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <span className="truncate">{employee.email}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#252B35]">
                <Phone className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <span>{employee.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#252B35]">
                <Shield className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                <span className="font-medium">{ROLE_LABEL_MAP[employee.role]}</span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Account &amp; Branch Access
              </p>
              <div className="flex items-center gap-2 text-sm text-[#252B35]">
                <Clock className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <span>
                  Last Login:{" "}
                  <strong className="font-medium">
                    {employee.lastLogin ?? "No login yet"}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#252B35]">
                <Calendar className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                <span>
                  Created: <strong className="font-medium">{employee.createdDate}</strong>
                </span>
              </div>
              <div className="flex items-start gap-2 text-sm text-[#252B35]">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                <div className="flex flex-wrap items-center gap-1.5">
                  {employee.allBranches && (
                    <span className="rounded-md bg-[#102541] px-2 py-0.5 text-xs font-medium text-white">
                      All Branches
                    </span>
                  )}
                  {assignedBranches.length > 0 ? (
                    assignedBranches.map((br) => (
                      <Link
                        key={br.id}
                        href={`/admin/branches/${br.id}`}
                        onClick={() => onOpenChange(false)}
                        className="rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-xs font-medium text-[#102541] hover:border-[#B8955C] hover:text-[#B8955C]"
                      >
                        {br.shortName} ({br.code})
                      </Link>
                    ))
                  ) : (
                    <span className="text-xs text-[#64748B]">
                      {formatAssignedBranchesLabel(employee, branches)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {employee.notes && (
            <div className="rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#252B35]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
                Notes
              </p>
              <p>{employee.notes}</p>
            </div>
          )}

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-sm font-semibold text-[#102541]">
                  Permission Summary ({ROLE_LABEL_MAP[employee.role]})
                </h4>
                <p className="text-xs text-[#64748B]">
                  Derived from the configured role permission matrix (frontend mock model).
                </p>
              </div>
              {onEditPermissions && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false);
                    onEditPermissions(employee.role);
                  }}
                >
                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                  Configure Role
                </Button>
              )}
            </div>

            {roleSummary.length === 0 ? (
              <p className="text-xs text-[#64748B]">No module permissions currently enabled.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {roleSummary.map((item) => (
                  <div
                    key={item.module}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#F0ECE4] bg-[#FAF8F4] px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#102541]">{item.module}</span>
                    <span className="text-right text-[#64748B]">
                      {item.enabledActions.join(", ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
            <div className="flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-[#102541]">Recent Activity</h4>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No recent audit log activity recorded for this employee.
              </p>
            ) : (
              <ul className="divide-y divide-[#F0ECE4]">
                {recentActivity.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <AuditActionBadge action={log.action} />
                      <span className="truncate font-medium text-[#252B35]">{log.record}</span>
                    </div>
                    <span className="text-[#64748B] whitespace-nowrap">
                      {log.dateTimeLabel} · {log.branchLabel}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          <div>
            {onToggleStatus && (
              <Button
                variant="outline"
                onClick={() => {
                  onOpenChange(false);
                  onToggleStatus(employee);
                }}
                className={
                  employee.status === "Active"
                    ? "border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2]"
                    : "border-[#BBF7D0] text-[#16A34A] hover:bg-[#DCFCE7]"
                }
              >
                {employee.status === "Active" ? (
                  <>
                    <UserX className="h-4 w-4" aria-hidden="true" />
                    Suspend Employee
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Activate Employee
                  </>
                )}
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button
              className="bg-[#102541] text-white hover:bg-[#19365E]"
              onClick={() => {
                onOpenChange(false);
                onEdit(employee);
              }}
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              Edit Employee
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
