"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FolderOpen,
  Mail,
  MoreVertical,
  Phone,
  Plus,
  RotateCcw,
  Search,
  User,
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
import { useLandlordsStore } from "@/features/landlords/context/landlords-store-context";
import {
  LANDLORD_BRANCHES,
  type LandlordRecord,
  type LandlordRecordStatus,
} from "@/features/landlords/data/landlords-module-data";
import { cn } from "@/lib/utils";

type DirectoryTab = "all" | "active" | "archived";
type SortField = "name" | "properties" | "branch" | "status";
type SortDirection = "asc" | "desc";

const DIRECTORY_TABS: { id: DirectoryTab; label: string }[] = [
  { id: "all", label: "All Landlords" },
  { id: "active", label: "Active" },
  { id: "archived", label: "Archived" },
];

const PAGE_SIZE = 5;

export function LandlordsView() {
  const router = useRouter();
  const { landlords, setLandlordStatus } = useLandlordsStore();

  const [activeTab, setActiveTab] = useState<DirectoryTab>("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [branchDraft, setBranchDraft] = useState<string>("All");
  const [statusDraft, setStatusDraft] = useState<"All" | LandlordRecordStatus>("All");

  const [appliedSearch, setAppliedSearch] = useState("");
  const [appliedBranch, setAppliedBranch] = useState<string>("All");
  const [appliedStatus, setAppliedStatus] = useState<"All" | LandlordRecordStatus>("All");

  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);

  const [statusToggleTarget, setStatusToggleTarget] = useState<{
    landlord: LandlordRecord;
    nextStatus: LandlordRecordStatus;
  } | null>(null);

  const handleTabChange = (tab: DirectoryTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleApplySearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setAppliedSearch(searchDraft.trim());
    setAppliedBranch(branchDraft);
    setAppliedStatus(statusDraft);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchDraft("");
    setBranchDraft("All");
    setStatusDraft("All");
    setAppliedSearch("");
    setAppliedBranch("All");
    setAppliedStatus("All");
    setSortField(null);
    setPage(1);
  };

  const handleToggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const filteredAndSorted = useMemo(() => {
    const query = (appliedSearch || searchDraft).trim().toLowerCase();
    const branchFilter = appliedBranch !== "All" ? appliedBranch : branchDraft;
    const statusFilter = appliedStatus !== "All" ? appliedStatus : statusDraft;

    const filtered = landlords.filter((landlord) => {
      if (activeTab === "active" && landlord.status !== "Active") return false;
      if (activeTab === "archived" && landlord.status !== "Archived") return false;

      if (branchFilter !== "All" && landlord.branch !== branchFilter) return false;
      if (statusFilter !== "All" && landlord.status !== statusFilter) return false;

      if (query) {
        const linkedAddresses = landlord.linkedProperties
          .map((p) => p.propertyAddress)
          .join(" ");
        const haystack = [
          landlord.profile.fullName,
          landlord.landlordCode,
          landlord.profile.email,
          landlord.profile.phone,
          landlord.profile.address.line1,
          landlord.profile.address.townCity,
          landlord.profile.address.postcode,
          linkedAddresses,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    if (!sortField) return filtered;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") {
        cmp = a.profile.fullName.localeCompare(b.profile.fullName);
      } else if (sortField === "properties") {
        cmp = a.linkedProperties.length - b.linkedProperties.length;
      } else if (sortField === "branch") {
        cmp = a.branch.localeCompare(b.branch);
      } else if (sortField === "status") {
        cmp = a.status.localeCompare(b.status);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    landlords,
    activeTab,
    appliedSearch,
    searchDraft,
    appliedBranch,
    branchDraft,
    appliedStatus,
    statusDraft,
    sortField,
    sortDir,
  ]);

  const totalItems = filteredAndSorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredAndSorted.slice(startIdx, startIdx + PAGE_SIZE);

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

  const handleConfirmStatusChange = () => {
    if (!statusToggleTarget) return;
    const { landlord, nextStatus } = statusToggleTarget;
    setLandlordStatus(landlord.id, nextStatus);
    toast.success(
      nextStatus === "Archived"
        ? `${landlord.profile.fullName} archived (Mock preview)`
        : `${landlord.profile.fullName} restored to Active (Mock preview)`
    );
    setStatusToggleTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#102541]">
            <User className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#1E242E]">
              Landlords
            </h1>
            <p className="mt-0.5 text-sm text-[#6B7280]">
              Manage landlord contacts, linked properties and agreements.
            </p>
          </div>
        </div>

        <PermissionGate permission="landlords:write">
          <Button
            asChild
            className="h-10 rounded-lg bg-[#B8955C] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#A6834B]"
          >
            <Link href="/landlords/new">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Landlord
            </Link>
          </Button>
        </PermissionGate>
      </div>

      {/* Directory Tabs */}
      <div
        role="tablist"
        aria-label="Landlord status tabs"
        className="flex flex-wrap items-center gap-2.5"
      >
        {DIRECTORY_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.id)}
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

      {/* Horizontal Filter Bar Card */}
      <form
        onSubmit={handleApplySearch}
        className="rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end">
          <div className="space-y-1.5 md:col-span-5">
            <label
              htmlFor="landlord-search"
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
                id="landlord-search"
                type="text"
                value={searchDraft}
                onChange={(e) => {
                  setSearchDraft(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by landlord name, email or property address..."
                className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
              />
            </div>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label
              htmlFor="landlord-branch-filter"
              className="block text-xs font-medium text-[#252B35]"
            >
              Branch:
            </label>
            <select
              id="landlord-branch-filter"
              value={branchDraft}
              onChange={(e) => {
                setBranchDraft(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            >
              <option value="All">All Branches</option>
              {LANDLORD_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label
              htmlFor="landlord-status-filter"
              className="block text-xs font-medium text-[#252B35]"
            >
              Status
            </label>
            <select
              id="landlord-status-filter"
              value={statusDraft}
              onChange={(e) => {
                setStatusDraft(e.target.value as "All" | LandlordRecordStatus);
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#102541] focus:outline-none focus:ring-2 focus:ring-[#102541]/15"
            >
              <option value="All">Select Status</option>
              <option value="Active">Active</option>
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
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      {/* Landlords Directory Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-white shadow-xs">
        {pageItems.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<User className="h-6 w-6" />}
              title="No landlords match your filters"
              description="Try clearing your search terms or switching to another status tab."
              action={
                <Button variant="outline" onClick={handleResetFilters}>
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
                  <th className="px-5 py-3.5 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-[#102541] cursor-pointer"
                    >
                      Landlord Name
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">Contact Details</th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("properties")}
                      className="inline-flex items-center gap-1 hover:text-[#102541] cursor-pointer"
                    >
                      Properties
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("branch")}
                      className="inline-flex items-center gap-1 hover:text-[#102541] cursor-pointer"
                    >
                      Branch
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">Bank Details</th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-[#102541] cursor-pointer"
                    >
                      Status
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageItems.map((landlord) => (
                  <tr
                    key={landlord.id}
                    className="transition-colors hover:bg-[#FAF8F4]"
                  >
                    <td className="px-5 py-4 font-medium text-[#1E242E]">
                      <Link
                        href={`/landlords/${landlord.id}`}
                        className="hover:text-[#102541] hover:underline"
                      >
                        {landlord.profile.fullName}
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <div className="mx-auto flex w-fit flex-col gap-1 text-xs text-[#252B35]">
                        <span className="inline-flex items-center gap-2">
                          <Mail
                            className="h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                            aria-hidden="true"
                          />
                          {landlord.profile.email}
                        </span>
                        <span className="inline-flex items-center gap-2">
                          <Phone
                            className="h-3.5 w-3.5 shrink-0 text-[#4B5563]"
                            aria-hidden="true"
                          />
                          {landlord.profile.phone}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-center font-medium text-[#252B35]">
                      {landlord.linkedProperties.length}
                    </td>
                    <td className="px-4 py-4 text-center text-[#252B35]">
                      {landlord.branch}
                    </td>
                    <td className="px-4 py-4 text-center text-[#4B5563]">Hidden</td>
                    <td className="px-4 py-4 text-center">
                      <span
                        className={cn(
                          "font-medium",
                          landlord.status === "Active"
                            ? "text-[#1E242E]"
                            : "text-[#6B7280]"
                        )}
                      >
                        {landlord.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/landlords/${landlord.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#102541]"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </Link>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`More actions for ${landlord.profile.fullName}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#4B5563] transition-colors hover:bg-[#F3EFE8] hover:text-[#102541] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onSelect={() => router.push(`/landlords/${landlord.id}`)}
                            >
                              <Eye className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                              View Overview
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() =>
                                router.push(`/landlords/${landlord.id}/documents`)
                              }
                            >
                              <FolderOpen
                                className="h-4 w-4 text-[#6B7280]"
                                aria-hidden="true"
                              />
                              Documents
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {landlord.status === "Active" ? (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setStatusToggleTarget({
                                    landlord,
                                    nextStatus: "Archived",
                                  })
                                }
                                className="text-red-700 focus:text-red-700"
                              >
                                <Archive className="h-4 w-4" aria-hidden="true" />
                                Archive Landlord
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setStatusToggleTarget({
                                    landlord,
                                    nextStatus: "Active",
                                  })
                                }
                              >
                                <RotateCcw className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                                Restore to Active
                              </DropdownMenuItem>
                            )}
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
            landlords
          </p>

          <nav
            aria-label="Landlords directory pagination"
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

      {/* Archive / Restore Confirmation Dialog */}
      <ConfirmDialog
        open={statusToggleTarget !== null}
        onOpenChange={(open) => !open && setStatusToggleTarget(null)}
        title={
          statusToggleTarget?.nextStatus === "Archived"
            ? "Archive Landlord Record"
            : "Restore Landlord Record"
        }
        description={
          statusToggleTarget
            ? statusToggleTarget.nextStatus === "Archived"
              ? `Archive ${statusToggleTarget.landlord.profile.fullName} (${statusToggleTarget.landlord.landlordCode})? Historical documents and linked agreement details will remain preserved.`
              : `Restore ${statusToggleTarget.landlord.profile.fullName} (${statusToggleTarget.landlord.landlordCode}) back to Active landlords?`
            : ""
        }
        confirmLabel={
          statusToggleTarget?.nextStatus === "Archived"
            ? "Archive Landlord"
            : "Restore Landlord"
        }
        destructive={statusToggleTarget?.nextStatus === "Archived"}
        onConfirm={handleConfirmStatusChange}
      />
    </div>
  );
}
