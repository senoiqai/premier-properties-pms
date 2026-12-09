"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Info,
  Lock,
  Search,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useBranch } from "@/hooks/use-branch";
import { usePermissions } from "@/hooks/use-permissions";
import { resolveCrossModulePropertyLink } from "@/features/properties/shared/resolve-property-link";
import { useAdminStore } from "@/features/administration/context/admin-store-context";
import {
  getEmployeeFullName,
  ROLE_LABEL_MAP,
  type AuditActionType,
  type AuditLogEntry,
} from "@/features/administration/data/admin-module-data";
import { AuditActionBadge } from "@/features/administration/components/admin-badges";

type DatePreset = "all" | "apr_nov_2026" | "last_7_days" | "last_30_days" | "custom";

const ACTION_OPTIONS: readonly AuditActionType[] = [
  "Created",
  "Updated",
  "Deleted",
  "Uploaded",
  "Permission Changed",
  "Employee Activated",
  "Employee Suspended",
  "Branch Updated",
  "Assigned",
  "Reassigned",
  "Removed",
  "Password Reset",
];

const PAGE_SIZE = 5;

interface AuditLogPanelProps {
  initialActorName?: string;
  initialBranchId?: string;
}

export function AuditLogPanel({
  initialActorName = "all",
  initialBranchId = "all",
}: AuditLogPanelProps) {
  const { user } = useAuth();
  const { canAccessBranch } = useBranch();
  const { can } = usePermissions();
  const { auditLogs, employees, branches } = useAdminStore();

  const isDirector = user?.role === "director";

  const getSafeAuditRecordHref = (entry: AuditLogEntry): string | undefined => {
    if (!entry.recordHref) return undefined;
    if (!entry.recordHref.startsWith("/properties/")) return entry.recordHref;
    if (!can("properties:view")) return undefined;
    const resolution = resolveCrossModulePropertyLink({
      propertyName: entry.record.replace(/^Property:\s*/i, ""),
    });
    if (!resolution.resolved || !canAccessBranch(resolution.canonicalBranchId)) {
      return undefined;
    }
    return resolution.href;
  };

  // Draft filter inputs
  const [draftUser, setDraftUser] = useState<string>(initialActorName);
  const [draftDatePreset, setDraftDatePreset] = useState<DatePreset>("all");
  const [draftCustomFrom, setDraftCustomFrom] = useState<string>("2026-11-01");
  const [draftCustomTo, setDraftCustomTo] = useState<string>("2026-12-31");
  const [draftBranch, setDraftBranch] = useState<string>(initialBranchId);
  const [draftAction, setDraftAction] = useState<string>("all");
  const [draftSearch, setDraftSearch] = useState<string>("");

  // Applied filters
  const [applied, setApplied] = useState({
    user: initialActorName,
    datePreset: "all" as DatePreset,
    customFrom: "2026-11-01",
    customTo: "2026-12-31",
    branch: initialBranchId,
    action: "all",
    search: "",
  });

  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);

  const userOptions = useMemo(() => {
    const names = new Set<string>();
    employees.forEach((emp) => names.add(getEmployeeFullName(emp)));
    auditLogs.forEach((log) => names.add(log.actorName));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [auditLogs, employees]);

  const filteredLogs = useMemo(() => {
    const matched = auditLogs.filter((entry) => {
      if (applied.user !== "all" && entry.actorName !== applied.user) {
        return false;
      }
      if (applied.branch !== "all" && entry.branchId !== applied.branch) {
        return false;
      }
      if (applied.action !== "all" && entry.action !== applied.action) {
        return false;
      }
      if (applied.search.trim()) {
        const q = applied.search.trim().toLowerCase();
        const hay =
          `${entry.actorName} ${entry.action} ${entry.record} ${entry.branchLabel} ${entry.details}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (applied.datePreset === "apr_nov_2026") {
        if (entry.isoDate < "2026-04-01" || entry.isoDate > "2026-11-30") return false;
      } else if (applied.datePreset === "last_7_days") {
        if (entry.isoDate < "2026-11-28") return false;
      } else if (applied.datePreset === "last_30_days") {
        if (entry.isoDate < "2026-11-05") return false;
      } else if (applied.datePreset === "custom") {
        if (applied.customFrom && entry.isoDate < applied.customFrom) return false;
        if (applied.customTo && entry.isoDate > applied.customTo) return false;
      }
      return true;
    });

    return [...matched].sort((a, b) =>
      sortOrder === "desc" ? b.timestampMs - a.timestampMs : a.timestampMs - b.timestampMs
    );
  }, [applied, auditLogs, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const handleApply = () => {
    setApplied({
      user: draftUser,
      datePreset: draftDatePreset,
      customFrom: draftCustomFrom,
      customTo: draftCustomTo,
      branch: draftBranch,
      action: draftAction,
      search: draftSearch,
    });
    setPage(1);
  };

  const handleClear = () => {
    setDraftUser("all");
    setDraftDatePreset("all");
    setDraftCustomFrom("2026-11-01");
    setDraftCustomTo("2026-12-31");
    setDraftBranch("all");
    setDraftAction("all");
    setDraftSearch("");
    setApplied({
      user: "all",
      datePreset: "all",
      customFrom: "2026-11-01",
      customTo: "2026-12-31",
      branch: "all",
      action: "all",
      search: "",
    });
    setPage(1);
  };

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
    setPage(1);
  };

  if (!isDirector) {
    return (
      <Card className="border-[#E5E7EB] bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[#102541]">
          Audit Log Access: Director Only
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B]">
          You are currently previewing the interface as{" "}
          <strong className="text-[#252B35]">{user?.roleLabel ?? "Non-Director"}</strong>.
          The Activity &amp; Audit Log is read-only and restricted to authorised Director accounts.
        </p>
      </Card>
    );
  }

  const startIndex = filteredLogs.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredLogs.length);

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* User filter */}
          <select
            aria-label="Filter audit log by user"
            value={draftUser}
            onChange={(e) => setDraftUser(e.target.value)}
            className="h-10 min-w-[155px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
          >
            <option value="all">All Users</option>
            {userOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {/* Date range selector */}
          <div className="relative flex h-10 items-center rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35]">
            <Calendar
              className="mr-2 h-4 w-4 shrink-0 text-[#64748B]"
              aria-hidden="true"
            />
            <select
              aria-label="Filter audit log by date range"
              value={draftDatePreset}
              onChange={(e) => setDraftDatePreset(e.target.value as DatePreset)}
              className="bg-transparent pr-1 text-sm font-medium text-[#252B35] focus:outline-none cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="apr_nov_2026">01 Apr 2026 – 30 Nov 2026</option>
              <option value="last_7_days">Last 7 Days</option>
              <option value="last_30_days">Last 30 Days</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {/* Branch filter */}
          <select
            aria-label="Filter audit log by branch"
            value={draftBranch}
            onChange={(e) => setDraftBranch(e.target.value)}
            className="h-10 min-w-[150px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
          >
            <option value="all">All Branches</option>
            {branches.map((br) => (
              <option key={br.id} value={br.id}>
                {br.shortName}
              </option>
            ))}
          </select>

          {/* Action filter */}
          <select
            aria-label="Filter audit log by action"
            value={draftAction}
            onChange={(e) => setDraftAction(e.target.value)}
            className="h-10 min-w-[155px] rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm font-medium text-[#252B35] focus:border-[#B8955C] focus:outline-none focus:ring-2 focus:ring-[#B8955C]/25 cursor-pointer"
          >
            <option value="all">All Actions</option>
            {ACTION_OPTIONS.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          {/* Search input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
            <Input
              value={draftSearch}
              onChange={(e) => setDraftSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApply();
              }}
              placeholder="Search record, user, or details..."
              className="h-10 border-[#DCD6CC] bg-white pl-9 text-sm"
            />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
            className="h-10 border-[#DCD6CC] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
          >
            Clear Filters
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            className="h-10 bg-[#102541] text-white hover:bg-[#19365E]"
          >
            Apply Filters
          </Button>
        </div>

        {draftDatePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-xs text-[#64748B]">
            <label className="flex items-center gap-2 font-medium">
              From
              <input
                type="date"
                value={draftCustomFrom}
                onChange={(e) => setDraftCustomFrom(e.target.value)}
                className="rounded-md border border-[#DCD6CC] px-2.5 py-1 text-xs text-[#252B35]"
              />
            </label>
            <label className="flex items-center gap-2 font-medium">
              To
              <input
                type="date"
                value={draftCustomTo}
                onChange={(e) => setDraftCustomTo(e.target.value)}
                className="rounded-md border border-[#DCD6CC] px-2.5 py-1 text-xs text-[#252B35]"
              />
            </label>
          </div>
        )}
      </div>

      {/* Audit Log Table */}
      <Card className="overflow-hidden border-[#E5E7EB] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F1F3F6]">
                <th scope="col" className="px-5 py-3.5 text-sm font-semibold text-[#102541]">
                  User
                </th>
                <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                  Action
                </th>
                <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                  Record
                </th>
                <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                  <button
                    type="button"
                    onClick={toggleSortOrder}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#102541] hover:text-[#B8955C] cursor-pointer"
                    aria-label={`Sort by date and time (${sortOrder === "desc" ? "newest first" : "oldest first"})`}
                  >
                    Date &amp; Time
                    {sortOrder === "desc" ? (
                      <ArrowDown className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                    ) : sortOrder === "asc" ? (
                      <ArrowUp className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
                    ) : (
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                    )}
                  </button>
                </th>
                <th scope="col" className="px-4 py-3.5 text-sm font-semibold text-[#102541]">
                  Branch
                </th>
                <th
                  scope="col"
                  className="w-24 px-4 py-3.5 text-right text-sm font-semibold text-[#102541]"
                >
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE4]">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#64748B]">
                    No audit log entries match the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className="transition-colors hover:bg-[#FAF8F4] cursor-pointer"
                  >
                    <td className="px-5 py-3.5 text-sm font-medium text-[#252B35]">
                      {entry.actorEmployeeId ? (
                        <Link
                          href={`/admin/employees/${entry.actorEmployeeId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-medium text-[#102541] hover:text-[#B8955C] hover:underline"
                        >
                          {entry.actorName}
                        </Link>
                      ) : (
                        entry.actorName
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <AuditActionBadge action={entry.action} />
                    </td>
                    <td
                      className="px-4 py-3.5 text-sm font-medium text-[#102541]"
                      onClick={(e) => {
                        if (getSafeAuditRecordHref(entry)) e.stopPropagation();
                      }}
                    >
                      {(() => {
                        const safeHref = getSafeAuditRecordHref(entry);
                        if (safeHref) {
                          return (
                            <Link
                              href={safeHref}
                              className="inline-flex items-center gap-1.5 text-[#102541] hover:text-[#B8955C] hover:underline"
                            >
                              <span>{entry.record}</span>
                              <ExternalLink
                                className="h-3 w-3 shrink-0 text-[#64748B]"
                                aria-hidden="true"
                              />
                            </Link>
                          );
                        }
                        if (entry.recordHref?.startsWith("/properties/")) {
                          return (
                            <span className="inline-flex flex-wrap items-center gap-1.5 text-[#252B35]">
                              <span>{entry.record}</span>
                              <span className="inline-flex items-center rounded border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                                Not linked
                              </span>
                            </span>
                          );
                        }
                        return entry.record;
                      })()}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#252B35] whitespace-nowrap">
                      {entry.dateTimeLabel}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#252B35] whitespace-nowrap">
                      {entry.branchId !== "all" ? (
                        <Link
                          href={`/admin/branches/${entry.branchId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#252B35] hover:text-[#B8955C] hover:underline"
                        >
                          {entry.branchLabel}
                        </Link>
                      ) : (
                        entry.branchLabel
                      )}
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedEntry(entry)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#252B35] transition-colors hover:border-[#B8955C] hover:text-[#102541] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Footer: Director Only + Read-only notice + Pagination */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4 text-sm text-[#64748B]">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            Audit Log Access: Director Only (Read-only history)
          </span>
          <span className="text-xs">
            Showing {startIndex}–{endIndex} of {filteredLogs.length} entries
          </span>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 border-[#DCD6CC] bg-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </Button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  num === safePage
                    ? "bg-[#102541] text-white"
                    : "border border-[#DCD6CC] bg-white text-[#252B35] hover:bg-[#FAF8F4]"
                }`}
              >
                {num}
              </button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 border-[#DCD6CC] bg-white"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      {/* Audit Record Detail Dialog (Read-Only) */}
      <Dialog
        open={Boolean(selectedEntry)}
        onOpenChange={(open) => {
          if (!open) setSelectedEntry(null);
        }}
      >
        <DialogContent className="max-w-lg">
          {selectedEntry && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <AuditActionBadge action={selectedEntry.action} />
                  <span className="text-xs font-mono text-[#64748B]">
                    {selectedEntry.id}
                  </span>
                </div>
                <DialogTitle className="mt-1 text-[#102541]">
                  {selectedEntry.record}
                </DialogTitle>
                <DialogDescription>
                  Read-only audit history record. Audit entries cannot be edited or deleted.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 rounded-xl border border-[#E5E7EB] bg-[#FAF8F4] p-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#64748B]">
                    <UserIcon className="h-4 w-4" aria-hidden="true" />
                    Performed By
                  </span>
                  <span className="font-semibold text-[#102541]">
                    {selectedEntry.actorName} ({ROLE_LABEL_MAP[selectedEntry.actorRole]})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#64748B]">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    Date &amp; Time
                  </span>
                  <span className="font-medium text-[#252B35]">
                    {selectedEntry.dateTimeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#64748B]">
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                    Branch Scope
                  </span>
                  <span className="font-medium text-[#252B35]">
                    {selectedEntry.branchLabel}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                  Event Summary
                </p>
                <p className="text-sm text-[#252B35] leading-relaxed">
                  {selectedEntry.details}
                </p>
              </div>

              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <div>
                  {(() => {
                    const safeHref = getSafeAuditRecordHref(selectedEntry);
                    if (!safeHref) return null;
                    return (
                      <Button asChild variant="outline" size="sm">
                        <Link
                          href={safeHref}
                          onClick={() => setSelectedEntry(null)}
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Related Record
                        </Link>
                      </Button>
                    );
                  })()}
                </div>
                <Button variant="outline" onClick={() => setSelectedEntry(null)}>
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
