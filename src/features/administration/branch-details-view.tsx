"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  BarChart3,
  Building2,
  ChevronLeft,
  Coins,
  Edit3,
  Eye,
  Home,
  Mail,
  MapPin,
  MoreVertical,
  Percent,
  Phone,
  Search,
  User as UserIcon,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { RoleGuard } from "@/components/shared/role-guard";
import { SafePropertyLink } from "@/features/properties/shared/safe-property-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  BranchStatusBadge,
  EmployeeStatusBadge,
  PropertyStatusBadge,
} from "@/features/administration/components/admin-badges";
import {
  AssignStaffDialog,
  BranchFormDialog,
  ReassignPropertyDialog,
} from "@/features/administration/components/branch-dialogs";
import { BranchPerformanceCharts } from "@/features/administration/components/branch-performance-charts";
import {
  EmployeeDetailsDialog,
  EmployeeFormDialog,
} from "@/features/administration/components/employee-dialogs";
import { useAdminStore } from "@/features/administration/context/admin-store-context";
import {
  ADMIN_ROLES,
  formatGBPWhole,
  getEmployeeFullName,
  ROLE_LABEL_MAP,
  type ManagedEmployee,
} from "@/features/administration/data/admin-module-data";
import { cn } from "@/lib/utils";

type BranchDetailTab = "overview" | "staff" | "properties" | "performance";

export function BranchDetailsView({ branchId }: { branchId: string }) {
  const router = useRouter();
  const {
    branches,
    employees,
    permissionMatrix,
    auditLogs,
    getBranchById,
    getEmployeeById,
    getBranchStaff,
    getBranchProperties,
    getBranchMetrics,
    updateBranch,
    updateEmployee,
    assignEmployeeToBranch,
    removeEmployeeFromBranch,
    reassignProperty,
  } = useAdminStore();

  const branch = getBranchById(branchId);

  const [activeTab, setActiveTab] = useState<BranchDetailTab>("overview");

  // Staff tab filters
  const [staffSearch, setStaffSearch] = useState("");
  const [staffRoleFilter, setStaffRoleFilter] = useState("all");

  // Properties tab filters
  const [propSearch, setPropSearch] = useState("");
  const [propTypeFilter, setPropTypeFilter] = useState("all");
  const [propStatusFilter, setPropStatusFilter] = useState("all");

  // Dialogs
  const [editBranchOpen, setEditBranchOpen] = useState(false);
  const [assignStaffOpen, setAssignStaffOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignPreselectedId, setReassignPreselectedId] = useState<string | null>(null);
  const [viewingEmployeeId, setViewingEmployeeId] = useState<string | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<ManagedEmployee | null>(null);
  const [editEmpOpen, setEditEmpOpen] = useState(false);
  const [removeStaffTarget, setRemoveStaffTarget] = useState<ManagedEmployee | null>(null);

  const branchStaff = useMemo(
    () => (branch ? getBranchStaff(branch.id) : []),
    [branch, getBranchStaff]
  );

  const branchProperties = useMemo(
    () => (branch ? getBranchProperties(branch.id) : []),
    [branch, getBranchProperties]
  );

  const metrics = useMemo(
    () => getBranchMetrics(branchId),
    [branchId, getBranchMetrics]
  );

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return branchStaff.filter((emp) => {
      if (staffRoleFilter !== "all" && emp.role !== staffRoleFilter) return false;
      if (q) {
        const hay = `${emp.firstName} ${emp.lastName} ${emp.email} ${emp.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [branchStaff, staffRoleFilter, staffSearch]);

  const filteredProperties = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return branchProperties.filter((prop) => {
      if (propTypeFilter !== "all" && prop.type !== propTypeFilter) return false;
      if (propStatusFilter !== "all" && prop.status !== propStatusFilter) return false;
      if (q) {
        const hay = `${prop.propertyCode} ${prop.address} ${prop.postcode} ${prop.landlord}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [branchProperties, propSearch, propStatusFilter, propTypeFilter]);

  const viewingEmployee = useMemo(
    () => (viewingEmployeeId ? employees.find((e) => e.id === viewingEmployeeId) ?? null : null),
    [employees, viewingEmployeeId]
  );

  if (!branch) {
    return (
      <RoleGuard requiredPermission="branches:view">
        <Card className="border-[#E5E7EB] bg-white p-10 text-center shadow-xs">
          <Building2 className="mx-auto h-10 w-10 text-[#B8955C]" aria-hidden="true" />
          <h1 className="mt-4 text-xl font-bold text-[#102541]">Branch Not Found</h1>
          <p className="mt-1.5 text-sm text-[#667085]">
            The requested branch record does not exist in the current directory.
          </p>
          <Button
            className="mt-5 bg-[#102541] text-white hover:bg-[#19365E]"
            onClick={() => router.push("/admin/branches")}
          >
            Back to Branch Management
          </Button>
        </Card>
      </RoleGuard>
    );
  }

  const manager = getEmployeeById(branch.managerEmployeeId);
  const managerName = manager ? getEmployeeFullName(manager) : "Unassigned";

  const handleConfirmRemoveStaff = () => {
    if (!removeStaffTarget) return;
    removeEmployeeFromBranch(removeStaffTarget.id, branch.id);
    toast.success(
      `Removed ${getEmployeeFullName(removeStaffTarget)} from ${branch.shortName}. Employee profile remains active in Employee Management.`
    );
    setRemoveStaffTarget(null);
  };

  return (
    <RoleGuard requiredPermission="branches:view">
      <div className="space-y-5">
        {/* Breadcrumb matching Screenshots 3–6 */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 font-medium text-[#667085] transition-colors hover:text-[#102541]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Admin
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <Link
            href="/admin/branches"
            className="font-medium text-[#667085] transition-colors hover:text-[#102541]"
          >
            Branch Management
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <span className="font-semibold text-[#102541]">{branch.name}</span>
        </nav>

        {/* Branch Header matching Screenshots 3–6 */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#B8955C]/25 bg-[#F7EFE1] text-[#B8955C]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[#102541] sm:text-[28px]">
              {branch.name}
            </h1>
            <span className="hidden h-6 w-px bg-[#DCD6CC] sm:inline-block" aria-hidden="true" />
            <span className="inline-flex items-center rounded-md bg-[#ECEFF3] px-2.5 py-1 font-mono text-xs font-bold text-[#102541]">
              {branch.code}
            </span>
            <BranchStatusBadge status={branch.status} />
          </div>

          {/* Contextual Action Buttons (Edit Branch always accessible) */}
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === "staff" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditBranchOpen(true)}
                  className="h-10 border-[#DCD6CC] bg-white text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
                >
                  <Edit3 className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  Edit Branch
                </Button>
                <Button
                  type="button"
                  onClick={() => setAssignStaffOpen(true)}
                  className="h-10 bg-[#B8955C] px-4 text-sm font-semibold text-white hover:bg-[#A3814B] shadow-xs"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Assign Staff
                </Button>
              </>
            ) : activeTab === "properties" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditBranchOpen(true)}
                  className="h-10 border-[#DCD6CC] bg-white text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
                >
                  <Edit3 className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  Edit Branch
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setReassignPreselectedId(null);
                    setReassignOpen(true);
                  }}
                  className="h-10 bg-[#B8955C] px-4 text-sm font-semibold text-white hover:bg-[#A3814B] shadow-xs"
                >
                  <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                  Reassign Property
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => setEditBranchOpen(true)}
                className="h-10 bg-[#B8955C] px-4 text-sm font-semibold text-white hover:bg-[#A3814B] shadow-xs"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit Branch
              </Button>
            )}
          </div>
        </div>

        {/* 4 Branch Detail Tabs matching Screenshots 3–6 */}
        <div
          role="tablist"
          aria-label="Branch detail tabs"
          className="flex flex-wrap items-center gap-2 border-b border-[#E5E0D8] pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "overview"}
            onClick={() => setActiveTab("overview")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
              activeTab === "overview"
                ? "border-[#B8955C]/40 bg-white text-[#B8955C] shadow-xs"
                : "border-[#E5E7EB] bg-white/75 text-[#252B35] hover:bg-white hover:text-[#102541]"
            )}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Branch List
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "staff"}
            onClick={() => setActiveTab("staff")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
              activeTab === "staff"
                ? "border-[#B8955C]/40 bg-white text-[#B8955C] shadow-xs"
                : "border-[#E5E7EB] bg-white/75 text-[#252B35] hover:bg-white hover:text-[#102541]"
            )}
          >
            <UserIcon className="h-4 w-4" aria-hidden="true" />
            Assigned Staff
            <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs font-semibold text-[#667085]">
              {branchStaff.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "properties"}
            onClick={() => setActiveTab("properties")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
              activeTab === "properties"
                ? "border-[#B8955C]/40 bg-white text-[#B8955C] shadow-xs"
                : "border-[#E5E7EB] bg-white/75 text-[#252B35] hover:bg-white hover:text-[#102541]"
            )}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Properties
            <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs font-semibold text-[#667085]">
              {branchProperties.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "performance"}
            onClick={() => setActiveTab("performance")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
              activeTab === "performance"
                ? "border-[#B8955C]/40 bg-white text-[#B8955C] shadow-xs"
                : "border-[#E5E7EB] bg-white/75 text-[#252B35] hover:bg-white hover:text-[#102541]"
            )}
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            Performance
          </button>
        </div>

        {/* TAB 1: BRANCH DETAILS / OVERVIEW (Screenshot 6) */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {/* Left 2 cols: Branch Details */}
            <Card className="border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-2">
              <h2 className="text-lg font-bold text-[#102541]">Branch Details</h2>

              <dl className="mt-5 divide-y divide-[#F0ECE4]">
                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="flex items-center gap-2.5 text-sm font-semibold text-[#252B35]">
                    <MapPin className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                    Office Address
                  </dt>
                  <dd className="text-sm font-medium text-[#252B35] sm:text-right">
                    {branch.address}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="flex items-center gap-2.5 text-sm font-semibold text-[#252B35]">
                    <Phone className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                    Phone
                  </dt>
                  <dd className="text-sm font-medium text-[#252B35] sm:text-right">
                    {branch.phone}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="flex items-center gap-2.5 text-sm font-semibold text-[#252B35]">
                    <Mail className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                    Email
                  </dt>
                  <dd className="text-sm font-medium text-[#252B35] sm:text-right">
                    {branch.email}
                  </dd>
                </div>

                <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <dt className="flex items-center gap-2.5 text-sm font-semibold text-[#252B35]">
                    <UserIcon className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
                    Branch Manager
                  </dt>
                  <dd className="text-sm font-medium text-[#252B35] sm:text-right">
                    {manager ? (
                      <Link
                        href={`/admin/employees/${manager.id}`}
                        className="font-semibold text-[#102541] hover:text-[#B8955C] hover:underline"
                      >
                        {managerName}
                      </Link>
                    ) : (
                      managerName
                    )}
                  </dd>
                </div>
              </dl>

              {branch.notes && (
                <div className="mt-4 rounded-lg border border-[#F0ECE4] bg-[#FAF8F4] px-4 py-3 text-xs text-[#667085]">
                  <span className="font-semibold text-[#102541]">Branch Notes:</span>{" "}
                  {branch.notes}
                </div>
              )}
            </Card>

            {/* Right col: 3 KPI Cards */}
            <div className="space-y-4">
              <Card className="flex items-center gap-4 border-[#E5E7EB] bg-white p-5 shadow-xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#102541]">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Total Active Properties</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {metrics.activeProperties}
                  </p>
                </div>
              </Card>

              <Card className="flex items-center gap-4 border-[#E5E7EB] bg-white p-5 shadow-xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                  <Percent className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Occupancy</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {metrics.occupancyPercent}%
                  </p>
                </div>
              </Card>

              <Card className="flex items-center gap-4 border-[#E5E7EB] bg-white p-5 shadow-xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B8955C]">
                  <Coins className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Monthly Rent Roll</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {formatGBPWhole(metrics.monthlyRentRoll)}
                  </p>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: ASSIGNED STAFF (Screenshot 5) */}
        {activeTab === "staff" && (
          <div className="space-y-4">
            <Card className="border-[#E5E7EB] bg-white p-6 shadow-xs space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#102541]">Assigned Staff</h2>
                <p className="mt-0.5 text-sm text-[#667085]">
                  Manage employees assigned to this branch.
                </p>
              </div>

              {/* Toolbar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
                    aria-hidden="true"
                  />
                  <Input
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    placeholder="Search Staff (Name or Email)"
                    aria-label="Search assigned staff by name or email"
                    className="h-10 border-[#DCD6CC] bg-white pl-9 text-sm"
                  />
                </div>

                <select
                  aria-label="Filter assigned staff by role"
                  value={staffRoleFilter}
                  onChange={(e) => setStaffRoleFilter(e.target.value)}
                  className="h-10 min-w-[175px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
                >
                  <option value="all">All Roles</option>
                  {ADMIN_ROLES.map((r) => (
                    <option key={r.key} value={r.key}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Staff Table */}
              <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
                <table className="w-full min-w-[780px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F1F3F6]">
                      <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                        Full Name
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                        Role
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                        Email
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                        Phone
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3.5 text-right text-sm font-semibold text-[#102541]"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE4]">
                    {filteredStaff.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#667085]">
                          No staff match your search in {branch.shortName}.
                        </td>
                      </tr>
                    ) : (
                      filteredStaff.map((emp) => {
                        const fullName = getEmployeeFullName(emp);
                        return (
                          <tr
                            key={emp.id}
                            className="transition-colors hover:bg-[#FAF8F4]"
                          >
                            <td className="px-4 py-3.5 font-semibold text-[#102541]">
                              <Link
                                href={`/admin/employees/${emp.id}`}
                                className="hover:text-[#B8955C] hover:underline"
                              >
                                {fullName}
                              </Link>
                            </td>
                            <td className="px-4 py-3.5 text-sm text-[#252B35]">
                              {ROLE_LABEL_MAP[emp.role]}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-[#252B35]">{emp.email}</td>
                            <td className="px-4 py-3.5 text-sm text-[#252B35] whitespace-nowrap">
                              {emp.phone}
                            </td>
                            <td className="px-4 py-3.5">
                              <EmployeeStatusBadge status={emp.status} />
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <Link
                                  href={`/admin/employees/${emp.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#252B35] transition-colors hover:border-[#B8955C] hover:text-[#102541]"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                                  View
                                </Link>

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${fullName}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#64748B] hover:border-[#E5E7EB] hover:bg-white hover:text-[#102541] cursor-pointer"
                                    >
                                      <MoreVertical className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem
                                      onClick={() => router.push(`/admin/employees/${emp.id}`)}
                                    >
                                      <Eye className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                                      View Employee
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => setViewingEmployeeId(emp.id)}
                                    >
                                      <UserIcon className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                                      Quick Preview
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setEditingEmployee(emp);
                                        setEditEmpOpen(true);
                                      }}
                                    >
                                      <Edit3 className="h-4 w-4 text-[#667085]" aria-hidden="true" />
                                      Change Role / Assignment
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => setRemoveStaffTarget(emp)}
                                      className="text-[#DC2626] focus:text-[#DC2626]"
                                    >
                                      <UserMinus className="h-4 w-4" aria-hidden="true" />
                                      Remove from Branch
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>

            <p className="text-sm text-[#667085]">
              Showing {filteredStaff.length === 0 ? 0 : 1}–{filteredStaff.length} of{" "}
              {filteredStaff.length} staff member{filteredStaff.length === 1 ? "" : "s"}
            </p>
          </div>
        )}

        {/* TAB 3: BRANCH PROPERTIES (Screenshot 4) */}
        {activeTab === "properties" && (
          <Card className="border-[#E5E7EB] bg-white p-6 shadow-xs space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#102541]">Properties</h2>
                <p className="mt-0.5 text-sm text-[#667085]">
                  View and manage properties assigned to the selected branch.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => {
                  setReassignPreselectedId(null);
                  setReassignOpen(true);
                }}
                className="h-9 bg-[#B8955C] px-4 text-xs font-semibold text-white hover:bg-[#A3814B] shadow-xs"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Reassign Property
              </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[230px] max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
                  aria-hidden="true"
                />
                <Input
                  value={propSearch}
                  onChange={(e) => setPropSearch(e.target.value)}
                  placeholder="Search Properties by Address or Postcode"
                  aria-label="Search properties by address or postcode"
                  className="h-10 border-[#DCD6CC] bg-white pl-9 text-sm"
                />
              </div>

              <select
                aria-label="Filter properties by type"
                value={propTypeFilter}
                onChange={(e) => setPropTypeFilter(e.target.value)}
                className="h-10 min-w-[155px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
              >
                <option value="all">Property Type</option>
                <option value="Private">Private</option>
                <option value="Council">Council</option>
              </select>

              <select
                aria-label="Filter properties by status"
                value={propStatusFilter}
                onChange={(e) => setPropStatusFilter(e.target.value)}
                className="h-10 min-w-[140px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
              >
                <option value="all">Status</option>
                <option value="Active">Active</option>
                <option value="Vacant">Vacant</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            {/* Properties Table */}
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="w-full min-w-[780px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E5E7EB] bg-[#F1F3F6]">
                    <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                      Property ID
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                      Address
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                      Type
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                      Landlord
                    </th>
                    <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3.5 text-right text-sm font-semibold text-[#102541]"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE4]">
                  {filteredProperties.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#667085]">
                        No assigned properties match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredProperties.map((prop) => (
                      <tr
                        key={prop.id}
                        className="transition-colors hover:bg-[#FAF8F4]"
                      >
                        <td className="px-4 py-3.5 font-mono text-sm font-semibold text-[#102541]">
                          {prop.propertyCode}
                        </td>
                        <td className="px-4 py-3.5">
                          <SafePropertyLink
                            reference={{
                              address: prop.address,
                              postcode: prop.postcode,
                            }}
                            showUnlinkedBadge
                            className="font-medium text-[#102541] hover:text-[#B8955C] hover:underline"
                            unresolvedClassName="font-medium text-[#252B35]"
                          >
                            {prop.address}
                          </SafePropertyLink>
                          <span className="ml-2 text-xs text-[#667085]">{prop.postcode}</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-[#252B35]">{prop.type}</td>
                        <td className="px-4 py-3.5 text-sm text-[#252B35]">{prop.landlord}</td>
                        <td className="px-4 py-3.5">
                          <PropertyStatusBadge status={prop.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <SafePropertyLink
                              reference={{
                                address: prop.address,
                                postcode: prop.postcode,
                              }}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#252B35] transition-colors hover:border-[#B8955C] hover:text-[#102541]"
                              unresolvedFallback={
                                <span className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#94A3B8]">
                                  Not linked
                                </span>
                              }
                            >
                              <Eye className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
                              View
                            </SafePropertyLink>
                            <button
                              type="button"
                              onClick={() => {
                                setReassignPreselectedId(prop.id);
                                setReassignOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-medium text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4] cursor-pointer"
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                              Reassign
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* TAB 4: BRANCH PERFORMANCE (Screenshot 3) */}
        {activeTab === "performance" && (
          <Card className="border-[#E5E7EB] bg-white p-6 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#102541]">Branch Performance</h2>
              <p className="mt-0.5 text-sm text-[#667085]">
                Performance summary for {branch.name}.
              </p>
            </div>

            {/* 3 Horizontal KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex items-center gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EBF2FF] text-[#102541]">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Total Active Properties</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {metrics.activeProperties}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#DCFCE7] text-[#16A34A]">
                  <Percent className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Occupancy</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {metrics.occupancyPercent}%
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-2xs">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#B8955C]">
                  <Coins className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[#667085]">Monthly Rent Roll</p>
                  <p className="mt-0.5 text-2xl font-bold text-[#102541]">
                    {formatGBPWhole(metrics.monthlyRentRoll)}
                  </p>
                </div>
              </div>
            </div>

            {/* Responsive Donut Charts */}
            <BranchPerformanceCharts branchName={branch.name} metrics={metrics} />
          </Card>
        )}

        {/* Edit Branch Dialog */}
        <BranchFormDialog
          key={`edit-br-${branch.id}-${editBranchOpen ? "open" : "closed"}`}
          open={editBranchOpen}
          onOpenChange={setEditBranchOpen}
          branch={branch}
          employees={employees}
          existingCodes={branches.map((b) => b.code)}
          onSubmit={(input) => {
            updateBranch(branch.id, input);
            toast.success(`Updated ${input.name}.`);
          }}
        />

        {/* Assign Staff Dialog */}
        <AssignStaffDialog
          key={`assign-staff-${branch.id}-${assignStaffOpen ? "open" : "closed"}`}
          open={assignStaffOpen}
          onOpenChange={setAssignStaffOpen}
          currentBranch={branch}
          branches={branches}
          allEmployees={employees}
          onAssign={(empId, targetBranchId, updatedRole) => {
            const emp = getEmployeeById(empId);
            const targetBr = getBranchById(targetBranchId);
            assignEmployeeToBranch(empId, targetBranchId, updatedRole);
            toast.success(
              `Assigned ${emp ? getEmployeeFullName(emp) : "employee"} to ${targetBr?.name ?? branch.name}.`
            );
          }}
        />

        {/* Reassign Property Dialog */}
        <ReassignPropertyDialog
          key={`reassign-${branch.id}-${reassignPreselectedId ?? "any"}-${reassignOpen ? "open" : "closed"}`}
          open={reassignOpen}
          onOpenChange={setReassignOpen}
          currentBranch={branch}
          branches={branches}
          branchProperties={branchProperties}
          initialPropertyId={reassignPreselectedId}
          onReassign={(propId, destBranchId) => {
            const prop = branchProperties.find((p) => p.id === propId);
            const dest = getBranchById(destBranchId);
            reassignProperty(propId, destBranchId);
            toast.success(
              `Reassigned ${prop?.propertyCode ?? "property"} to ${dest?.name ?? "destination branch"}. Both branches updated.`
            );
          }}
        />

        {/* Employee Details Dialog (Cross-linked from Assigned Staff & Branch Manager) */}
        <EmployeeDetailsDialog
          open={Boolean(viewingEmployee)}
          onOpenChange={(open) => {
            if (!open) setViewingEmployeeId(null);
          }}
          employee={viewingEmployee}
          branches={branches}
          permissionMatrix={permissionMatrix}
          auditLogs={auditLogs}
          onEdit={(emp) => {
            setEditingEmployee(emp);
            setEditEmpOpen(true);
          }}
          onEditPermissions={() => router.push("/admin/roles")}
        />

        {/* Edit Employee Dialog (Syncs role & branch assignments across modules) */}
        <EmployeeFormDialog
          key={`edit-emp-${editingEmployee?.id ?? "closed"}-${editEmpOpen ? "open" : "closed"}`}
          open={editEmpOpen}
          onOpenChange={setEditEmpOpen}
          employee={editingEmployee}
          branches={branches}
          existingEmails={employees.map((e) => e.email)}
          onSubmit={(input) => {
            if (!editingEmployee) return;
            updateEmployee(editingEmployee.id, input);
            toast.success(`Updated ${input.firstName} ${input.lastName}.`);
          }}
        />

        {/* Remove Staff from Branch Confirmation */}
        <ConfirmDialog
          open={Boolean(removeStaffTarget)}
          onOpenChange={(open) => {
            if (!open) setRemoveStaffTarget(null);
          }}
          title="Remove Staff Member from Branch?"
          description={
            removeStaffTarget
              ? `Remove ${getEmployeeFullName(removeStaffTarget)} from ${branch.name}? Their employee account will NOT be deleted and will remain available in Employee Management.`
              : ""
          }
          confirmLabel="Remove from Branch"
          destructive
          onConfirm={handleConfirmRemoveStaff}
        />
      </div>
    </RoleGuard>
  );
}
