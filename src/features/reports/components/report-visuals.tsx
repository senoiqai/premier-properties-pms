"use client";

import React from "react";
import { Building2, Calendar, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  REPORT_BRANCH_OPTIONS,
  REPORT_DATE_RANGE_OPTIONS,
  type ReportBranch,
  type ReportDateRange,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";

export function ReportsFilterControls({
  filter,
  onChange,
  onExport,
  exportLabel = "Export Report",
  branchOptions = REPORT_BRANCH_OPTIONS,
}: {
  filter: ReportFilterState;
  onChange: (next: ReportFilterState) => void;
  onExport: () => void;
  exportLabel?: string;
  branchOptions?: readonly string[];
}) {
  return (
    <div className="flex flex-col items-stretch gap-2.5 sm:items-end">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Date Range Selector */}
        <div className="relative flex h-10 items-center rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] shadow-2xs">
          <Calendar
            className="mr-2 h-4 w-4 shrink-0 text-[#4B5563]"
            aria-hidden="true"
          />
          <select
            aria-label="Select report date range"
            value={filter.dateRange}
            onChange={(e) =>
              onChange({
                ...filter,
                dateRange: e.target.value as ReportDateRange,
              })
            }
            className="bg-transparent pr-2 text-sm font-medium text-[#252B35] focus:outline-none cursor-pointer"
          >
            {REPORT_DATE_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Branch Selector */}
        <div className="relative flex h-10 items-center rounded-lg border border-[#DCD6CC] bg-white px-3 text-sm text-[#252B35] shadow-2xs">
          <Building2
            className="mr-2 h-4 w-4 shrink-0 text-[#4B5563]"
            aria-hidden="true"
          />
          <select
            aria-label="Select branch filter"
            value={filter.branch}
            onChange={(e) =>
              onChange({
                ...filter,
                branch: e.target.value as ReportBranch,
              })
            }
            className="bg-transparent pr-2 text-sm font-medium text-[#252B35] focus:outline-none cursor-pointer"
          >
            {branchOptions.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
        </div>

        {/* Export Report Button */}
        <Button
          type="button"
          variant="outline"
          onClick={onExport}
          className="h-10 rounded-lg border-[#DCD6CC] bg-white px-4 text-sm font-medium text-[#252B35] hover:bg-[#FAF8F4]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {exportLabel}
        </Button>
      </div>

      {/* Custom Date Range Pickers */}
      {filter.dateRange === "custom" && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs">
          <label className="flex items-center gap-1.5 font-medium text-[#667085]">
            From
            <input
              type="date"
              value={filter.customStart}
              onChange={(e) => onChange({ ...filter, customStart: e.target.value })}
              className="rounded border border-[#DCD6CC] px-2 py-1 text-xs text-[#252B35]"
            />
          </label>
          <label className="flex items-center gap-1.5 font-medium text-[#667085]">
            To
            <input
              type="date"
              value={filter.customEnd}
              onChange={(e) => onChange({ ...filter, customEnd: e.target.value })}
              className="rounded border border-[#DCD6CC] px-2 py-1 text-xs text-[#252B35]"
            />
          </label>
        </div>
      )}
    </div>
  );
}

/**
 * Circular occupancy progress ring matching Card 1 in the reference screenshot.
 */
export function OccupancyProgressRing({ percentage }: { percentage: number }) {
  const clamped = Math.max(0, Math.min(100, percentage));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth="6"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="#4D9E5B"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span className="absolute text-[11px] font-bold text-[#252B35]">
        {clamped.toFixed(1)}%
      </span>
    </div>
  );
}

/**
 * Ascending 3-bar mini chart matching Cards 2, 3, and 5 in the reference screenshot.
 */
export function MiniBarIllustration({ tone }: { tone: "green" | "rose" }) {
  const fills =
    tone === "green"
      ? ["#B7E0BF", "#7BC28A", "#4C9C5E"]
      : ["#ECC5C1", "#D89A94", "#BC716B"];

  return (
    <svg
      className="h-14 w-14 shrink-0"
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
    >
      <rect x="6" y="34" width="11" height="18" rx="3" fill={fills[0]} />
      <rect x="22" y="22" width="11" height="30" rx="3" fill={fills[1]} />
      <rect x="38" y="8" width="11" height="44" rx="3" fill={fills[2]} />
    </svg>
  );
}

/**
 * Calendar illustration matching Card 4 (Compliance & Expiry Audit Report).
 */
export function MiniCalendarIllustration() {
  return (
    <svg
      className="h-14 w-14 shrink-0"
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="10"
        width="44"
        height="40"
        rx="6"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="2.5"
      />
      <path d="M18 6V14M38 6V14" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="13" y="21" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="25" y="21" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="37" y="21" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="13" y="30" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="25" y="30" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="37" y="30" width="6" height="5" rx="1" fill="#A6824B" />
      <rect x="13" y="39" width="6" height="5" rx="1" fill="#CBD5E1" />
      <rect x="25" y="39" width="6" height="5" rx="1" fill="#CBD5E1" />
      <rect x="37" y="39" width="6" height="5" rx="1" fill="#CBD5E1" />
    </svg>
  );
}

/**
 * Inspection clipboard illustration matching Card 6 (Property Inspection Report).
 */
export function MiniClipboardIllustration() {
  return (
    <svg
      className="h-14 w-14 shrink-0"
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="11"
        y="10"
        width="34"
        height="40"
        rx="5"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="2.5"
      />
      <rect x="20" y="6" width="16" height="8" rx="3" fill="#94A3B8" />
      <path
        d="M21 31L26 36L36 25"
        stroke="#3F9B54"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
