"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FileBarChart2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/state-views";
import { ReportDetailShell } from "@/features/reports/details/report-detail-shell";
import { PortfolioOccupancyReport } from "@/features/reports/details/portfolio-occupancy-report";
import { RentCollectionReport } from "@/features/reports/details/rent-collection-report";
import { ProfitabilityReport } from "@/features/reports/details/profitability-report";
import { ComplianceAuditReport } from "@/features/reports/details/compliance-audit-report";
import { MaintenanceSpendReport } from "@/features/reports/details/maintenance-spend-report";
import { PropertyInspectionReport } from "@/features/reports/details/property-inspection-report";
import {
  REPORT_BRANCH_OPTIONS,
  REPORT_DATE_RANGE_OPTIONS,
  exportReportBySlug,
  type ReportBranch,
  type ReportDateRange,
  type ReportFilterState,
  type ReportSlug,
} from "@/features/reports/data/reports-module-data";

const REPORT_META: Record<ReportSlug, { title: string; description: string }> = {
  "portfolio-occupancy": {
    title: "Portfolio & Occupancy Report",
    description: "Overview of properties, units, occupancy status and vacancy.",
  },
  "rent-collection": {
    title: "Rent Collection & Arrears Report",
    description: "Track rent income, collection rate and outstanding arrears.",
  },
  profitability: {
    title: "Property & Landlord Profitability (P&L)",
    description: "Income, expenses and net profit by property and landlord.",
  },
  "compliance-audit": {
    title: "Compliance & Expiry Audit Report",
    description:
      "Overview of compliance records, certificates and upcoming expirations.",
  },
  "maintenance-spend": {
    title: "Maintenance & Contractor Spend Report",
    description:
      "Overview of maintenance jobs, contractor activity and expenditure.",
  },
  "property-inspection": {
    title: "Property Inspection Report",
    description:
      "Overview of property inspections, completed checks and outstanding actions.",
  },
};

function isValidSlug(value: string): value is ReportSlug {
  return value in REPORT_META;
}

export function ReportDetailRouter({ reportSlug }: { reportSlug: string }) {
  const searchParams = useSearchParams();

  const [filter, setFilter] = useState<ReportFilterState>(() => {
    const rawRange = searchParams.get("range");
    const rawBranch = searchParams.get("branch");
    const validRange = REPORT_DATE_RANGE_OPTIONS.some((o) => o.value === rawRange)
      ? (rawRange as ReportDateRange)
      : "this_month";
    const validBranch = REPORT_BRANCH_OPTIONS.includes(rawBranch as ReportBranch)
      ? (rawBranch as ReportBranch)
      : "All Branches";

    return {
      dateRange: validRange,
      customStart: searchParams.get("start") || "2026-10-01",
      customEnd: searchParams.get("end") || "2026-12-31",
      branch: validBranch,
    };
  });

  if (!isValidSlug(reportSlug)) {
    return (
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-10">
        <EmptyState
          icon={<FileBarChart2 className="h-6 w-6" />}
          title="Report not found"
          description="The requested report could not be located."
          action={
            <Button asChild className="bg-[#102541] text-white">
              <Link href="/reports">Back to Reports</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const meta = REPORT_META[reportSlug];

  const handleExport = () => {
    const count = exportReportBySlug(reportSlug, filter);
    toast.success(`Exported ${meta.title} CSV (${count} records)`);
  };

  return (
    <ReportDetailShell
      title={meta.title}
      description={meta.description}
      filter={filter}
      onFilterChange={setFilter}
      onExport={handleExport}
    >
      {reportSlug === "portfolio-occupancy" && (
        <PortfolioOccupancyReport filter={filter} />
      )}
      {reportSlug === "rent-collection" && <RentCollectionReport filter={filter} />}
      {reportSlug === "profitability" && <ProfitabilityReport filter={filter} />}
      {reportSlug === "compliance-audit" && <ComplianceAuditReport filter={filter} />}
      {reportSlug === "maintenance-spend" && <MaintenanceSpendReport filter={filter} />}
      {reportSlug === "property-inspection" && (
        <PropertyInspectionReport filter={filter} />
      )}
    </ReportDetailShell>
  );
}
