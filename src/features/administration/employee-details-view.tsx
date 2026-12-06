"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  ChevronLeft,
  Clock,
  Edit3,
  History,
  KeyRound,
  Mail,
  Phone,
  Shield,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { RoleGuard } from "@/components/shared/role-guard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AuditActionBadge,
  EmployeeStatusBadge,
} from "@/features/administration/components/admin-badges";
import { EmployeeFormDialog } from "@/features/administration/components/employee-dialogs";
import { useAdminStore } from "@/features/administration/context/admin-store-context";
import {
  formatAssignedBranchesLabel,
  getEmployeeFullName,
  getEmployeeInitials,
  PERMISSION_ACTIONS,
  PERMISSION_MODULES,
  ROLE_LABEL_MAP,
  type EmployeeStatus,
} from "@/features/administration/data/admin-module-data";

export function EmployeeDetailsView({ employeeId }: { employeeId: string }) {
  const router = useRouter();
  const {
    employees,
    branches,
    permissionMatrix,
    auditLogs,
    getEmployeeById,
    updateEmployee,
    setEmployeeStatus,
    resetEmployeePassword,
  } = useAdminStore();

  const employee = getEmployeeById(employeeId);

  const [editOpen, setEditOpen] = useState(false);
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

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
      .slice(0, 8);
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

  if (!employee) {
    return (
      <RoleGuard requiredPermission="employees:view">
        <Card className="border-[#E5E7EB] bg-white p-10 text-center shadow-xs">
          <Users className="mx-auto h-10 w-10 text-[#B8955C]" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-[#102541]">Employee Not Found</h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            This employee record could not be found in the directory.
          </p>
          <Button
            className="mt-5 bg-[#102541] text-white hover:bg-[#19365E]"
            onClick={() => router.push("/admin/employees")}
          >
            Back to Employee Management
          </Button>
        </Card>
      </RoleGuard>
    );
  }

  const fullName = getEmployeeFullName(employee);
  const nextStatus: EmployeeStatus = employee.status === "Active" ? "Suspended" : "Active";
  const assignedBranches = employee.allBranches
    ? branches
    : branches.filter((b) => employee.branchIds.includes(b.id));

  return (
    <RoleGuard requiredPermission="employees:view">
      <div className="space-y-5">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-medium text-[#64748B] transition-colors hover:text-[#102541]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Admin
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <Link
            href="/admin/employees"
            className="font-medium text-[#64748B] transition-colors hover:text-[#102541]"
          >
            Employee Management
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <span className="font-semibold text-[#102541]">{fullName}</span>
        </nav>

        {/* Profile Header Card */}
        <Card className="border-[#E5E7EB] bg-white p-6 shadow-xs">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#102541] text-lg font-bold text-white">
                {getEmployeeInitials(employee)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-bold tracking-tight text-[#102541]">
                    {fullName}
                  </h1>
                  <EmployeeStatusBadge status={employee.status} />
                </div>
                <p className="mt-0.5 text-sm text-[#64748B]">
                  {employee.jobTitle} ·{" "}
                  <span className="font-medium text-[#102541]">
                    {ROLE_LABEL_MAP[employee.role]}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetConfirmOpen(true)}
                className="h-9 border-[#DCD6CC] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
              >
                <KeyRound className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                Reset Password
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusConfirmOpen(true)}
                className={
                  employee.status === "Active"
                    ? "h-9 border-[#FECACA] bg-white text-[#DC2626] hover:bg-[#FEE2E2]"
                    : "h-9 border-[#BBF7D0] bg-white text-[#16A34A] hover:bg-[#DCFCE7]"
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
              <Button
                type="button"
                onClick={() => setEditOpen(true)}
                className="h-9 bg-[#B8955C] text-white hover:bg-[#A3814B] shadow-xs"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit Employee
              </Button>
            </div>
          </div>
        </Card>

        {/* Main 2-column Details Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Left column: Contact & Assigned Branches */}
          <div className="space-y-5">
            <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#102541]">Contact &amp; Account</h2>
              <dl className="divide-y divide-[#F0ECE4] text-sm">
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#64748B]">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="truncate font-medium text-[#252B35]">{employee.email}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#64748B]">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Phone
                  </dt>
                  <dd className="font-medium text-[#252B35]">{employee.phone}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#64748B]">
                    <Shield className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                    Role
                  </dt>
                  <dd className="font-semibold text-[#102541]">
                    {ROLE_LABEL_MAP[employee.role]}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#64748B]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Last Login
                  </dt>
                  <dd className="font-medium text-[#252B35]">
                    {employee.lastLogin ?? "No login yet"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <dt className="flex items-center gap-2 text-[#64748B]">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    Created
                  </dt>
                  <dd className="font-medium text-[#252B35]">{employee.createdDate}</dd>
                </div>
              </dl>
              {employee.notes && (
                <div className="rounded-lg border border-[#F0ECE4] bg-[#FAF8F4] p-3 text-xs text-[#64748B]">
                  <p className="font-semibold text-[#102541] mb-1">Notes</p>
                  <p>{employee.notes}</p>
                </div>
              )}
            </Card>

            <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#102541]">Assigned Branches</h2>
                <span className="text-xs font-medium text-[#64748B]">
                  {formatAssignedBranchesLabel(employee, branches)}
                </span>
              </div>

              {employee.allBranches && (
                <div className="rounded-lg bg-[#102541] px-3 py-2 text-xs font-medium text-white">
                  Company-wide access across all active Premier Properties branches
                </div>
              )}

              <div className="space-y-2">
                {assignedBranches.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No specific branches assigned.</p>
                ) : (
                  assignedBranches.map((br) => (
                    <Link
                      key={br.id}
                      href={`/admin/branches/${br.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#FAF8F4] px-3.5 py-2.5 text-sm transition-colors hover:border-[#B8955C] hover:bg-white"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Building2
                          className="h-4 w-4 shrink-0 text-[#B8955C]"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#102541]">{br.name}</p>
                          <p className="text-xs text-[#64748B]">{br.address}</p>
                        </div>
                      </div>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[#102541] border border-[#E5E7EB]">
                        {br.code}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Right 2 columns: Permission Summary & Recent Activity */}
          <div className="space-y-5 lg:col-span-2">
            <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-base font-bold text-[#102541]">
                    Permission Summary ({ROLE_LABEL_MAP[employee.role]})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Live permissions inherited from the configured role matrix.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => router.push("/admin/roles")}
                  className="border-[#DCD6CC] bg-white"
                >
                  <Shield className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                  Edit Role Permissions
                </Button>
              </div>

              {roleSummary.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  No module permissions are currently enabled for this role.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {roleSummary.map((item) => (
                    <div
                      key={item.module}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#F0ECE4] bg-[#FAF8F4] px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#102541]">{item.module}</span>
                      <span className="text-right text-[#64748B]">
                        {item.enabledActions.join(", ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-[#102541]">Recent Activity</h2>
                </div>
                <Link
                  href="/admin/audit-log"
                  className="text-xs font-semibold text-[#B8955C] hover:underline"
                >
                  View Full Audit Log
                </Link>
              </div>

              {recentActivity.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#64748B]">
                  No audit activity has been recorded for this employee yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#F0ECE4]">
                  {recentActivity.map((log) => (
                    <li
                      key={log.id}
                      className="flex flex-col gap-1.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <AuditActionBadge action={log.action} />
                        {log.recordHref ? (
                          <Link
                            href={log.recordHref}
                            className="truncate font-medium text-[#102541] hover:text-[#B8955C] hover:underline"
                          >
                            {log.record}
                          </Link>
                        ) : (
                          <span className="truncate font-medium text-[#102541]">{log.record}</span>
                        )}
                      </div>
                      <span className="text-xs text-[#64748B] whitespace-nowrap">
                        {log.dateTimeLabel} · {log.branchLabel}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>

        {/* Edit Employee Dialog */}
        <EmployeeFormDialog
          key={`emp-detail-edit-${employee.id}-${editOpen ? "open" : "closed"}`}
          open={editOpen}
          onOpenChange={setEditOpen}
          employee={employee}
          branches={branches}
          existingEmails={employees.map((e) => e.email)}
          onSubmit={(input) => {
            updateEmployee(employee.id, input);
            toast.success(`Updated ${input.firstName} ${input.lastName}.`);
          }}
        />

        {/* Activate / Suspend Confirmation */}
        <ConfirmDialog
          open={statusConfirmOpen}
          onOpenChange={setStatusConfirmOpen}
          title={
            nextStatus === "Suspended"
              ? "Suspend Employee Account?"
              : "Activate Employee Account?"
          }
          description={
            nextStatus === "Suspended"
              ? `Suspending ${fullName} will mark their account as Suspended across all assigned branches.`
              : `Activating ${fullName} will restore Active status across all assigned branches.`
          }
          confirmLabel={nextStatus === "Suspended" ? "Suspend Employee" : "Activate Employee"}
          destructive={nextStatus === "Suspended"}
          onConfirm={() => {
            setEmployeeStatus(employee.id, nextStatus);
            toast.success(`${fullName} is now ${nextStatus}.`);
            setStatusConfirmOpen(false);
          }}
        />

        {/* Reset Password Confirmation */}
        <ConfirmDialog
          open={resetConfirmOpen}
          onOpenChange={setResetConfirmOpen}
          title="Reset Employee Password?"
          description={`Log a mock password reset request for ${fullName} (${employee.email})? No real email is sent in frontend preview mode.`}
          confirmLabel="Confirm Reset"
          onConfirm={() => {
            resetEmployeePassword(employee.id);
            toast.success(`Mock password reset recorded for ${employee.email}.`);
            setResetConfirmOpen(false);
          }}
        />
      </div>
    </RoleGuard>
  );
}
