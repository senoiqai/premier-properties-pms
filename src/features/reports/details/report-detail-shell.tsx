"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { RoleGuard } from "@/components/shared/role-guard";
import { ReportsFilterControls } from "@/features/reports/components/report-visuals";
import {
  getDateBounds,
  type ReportFilterState,
} from "@/features/reports/data/reports-module-data";
import { cn } from "@/lib/utils";

export function ReportDetailShell({
  title,
  description,
  filter,
  onFilterChange,
  onExport,
  children,
}: {
  title: string;
  description: string;
  filter: ReportFilterState;
  onFilterChange: (next: ReportFilterState) => void;
  onExport: () => void;
  children: React.ReactNode;
}) {
  const { label } = getDateBounds(filter);

  return (
    <RoleGuard requiredPermission="reports:view">
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 text-[#667085] transition-colors hover:text-[#102541]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Reports
          </Link>
          <span className="text-[#9CA3AF]">/</span>
          <span className="font-semibold text-[#252B35]">{title}</span>
        </nav>

        {/* Header + Filter Controls */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h1 className="text-[26px] font-bold leading-tight tracking-tight text-[#252B35]">
              {title}
            </h1>
            <p className="mt-0.5 text-sm text-[#667085]">{description}</p>
            <p className="mt-1 text-xs font-medium text-[#667085]">
              Period: <span className="text-[#252B35]">{label}</span> · Branch:{" "}
              <span className="text-[#252B35]">{filter.branch}</span>
            </p>
          </div>

          <ReportsFilterControls
            filter={filter}
            onChange={onFilterChange}
            onExport={onExport}
            exportLabel="Export CSV"
          />
        </div>

        {children}
      </div>
    </RoleGuard>
  );
}

export function ReportKpiCard({
  label,
  value,
  sublabel,
  tone = "default",
}: {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const valueColor =
    tone === "success"
      ? "text-[#16A34A]"
      : tone === "warning"
        ? "text-[#D97706]"
        : tone === "danger"
          ? "text-[#DC2626]"
          : "text-[#252B35]";

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-2xs">
      <p className="text-xs font-medium text-[#667085]">{label}</p>
      <p className={cn("mt-1.5 text-2xl font-bold tracking-tight", valueColor)}>
        {value}
      </p>
      {sublabel && <p className="mt-1 text-xs text-[#667085]">{sublabel}</p>}
    </div>
  );
}
