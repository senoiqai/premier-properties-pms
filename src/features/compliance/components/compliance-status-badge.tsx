"use client";

import React from "react";
import type { ComplianceExpiryStatus } from "@/features/compliance/data/compliance-module-data";
import { cn } from "@/lib/utils";

/**
 * Mandatory Compliance Status Colours:
 * - Valid:             #16A34A
 * - Upcoming:          #2563EB
 * - Expiring Soon:     #D97706
 * - Expired / Overdue: #DC2626
 */
export function ComplianceStatusBadge({
  status,
  className,
}: {
  status: ComplianceExpiryStatus;
  className?: string;
}) {
  const styles: Record<ComplianceExpiryStatus, string> = {
    Valid: "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]",
    Upcoming: "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]",
    "Expiring Soon": "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]",
    "Expired / Overdue": "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]",
  };

  const dotColors: Record<ComplianceExpiryStatus, string> = {
    Valid: "bg-[#16A34A]",
    Upcoming: "bg-[#2563EB]",
    "Expiring Soon": "bg-[#D97706]",
    "Expired / Overdue": "bg-[#DC2626]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        styles[status],
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", dotColors[status])}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
