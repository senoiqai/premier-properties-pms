"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/state-views";
import { PermissionGate } from "@/components/shared/permission-gate";
import { ComplianceStatusBadge } from "@/features/compliance/components/compliance-status-badge";
import { useComplianceStore } from "@/features/compliance/context/compliance-store-context";
import {
  COMPLIANCE_BRANCHES,
  COMPLIANCE_PROPERTIES,
  calculateDaysRemaining,
  computeExpiryStatus,
  formatDaysLeftLabel,
  formatUkDate,
  type ComplianceRecord,
  type ComplianceRecordType,
  type RenewalHistoryEntry,
} from "@/features/compliance/data/compliance-module-data";
import { cn } from "@/lib/utils";

type ComplianceTab =
  | "expiring_soon"
  | "upcoming"
  | "expired"
  | "renewed_history"
  | "valid";

const PAGE_SIZE = 5;

interface FlattenedRenewalRow {
  id: string;
  recordId: string;
  recordType: ComplianceRecordType;
  propertyName: string;
  propertyId: string;
  branch: string;
  unitName: string;
  certificateType: string;
  relatedParty: string;
  entry: RenewalHistoryEntry;
}

export function ComplianceView() {
  const { records } = useComplianceStore();

  const [activeTab, setActiveTab] = useState<ComplianceTab>("expiring_soon");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [branchFilter, setBranchFilter] = useState("All");
  const [recordTypeFilter, setRecordTypeFilter] = useState<"All" | ComplianceRecordType>(
    "All"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [expirySortAsc, setExpirySortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const handleReset = () => {
    setPropertyFilter("All");
    setBranchFilter("All");
    setRecordTypeFilter("All");
    setSearchQuery("");
    setPage(1);
  };

  // Pre-compute counts for tab pills
  const tabCounts = useMemo(() => {
    let expiringSoon = 0;
    let upcoming = 0;
    let expired = 0;
    let valid = 0;
    let renewedHistory = 0;

    for (const r of records) {
      const st = computeExpiryStatus(r.expiryDate);
      if (st === "Expiring Soon") expiringSoon += 1;
      else if (st === "Upcoming") upcoming += 1;
      else if (st === "Expired / Overdue") expired += 1;
      else valid += 1;
      renewedHistory += r.renewalHistory.length;
    }

    return { expiringSoon, upcoming, expired, valid, renewedHistory };
  }, [records]);

  const matchesSharedFilters = (item: {
    propertyId: string;
    propertyName: string;
    branch: string;
    recordType: ComplianceRecordType;
    certificateType: string;
    relatedParty: string;
    fileName: string;
  }) => {
    if (propertyFilter !== "All" && item.propertyId !== propertyFilter) return false;
    if (branchFilter !== "All" && item.branch !== branchFilter) return false;
    if (recordTypeFilter !== "All" && item.recordType !== recordTypeFilter) return false;

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const hay = [
        item.propertyName,
        item.certificateType,
        item.relatedParty,
        item.fileName,
        item.branch,
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };

  const activeRecordsFiltered = useMemo<ComplianceRecord[]>(() => {
    if (activeTab === "renewed_history") return [];
    const list = records.filter((rec) => {
      const status = computeExpiryStatus(rec.expiryDate);
      if (activeTab === "expiring_soon" && status !== "Expiring Soon") return false;
      if (activeTab === "upcoming" && status !== "Upcoming") return false;
      if (activeTab === "expired" && status !== "Expired / Overdue") return false;
      if (activeTab === "valid" && status !== "Valid") return false;

      return matchesSharedFilters({
        propertyId: rec.propertyId,
        propertyName: rec.propertyName,
        branch: rec.branch,
        recordType: rec.recordType,
        certificateType: rec.certificateType,
        relatedParty: rec.relatedParty,
        fileName: rec.currentDocument.fileName,
      });
    });

    return [...list].sort((a, b) => {
      const diff = a.expiryDate.localeCompare(b.expiryDate);
      return expirySortAsc ? diff : -diff;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    records,
    activeTab,
    propertyFilter,
    branchFilter,
    recordTypeFilter,
    searchQuery,
    expirySortAsc,
  ]);

  const renewedHistoryFiltered = useMemo<FlattenedRenewalRow[]>(() => {
    if (activeTab !== "renewed_history") return [];
    const rows: FlattenedRenewalRow[] = [];
    for (const rec of records) {
      for (const entry of rec.renewalHistory) {
        if (
          matchesSharedFilters({
            propertyId: rec.propertyId,
            propertyName: rec.propertyName,
            branch: rec.branch,
            recordType: rec.recordType,
            certificateType: rec.certificateType,
            relatedParty: rec.relatedParty,
            fileName: entry.previousDocument.fileName,
          })
        ) {
          rows.push({
            id: entry.id,
            recordId: rec.id,
            recordType: rec.recordType,
            propertyName: rec.propertyName,
            propertyId: rec.propertyId,
            branch: rec.branch,
            unitName: rec.unitName,
            certificateType: rec.certificateType,
            relatedParty: rec.relatedParty,
            entry,
          });
        }
      }
    }
    return rows.sort((a, b) => {
      const diff = a.entry.renewalDate.localeCompare(b.entry.renewalDate);
      return expirySortAsc ? -diff : diff;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    records,
    activeTab,
    propertyFilter,
    branchFilter,
    recordTypeFilter,
    searchQuery,
    expirySortAsc,
  ]);

  const totalItems =
    activeTab === "renewed_history"
      ? renewedHistoryFiltered.length
      : activeRecordsFiltered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const pageActiveItems = activeRecordsFiltered.slice(startIdx, startIdx + PAGE_SIZE);
  const pageHistoryItems = renewedHistoryFiltered.slice(startIdx, startIdx + PAGE_SIZE);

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

  const tabs: { id: ComplianceTab; label: string; count: number }[] = [
    { id: "expiring_soon", label: "Expiring Soon", count: tabCounts.expiringSoon },
    { id: "upcoming", label: "Upcoming", count: tabCounts.upcoming },
    { id: "expired", label: "Expired / Overdue", count: tabCounts.expired },
    { id: "renewed_history", label: "Renewed History", count: tabCounts.renewedHistory },
    { id: "valid", label: "Valid (>90d)", count: tabCounts.valid },
  ];

  const selectClass =
    "h-10 w-full rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#4B5563] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15";

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center text-[#0D203B]">
            <ShieldCheck className="h-7 w-7 stroke-[1.75]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#222222]">
              Compliance &amp; Renewals
            </h1>
            <p className="mt-0.5 text-sm text-[#666666]">
              Track contract and certificate expiry dates across properties.
            </p>
          </div>
        </div>

        <PermissionGate permission="compliance:write">
          <Button
            asChild
            className="h-10 rounded-lg bg-[#B89256] px-4 text-sm font-medium text-white shadow-xs hover:bg-[#A47E44]"
          >
            <Link href="/compliance/upload">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload New Certificate
            </Link>
          </Button>
        </PermissionGate>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Compliance expiry categories"
        className="flex flex-wrap items-center gap-2.5"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition-colors cursor-pointer",
                isActive
                  ? "border-[#0D203B] bg-[#0D203B] text-white shadow-xs"
                  : "border-[#94A3B8]/60 bg-white text-[#222222] hover:bg-[#FAF8F4]"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.2 text-[11px] font-semibold",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#F3EFE8] text-[#4B5563]"
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Horizontal Filter Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
        }}
        className="rounded-xl border border-[#E5E0D8] bg-white px-5 py-4 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="cmp-filter-property"
              className="block text-xs font-medium text-[#222222]"
            >
              Property
            </label>
            <select
              id="cmp-filter-property"
              value={propertyFilter}
              onChange={(e) => {
                setPropertyFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Properties</option>
              {COMPLIANCE_PROPERTIES.map((prop) => (
                <option key={prop.propertyId} value={prop.propertyId}>
                  {prop.propertyName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="cmp-filter-branch"
              className="block text-xs font-medium text-[#222222]"
            >
              Branch
            </label>
            <select
              id="cmp-filter-branch"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="All">All Branches</option>
              {COMPLIANCE_BRANCHES.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 lg:col-span-3">
            <span className="block text-xs font-medium text-[#222222]">
              Record Type
            </span>
            <div
              role="group"
              aria-label="Filter by record type"
              className="grid h-10 grid-cols-3 overflow-hidden rounded-lg border border-[#DCD6CC] bg-white text-xs font-medium"
            >
              {(["All", "Contract", "Compliance"] as const).map((type) => {
                const active = recordTypeFilter === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setRecordTypeFilter(type);
                      setPage(1);
                    }}
                    className={cn(
                      "border-r border-[#DCD6CC] last:border-r-0 transition-colors cursor-pointer",
                      active
                        ? "bg-[#0D203B] text-white font-semibold"
                        : "bg-white text-[#222222] hover:bg-[#FAF8F4]"
                    )}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 lg:col-span-3">
            <label
              htmlFor="cmp-search"
              className="block text-xs font-medium text-[#222222]"
            >
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8F98]"
                aria-hidden="true"
              />
              <input
                id="cmp-search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by property, document or party"
                className="h-10 w-full rounded-lg border border-[#DCD6CC] bg-white pl-9 pr-3 text-sm text-[#222222] placeholder:text-[#9CA3AF] focus:border-[#0D203B] focus:outline-none focus:ring-2 focus:ring-[#0D203B]/15"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:col-span-2 lg:justify-end">
            <Button
              type="submit"
              className="h-10 rounded-lg bg-[#0D203B] px-4 text-sm font-medium text-white hover:bg-[#17335C]"
            >
              Search
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#222222] hover:bg-[#FAF8F4]"
            >
              Reset
            </Button>
          </div>
        </div>
      </form>

      {/* Main Table Card */}
      <div className="overflow-hidden rounded-xl border border-[#E5E0D8] bg-white shadow-xs">
        {totalItems === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<ShieldCheck className="h-6 w-6" />}
              title="No compliance records match your filters"
              description="Try adjusting your filters or switch to another expiry category tab."
              action={
                <Button variant="outline" onClick={handleReset}>
                  Reset Filters
                </Button>
              }
            />
          </div>
        ) : activeTab === "renewed_history" ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E8EDF3] bg-[#F6F8FB] text-[#222222]">
                  <th className="px-4 py-3.5 font-semibold">Record Type</th>
                  <th className="px-4 py-3.5 font-semibold">Property</th>
                  <th className="px-4 py-3.5 font-semibold">Previous Document</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Related Party</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Previous Expiry</th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    <button
                      type="button"
                      onClick={() => setExpirySortAsc((v) => !v)}
                      className="inline-flex items-center gap-1 hover:text-[#0D203B] cursor-pointer"
                    >
                      Renewed On
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">Updated By</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageHistoryItems.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-[#FAF8F4]">
                    <td className="px-4 py-4 font-medium text-[#222222]">
                      {row.recordType}
                    </td>
                    <td className="px-4 py-4 text-[#222222]">
                      <span className="font-medium">{row.propertyName}</span>
                      <span className="block text-xs text-[#666666]">{row.unitName}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="font-medium text-[#0D203B]">
                        {row.entry.previousDocument.fileName}
                      </span>
                      <span className="block text-xs text-[#666666]">
                        {row.certificateType}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-center text-[#222222]">
                      {row.relatedParty}
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap text-[#666666]">
                      {formatUkDate(row.entry.expiryDate)}
                    </td>
                    <td className="px-4 py-4 text-center whitespace-nowrap font-medium text-[#222222]">
                      {formatUkDate(row.entry.renewalDate)}
                    </td>
                    <td className="px-4 py-4 text-center text-[#222222]">
                      {row.entry.updatedBy}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <Link
                        href={`/compliance/${row.recordId}/history`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#0D203B]"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        View
                      </Link>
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
                <tr className="border-b border-[#E8EDF3] bg-[#F6F8FB] text-[#222222]">
                  <th className="px-4 py-3.5 font-semibold">Record Type</th>
                  <th className="px-4 py-3.5 font-semibold">Property</th>
                  <th className="px-4 py-3.5 font-semibold">Document / Agreement</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Related Party</th>
                  <th className="px-4 py-3.5 text-center font-semibold">
                    <button
                      type="button"
                      onClick={() => setExpirySortAsc((v) => !v)}
                      className="inline-flex items-center gap-1 hover:text-[#0D203B] cursor-pointer"
                    >
                      Expiry Date
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-center font-semibold">Days Left</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-center font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F4]">
                {pageActiveItems.map((record) => {
                  const daysLeft = calculateDaysRemaining(record.expiryDate);
                  const status = computeExpiryStatus(record.expiryDate);
                  const isExpired = daysLeft <= 0;
                  const isUrgentExpiring = daysLeft > 0 && daysLeft <= 14;

                  return (
                    <tr
                      key={record.id}
                      className={cn(
                        "transition-colors hover:bg-[#FAF8F4]",
                        isExpired && "border-l-4 border-l-[#DC2626] bg-[#DC2626]/[0.03]",
                        isUrgentExpiring &&
                          "border-l-4 border-l-[#D97706] bg-[#D97706]/[0.03]"
                      )}
                    >
                      <td className="px-4 py-4 font-medium text-[#222222]">
                        {record.recordType}
                      </td>
                      <td className="px-4 py-4 text-[#222222]">
                        <span className="font-medium">{record.propertyName}</span>
                        <span className="block text-xs text-[#666666]">
                          {record.unitName} · {record.branch}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-medium text-[#0D203B]">
                        <Link
                          href={`/compliance/${record.id}`}
                          className="hover:underline"
                        >
                          {record.certificateType}
                        </Link>
                      </td>
                      <td className="px-4 py-4 text-center text-[#222222]">
                        {record.relatedParty}
                      </td>
                      <td className="px-4 py-4 text-center whitespace-nowrap text-[#222222]">
                        {formatUkDate(record.expiryDate)}
                      </td>
                      <td
                        className={cn(
                          "px-4 py-4 text-center whitespace-nowrap font-semibold",
                          isExpired
                            ? "text-[#DC2626]"
                            : isUrgentExpiring
                              ? "text-[#D97706]"
                              : "text-[#222222]"
                        )}
                      >
                        {formatDaysLeftLabel(record.expiryDate)}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <ComplianceStatusBadge status={status} />
                      </td>
                      <td className="px-4 py-4 text-center">
                        <Link
                          href={`/compliance/${record.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#0D203B]"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-[#666666]">
            Showing {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, totalItems)} of{" "}
            {totalItems} {activeTab === "renewed_history" ? "renewals" : "records"}
          </p>

          <nav
            aria-label="Compliance directory pagination"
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
                  className="px-1.5 text-xs font-semibold text-[#666666]"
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
                      ? "border-[#0D203B] bg-[#0D203B] text-white"
                      : "border-[#E5E0D8] bg-white text-[#222222] hover:bg-[#FAF8F4]"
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
              className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-[#222222] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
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
