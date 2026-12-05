"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  FolderOpen,
  History,
  MoreVertical,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { useTenantsStore } from "@/features/tenants/context/tenants-store-context";
import {
  TENANT_BRANCHES,
  formatGbpAmount,
  type TenantBookingType,
  type TenantRecord,
  type TenantRecordStatus,
} from "@/features/tenants/data/tenants-module-data";
import { cn } from "@/lib/utils";

type ListingTab = "active" | "council" | "archived" | "leases";

const LISTING_TABS: { id: ListingTab; label: string }[] = [
  { id: "active", label: "Active Tenants" },
  { id: "council", label: "Council Placements" },
  { id: "archived", label: "Past / Archived Tenants" },
  { id: "leases", label: "Leases & Agreements" },
];

const PAGE_SIZE = 5;

export function TenantsView() {
  const router = useRouter();
  const { tenants, archiveTenant } = useTenantsStore();

  const [activeTab, setActiveTab] = useState<ListingTab>("active");

  // Filter draft controls + applied filters (live typing + explicit Search/Reset buttons)
  const [searchDraft, setSearchDraft] = useState("");
  const [bookingTypeDraft, setBookingTypeDraft] = useState<"All" | TenantBookingType>("All");
  const [branchDraft, setBranchDraft] = useState<string>("All");
  const [statusDraft, setStatusDraft] = useState<"All" | TenantRecordStatus>("All");

  const [appliedSearch, setAppliedSearch] = useState("");
  const [appliedBookingType, setAppliedBookingType] = useState<"All" | TenantBookingType>("All");
  const [appliedBranch, setAppliedBranch] = useState<string>("All");
  const [appliedStatus, setAppliedStatus] = useState<"All" | TenantRecordStatus>("All");

  const [page, setPage] = useState(1);
  const [archiveTarget, setArchiveTarget] = useState<TenantRecord | null>(null);

  const handleTabChange = (tab: ListingTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleApplySearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setAppliedSearch(searchDraft.trim());
    setAppliedBookingType(bookingTypeDraft);
    setAppliedBranch(branchDraft);
    setAppliedStatus(statusDraft);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchDraft("");
    setBookingTypeDraft("All");
    setBranchDraft("All");
    setStatusDraft("All");
    setAppliedSearch("");
    setAppliedBookingType("All");
    setAppliedBranch("All");
    setAppliedStatus("All");
    setPage(1);
  };

  const filteredTenants = useMemo(() => {
    const query = (appliedSearch || searchDraft).trim().toLowerCase();
    const typeFilter = appliedBookingType !== "All" ? appliedBookingType : bookingTypeDraft;
    const branchFilter = appliedBranch !== "All" ? appliedBranch : branchDraft;
    const statusFilter = appliedStatus !== "All" ? appliedStatus : statusDraft;

    return tenants.filter((tenant) => {
      if (activeTab === "active" && tenant.status === "Archived") return false;
      if (
        activeTab === "council" &&
        (tenant.placement.tenantType !== "Council" || tenant.status === "Archived")
      ) {
        return false;
      }
      if (activeTab === "archived" && tenant.status !== "Archived") return false;

      if (typeFilter !== "All" && tenant.placement.tenantType !== typeFilter) {
        return false;
      }
      if (branchFilter !== "All" && tenant.placement.branch !== branchFilter) {
        return false;
      }
      if (statusFilter !== "All" && tenant.status !== statusFilter) {
        return false;
      }

      if (query) {
        const haystack = [
          tenant.profile.fullName,
          tenant.tenantCode,
          tenant.placement.propertyName,
          tenant.placement.unitName,
          tenant.placement.postcode,
          tenant.placement.leaseId,
          tenant.placement.branch,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [
    tenants,
    activeTab,
    appliedSearch,
    searchDraft,
    appliedBookingType,
    bookingTypeDraft,
    appliedBranch,
    branchDraft,
    appliedStatus,
    statusDraft,
  ]);

  const totalItems = filteredTenants.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredTenants.slice(startIdx, startIdx + PAGE_SIZE);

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

  const handleConfirmArchive = () => {
    if (!archiveTarget) return;
    archiveTenant(archiveTarget.id);
    toast.success(`${archiveTarget.profile.fullName} moved to Past / Archived Tenants (Mock preview)`);
    setArchiveTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#102541]">
            <Users className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1E242E]">
              Tenants &amp; Councils
            </h1>
            <p className="mt-0.5 text-sm text-[#6B7280]">
              Manage tenant records and placements.
            </p>
          </div>
        </div>

        <PermissionGate permission="tenants:write">
          <Button
            asChild
            className="h-10 rounded-lg bg-[#B8955C] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#A6834B]"
          >
            <Link href="/tenants/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Tenant
            </Link>
          </Button>
        </PermissionGate>
      </div>

      {/* Horizontal Category Tabs */}
      <div
        role="tablist"
        aria-label="Tenant directory categories"
        className="flex flex-wrap items-center gap-2.5"
      >
        {LISTING_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                "rounded-lg border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#E0D9CE] bg-white/70 text-[#252B35] hover:bg-white"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Horizontal Filter Card */}
      <form
        onSubmit={handleApplySearch}
        className="rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
          <div className="space-y-1.5 md:col-span-4">
            <label
              htmlFor="tenant-search"
              className="block text-xs font-medium text-[#252B35]"
            >
              Search:
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
                aria-hidden="true"
              />
              <input
                id="tenant-search"
                type="text"
                value={searchDraft}
                onChange={(e) => {
                  setSearchDraft(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, tenant ID, address, postcode.."
                className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
              />
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor="tenant-booking-type"
              className="block text-xs font-medium text-[#252B35]"
            >
              Booking Type:
            </label>
            <select
              id="tenant-booking-type"
              value={bookingTypeDraft}
              onChange={(e) => {
                setBookingTypeDraft(e.target.value as "All" | TenantBookingType);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            >
              <option value="All">All Types</option>
              <option value="Private">Private</option>
              <option value="Council">Council</option>
            </select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor="tenant-branch"
              className="block text-xs font-medium text-[#252B35]"
            >
              Branch:
            </label>
            <select
              id="tenant-branch"
              value={branchDraft}
              onChange={(e) => {
                setBranchDraft(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            >
              <option value="All">All Branches</option>
              {TENANT_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor="tenant-status"
              className="block text-xs font-medium text-[#252B35]"
            >
              Status
            </label>
            <select
              id="tenant-status"
              value={statusDraft}
              onChange={(e) => {
                setStatusDraft(e.target.value as "All" | TenantRecordStatus);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            >
              <option value="All">Select Status</option>
              <option value="Active">Active</option>
              <option value="Notice">Notice</option>
              <option value="Archived">Archived</option>
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-2 md:justify-end">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-[#102541] px-4 text-sm font-medium text-white hover:bg-[#19355B]"
            >
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFilters}
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#252B35] hover:bg-[#F5F1E9]"
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      {/* Tenant Directory / Leases Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-white shadow-xs">
        {pageItems.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No tenant records match your filters"
              description="Try clearing the search query or switching to another category tab."
              action={
                <Button variant="outline" onClick={handleResetFilters}>
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : activeTab === "leases" ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F6F8FB] text-[#1E242E]">
                  <th className="px-5 py-3.5 font-semibold">Lease ID</th>
                  <th className="px-4 py-3.5 font-semibold">Tenant Name</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Property / Unit</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Type</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Term</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Rent</th>
                  <th className="px-4 py-3.5 text-center font-semibold">E-Signature</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((tenant) => (
                  <tr
                    key={tenant.id}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-5 py-4 font-medium text-[#102541]">
                      <Link
                        href={`/tenants/${tenant.id}/lease`}
                        className="hover:underline"
                      >
                        {tenant.placement.leaseId}
                      </Link>
                    </td>
                    <td className="px-4 py-4 font-medium text-[#252B35]">
                      <Link
                        href={`/tenants/${tenant.id}`}
                        className="hover:text-[#102541] hover:underline"
                      >
                        {tenant.profile.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      <span className="block">{tenant.placement.propertyName} /</span>
                      <span>{tenant.placement.unitName}</span>
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {tenant.placement.tenantType}
                    </td>
                    <td className="px-4 py-4 text-center text-xs text-[#4B5563]">
                      {tenant.placement.moveInDate} – {tenant.placement.leaseEndDate}
                    </td>
                    <td className="px-4 py-4 text-center font-medium text-[#252B35]">
                      {formatGbpAmount(tenant.placement.monthlyRent)}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                          tenant.placement.eSignatureStatus === "Signed"
                            ? "bg-[#DCFCE7] text-[#15803D]"
                            : tenant.placement.eSignatureStatus === "Sent / Pending"
                              ? "bg-[#FEF3C7] text-[#B45309]"
                              : "bg-[#F3F4F6] text-[#4B5563]"
                        )}
                      >
                        {tenant.placement.eSignatureStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center">
                      <TenantStatusLabel status={tenant.status} />
                    </td>
                    <td className="px-4 py-4 text-center">
                      <TenantRowActions
                        tenant={tenant}
                        onNavigate={(href) => router.push(href)}
                        onArchive={() => setArchiveTarget(tenant)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F6F8FB] text-[#1E242E]">
                  <th className="px-5 py-3.5 font-semibold">Tenant Name</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Tenant ID</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Property / Unit</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Type</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Branch</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Lease End</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Balance</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((tenant) => (
                  <tr
                    key={tenant.id}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-5 py-4 font-medium text-[#252B35]">
                      <Link
                        href={`/tenants/${tenant.id}`}
                        className="hover:text-[#102541] hover:underline"
                      >
                        {tenant.profile.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {tenant.tenantCode}
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      <span className="block">{tenant.placement.propertyName} /</span>
                      <span>{tenant.placement.unitName}</span>
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {tenant.placement.tenantType}
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {tenant.placement.branch}
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {tenant.placement.leaseEndDate}
                    </td>
                    <td className="px-4 py-4 text-center font-medium text-[#252B35]">
                      {formatGbpAmount(tenant.placement.currentBalance)}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <TenantStatusLabel status={tenant.status} />
                    </td>
                    <td className="px-4 py-4 text-center">
                      <TenantRowActions
                        tenant={tenant}
                        onNavigate={(href) => router.push(href)}
                        onArchive={() => setArchiveTarget(tenant)}
                      />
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
            {activeTab === "leases" ? "agreements" : "tenants"}
          </p>

          <nav
            aria-label="Tenant directory pagination"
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

      {/* Archive Confirmation Dialog */}
      <ConfirmDialog
        open={archiveTarget !== null}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title="Archive Tenant Record"
        description={
          archiveTarget
            ? `Move ${archiveTarget.profile.fullName} (${archiveTarget.tenantCode}) to Past / Archived Tenants? Historical tenancy and document records will remain preserved in read-only mode.`
            : ""
        }
        confirmLabel="Archive Tenant"
        destructive
        onConfirm={handleConfirmArchive}
      />
    </div>
  );
}

function TenantStatusLabel({ status }: { status: TenantRecordStatus }) {
  if (status === "Active") {
    return <span className="font-medium text-[#15803D]">Active</span>;
  }
  if (status === "Notice") {
    return <span className="font-medium text-[#64748B]">Notice</span>;
  }
  return <span className="font-medium text-[#6B7280]">Archived</span>;
}

function TenantRowActions({
  tenant,
  onNavigate,
  onArchive,
}: {
  tenant: TenantRecord;
  onNavigate: (href: string) => void;
  onArchive: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${tenant.profile.fullName}`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4B5563] transition-colors hover:bg-[#F3EFE8] hover:text-[#102541] cursor-pointer"
        >
          <MoreVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => onNavigate(`/tenants/${tenant.id}`)}>
          <Eye className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          View Tenant Details
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onNavigate(`/tenants/${tenant.id}/lease`)}>
          <FileText className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          Tenancy &amp; Lease
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onNavigate(`/tenants/${tenant.id}/documents`)}>
          <FolderOpen className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          Documents
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onNavigate(`/tenants/${tenant.id}/history`)}>
          <History className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
          History
        </DropdownMenuItem>
        {tenant.status !== "Archived" && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={onArchive}
              className="text-red-700 focus:text-red-700"
            >
              <Archive className="h-4 w-4" aria-hidden="true" />
              Archive Tenant
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
