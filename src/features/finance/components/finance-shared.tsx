"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import { triggerMockPdfDownload } from "@/features/properties/shared/download-helper";
import {
  formatGbp,
  type FinancialStatus,
} from "@/features/finance/data/finance-module-data";
import { cn } from "@/lib/utils";

export const FINANCE_MAIN_TABS = [
  { label: "Financial Summary (P&L)", href: "/finance", exact: true },
  { label: "Rent Income", href: "/finance/rent-income", exact: false },
  { label: "Landlord Payouts", href: "/finance/payouts", exact: false },
  { label: "Expenses & Maintenance", href: "/finance/expenses", exact: false },
];

export function FinanceNavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Finance module sections"
      className="flex flex-wrap items-center gap-2.5"
    >
      {FINANCE_MAIN_TABS.map((tab) => {
        const isActive = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-md border px-4 py-2 text-sm font-medium transition-colors",
              isActive
                ? "border-[#0D203B] bg-[#0D203B] text-white shadow-xs"
                : "border-[#94A3B8]/60 bg-white text-[#222222] hover:bg-[#FAF8F4]"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Consistent Financial Status Badges (Section 1 & 7):
 * - Paid / Receipted:         #16A34A
 * - Pending:                  #2563EB
 * - Part-paid:                #D97706
 * - Unpaid / Unreceipted:     #DC2626
 * - Overdue:                  #B91C1C
 * - Awaiting Council Payment: #7C3AED
 * - Failed:                   #991B1B
 */
export function FinanceStatusBadge({
  status,
  className,
}: {
  status: FinancialStatus;
  className?: string;
}) {
  const styles: Record<FinancialStatus, string> = {
    "Paid / Receipted": "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]",
    Pending: "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]",
    "Part-paid": "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]",
    Unpaid: "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]",
    Unreceipted: "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]",
    Overdue: "border-[#B91C1C]/35 bg-[#B91C1C]/12 text-[#B91C1C]",
    "Awaiting Council Payment": "border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[#7C3AED]",
    Failed: "border-[#991B1B]/35 bg-[#991B1B]/12 text-[#991B1B]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        styles[status],
        className
      )}
    >
      {status}
    </span>
  );
}

export function triggerPnLDownload(summary: {
  periodLabel: string;
  rentCollected: number;
  landlordPayouts: number;
  maintenanceJobs: number;
  councilFees: number;
  utilities: number;
  complianceCerts: number;
  otherExpenses: number;
  netProfit: number;
}) {
  triggerMockPdfDownload(
    "Premier_Properties_PnL_Statement.pdf",
    "Profit & Loss Statement (P&L)",
    [
      `Reporting Period: ${summary.periodLabel}`,
      "",
      `Gross Rent Collected:      ${formatGbp(summary.rentCollected, true)}`,
      `Landlord Payouts:         -${formatGbp(summary.landlordPayouts, true)}`,
      `Maintenance & Jobs:       -${formatGbp(summary.maintenanceJobs, true)}`,
      `Council / Service Fees:   -${formatGbp(summary.councilFees, true)}`,
      `Utilities:                -${formatGbp(summary.utilities, true)}`,
      `Compliance Certificates:  -${formatGbp(summary.complianceCerts, true)}`,
      `Other Operating Expenses: -${formatGbp(summary.otherExpenses, true)}`,
      "------------------------------------------",
      `NET PROFIT:                ${formatGbp(summary.netProfit, true)}`,
    ]
  );
  toast.success("Downloaded Profit & Loss statement (Mock preview)");
}

export function triggerLandlordStatementDownload(params: {
  landlordName: string;
  periodLabel: string;
  lines: string[];
}) {
  const safeName = params.landlordName.replace(/[^a-zA-Z0-9]+/g, "_");
  triggerMockPdfDownload(
    `Landlord_Statement_${safeName}.pdf`,
    `Landlord Financial Statement — ${params.landlordName}`,
    [`Period: ${params.periodLabel}`, "", ...params.lines]
  );
  toast.success(`Downloaded Landlord Statement for ${params.landlordName} (Mock preview)`);
}
