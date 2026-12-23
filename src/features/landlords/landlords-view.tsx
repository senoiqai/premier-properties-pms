"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  FolderOpen,
  Lock,
  Mail,
  MoreVertical,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { usePermissions } from "@/hooks/use-permissions";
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

function SortIndicator({
  active,
  direction,
}: {
  active: boolean;
  direction: SortDirection;
}) {
  if (!active) {
    return <ArrowUpDown className="h-3.5 w-3.5 text-[#64748B]/70" aria-hidden="true" />;
  }
  return direction === "asc" ? (
    <ArrowUp className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
  ) : (
    <ArrowDown className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
  );
}

function LandlordStatusBadge({ status }: { status: LandlordRecordStatus }) {
  const isActive = status === "Active";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        isActive
          ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A]"
          : "border-[#E5E7EB] bg-[#F3F4F6] text-[#64748B]"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full shrink-0",
          isActive ? "bg-[#16A34A]" : "bg-[#64748B]"
        )}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

export function LandlordsView() {
  const router = useRouter();
  const { can } = usePermissions();
  const { landlords, setLandlordStatus } = useLandlordsStore();

  const canWriteLandlords = can("landlords:write");

  const [activeTab, setActiveTab] = useState<DirectoryTab>("all");
  const [searchDraft, setSearchDraft] = useState("");
  const [branchDraft, setBranchDraft] = useState<string>("All");
  const [statusDraft, setStatusDraft] = useState<"All" | LandlordRecordStatus>("All");

  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    branch: "All",
    status: "All" as "All" | LandlordRecordStatus,
  });

  const [sortField, setSortField] = useState<SortField | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);

  const [statusToggleTarget, setStatusToggleTarget] = useState<{
    landlord: LandlordRecord;
    nextStatus: LandlordRecordStatus;
  } | null>(null);

  const tabCounts = useMemo(
    () => ({
      all: landlords.length,
      active: landlords.filter((l) => l.status === "Active").length,
      archived: landlords.filter((l) => l.status === "Archived").length,
    }),
    [landlords]
  );

  const handleTabChange = (tab: DirectoryTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleApplySearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    setAppliedFilters({
      search: searchDraft.trim(),
      branch: branchDraft,
      status: statusDraft,
    });
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchDraft("");
    setBranchDraft("All");
    setStatusDraft("All");
    setAppliedFilters({
      search: "",
      branch: "All",
      status: "All",
    });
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
    const query = appliedFilters.search.toLowerCase();

    const filtered = landlords.filter((landlord) => {
      if (activeTab === "active" && landlord.status !== "Active") return false;
      if (activeTab === "archived" && landlord.status !== "Archived") return false;

      if (appliedFilters.branch !== "All" && landlord.branch !== appliedFilters.branch) {
        return false;
      }
      if (appliedFilters.status !== "All" && landlord.status !== appliedFilters.status) {
        return false;
      }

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
  }, [landlords, activeTab, appliedFilters, sortField, sortDir]);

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
    <div className="space-y-6">
      {/* Page Header: consistent with Properties, Units, and Tenants */}
      <PageHeader
        title="Landlords"
        subtitle="Manage landlord contacts, linked properties and agreements."
        icon={<User className="h-5 w-5" aria-hidden="true" />}
        actions={
          <PermissionGate permission="landlords:write">
            <Button variant="gold" asChild className="h-10 px-4 font-semibold">
              <Link href="/landlords/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Landlord
              </Link>
            </Button>
          </PermissionGate>
        }
      />

      {/* Landlord Category Tabs */}
      <div
        role="tablist"
        aria-label="Landlord status tabs"
        className="tabs-scroll-row gap-2 pb-0.5"
      >
        {DIRECTORY_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = tabCounts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabChange(tab.id)}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-4 text-sm font-medium transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]",
                isActive
                  ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                  : "border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                  isActive
                    ? "bg-white/15 text-white"
                    : "bg-[#F1F4F8] text-[#64748B]"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Filter Card */}
      <Card className="border-[#E5E7EB] bg-white p-5 shadow-xs">
        <form onSubmit={handleApplySearch}>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            <div className="space-y-1.5 sm:col-span-2 lg:col-span-5">
              <label
                htmlFor="landlord-search"
                className="block text-xs font-semibold text-[#252B35]"
              >
                Search
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="landlord-search"
                  type="text"
                  value={searchDraft}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSearchDraft(next);
                    setAppliedFilters((prev) => ({ ...prev, search: next.trim() }));
                    setPage(1);
                  }}
                  placeholder="Search by landlord name, email or property address..."
                  className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white pl-9 pr-3 text-sm text-[#252B35] placeholder:text-[#9CA3AF] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25"
                />
              </div>
            </div>

            <div className="space-y-1.5 lg:col-span-2">
              <label
                htmlFor="landlord-branch-filter"
                className="block text-xs font-semibold text-[#252B35]"
              >
                Branch
              </label>
              <select
                id="landlord-branch-filter"
                value={branchDraft}
                onChange={(e) => {
                  const next = e.target.value;
                  setBranchDraft(next);
                  setAppliedFilters((prev) => ({ ...prev, branch: next }));
                  setPage(1);
                }}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
              >
                <option value="All">All Branches</option>
                {LANDLORD_BRANCHES.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 lg:col-span-3">
              <label
                htmlFor="landlord-status-filter"
                className="block text-xs font-semibold text-[#252B35]"
              >
                Status
              </label>
              <select
                id="landlord-status-filter"
                value={statusDraft}
                onChange={(e) => {
                  const next = e.target.value as "All" | LandlordRecordStatus;
                  setStatusDraft(next);
                  setAppliedFilters((prev) => ({ ...prev, status: next }));
                  setPage(1);
                }}
                className="h-10 w-full rounded-lg border border-[#E5E7EB] bg-white px-3 text-sm text-[#252B35] transition-colors hover:border-[#D1D5DB] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
              </select>
            </div>

            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2 lg:justify-end">
              <Button
                type="submit"
                className="h-10 flex-1 lg:flex-none bg-[#102541] px-4 text-sm font-semibold text-white hover:bg-[#19365E]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="h-10 flex-1 lg:flex-none border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#102541] hover:bg-[#FAF8F4]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
          </div>
        </form>
      </Card>

      {/* Landlords Directory Table Card */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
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
          <div
            tabIndex={0}
            role="region"
            aria-label="Landlords directory table"
            className="table-scroll-region focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8955C]"
          >
            <table className="w-full min-w-[940px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F1F4F8] text-xs font-semibold uppercase tracking-wide text-[#252B35]">
                  <th scope="col" className="px-5 py-3.5 text-left whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("name")}
                      className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[#252B35] hover:text-[#102541] cursor-pointer"
                    >
                      Landlord Name
                      <SortIndicator active={sortField === "name"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-left whitespace-nowrap">
                    Contact Details
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("properties")}
                      className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[#252B35] hover:text-[#102541] cursor-pointer"
                    >
                      Properties
                      <SortIndicator active={sortField === "properties"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("branch")}
                      className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[#252B35] hover:text-[#102541] cursor-pointer"
                    >
                      Branch
                      <SortIndicator active={sortField === "branch"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    Bank Details
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleToggleSort("status")}
                      className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide text-[#252B35] hover:text-[#102541] cursor-pointer"
                    >
                      Status
                      <SortIndicator active={sortField === "status"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {pageItems.map((landlord) => (
                  <tr
                    key={landlord.id}
                    className="bg-white transition-colors hover:bg-[#FAF8F4]"
                  >
                    {/* Landlord Name: left aligned */}
                    <td className="px-5 py-3.5 text-left align-middle">
                      <Link
                        href={`/landlords/${landlord.id}`}
                        className="block font-semibold text-[#102541] transition-colors hover:text-[#B8955C] hover:underline"
                      >
                        {landlord.profile.fullName}
                      </Link>
                      <span className="mt-0.5 block text-xs text-[#64748B]">
                        {landlord.profile.landlordType} · {landlord.landlordCode}
                      </span>
                    </td>

                    {/* Contact Details: left aligned, email & phone on separate lines */}
                    <td className="px-4 py-3.5 text-left align-middle">
                      <div className="flex flex-col gap-1 text-xs text-[#252B35]">
                        <span className="inline-flex items-center gap-2">
                          <Mail
                            className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                            aria-hidden="true"
                          />
                          <span
                            title={landlord.profile.email}
                            className="max-w-[230px] truncate"
                          >
                            {landlord.profile.email}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-2 text-[#64748B]">
                          <Phone
                            className="h-3.5 w-3.5 shrink-0 text-[#64748B]"
                            aria-hidden="true"
                          />
                          <span className="tabular-nums whitespace-nowrap">
                            {landlord.profile.phone}
                          </span>
                        </span>
                      </div>
                    </td>

                    {/* Properties: centre aligned */}
                    <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                      <span className="inline-flex min-w-[2rem] items-center justify-center rounded-md bg-[#F1F4F8] px-2 py-0.5 text-xs font-semibold text-[#102541] tabular-nums">
                        {landlord.linkedProperties.length}
                      </span>
                    </td>

                    {/* Branch: centre aligned */}
                    <td className="px-4 py-3.5 text-center align-middle text-[#252B35] whitespace-nowrap">
                      {landlord.branch}
                    </td>

                    {/* Bank Details: centre aligned, strictly Hidden */}
                    <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#64748B]">
                        <Lock className="h-3 w-3 text-[#64748B]" aria-hidden="true" />
                        Hidden
                      </span>
                    </td>

                    {/* Status: centre aligned */}
                    <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                      <LandlordStatusBadge status={landlord.status} />
                    </td>

                    {/* Actions: centre aligned */}
                    <td className="px-4 py-3.5 text-center align-middle whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        <Link
                          href={`/landlords/${landlord.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                          View
                        </Link>

                        {canWriteLandlords && (
                          <Link
                            href={`/landlords/${landlord.id}?action=edit`}
                            aria-label={`Edit ${landlord.profile.fullName}`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#102541] transition-colors hover:border-[#B8955C] hover:bg-[#FAF8F4]"
                          >
                            <Pencil className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                            Edit
                          </Link>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={`More actions for ${landlord.profile.fullName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#64748B] transition-colors hover:border-[#E5E7EB] hover:bg-white hover:text-[#102541] cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onSelect={() => router.push(`/landlords/${landlord.id}`)}
                            >
                              <Eye className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                              View Landlord
                            </DropdownMenuItem>
                            {canWriteLandlords && (
                              <DropdownMenuItem
                                onSelect={() =>
                                  router.push(`/landlords/${landlord.id}?action=edit`)
                                }
                              >
                                <Edit3 className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                                Edit Landlord
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              onSelect={() =>
                                router.push(`/landlords/${landlord.id}/documents`)
                              }
                            >
                              <FolderOpen
                                className="h-4 w-4 text-[#64748B]"
                                aria-hidden="true"
                              />
                              Documents
                            </DropdownMenuItem>
                            {canWriteLandlords && (
                              <>
                                <DropdownMenuSeparator />
                                {landlord.status === "Active" ? (
                                  <DropdownMenuItem
                                    onSelect={() =>
                                      setStatusToggleTarget({
                                        landlord,
                                        nextStatus: "Archived",
                                      })
                                    }
                                    className="text-[#DC2626] focus:text-[#DC2626]"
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
                                    className="text-[#16A34A] focus:text-[#16A34A]"
                                  >
                                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                                    Restore to Active
                                  </DropdownMenuItem>
                                )}
                              </>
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
      </Card>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <p className="text-sm text-[#64748B]">
            Showing{" "}
            <strong className="font-semibold text-[#252B35]">
              {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, totalItems)}
            </strong>{" "}
            of <strong className="font-semibold text-[#252B35]">{totalItems}</strong>{" "}
            {totalItems === 1 ? "landlord" : "landlords"}
          </p>

          <nav
            aria-label="Landlords directory pagination"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#252B35] transition-colors hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous
            </button>

            {visiblePageNumbers.map((item, idx) =>
              item === "ellipsis" ? (
                <span
                  key={`ellipsis-${idx}`}
                  className="px-1.5 text-xs font-semibold text-[#64748B]"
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
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-semibold transition-colors cursor-pointer",
                    safePage === item
                      ? "border-[#102541] bg-[#102541] text-white shadow-xs"
                      : "border-[#E5E7EB] bg-white text-[#252B35] hover:border-[#B8955C]/60 hover:bg-[#FAF8F4]"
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
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#252B35] transition-colors hover:bg-[#FAF8F4] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
