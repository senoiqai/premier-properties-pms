"use client";

import React from "react";
import {
  Building2,
  Mail,
  Phone,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Check,
} from "lucide-react";
import {
  formatCurrencyGbp,
  type MaintenanceAssignee,
  type MaintenanceJobStatus,
  type MaintenancePriority,
  type PaymentResponsibility,
} from "@/features/maintenance/data/maintenance-module-data";
import { cn } from "@/lib/utils";

/**
 * Mandatory Priority Colours:
 * - Emergency: Red   #DC2626
 * - Urgent:    Amber #D97706
 * - Routine:   Green #16A34A
 */
export function PriorityBadge({
  priority,
  className,
}: {
  priority: MaintenancePriority;
  className?: string;
}) {
  const styles: Record<MaintenancePriority, string> = {
    Emergency: "border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]",
    Urgent: "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]",
    Routine: "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]",
  };
  const dotColors: Record<MaintenancePriority, string> = {
    Emergency: "bg-[#DC2626]",
    Urgent: "bg-[#D97706]",
    Routine: "bg-[#16A34A]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        styles[priority],
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 rounded-full", dotColors[priority])}
        aria-hidden="true"
      />
      {priority}
    </span>
  );
}

/**
 * Mandatory Job Status Colours (never mixed with priority colours):
 * - New / Reported:   Blue   #2563EB
 * - Assigned:         Purple #7C3AED
 * - In Progress:      Amber  #D97706
 * - Awaiting Invoice: Orange #EA580C
 * - Completed:        Green  #16A34A
 */
export function JobStatusBadge({
  status,
  className,
}: {
  status: MaintenanceJobStatus;
  className?: string;
}) {
  const styles: Record<MaintenanceJobStatus, string> = {
    "New / Reported": "border-[#2563EB]/30 bg-[#2563EB]/10 text-[#2563EB]",
    Assigned: "border-[#7C3AED]/30 bg-[#7C3AED]/10 text-[#7C3AED]",
    "In Progress": "border-[#D97706]/30 bg-[#D97706]/10 text-[#D97706]",
    "Awaiting Invoice": "border-[#EA580C]/30 bg-[#EA580C]/10 text-[#EA580C]",
    Completed: "border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]",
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

export function PaymentResponsibilityBadge({
  responsibility,
  className,
}: {
  responsibility: PaymentResponsibility;
  className?: string;
}) {
  const styles: Record<PaymentResponsibility, string> = {
    Agency: "border-[#102541]/20 bg-[#102541]/8 text-[#102541]",
    "Landlord Deduction": "border-[#B8955C]/40 bg-[#B8955C]/12 text-[#85622C]",
    Tenant: "border-[#64748B]/30 bg-[#F1F5F9] text-[#334155]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        styles[responsibility],
        className
      )}
    >
      {responsibility}
    </span>
  );
}

export function AssigneeProfileCard({
  assignee,
  compact = false,
}: {
  assignee: MaintenanceAssignee;
  compact?: boolean;
}) {
  if (assignee.assigneeType === "Contractor") {
    return (
      <div
        className={cn(
          "rounded-lg border border-[#E5E7EB] bg-[#F7F8FA]",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:divide-x sm:divide-[#E2E8F0]">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCD6CC] bg-white text-[#102541]">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#111827]">
                {assignee.companyName}
              </p>
              <p className="text-xs text-[#6B7280]">{assignee.contractorType}</p>
              <p className="mt-0.5 text-xs text-[#4B5563]">
                Contact: <span className="font-medium">{assignee.contactPerson}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#252B35] sm:pl-4">
            <Phone className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
            <span className="font-medium">{assignee.phone}</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#252B35] sm:pl-4">
            <Mail className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
            <span className="truncate font-medium">{assignee.email}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-[#E5E7EB] bg-[#F7F8FA]",
        compact ? "p-3" : "p-4"
      )}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:divide-x sm:divide-[#E2E8F0]">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCD6CC] bg-white text-[#102541]">
            <UserCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#111827]">
              {assignee.employeeName}
            </p>
            <p className="text-xs text-[#6B7280]">{assignee.jobRole}</p>
            <p className="mt-0.5 text-xs text-[#4B5563]">
              Branch: <span className="font-medium">{assignee.assignedBranch}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#252B35] sm:pl-4">
          <Phone className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
          <span className="font-medium">{assignee.phone}</span>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#252B35] sm:pl-4">
          <Mail className="h-4 w-4 shrink-0 text-[#4B5563]" aria-hidden="true" />
          <span className="truncate font-medium">{assignee.email}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Mandatory Cost Comparison (Estimated Cost vs Final Invoice Amount).
 * Estimated Cost is NEVER overwritten by Final Invoice Amount.
 * Cost Difference = Final Invoice Amount - Estimated Cost
 */
export function CostComparisonPanel({
  estimatedCost,
  finalInvoiceAmount,
}: {
  estimatedCost: number | null;
  finalInvoiceAmount: number | null;
}) {
  const hasBoth =
    estimatedCost !== null &&
    finalInvoiceAmount !== null &&
    !Number.isNaN(finalInvoiceAmount);
  const diff = hasBoth ? finalInvoiceAmount - estimatedCost : null;

  let varianceBadge: React.ReactNode = (
    <span className="text-xs text-[#6B7280]">Pending invoice</span>
  );
  if (diff !== null) {
    if (diff < 0) {
      varianceBadge = (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#16A34A]/30 bg-[#16A34A]/10 px-2.5 py-0.5 text-xs font-semibold text-[#16A34A]">
          <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
          -{formatCurrencyGbp(Math.abs(diff))} · Under budget
        </span>
      );
    } else if (diff === 0) {
      varianceBadge = (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#2563EB]/30 bg-[#2563EB]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
          £0.00 · On budget
        </span>
      );
    } else {
      varianceBadge = (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#DC2626]/30 bg-[#DC2626]/10 px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          +{formatCurrencyGbp(diff)} · Over budget
        </span>
      );
    }
  }

  return (
    <dl className="divide-y divide-[#EEF0F4] text-sm">
      <div className="flex items-center justify-between gap-4 py-2.5">
        <dt className="font-medium text-[#1E242E]">Estimated Cost</dt>
        <dd className="font-semibold text-[#252B35]">
          {formatCurrencyGbp(estimatedCost)}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-4 py-2.5">
        <dt className="font-medium text-[#1E242E]">Final Invoice Amount</dt>
        <dd className="font-semibold text-[#111827]">
          {finalInvoiceAmount !== null ? formatCurrencyGbp(finalInvoiceAmount) : "Not Added"}
        </dd>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
        <dt className="font-medium text-[#1E242E]">Cost Difference</dt>
        <dd>{varianceBadge}</dd>
      </div>
    </dl>
  );
}
