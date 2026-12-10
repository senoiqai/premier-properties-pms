"use client";

import React from "react";
import { Building2, Lock } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBranch } from "@/hooks/use-branch";
import { getBranchDisplayName } from "@/lib/branch-display";
import { cn } from "@/lib/utils";

interface BranchScopeBarProps {
  /** Optional label prefix displayed on the left of the selector bar. */
  label?: string;
  /** Visual selector style for cross-branch users. Defaults to "buttons". */
  variant?: "buttons" | "dropdown";
  className?: string;
}

/**
 * Branch visibility selector & scope indicator synchronized with `BranchProvider`.
 *
 * - Users with cross-branch access (`canAccessAllBranches`) can switch between
 *   `All Branches` and any individual accessible branch.
 * - Branch-level staff see only their assigned branch and cannot view or select
 *   inaccessible branches.
 */
export function BranchScopeBar({
  label = "Branch Scope",
  variant = "buttons",
  className,
}: BranchScopeBarProps) {
  const {
    accessibleBranches,
    canAccessAllBranches,
    hasBranchAssignment,
    activeBranchId,
    activeBranchName,
    setActiveBranchId,
    isLoading,
  } = useBranch();

  return (
    <div
      role="region"
      aria-label={label}
      className={cn(
        "flex flex-col gap-2.5 rounded-xl border border-[#E5E0D8] bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#64748B]">
        <Building2 className="h-4 w-4 text-[#B8955C]" aria-hidden="true" />
        <span>{label}</span>
      </div>

      {!hasBranchAssignment ? (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#64748B]">
          <Lock className="h-3.5 w-3.5 text-[#8A8F98]" aria-hidden="true" />
          No branch assigned
        </span>
      ) : canAccessAllBranches ? (
        variant === "dropdown" ? (
          <div className="w-full sm:w-auto sm:min-w-[250px]">
            <Select
              value={activeBranchId}
              disabled={isLoading && accessibleBranches.length === 0}
              onValueChange={(value) => setActiveBranchId(value)}
            >
              <SelectTrigger
                aria-label="Select branch view"
                className="h-9 w-full border-[#DCD6CC] bg-[#FAF8F4] text-xs font-semibold text-[#102541] hover:border-[#B8955C] focus:border-[#102541] focus:bg-white focus:ring-[#B8955C]/30"
              >
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all" className="text-xs font-medium">
                  All Branches
                </SelectItem>
                {accessibleBranches.map((branch) => (
                  <SelectItem
                    key={branch.id}
                    value={branch.id}
                    className="text-xs font-medium"
                  >
                    {getBranchDisplayName(branch.id, branch.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div
            role="group"
            aria-label="Select branch scope"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={activeBranchId === "all"}
              onClick={() => setActiveBranchId("all")}
              className={cn(
                "inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                activeBranchId === "all"
                  ? "bg-[#102541] text-white shadow-xs"
                  : "border border-[#E5E0D8] bg-[#FAF8F4] text-[#252B35] hover:border-[#B8955C] hover:text-[#102541]"
              )}
            >
              All Branches
            </button>

            {accessibleBranches.map((branch) => {
              const isSelected = activeBranchId === branch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setActiveBranchId(branch.id)}
                  className={cn(
                    "inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                    isSelected
                      ? "bg-[#102541] text-white shadow-xs"
                      : "border border-[#E5E0D8] bg-[#FAF8F4] text-[#252B35] hover:border-[#B8955C] hover:text-[#102541]"
                  )}
                >
                  {getBranchDisplayName(branch.id, branch.name)}
                </button>
              );
            })}

            {isLoading && accessibleBranches.length === 0 && (
              <span className="px-2 text-xs text-[#64748B]">Loading branches…</span>
            )}
          </div>
        )
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-label={`Assigned branch: ${activeBranchName}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#102541] px-3 text-xs font-semibold text-white shadow-xs"
          >
            <Building2 className="h-3.5 w-3.5 text-[#B8955C]" aria-hidden="true" />
            {activeBranchName}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
            <Lock className="h-3 w-3 text-[#8A8F98]" aria-hidden="true" />
            Assigned branch only
          </span>
        </div>
      )}
    </div>
  );
}
