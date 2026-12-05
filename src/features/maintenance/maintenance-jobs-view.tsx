"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MoreVertical,
  Plus,
  Receipt,
  Search,
  UserPlus,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import {
  JobStatusBadge,
  PaymentResponsibilityBadge,
  PriorityBadge,
} from "@/features/maintenance/components/maintenance-badges";
import { useMaintenanceStore } from "@/features/maintenance/context/maintenance-store-context";
import {
  CONTRACTORS_DIRECTORY,
  INTERNAL_STAFF_DIRECTORY,
  MAINTENANCE_BRANCHES,
  MAINTENANCE_PROPERTIES,
  getAssigneeDisplayName,
  type MaintenanceJobStatus,
  type MaintenancePriority,
} from "@/features/maintenance/data/maintenance-module-data";
import { cn } from "@/lib/utils";

export const MAINTENANCE_TABS = [
  { label: "Maintenance Jobs", href: "/maintenance" },
  { label: "Inspections", href: "/maintenance/inspections" },
  { label: "Key Management", href: "/maintenance/keys" },
];

type StatusTabValue = "All" | MaintenanceJobStatus;

const STATUS_TABS: { value: StatusTabValue; label: string }[] = [
  { value: "All", label: "All Jobs" },
  { value: "New / Reported", label: "Reported / New" },
  { value: "Assigned", label: "Assigned" },
  { value: "In Progress", label: "In Progress" },
  { value: "Awaiting Invoice", label: "Awaiting Invoice" },
  { value: "Completed", label: "Completed" },
];

const PAGE_SIZE = 5;

export function MaintenanceJobsView() {
  const router = useRouter();
  const { jobs } = useMaintenanceStore();

  const [activeTab, setActiveTab] = useState<StatusTabValue>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState<"All" | MaintenancePriority>("All");
  const [assigneeFilter, setAssigneeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusTabValue>("All");
  const [page, setPage] = useState(1);

  const assigneeOptions = useMemo(() => {
    const names = [
      ...CONTRACTORS_DIRECTORY.map((c) => c.companyName),
      ...INTERNAL_STAFF_DIRECTORY.map((s) => s.employeeName),
    ];
    return Array.from(new Set(names));
  }, []);

  const handleTabSelect = (tab: StatusTabValue) => {
    setActiveTab(tab);
    setStatusFilter(tab);
    setPage(1);
  };

  const handleStatusDropdownChange = (next: StatusTabValue) => {
    setStatusFilter(next);
    setActiveTab(next);
    setPage(1);
  };

  const handleReset = () => {
    setActiveTab("All");
    setSearchQuery("");
    setPropertyFilter("All");
    setBranchFilter("All");
    setPriorityFilter("All");
    setAssigneeFilter("All");
    setStatusFilter("All");
    setPage(1);
  };

  const filteredJobs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter !== "All" && job.status !== statusFilter) return false;
      if (propertyFilter !== "All" && job.propertyId !== propertyFilter) return false;
      if (branchFilter !== "All" && job.branch !== branchFilter) return false;
      if (priorityFilter !== "All" && job.priority !== priorityFilter) return false;

      const assigneeName = getAssigneeDisplayName(job.assignee);
      if (assigneeFilter !== "All") {
        if (assigneeFilter === "Unassigned" && job.assignee !== null) return false;
        if (assigneeFilter !== "Unassigned" && assigneeName !== assigneeFilter) {
          return false;
        }
      }

      if (query) {
        const haystack = [
          job.ticketId,
          job.issueTitle,
          job.propertyName,
          job.unitName,
          job.postcode,
          assigneeName,
          job.paymentResponsibility,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [
    jobs,
    statusFilter,
    propertyFilter,
    branchFilter,
    priorityFilter,
    assigneeFilter,
    searchQuery,
  ]);

  const totalItems = filteredJobs.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredJobs.slice(startIdx, startIdx + PAGE_SIZE);

  const visiblePageNumbers = useMemo(() => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push("ellipsis");
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push("ellipsis");
    pages.push(totalPages);
    return pages;
  }, [safePage, totalPages]);

  const selectClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#102541]">
            <Wrench className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1E242E]">
              Maintenance &amp; Jobs
            </h1>
            <p className="mt-0.5 text-sm text-[#6B7280]">
              Manage, track and resolve property maintenance jobs.
            </p>
          </div>
        </div>

        <PermissionGate permission="maintenance:write">
          <Button
            asChild
            className="h-10 rounded-lg bg-[#B8955C] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#A6834B]"
          >
            <Link href="/maintenance/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create Job
            </Link>
          </Button>
        </PermissionGate>
      </div>

      {/* Status Category Tabs */}
      <div
        role="tablist"
        aria-label="Maintenance job status tabs"
        className="flex flex-wrap items-center gap-2.5"
      >
        {STATUS_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSelect(tab.value)}
              className={cn(
                "rounded-md border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#94A3B8]/60 bg-white text-[#1E242E] hover:bg-[#FAF8F4]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Quick Search + Multi-Filter Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
        className="space-y-3.5 rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        {/* Row 1: Quick Search + Search / Reset */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Quick search maintenance jobs"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Ticket ID, issue title, property address, unit number, or contractor / staff..."
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-[#102541] px-4 text-sm font-medium text-white hover:bg-[#19355B]"
            >
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
            >
              Reset
            </Button>
          </div>
        </div>

        {/* Row 2: Property, Branch, Priority, Assigned To, Job Status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <label
              htmlFor="mj-filter-property"
              className="block text-xs font-medium text-[#252B35]"
            >
              Property
            </label>
            <select
              id="mj-filter-property"
              value={propertyFilter}
              onChange={(e) => {
                setPropertyFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Properties</option>
              {MAINTENANCE_PROPERTIES.map((prop) => (
                <option key={prop.propertyId} value={prop.propertyId}>
                  {prop.propertyName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mj-filter-branch"
              className="block text-xs font-medium text-[#252B35]"
            >
              Branch
            </label>
            <select
              id="mj-filter-branch"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Branches</option>
              {MAINTENANCE_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mj-filter-priority"
              className="block text-xs font-medium text-[#252B35]"
            >
              Priority
            </label>
            <select
              id="mj-filter-priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value as "All" | MaintenancePriority);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Priorities</option>
              <option value="Emergency">Emergency</option>
              <option value="Urgent">Urgent</option>
              <option value="Routine">Routine</option>
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mj-filter-assignee"
              className="block text-xs font-medium text-[#252B35]"
            >
              Assigned To
            </label>
            <select
              id="mj-filter-assignee"
              value={assigneeFilter}
              onChange={(e) => {
                setAssigneeFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Staff / Contractors</option>
              <option value="Unassigned">Not Assigned</option>
              {assigneeOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label
              htmlFor="mj-filter-status"
              className="block text-xs font-medium text-[#252B35]"
            >
              Job Status
            </label>
            <select
              id="mj-filter-status"
              value={statusFilter}
              onChange={(e) =>
                handleStatusDropdownChange(e.target.value as StatusTabValue)
              }
              className={selectClass}
            >
              <option value="All">All Statuses</option>
              <option value="New / Reported">New / Reported</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Invoice">Awaiting Invoice</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>
      </form>

      {/* Maintenance Jobs Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-white shadow-xs">
        {pageItems.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Wrench className="h-6 w-6" />}
              title="No maintenance jobs match your filters"
              description="Try clearing your search query or adjusting the active filters."
              action={
                <Button variant="outline" onClick={handleReset}>
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F6F8FB] text-[#111827]">
                  <th className="px-4 py-3.5 font-semibold">Ticket ID</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Property / Unit</th>
                  <th className="px-4 py-3.5 font-semibold">Issue Title</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Priority</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Assigned To</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Who Pays</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Reported Date</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((job) => (
                  <tr
                    key={job.id}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-4 py-4 font-semibold text-[#102541] whitespace-nowrap">
                      <Link href={`/maintenance/${job.id}`} className="hover:underline">
                        {job.ticketId}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      <span className="font-medium">{job.propertyName}</span>
                      <span className="text-[#6B7280]"> / {job.unitName}</span>
                    </td>
                    <td className="px-4 py-4 font-medium text-[#1E242E]">
                      <Link
                        href={`/maintenance/${job.id}`}
                        className="hover:text-[#102541] hover:underline"
                      >
                        {job.issueTitle}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <PriorityBadge priority={job.priority} />
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {getAssigneeDisplayName(job.assignee)}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <PaymentResponsibilityBadge
                        responsibility={job.paymentResponsibility}
                      />
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap text-[#252B35]">
                      {job.reportedDate}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <JobStatusBadge status={job.status} />
                        {job.invoiceSubmitted && job.status !== "Completed" && (
                          <span className="text-[11px] font-medium text-[#0F766E]">
                            Invoice Submitted
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/maintenance/${job.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#102541]"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`More actions for ${job.ticketId}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4B5563] transition-colors hover:bg-[#F3EFE8] hover:text-[#102541] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onSelect={() => router.push(`/maintenance/${job.id}`)}
                            >
                              <Eye className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                              View Job Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => router.push(`/maintenance/${job.id}/assign`)}
                            >
                              <UserPlus
                                className="h-4 w-4 text-[#6B7280]"
                                aria-hidden="true"
                              />
                              {job.assignee ? "Reassign Job" : "Assign Contractor / Staff"}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                router.push(`/maintenance/${job.id}/invoice`)
                              }
                            >
                              <Receipt
                                className="h-4 w-4 text-[#6B7280]"
                                aria-hidden="true"
                              />
                              Attach Contractor Invoice
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-[#1E242E]">
            Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, totalItems)} of {totalItems}{" "}
            jobs
          </p>

          <nav
            aria-label="Maintenance directory pagination"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#4B5563] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous
            </button>

            {visiblePageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs font-semibold text-[#6B7280]"
                >
                  ···
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  aria-current={safePage === item ? "page" : undefined}
                  onClick={() => setPage(item)}
                  className={cn(
                    "flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-semibold transition-colors cursor-pointer",
                    safePage === item
                      ? "border-[#102541] bg-[#102541] text-white"
                      : "border-[#E5E0D8] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
                  )}
                >
                  {item}
                </button>
              )
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#252B35] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
